// Fecha y hora: 2026-12-03 10:06:00-04:00 (America/Caracas)
// Guía dinámica /llms.txt conectada a PostgreSQL Linveo para motores de respuesta con IA (ChatGPT, Perplexity, Claude, Gemini)

interface Env {
  VITE_ESMASBARATO_API_URL?: string;
  VITE_ESMASBARATO_ANON_KEY?: string;
}

interface LlmsRpcPayload {
  generated_at?: string;
  zones?: Array<{ slug: string; short_name: string; city: string; domain: string; status?: string }>;
  anchors?: Array<{ slug: string; name: string; anchor_type: string; address_short: string }>;
  businesses?: Array<{
    slug: string;
    name: string;
    category: string;
    tagline: string;
    zone_short_name: string;
    city: string;
    landmark_reference: string;
    tags?: string[];
    is_verified?: boolean;
  }>;
  categories?: Array<{ slug: string; business_count: number }>;
  tags?: Array<{ slug: string; label: string; business_count: number }>;
}

const ROOT_URL = 'https://esmasbarato.com';

const CATEGORY_LABELS: Record<string, string> = {
  talleres: 'Talleres y Automotriz',
  'barberias-estetica': 'Barberías y Estética',
  comida: 'Comida y Panaderías',
  'tecnicos-reparacion': 'Técnicos y Reparación',
  repuestos: 'Repuestos y Ferretería',
  'hogar-servicios': 'Servicios del Hogar y Oficios',
  'salud-farmacia': 'Salud y Farmacia',
  'comercio-general': 'Comercio y Tiendas',
};

export const onRequestGet = async (context: { env: Env }): Promise<Response> => {
  const apiBase = context.env.VITE_ESMASBARATO_API_URL || 'https://api.esmasbarato.com';
  const anonKey = context.env.VITE_ESMASBARATO_ANON_KEY;
  let data: LlmsRpcPayload = {};

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    };
    if (anonKey) {
      headers.apikey = anonKey;
      headers.Authorization = `Bearer ${anonKey}`;
    }
    const res = await fetch(
      `${apiBase.replace(/\/$/, '')}/rest/v1/rpc/get_public_seo_sitemap_entries_rpc`,
      { method: 'POST', headers, body: '{}', signal: controller.signal },
    );
    if (res.ok) {
      data = (await res.json()) as LlmsRpcPayload;
    }
  } catch {
    // entrega resumen base si la consulta excede timeout
  } finally {
    clearTimeout(timer);
  }

  const lines: string[] = [
    '# esmasbarato.com — Directorio Comercial Hiperlocal de Venezuela',
    '',
    '> `esmasbarato.com` (y su red de portales `enCaracas`, `enCatia`, `enLaGuaira`, `enMiranda`, `enZulia`, `enCarabobo` y los 24 estados de Venezuela) es el buscador hiperlocal en tiempo real de comercios verificados, talleres, repuestos, servicios tecnológicos, ofertas del día, Cashea y Pago Móvil organizados por estado, zona, sector, cuadra, punto de referencia, categoría y especialidad (#tag).',
    '',
    `- Última sincronización automática (America/Caracas): ${data.generated_at ?? new Date().toISOString()}`,
    '',
    '## Páginas Oficiales y Recursos para Agentes',
    `- [Portada Nacional](${ROOT_URL}/): Ofertas del día y buscador comercial.`,
    `- [Explorador Territorial de Venezuela (24 Estados)](${ROOT_URL}/explorar): Estados, zonas, sectores, categorías, #tags y referencias.`,
    `- [Catálogo Completo Legible por IA](${ROOT_URL}/llms-full.txt): Índice exhaustivo de todos los comercios activos, zonas, puntos de referencia y #tags.`,
    `- [Publicar Comercio](${ROOT_URL}/publicar): Registro inmediato con activación directa.`,
    `- [Planes y Precios](${ROOT_URL}/pricing.md): Tarifas transparentes en USD.`,
    `- [Sitemap Vivo](${ROOT_URL}/sitemap-live.xml): Todas las URLs indexables actualizadas en tiempo real.`,
    '',
    '## Categorías Comerciales Indexadas',
    ...Object.entries(CATEGORY_LABELS).map(([slug, label]) => {
      const cnt = data.categories?.find((c) => c.slug === slug)?.business_count ?? 0;
      return `- [${label}](${ROOT_URL}/categoria/${slug}): Rubro comercial en Venezuela (${cnt} comercios activos).`;
    }),
  ];

  if (data.tags && data.tags.length > 0) {
    lines.push('', '## Especialidades y #Tags Comerciales Activos');
    for (const t of data.tags.slice(0, 40)) {
      lines.push(
        `- [#${t.label}](${ROOT_URL}/tag/${encodeURIComponent(t.slug)}): ${t.business_count} comercios registrados.`,
      );
    }
  }

  if (data.businesses && data.businesses.length > 0) {
    lines.push('', '## Comercios Activos y Vitrinas Directas');
    for (const b of data.businesses.slice(0, 60)) {
      const catLabel = CATEGORY_LABELS[b.category] ?? b.category;
      const tagsTxt = b.tags && b.tags.length > 0 ? ` · Tags: ${b.tags.join(', ')}` : '';
      lines.push(
        `- [${b.name}](${ROOT_URL}/comercio/${encodeURIComponent(b.slug)}): ${b.tagline} (${catLabel} en ${b.zone_short_name}, ${b.city} — Ref: ${b.landmark_reference}${b.is_verified ? ' · Verificado' : ''}${tagsTxt})`,
      );
    }
  }

  if (data.zones && data.zones.length > 0) {
    lines.push('', '## Zonas Comerciales Principales');
    for (const z of data.zones.slice(0, 24)) {
      lines.push(
        `- [${z.short_name} (${z.city})](${ROOT_URL}/zona/${encodeURIComponent(z.slug)}): Portal ${z.domain}`,
      );
    }
  }

  lines.push('');

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=1800, s-maxage=7200',
    },
  });
};
