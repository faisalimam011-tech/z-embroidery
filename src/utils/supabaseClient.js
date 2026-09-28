import { createClient } from '@supabase/supabase-js';

const SUPABASE_CONFIG_KEY = 'embroidery_supabase_config_v1';

// 🌟 Permanent Project Credentials (Always connected on any mobile, tablet, or laptop!)
export const DEFAULT_SUPABASE_URL = 'https://qvnmptonkybuncugtbjp.supabase.co';
export const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_wIjjXIx16t__CgA4t_Bbqw_gIl37xS-';

export const getSupabaseConfig = () => {
  // All devices on this build use one database. Legacy browser overrides are
  // retained in storage for recovery, but cannot route devices to different ledgers.
  // Fallback to Vite env variables if available
  const envUrl = import.meta.env?.VITE_SUPABASE_URL;
  const envKey = import.meta.env?.VITE_SUPABASE_ANON_KEY;
  if (envUrl && envKey) {
    return { url: envUrl, anonKey: envKey };
  }

  // 🛡️ Guaranteed Fallback: Never disconnects on any device!
  return { 
    url: DEFAULT_SUPABASE_URL, 
    anonKey: DEFAULT_SUPABASE_ANON_KEY 
  };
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
  if (!config.url || !config.anonKey) {
    return null;
  }

  if (cachedClient && cachedUrl === config.url && cachedKey === config.anonKey) {
    return cachedClient;
  }

  try {
    cachedClient = createClient(config.url, config.anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });
    cachedUrl = config.url;
    cachedKey = config.anonKey;
    return cachedClient;
  } catch (e) {
    console.error('Failed to initialize Supabase client:', e);
    return null;
  }
};
