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

  it('extracts HD external photo URL and data_id from !6s Google Maps photo/video URLs', () => {
    const realUrl =
      'https://www.google.com/maps/place/ARTICULOS+DE+LIMPIEZA+Y+SEGURIDAD+INDUSTRIAL/@10.516915,-66.9441505,3a,75y,90t/data=!3m8!1e2!3m6!1sCIHM0ogKEICAgICOtOv7IA!2e10!3e12!6shttps:%2F%2Flh3.googleusercontent.com%2Fgps-cs-s%2FANWiy9T9qlTlK67xeR0ahh6gDxtEPesRMoF4ErsjEre1d7uUZOF7TuBkw_hO50bKSk2gv7ZJyk6n7-2B8Z6o0-Gr_aBZ-fxE923NoMT4OQGcbnRz94RC0DAGbeRUoABTgcFofhccDXw%3Dw402-h298-k-no!7i1280!8i948!4m9!3m8!1s0x8c2a5f8b43d771c1:0x975125862213dcba!8m2!3d10.516915!4d-66.9441505!10e5!14m1!1BCgIgAQ!16s%2Fg%2F11sx1rwm26';
    const parsed = parseDirectGoogleMapsUrl(realUrl);
    expect(parsed.name).toBe('ARTICULOS DE LIMPIEZA Y SEGURIDAD INDUSTRIAL');
    expect(parsed.latitude).toBe(10.516915);
    expect(parsed.longitude).toBe(-66.9441505);
    expect(parsed.data_id).toBe('0x8c2a5f8b43d771c1:0x975125862213dcba');
    expect(parsed.photos_urls?.[0]).toContain('=w1280-h960-no');
  });
});
