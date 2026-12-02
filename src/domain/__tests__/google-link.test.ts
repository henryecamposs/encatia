// Fecha y hora: 2026-12-02 14:22:30-04:00 (America/Caracas)
import { describe, expect, it } from 'vitest';
import {
  isValidGoogleBusinessOrMapsUrl,
  parseDirectGoogleMapsUrl,
  resolveGoogleBusinessLink,
} from '../google-link';

describe('Google Business & Maps Link Importer', () => {
  it('validates share.google and maps.app.goo.gl URLs and rejects arbitrary domains', () => {
    expect(isValidGoogleBusinessOrMapsUrl('https://share.google/uzRosdv0ogKRZR6M2')).toBe(true);
    expect(isValidGoogleBusinessOrMapsUrl('https://maps.app.goo.gl/EacaRRFgb1qAdQrB8')).toBe(true);
    expect(
      isValidGoogleBusinessOrMapsUrl(
        'https://www.google.com/maps/place/Mango+Bajito/@10.51587,-66.94675,17z',
      ),
    ).toBe(true);
    expect(isValidGoogleBusinessOrMapsUrl('https://evil.example.com/phish')).toBe(false);
    expect(isValidGoogleBusinessOrMapsUrl('javascript:alert(1)')).toBe(false);
  });

  it('parses name, coordinates and CID from direct Google Maps URLs', () => {
    const parsed = parseDirectGoogleMapsUrl(
      'https://www.google.com/maps/place/Mango+Bajito+Catia/@10.51587,-66.94675,17z/data=!3m1!4b1!4m6!3m5!1s0x8c2a5!8m2!3d10.51591!4d-66.94681?cid=123456789',
    );
    expect(parsed.name).toBe('Mango Bajito Catia');
    expect(parsed.latitude).toBe(10.51591);
    expect(parsed.longitude).toBe(-66.94681);
    expect(parsed.cid).toBe('123456789');
  });

  it('resolves valid Google links cleanly in test/demo mode', async () => {
    const res = await resolveGoogleBusinessLink('https://share.google/uzRosdv0ogKRZR6M2');
    expect(res.resolved_url).toBe('https://share.google/uzRosdv0ogKRZR6M2');
    expect(res.name).toBeTruthy();
  });
});
