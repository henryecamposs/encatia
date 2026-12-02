// Fecha y hora: 2026-12-01 19:25:00-04:00 (America/Caracas)
// Microservicio esmasbarato-media: Optimiza imágenes a WebP (sharp) y almacena en Garage S3
// Directorios S3 soportados: esmasbarato/ | portadas/ | productos/

import crypto from 'node:crypto';
import type { Readable } from 'node:stream';
import {
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import multipart from '@fastify/multipart';
import Fastify from 'fastify';
import sharp from 'sharp';

export type MediaFolder = 'esmasbarato' | 'portadas' | 'productos';

const ALLOWED_FOLDERS = new Set<MediaFolder>(['esmasbarato', 'portadas', 'productos']);
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB de entrada cruda
const TARGET_WEBP_BYTES = 280 * 1024; // Objetivo optimizado <280 KB

const config = {
  port: Number(process.env.PORT ?? 3050),
  s3Endpoint: process.env.S3_ENDPOINT ?? 'http://esmasbarato-garage:3900',
  s3Region: process.env.S3_REGION ?? 'garage',
  s3Bucket: process.env.S3_BUCKET ?? 'esmasbarato-media',
  s3AccessKeyId: process.env.S3_ACCESS_KEY_ID ?? '',
  s3SecretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? '',
  publicMediaBaseUrl: (
    process.env.PUBLIC_MEDIA_BASE_URL ?? 'https://api.esmasbarato.com/media'
  ).replace(/\/+$/, ''),
  jwtSecret: process.env.JWT_SECRET ?? '',
  anonJwt: process.env.ANON_JWT ?? '',
  serviceRoleJwt: process.env.SERVICE_ROLE_JWT ?? '',
};

const s3 = new S3Client({
  endpoint: config.s3Endpoint,
  region: config.s3Region,
  forcePathStyle: true,
  credentials: {
    accessKeyId: config.s3AccessKeyId,
    secretAccessKey: config.s3SecretAccessKey,
  },
});

function verifyHs256Jwt(token: string, secret: string): boolean {
  if (!secret || !token) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [header, payload, signature] = parts;
  if (!header || !payload || !signature) return false;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${header}.${payload}`)
    .digest('base64url');
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

function isAuthorizedUpload(headers: Record<string, string | string[] | undefined>): boolean {
  const authHeader = typeof headers.authorization === 'string' ? headers.authorization : '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const apiKey = typeof headers.apikey === 'string' ? headers.apikey.trim() : '';
  const candidate = bearer || apiKey;

  if (!config.jwtSecret && !config.anonJwt && !config.serviceRoleJwt) {
    return true; // Solo desarrollo sin secretos
  }
  if (!candidate) return false;
  if (config.anonJwt && candidate === config.anonJwt) return true;
  if (config.serviceRoleJwt && candidate === config.serviceRoleJwt) return true;
  return verifyHs256Jwt(candidate, config.jwtSecret);
}

function sanitizeEntityId(raw: string | undefined): string {
  if (!raw) return '';
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

function formatCaracasDatePrefix(now: Date = new Date()): string {
  // America/Caracas = UTC-4 fija
  const caracas = new Date(now.getTime() - 4 * 3_600_000);
  const y = caracas.getUTCFullYear();
  const m = String(caracas.getUTCMonth() + 1).padStart(2, '0');
  const d = String(caracas.getUTCDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

async function optimizeBufferToWebp(
  inputBuffer: Buffer,
  folder: MediaFolder,
): Promise<{ buffer: Buffer; width: number; height: number }> {
  const maxDim = folder === 'productos' ? 1024 : 1280;

  // Primer pase: auto-rotación EXIF, strip de metadatos y WebP calidad 82
  const first = await sharp(inputBuffer, { failOn: 'none' })
    .rotate()
    .resize({
      width: maxDim,
      height: maxDim,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({ quality: 82, effort: 4 })
    .toBuffer({ resolveWithObject: true });

  if (first.data.length <= TARGET_WEBP_BYTES) {
    return {
      buffer: first.data,
      width: first.info.width,
      height: first.info.height,
    };
  }

  // Segundo pase si excede 280 KB: compresión más agresiva para móviles en Venezuela
  const second = await sharp(inputBuffer, { failOn: 'none' })
    .rotate()
    .resize({
      width: Math.min(maxDim, 1080),
      height: Math.min(maxDim, 1080),
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({ quality: 68, effort: 5 })
    .toBuffer({ resolveWithObject: true });

  return {
    buffer: second.data,
    width: second.info.width,
    height: second.info.height,
  };
}

const app = Fastify({ logger: true });

await app.register(multipart, {
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 1,
    fields: 6,
  },
});

app.get('/media/v1/health', async (_req, reply) => {
  try {
    await s3.send(new HeadBucketCommand({ Bucket: config.s3Bucket }));
    return reply.send({
      status: 'ok',
      storage: 'garage-s3',
      bucket: config.s3Bucket,
      folders: Array.from(ALLOWED_FOLDERS),
      tz: 'America/Caracas',
    });
  } catch (err) {
    return reply.status(503).send({
      status: 'degraded',
      storage: 'garage-s3',
      bucket: config.s3Bucket,
      error: err instanceof Error ? err.message : 'Garage S3 unreachable',
    });
  }
});

app.post('/media/v1/upload', async (req, reply) => {
  if (!isAuthorizedUpload(req.headers)) {
    return reply.status(401).send({ error: 'Token o apikey inválido para subir imágenes.' });
  }

  const part = await req.file();
  if (!part) {
    return reply.status(400).send({ error: 'Debes adjuntar el campo file con una imagen.' });
  }

  if (!part.mimetype.startsWith('image/')) {
    return reply.status(415).send({ error: 'Solo se permiten archivos de imagen.' });
  }

  const fields = part.fields as Record<string, { value?: string } | undefined>;
  const rawFolder = (fields.folder?.value ?? 'portadas').trim().toLowerCase() as MediaFolder;
  const folder: MediaFolder = ALLOWED_FOLDERS.has(rawFolder) ? rawFolder : 'portadas';
  const entitySlug = sanitizeEntityId(fields.entityId?.value);

  const rawBuffer = await part.toBuffer();
  if (rawBuffer.length === 0) {
    return reply.status(400).send({ error: 'El archivo de imagen está vacío.' });
  }

  try {
    const optimized = await optimizeBufferToWebp(rawBuffer, folder);
    const id = crypto.randomUUID().replace(/-/g, '').slice(0, 12);
    const datePrefix = formatCaracasDatePrefix();
    const key = entitySlug
      ? `${folder}/${entitySlug}/${datePrefix}-${id}.webp`
      : `${folder}/${datePrefix}-${id}.webp`;

    await s3.send(
      new PutObjectCommand({
        Bucket: config.s3Bucket,
        Key: key,
        Body: optimized.buffer,
        ContentType: 'image/webp',
        CacheControl: 'public, max-age=31536000, immutable',
      }),
    );

    return reply.status(201).send({
      url: `${config.publicMediaBaseUrl}/${key}`,
      key,
      bucket: config.s3Bucket,
      folder,
      mimeType: 'image/webp',
      sizeBytes: optimized.buffer.length,
      width: optimized.width,
      height: optimized.height,
    });
  } catch (err) {
    req.log.error({ err }, 'Error al optimizar o subir imagen a Garage S3');
    return reply.status(500).send({
      error: err instanceof Error ? err.message : 'No se pudo procesar ni guardar la imagen.',
    });
  }
});

app.get<{ Params: { folder: string; '*': string } }>('/media/:folder/*', async (req, reply) => {
  const folder = req.params.folder as MediaFolder;
  const rest = req.params['*'] ?? '';

  if (!ALLOWED_FOLDERS.has(folder) || !rest || rest.includes('..') || rest.startsWith('/')) {
    return reply.status(400).send({ error: 'Ruta de imagen inválida.' });
  }

  const key = `${folder}/${rest}`;
  try {
    const obj = await s3.send(
      new GetObjectCommand({
        Bucket: config.s3Bucket,
        Key: key,
      }),
    );

    if (!obj.Body) {
      return reply.status(404).send({ error: 'Imagen no encontrada.' });
    }

    reply
      .header('Content-Type', obj.ContentType ?? 'image/webp')
      .header('Cache-Control', 'public, max-age=31536000, immutable');
    if (obj.ETag) {
      reply.header('ETag', obj.ETag);
    }

    return reply.send(obj.Body as Readable);
  } catch (err) {
    const code = (err as { $metadata?: { httpStatusCode?: number } })?.$metadata?.httpStatusCode;
    if (code === 404) {
      return reply.status(404).send({ error: 'Imagen no encontrada.' });
    }
    req.log.error({ err, key }, 'Error leyendo objeto desde Garage S3');
    return reply.status(502).send({ error: 'Error consultando almacenamiento Garage S3.' });
  }
});

await app.listen({ host: '0.0.0.0', port: config.port });
