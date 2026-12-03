// Fecha y hora: 2026-12-02 15:57:10-04:00 (America/Caracas)
import { describe, expect, it } from 'vitest';
import {
  buildMerchantLinks,
  DEFAULT_MESSAGE_TEMPLATES,
  getDefaultMessageTemplate,
  interpolateTemplateText,
  mergeWithDefaultTemplates,
  renderProgrammedMessage,
} from '../message-templates';

describe('message-templates (Motor de Plantillas Programables)', () => {
  it('includes all 21 official programmable templates with unique keys', () => {
    expect(DEFAULT_MESSAGE_TEMPLATES).toHaveLength(21);
    const keys = new Set(DEFAULT_MESSAGE_TEMPLATES.map((t) => t.key));
    expect(keys.size).toBe(21);
  });

  it('renders scanner_prospect_approved with sector, AIPOS Express invitation, and referral request', () => {
    const tpl = getDefaultMessageTemplate('scanner_prospect_approved');
    const rendered = renderProgrammedMessage({
      template: tpl,
      recipientOverride: '0414-9876543',
      variables: {
        nombre_comercio: 'Repuestos Bonalde VIP',
        nombre_sector: 'Pérez Bonalde',
        nombre_zona: 'enCatia',
        dominio_hub: 'esmasbarato.com',
        punto_referencia: 'A 80m del Metro Pérez Bonalde',
        url_vitrina: 'https://encatia.esmasbarato.com/comercio/repuestos-bonalde',
        url_mi_negocio: 'https://encatia.esmasbarato.com/mi-negocio',
        telefono_comercio: '584149876543',
        pin_acceso: '7391',
      },
    });

    expect(rendered.recipientTarget).toBe('584149876543');
    expect(rendered.targetUrl).toMatch(/^https:\/\/wa\.me\/584149876543\?text=/);
    expect(rendered.renderedBody).toContain('HONOR');
    expect(rendered.renderedBody).toContain('encatia.esmasbarato.com');
    expect(rendered.renderedBody).not.toContain('enCatia (esmasbarato.com)');
    expect(rendered.renderedBody).toContain('Pérez Bonalde');
    expect(rendered.renderedBody).toContain('AIPOS Express');
    expect(rendered.renderedBody).toContain('https://aipossuite.com/aipos-express');
    expect(rendered.renderedBody).toContain('número de teléfono y nombre de su negocio');
    expect(rendered.renderedBody).toContain('7391');
    expect(rendered.renderedBody).not.toContain('{{');

    const petareLinks = buildMerchantLinks({
      slug: 'taller-petare',
      zone: { slug: 'petare', domain: 'enpetare.esmasbarato.com' },
    });
    expect(petareLinks.dominio_zona).toBe('enpetare.esmasbarato.com');
    expect(petareLinks.url_vitrina).toBe(
      'https://enpetare.esmasbarato.com/comercio/taller-petare?aceptar_terminos=1',
    );
    expect(petareLinks.url_mi_negocio).toBe(
      'https://enpetare.esmasbarato.com/mi-negocio?aceptar_terminos=1',
    );
  });

  it('supports {{nombas el sector}} alias cleanly during interpolation', () => {
    const out = interpolateTemplateText('Sector estrella: {{nombas el sector}}.', {
      nombre_sector: 'Plaza Sucre',
    });
    expect(out).toBe('Sector estrella: Plaza Sucre.');
  });

  it('renders footer_sales_email into a valid mailto URL with subject and body', () => {
    const tpl = getDefaultMessageTemplate('footer_sales_email');
    const rendered = renderProgrammedMessage({
      template: tpl,
      variables: {
        nombre_zona: 'enCatia',
        dominio_hub: 'esmasbarato.com',
        nombre_contacto: 'María Gómez',
        telefono_comercio: '0412-5551122',
      },
    });

    expect(rendered.channel).toBe('email');
    expect(rendered.recipientTarget).toBe('ventas@esmasbarato.com');
    expect(rendered.targetUrl).toContain('mailto:ventas@esmasbarato.com?subject=');
    expect(rendered.renderedSubject).toContain('enCatia');
  });

  it('builds distinct social share copy and URLs for Instagram, TikTok, Facebook and site share', () => {
    const ig = renderProgrammedMessage({
      template: getDefaultMessageTemplate('share_publication_instagram'),
      shareUrl: 'https://esmasbarato.com/comercio/local?utm_source=instagram',
      variables: {
        nombre_zona: 'enCatia',
        nombre_sector: 'Bulevar de Catia',
        nombre_comercio: 'Barbería El Bulevar',
        titulo_oferta: '2x1 Corte Hoy',
        codigo_cupon: 'ENCATIA-2X1',
        url_publicacion: 'https://esmasbarato.com/comercio/local?utm_source=instagram',
        hashtag_zona: 'enCatia',
        hashtag_sector: 'BulevardeCatia',
      },
    });
    expect(ig.renderedBody).toContain('#enCatia');
    expect(ig.targetUrl).toBe('https://www.instagram.com/');

    const fb = renderProgrammedMessage({
      template: getDefaultMessageTemplate('share_publication_facebook'),
      shareUrl: 'https://esmasbarato.com/comercio/local?utm_source=facebook',
      variables: {
        nombre_zona: 'enCatia',
        nombre_sector: 'Bulevar de Catia',
        nombre_comercio: 'Barbería El Bulevar',
        titulo_oferta: '2x1 Corte Hoy',
        url_publicacion: 'https://esmasbarato.com/comercio/local?utm_source=facebook',
      },
    });
    expect(fb.targetUrl).toContain('https://www.facebook.com/sharer/sharer.php?u=');

    const tt = renderProgrammedMessage({
      template: getDefaultMessageTemplate('share_publication_tiktok'),
      variables: {
        nombre_zona: 'enCatia',
        nombre_sector: 'Bulevar de Catia',
        nombre_comercio: 'Barbería El Bulevar',
        titulo_oferta: '2x1 Corte Hoy',
        url_publicacion: 'https://esmasbarato.com/comercio/local?utm_source=tiktok',
        hashtag_zona: 'enCatia',
        hashtag_sector: 'BulevardeCatia',
      },
    });
    expect(tt.targetUrl).toBe('https://www.tiktok.com/upload');

    const siteShare = renderProgrammedMessage({
      template: getDefaultMessageTemplate('share_site_with_users'),
      variables: {
        nombre_zona: 'enCatia',
        dominio_hub: 'esmasbarato.com',
        nombre_sector: 'Catia',
        url_sitio: 'https://encatia.esmasbarato.com',
      },
    });
    expect(siteShare.targetUrl).toContain('https://wa.me/?text=');
  });

  it('preserves user-edited templates while merging missing factory templates', () => {
    const edited = {
      ...getDefaultMessageTemplate('share_site_with_users'),
      body_template: 'Texto editado por admin {{url_sitio}}',
    };
    const merged = mergeWithDefaultTemplates([edited]);
    expect(merged).toHaveLength(21);
    const found = merged.find((t) => t.key === 'share_site_with_users');
    expect(found?.body_template).toBe('Texto editado por admin {{url_sitio}}');
  });
});
