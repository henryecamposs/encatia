// Fecha y hora: 2026-12-06 10:17:40-04:00 (America/Caracas)
import Fastify from 'fastify';
import { Queue, Worker } from 'bullmq';
import { Redis } from 'ioredis';
import { createClient } from '@supabase/supabase-js';
import { SCANNER_CONFIG } from './config.js';
import { generateGridBlocksFromBounds, type BoundsBox } from './grid/block-generator.js';
import { fetchBlockViaGosom } from './providers/gosom-client.js';
import { computeGosomLimits, filterPlacesWithinRadius } from './providers/gosom-limits.js';
import { searchNearbyGooglePlaces } from './providers/google-places.js';
import { registerPublicMerchantRoutes } from './public-routes.js';
import { registerPushWorkerAndRoutes } from './push-worker.js';

const redis = new Redis(SCANNER_CONFIG.redisUrl, { maxRetriesPerRequest: null });
const supabase = createClient(
  SCANNER_CONFIG.supabaseUrl || 'http://localhost:8080',
  SCANNER_CONFIG.supabaseServiceRoleKey || 'service-role-placeholder',
);

const fetchPlacesQueue = new Queue('fetch-places', { connection: redis });
const enrichSocialQueue = new Queue('enrich-social', { connection: redis });

// Worker 1: Extracción centrada en coordenada + radio (+50m) y filtro estricto Haversine + Deduplicación PostGIS
new Worker(
  'fetch-places',
  async (job) => {
    const {
      scanJobId,
      stateId,
      zoneId,
      zoneLabel,
      sectorId,
      sectorSlug,
      scope,
      blockId,
      lat,
      lng,
      radiusMeters,
      engine,
      categories,
      extraTags,
      forceRescan,
    } = job.data as {
      scanJobId: string;
      stateId: string;
      zoneId: string;
      zoneLabel: string;
      sectorId: string;
      sectorSlug: string;
      scope?: 'block' | 'sector' | 'zone';
      blockId: string | null;
      lat: number;
      lng: number;
      radiusMeters: number;
      engine: 'gosom_maps' | 'google_places';
      categories: string[];
      extraTags?: string[];
      forceRescan?: boolean;
    };

    try {
      const limits = computeGosomLimits(radiusMeters);
      const rawPlaces =
        engine === 'google_places'
          ? await searchNearbyGooglePlaces({ lat, lng, radiusMeters, redis })
          : await fetchBlockViaGosom({
              lat,
              lng,
              radiusMeters,
              categories: categories.length > 0 ? categories : undefined,
              extraTags: extraTags && extraTags.length > 0 ? extraTags : undefined,
              jobLabel: `${zoneId}:${sectorSlug}:${blockId ?? scope ?? 'area'}`,
            });

      const places = filterPlacesWithinRadius(rawPlaces, lat, lng, limits.effectiveRadiusMeters);
      const discardedOutOfRange = Math.max(0, rawPlaces.length - places.length);
      app.log.info(
        {
          scanJobId,
          scope: scope ?? (blockId ? 'block' : 'sector'),
          lat,
          lng,
          requestedRadiusMeters: limits.requestedRadiusMeters,
          effectiveRadiusMeters: limits.effectiveRadiusMeters,
          rawCount: rawPlaces.length,
          acceptedCount: places.length,
          discardedOutOfRange,
        },
        'Resultado de filtrado espacial post-scraping',
      );

      let addedInBlock = 0;
      let dedupInBlock = 0;

      const dedupScopeKey = blockId
        ? `block:${blockId}`
        : `${scope ?? 'area'}:${sectorId || zoneId}:${lat.toFixed(4)},${lng.toFixed(4)}`;

      for (const place of places) {
        if (!forceRescan && place.place_id) {
          const seenKey = `dedup:place:${dedupScopeKey}:${place.place_id}`;
          const alreadyQueued = await redis.get(seenKey);
          if (alreadyQueued) {
            dedupInBlock++;
            continue;
          }
        }

        const { data, error: rpcErr } = await supabase.rpc('upsert_raw_business_rpc', {
          p_payload: {
            ...place,
            scan_job_id: scanJobId,
            state_id: stateId,
            zone_id: zoneId,
            sector_id: sectorId,
            sector_slug: sectorSlug,
            block_id: blockId,
            reassign_block: Boolean(blockId),
            source_engine: engine,
          },
        });
        if (rpcErr) {
          app.log.error({ rpcErr, place: place.name }, 'Error en upsert_raw_business_rpc');
          continue;
        }

        if (place.place_id) {
          await redis.setex(
            `dedup:place:${dedupScopeKey}:${place.place_id}`,
            SCANNER_CONFIG.cacheTtlSeconds,
            '1',
          );
        }

        const record = (data as { deduplicated?: boolean; record?: { id: string } } | null)?.record;
        const deduplicated = Boolean((data as { deduplicated?: boolean } | null)?.deduplicated);

        if (deduplicated) {
          dedupInBlock++;
        } else if (record?.id) {
          addedInBlock++;
          await enrichSocialQueue.add(
            'enrich',
            { rawId: record.id, place, zoneLabel },
            { attempts: 3, backoff: { type: 'exponential', delay: 30_000 } },
          );
        }
      }

      // Actualizar contadores reales del bloque (si es búsqueda por cuadra) y scan_job
      if (blockId) {
        await supabase
          .from('geo_blocks')
          .update({ last_scanned_at: new Date().toISOString(), raw_count: addedInBlock + dedupInBlock })
          .eq('id', blockId);
      }

      const { data: jobRow } = await supabase
        .from('scan_jobs')
        .select('total_blocks, scanned_blocks, raw_found, dedup_skipped')
        .eq('id', scanJobId)
        .maybeSingle();

      if (jobRow) {
        const nextScanned = Number(jobRow.scanned_blocks ?? 0) + 1;
        const totalBlocks = Number(jobRow.total_blocks ?? 1);
        const isDone = nextScanned >= totalBlocks;
        await supabase
          .from('scan_jobs')
          .update({
            scanned_blocks: nextScanned,
            raw_found: Number(jobRow.raw_found ?? 0) + addedInBlock,
            dedup_skipped: Number(jobRow.dedup_skipped ?? 0) + dedupInBlock,
            status: isDone ? 'COMPLETED' : 'RUNNING',
            ...(isDone ? { finished_at: new Date().toISOString() } : {}),
          })
          .eq('id', scanJobId);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error ejecutando búsqueda en mapa.';
      app.log.error({ err, scanJobId, blockId }, 'Error en worker fetch-places');
      await supabase
        .from('scan_jobs')
        .update({
          status: 'FAILED',
          error_message: message,
          finished_at: new Date().toISOString(),
        })
        .eq('id', scanJobId);
      throw err;
    }
  },
  { connection: redis, concurrency: 2 },
);

// Worker 2: Enriquecimiento Social (concurrencia estricta = 1 para proteger Instagram)
new Worker(
  'enrich-social',
  async (job) => {
    const { rawId, place, zoneLabel } = job.data as {
      rawId: string;
      place: Record<string, unknown>;
      zoneLabel: string;
    };

    const res = await fetch(`${SCANNER_CONFIG.enricherApiUrl}/enrich`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        place_id: place.place_id ?? null,
        name: place.name,
        zone_label: zoneLabel,
        phone_raw: place.phone_raw ?? null,
        website: place.website ?? null,
        reviews_count: place.reviews_count ?? 0,
        is_gbp_claimed: place.is_gbp_claimed ?? null,
      }),
    });

    if (!res.ok) {
      throw new Error(`Enricher HTTP ${res.status}`);
    }

    const enriched = (await res.json()) as Record<string, unknown>;
    const existingRowRes = await supabase
      .from('raw_businesses')
      .select('photos_urls, raw_payload')
      .eq('id', rawId)
      .maybeSingle();

    const existingPhotos = Array.isArray(existingRowRes.data?.photos_urls)
      ? (existingRowRes.data?.photos_urls as string[])
      : [];
    const existingPayload =
      existingRowRes.data?.raw_payload && typeof existingRowRes.data.raw_payload === 'object'
        ? (existingRowRes.data.raw_payload as Record<string, unknown>)
        : {};
    const existingMedia =
      existingPayload.media && typeof existingPayload.media === 'object'
        ? (existingPayload.media as Record<string, unknown>)
        : {};

    const extraPhotos = Array.isArray(enriched.media_photos)
      ? (enriched.media_photos as Array<{ url?: string }>)
      : [];
    const extraVideos = Array.isArray(enriched.media_videos)
      ? (enriched.media_videos as Array<Record<string, unknown>>)
      : [];

    const mergedPhotosUrls = Array.from(
      new Set([
        ...existingPhotos,
        ...extraPhotos.map((p) => (typeof p?.url === 'string' ? p.url.trim() : '')).filter(Boolean),
      ]),
    ).slice(0, 15);

    const prevPhotosMeta = Array.isArray(existingMedia.photos) ? existingMedia.photos : [];
    const prevVideosMeta = Array.isArray(existingMedia.videos) ? existingMedia.videos : [];
    const nextMedia = {
      ...existingMedia,
      ...(mergedPhotosUrls[0] ? { cover_url: mergedPhotosUrls[0] } : {}),
      photos: [...prevPhotosMeta, ...extraPhotos].slice(0, 15),
      videos: [...prevVideosMeta, ...extraVideos].slice(0, 6),
    };

    await supabase
      .from('raw_businesses')
      .update({
        whatsapp_e164: enriched.whatsapp_e164 ?? null,
        whatsapp_verified: Boolean(enriched.whatsapp_verified),
        email: enriched.email ?? null,
        instagram_handle: enriched.instagram_handle ?? null,
        instagram_followers: enriched.instagram_followers ?? null,
        tiktok_url: enriched.tiktok_url ?? null,
        photos_urls: mergedPhotosUrls,
        raw_payload: {
          ...existingPayload,
          media: nextMedia,
        },
        detected_keywords: enriched.detected_keywords ?? [],
        detected_promos: enriched.detected_promos ?? [],
        lead_tier: enriched.lead_tier ?? 'C',
        lead_score: enriched.lead_score ?? 0,
        status: 'ENRICHED',
        enriched_at: new Date().toISOString(),
      })
      .eq('id', rawId);
  },
  {
    connection: redis,
    concurrency: 1,
    limiter: { max: 5, duration: 60_000 },
  },
);

