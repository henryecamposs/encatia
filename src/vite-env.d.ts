/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DATA_MODE?: string;
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_ESMASBARATO_API_URL?: string;
  readonly VITE_ESMASBARATO_ANON_KEY?: string;
  readonly VITE_MEDIA_UPLOAD_URL?: string;
  readonly VITE_SCANNER_API_URL?: string;
  readonly VITE_TURNSTILE_SITE_KEY?: string;
  readonly VITE_ENCATIA_SALES_WHATSAPP?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare const __APP_BUILD_ID__: string;
