import { createClient } from '@supabase/supabase-js';

const SUPABASE_CONFIG_KEY = 'embroidery_supabase_config_v1';

// Server URL — set VITE_API_URL in your .env to point to the Express backend.
// Falls back to same-origin so the built app served by Express works automatically.
export const DEFAULT_SUPABASE_URL = import.meta.env?.VITE_API_URL || '';
export const DEFAULT_SUPABASE_ANON_KEY = import.meta.env?.VITE_API_KEY || 'z-embroidery-key';

export const getSupabaseConfig = () => {
  const envUrl = import.meta.env?.VITE_API_URL || import.meta.env?.VITE_SUPABASE_URL;
  const envKey = import.meta.env?.VITE_API_KEY  || import.meta.env?.VITE_SUPABASE_ANON_KEY;
  if (envUrl && envKey) return { url: envUrl, anonKey: envKey };
  // Same-origin fallback: works when React build is served by our Express server
  return { url: '', anonKey: DEFAULT_SUPABASE_ANON_KEY };
};

export const saveSupabaseConfig = ({ url, anonKey }) => {
  try {
    const config = {
      url: String(url || '').trim(),
      anonKey: String(anonKey || '').trim()
    };
    localStorage.setItem(SUPABASE_CONFIG_KEY, JSON.stringify(config));
    cachedClient = null;
    window.dispatchEvent(new Event('database-config-changed'));
    return config;
  } catch (e) {
    console.error('Error saving Supabase config:', e);
    return null;
  }
};

export const isSupabaseConfigured = () => {
  const config = getSupabaseConfig();
  return Boolean(config.url && config.anonKey);
};

let cachedClient = null;
let cachedUrl = null;
let cachedKey = null;

export const getSupabaseClient = () => {
  const config = getSupabaseConfig();
  // Same-origin mode: when no explicit URL is set, use the current page origin
  // so supabase-js makes requests to our own Express server on Render.
  const url = config.url || (typeof window !== 'undefined' ? window.location.origin : '');
  if (!url || !config.anonKey) {
    return null;
  }

  if (cachedClient && cachedUrl === url && cachedKey === config.anonKey) {
    return cachedClient;
  }

  try {
    cachedClient = createClient(url, config.anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });
    cachedUrl = url;
    cachedKey = config.anonKey;
    return cachedClient;
  } catch (e) {
    console.error('Failed to initialize Supabase client:', e);
    return null;
  }
};