const app = Fastify({ logger: true });

registerPublicMerchantRoutes(app, supabase);
if (process.env.ENABLE_LEGACY_PUSH_WORKER === 'true') {
  registerPushWorkerAndRoutes({ app, supabase, redis });
} else {
  app.log.info('Worker Push legacy desactivado (delegado a esmasbarato-push-engine).');
}

app.get('/health', async () => ({
  status: 'ok',
  service: 'geo-scanner-orchestrator',
  tz: 'America/Caracas',
}));

app.post('/blocks/generate', async (req) => {
  const body = req.body as {
    sectorId: string;
    zoneId: string;
    sectorSlug: string;
    bounds: BoundsBox;
    stepMeters?: number;
  };
  const generated = generateGridBlocksFromBounds(
    body.sectorSlug,
    body.bounds,
    body.stepMeters ?? SCANNER_CONFIG.defaultGridStepMeters,
  );
  return { count: generated.length, blocks: generated };
});

app.post('/jobs/scan', async (req) => {
  const body = req.body as {
    scanJobId: string;
    stateId: string;
    zoneId: string;
    zoneLabel?: string;
    sectorId: string;
    sectorSlug: string;
    scope?: 'block' | 'sector' | 'zone';
    centerLat?: number | null;
    centerLng?: number | null;
    radiusMeters?: number | null;
    blocks?: Array<{ id: string; center_lat: number; center_lng: number; radius_m: number }>;
    engine?: 'gosom_maps' | 'google_places';
    categories?: string[];
    extraTags?: string[];
    forceRescan?: boolean;
  };

  // Nunca concatenar sectorSlug ni zoneLabel: toda búsqueda se rige por coordenada central + radio (+50m)
  const cleanCategories =
    body.categories && body.categories.length > 0
      ? body.categories.map((c) => c.trim()).filter(Boolean)
      : [];
  const cleanExtraTags =
    body.extraTags && body.extraTags.length > 0
      ? body.extraTags.map((t) => t.trim()).filter(Boolean)
      : [];

  const blocksList = Array.isArray(body.blocks) ? body.blocks : [];
  const scope = body.scope ?? (blocksList.length > 0 ? 'block' : 'sector');
  let queuedCount = 0;

  if (blocksList.length > 0 && scope === 'block') {
    for (const blk of blocksList) {
      await fetchPlacesQueue.add('scan-block', {
        scanJobId: body.scanJobId,
        stateId: body.stateId,
        zoneId: body.zoneId,
        zoneLabel: body.zoneLabel ?? '',
        sectorId: body.sectorId,
        sectorSlug: body.sectorSlug,
        scope: 'block',
        blockId: blk.id,
        lat: blk.center_lat,
        lng: blk.center_lng,
        radiusMeters: blk.radius_m || body.radiusMeters || 100,
        engine: body.engine ?? 'gosom_maps',
        categories: cleanCategories,
        extraTags: cleanExtraTags,
        forceRescan: Boolean(body.forceRescan),
      });
      queuedCount += 1;
    }
  } else if (
    typeof body.centerLat === 'number' &&
    typeof body.centerLng === 'number' &&
    Number.isFinite(body.centerLat) &&
    Number.isFinite(body.centerLng)
  ) {
    await fetchPlacesQueue.add('scan-area', {
      scanJobId: body.scanJobId,
      stateId: body.stateId,
      zoneId: body.zoneId,
      zoneLabel: body.zoneLabel ?? '',
      sectorId: body.sectorId,
      sectorSlug: body.sectorSlug,
      scope,
      blockId: null,
      lat: body.centerLat,
      lng: body.centerLng,
      radiusMeters: body.radiusMeters || 400,
      engine: body.engine ?? 'gosom_maps',
      categories: cleanCategories,
      extraTags: cleanExtraTags,
      forceRescan: Boolean(body.forceRescan),
    });
    queuedCount = 1;
  }

  return { queuedBlocks: queuedCount, scanJobId: body.scanJobId, scope };
});

app.listen({ port: SCANNER_CONFIG.port, host: '0.0.0.0' }).catch((err) => {
  app.log.error(err);
  process.exit(1);
});
