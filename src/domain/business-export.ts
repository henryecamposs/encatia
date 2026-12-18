// Fecha y hora: 2026-12-17 20:26:30-04:00 (America/Caracas)
import { getCategoryLabel, getPaymentLabel, getSectorLabel } from './constants';
import { stripAccentsLower, stripSystemGeoCodes } from './geo-scanner';
import { getCaracasNow } from './time-caracas';
import type { Business, RawBusiness } from './types';

export interface BusinessExportScope {
  sourceLabel: 'Comercios' | 'Prospectos';
  zoneLabel?: string;
  sectorLabel?: string;
  blockLabel?: string;
  generatedAtLabel?: string;
}

export interface ExportableBusinessRow {
  name: string;
  category: string;
  zone: string;
  sector: string;
  block: string;
  landmarkReference: string;
  phone: string;
  instagram: string;
  status: string;
  rating: string;
  reviewsCount: string;
  delivery: string;
  paymentsOrSignals: string;
  mapsUrl: string;
}

function escapeCsvField(value: string): string {
  const safe = String(value ?? '');
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function slugifyFileSegment(raw?: string): string {
  const clean = stripAccentsLower(stripSystemGeoCodes(raw) || raw || '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return clean.slice(0, 32).replace(/^-+|-+$/g, '');
}

const BUSINESS_STATUS_LABELS: Record<string, string> = {
  active: 'Activo',
  pending: 'Pendiente',
  paused: 'Pausado',
};

const RAW_STATUS_LABELS: Record<string, string> = {
  RAW: 'Por revisar',
  ENRICHED: 'Listo',
  MIGRATED: 'Publicado',
  DISCARDED: 'Descartado',
};

export function mapBusinessToExportRow(
  biz: Business,
  lookups: {
    zoneNameById: Map<string, string>;
    blockLabelById: Map<string, string>;
  },
): ExportableBusinessRow {
  const zone = lookups.zoneNameById.get(biz.zone_id ?? 'zone-catia') ?? 'Catia';
  const sector = getSectorLabel(biz.sector, biz.custom_sector);
  const block = biz.block_id
    ? stripSystemGeoCodes(lookups.blockLabelById.get(biz.block_id) ?? '') || 'Asignada'
    : 'Sin cuadra';
  const ratingVal =
    typeof biz.baseline_rating === 'number' && biz.baseline_rating > 0
      ? biz.baseline_rating.toFixed(1)
      : '—';
  const reviewsCount =
    typeof biz.baseline_reviews_count === 'number' && biz.baseline_reviews_count > 0
      ? String(biz.baseline_reviews_count)
      : '0';

  return {
    name: biz.name,
    category: getCategoryLabel(biz.category),
    zone,
    sector,
    block,
    landmarkReference: stripSystemGeoCodes(biz.landmark_reference) || sector,
    phone: biz.whatsapp_phone ? `+${biz.whatsapp_phone.replace(/^\+/, '')}` : 'Sin teléfono',
    instagram: biz.social_profiles?.instagram_handle
      ? `@${biz.social_profiles.instagram_handle.replace(/^@/, '')}`
      : '—',
    status: BUSINESS_STATUS_LABELS[biz.status] ?? biz.status,
    rating: ratingVal,
    reviewsCount,
    delivery: biz.has_delivery ? 'Sí' : 'No',
    paymentsOrSignals: (biz.payment_methods ?? []).map(getPaymentLabel).join(', ') || '—',
    mapsUrl: biz.maps_url ?? '',
  };
}

export function mapRawBusinessToExportRow(
  raw: RawBusiness,
  lookups: {
    zoneNameById: Map<string, string>;
    sectorNameById: Map<string, string>;
    blockLabelById: Map<string, string>;
  },
): ExportableBusinessRow {
  const zone = lookups.zoneNameById.get(raw.zone_id) ?? raw.zone_id;
  const sector =
    (raw.sector_id ? lookups.sectorNameById.get(raw.sector_id) : undefined) ??
    getSectorLabel(raw.sector_slug);
  const block = raw.block_id
    ? stripSystemGeoCodes(lookups.blockLabelById.get(raw.block_id) ?? '') || 'Asignada'
    : 'Sin cuadra';

  return {
    name: raw.name,
    category: getCategoryLabel(raw.suggested_category),
    zone,
    sector,
    block,
    landmarkReference:
      stripSystemGeoCodes(raw.landmark_reference) || raw.address_raw || sector,
    phone: raw.whatsapp_e164
      ? `+${raw.whatsapp_e164.replace(/^\+/, '')}`
      : raw.phone_raw || 'Sin teléfono',
    instagram: raw.instagram_handle
      ? `@${raw.instagram_handle.replace(/^@/, '')}`
      : '—',
    status: RAW_STATUS_LABELS[raw.status] ?? raw.status,
    rating: typeof raw.rating === 'number' && raw.rating > 0 ? raw.rating.toFixed(1) : '—',
    reviewsCount: String(raw.reviews_count ?? 0),
    delivery: (raw.detected_keywords ?? []).includes('delivery') ? 'Sí' : 'No',
    paymentsOrSignals: (raw.detected_keywords ?? []).join(', ') || `Nivel ${raw.lead_tier}`,
    mapsUrl: raw.google_maps_url ?? '',
  };
}

export function buildExportFileName(
  prefix: string,
  scope: Pick<BusinessExportScope, 'zoneLabel' | 'sectorLabel' | 'blockLabel'>,
  ext: 'csv' | 'pdf',
): string {
  const now = getCaracasNow();
  const stamp = `${now.year}${String(now.month).padStart(2, '0')}${String(now.day).padStart(2, '0')}_${String(now.hour).padStart(2, '0')}${String(now.minute).padStart(2, '0')}`;
  const parts = [
    'esmasbarato',
    slugifyFileSegment(prefix) || 'negocios',
    slugifyFileSegment(scope.zoneLabel),
    slugifyFileSegment(scope.sectorLabel),
    slugifyFileSegment(scope.blockLabel),
    stamp,
  ].filter(Boolean);
  return `${parts.join('_')}.${ext}`;
}

export function buildBusinessesCsv(rows: ExportableBusinessRow[]): string {
  const headers = [
    'Nombre',
    'Categoría',
    'Zona',
    'Sector',
    'Cuadra',
    'Referencia / Dirección',
    'Teléfono / WhatsApp',
    'Instagram',
    'Estado',
    'Calificación',
    'Reseñas',
    'Delivery',
    'Métodos de Pago / Señales',
    'Google Maps URL',
  ];

  const lines = [
    headers.map(escapeCsvField).join(','),
    ...rows.map((r) =>
      [
        r.name,
        r.category,
        r.zone,
        r.sector,
        r.block,
        r.landmarkReference,
        r.phone,
        r.instagram,
        r.status,
        r.rating,
        r.reviewsCount,
        r.delivery,
        r.paymentsOrSignals,
        r.mapsUrl,
      ]
        .map(escapeCsvField)
        .join(','),
    ),
  ];

  return lines.join('\r\n');
}

export function downloadBusinessesCsv(
  rows: ExportableBusinessRow[],
  scope: BusinessExportScope,
): string {
  const csv = buildBusinessesCsv(rows);
  const fileName = buildExportFileName(scope.sourceLabel, scope, 'csv');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
  return fileName;
}

export async function exportBusinessesPdf(
  rows: ExportableBusinessRow[],
  scope: BusinessExportScope,
): Promise<string> {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);

  const now = getCaracasNow();
  const generatedAt =
    scope.generatedAtLabel ??
    `${String(now.day).padStart(2, '0')}/${String(now.month).padStart(2, '0')}/${now.year} ${String(now.hour).padStart(2, '0')}:${String(now.minute).padStart(2, '0')} VET`;

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: 'letter',
  });

  const scopeParts = [
    scope.zoneLabel ? `Zona: ${scope.zoneLabel}` : null,
    scope.sectorLabel ? `Sector: ${scope.sectorLabel}` : null,
    scope.blockLabel ? `Cuadra: ${stripSystemGeoCodes(scope.blockLabel) || scope.blockLabel}` : null,
  ].filter(Boolean);

  doc.setFontSize(15);
  doc.setTextColor(18, 20, 23);
  doc.text(`esmasbarato.com — Listado de ${scope.sourceLabel}`, 36, 36);

  doc.setFontSize(9.5);
  doc.setTextColor(82, 88, 99);
  doc.text(
    `${scopeParts.length > 0 ? scopeParts.join('  ·  ') : 'Alcance: Todas las zonas'}  ·  Total: ${rows.length} registros  ·  ${generatedAt}`,
    36,
    54,
  );

  autoTable(doc, {
    startY: 66,
    margin: { left: 36, right: 36, bottom: 36 },
    styles: {
      fontSize: 8,
      cellPadding: 4,
      overflow: 'linebreak',
      textColor: [18, 20, 23],
    },
    headStyles: {
      fillColor: [255, 92, 51],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [246, 247, 249],
    },
    head: [
      [
        '#',
        'Negocio',
        'Categoría',
        'Zona / Sector',
        'Cuadra / Referencia',
        'Teléfono / IG',
        'Estado',
        'Rating',
        'Pagos / Señales',
      ],
    ],
    body: rows.map((r, idx) => [
      String(idx + 1),
      r.name,
      r.category,
      `${r.zone}\n${r.sector}`,
      `${r.block}\n${r.landmarkReference}`,
      `${r.phone}${r.instagram !== '—' ? `\n${r.instagram}` : ''}`,
      `${r.status}${r.delivery === 'Sí' ? '\n(Delivery)' : ''}`,
      r.rating !== '—' ? `${r.rating} (${r.reviewsCount})` : '—',
      r.paymentsOrSignals,
    ]),
    didDrawPage: (data) => {
      const pageCount = doc.getNumberOfPages();
      const pageSize = doc.internal.pageSize;
      doc.setFontSize(8);
      doc.setTextColor(120, 126, 138);
      doc.text(
        `esmasbarato.com · Página ${data.pageNumber} de ${pageCount}`,
        36,
        pageSize.getHeight() - 18,
      );
    },
  });

  const fileName = buildExportFileName(scope.sourceLabel, scope, 'pdf');
  doc.save(fileName);
  return fileName;
}
