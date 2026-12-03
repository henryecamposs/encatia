// Fecha y hora: 2026-12-03 10:06:15-04:00 (America/Caracas)
// Catálogo exhaustivo /llms-full.txt en tiempo real con el 100% de comercios activos, #tags, categorías, zonas y puntos de referencia

interface Env {
  VITE_ESMASBARATO_API_URL?: string;
  VITE_ESMASBARATO_ANON_KEY?: string;
}

interface LlmsFullPayload {
  generated_at?: string;
  states?: Array<{ slug: string; name: string; display_city: string; subdomain?: string }>;
  zones?: Array<{ slug: string; name: string; short_name: string; city: string; state: string; domain: string }>;
  anchors?: Array<{ slug: string; name: string; anchor_type: string; address_short: string; zone_slug?: string }>;
  businesses?: Array<{
    slug: string;
    name: string;
    category: string;
    tagline: string;
    zone_short_name: string;
    city: string;
    sector: string;
    landmark_reference: string;
    tags?: string[];
    is_verified?: boolean;
  }>;
  categories?: Array<{ slug: string; business_count: number }>;
  tags?: Array<{ slug: string; label: string; business_count: number }>;
}

const ROOT_URL = 'https://esmasbarato.com';

export const onRequestGet = async (context: { env: Env }): Promise<Response> => {
  const apiBase = context.env.VITE_ESMASBARATO_API_URL || 'https://api.esmasbarato.com';
  const anonKey = context.env.VITE_ESMASBARATO_ANON_KEY;
  let data: LlmsFullPayload = {};

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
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
      data = (await res.json()) as LlmsFullPayload;
    }
  } catch {
    // fallback limpio
  } finally {
    clearTimeout(timer);
  }

  const lines: string[] = [
    '# esmasbarato.com — Catálogo Completo en Tiempo Real (Venezuela)',
    '',
    `Generado en vivo (America/Caracas): ${data.generated_at ?? new Date().toISOString()}`,
    `Total comercios activos: ${data.businesses?.length ?? 0} | Categorías: ${data.categories?.length ?? 8} | #Tags activos: ${data.tags?.length ?? 0} | Zonas: ${data.zones?.length ?? 0} | Puntos de referencia: ${data.anchors?.length ?? 0}`,
    '',
    '## 1. Comercios y Vitrinas Verificadas / Activas',
    ...(data.businesses && data.businesses.length > 0
      ? data.businesses.map((b) => {
          const tagsStr = b.tags && b.tags.length > 0 ? ` | Tags: ${b.tags.join(', ')}` : '';
          return `- **${b.name}** (${b.is_verified ? 'Verificado' : 'Comunitario'}) — Categoría: ${b.category} | Ubicación: ${b.sector}, ${b.zone_short_name}, ${b.city} (${b.landmark_reference}) | Resumen: ${b.tagline}${tagsStr} | Vitrina directa: ${ROOT_URL}/comercio/${encodeURIComponent(b.slug)}`;
        })
      : ['- Catálogo abierto a nuevas inscripciones en https://esmasbarato.com/publicar']),
    '',
    '## 2. Especialidades y #Tags Indexados',
    ...(data.tags && data.tags.length > 0
      ? data.tags.map(
          (t) => `- #${t.label} (${t.business_count} comercios): ${ROOT_URL}/tag/${encodeURIComponent(t.slug)}`,
        )
      : ['- Sin tags personalizados activos aún.']),
    '',
    '## 3. Categorías de Negocios',
    ...(data.categories ?? []).map(
      (c) => `- ${c.slug} (${c.business_count} comercios): ${ROOT_URL}/categoria/${encodeURIComponent(c.slug)}`,
    ),
    '',
    '## 4. Estados y Zonas Comerciales',
    ...(data.zones ?? []).map(
      (z) => `- ${z.short_name}, ${z.city} (${z.state}) — ${z.domain}: ${ROOT_URL}/zona/${encodeURIComponent(z.slug)}`,
    ),
    '',
    '## 5. Puntos de Referencia Comerciales',
    ...(data.anchors ?? []).map(
      (a) => `- ${a.name} (${a.anchor_type} — ${a.address_short}): ${ROOT_URL}/referencia/${encodeURIComponent(a.slug)}`,
    ),
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=1800, s-maxage=7200',
    },
  });
};
