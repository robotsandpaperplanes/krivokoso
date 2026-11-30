import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);

export function accountBuildConfig(env = process.env) {
  const url = env.NOTA_SUPABASE_URL?.trim();
  const key = env.NOTA_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url && !key) return {};
  if (!url || !key) throw new Error('Set both NOTA_SUPABASE_URL and NOTA_SUPABASE_PUBLISHABLE_KEY, or leave both unset for guest mode.');

  const target = URL.parse ? URL.parse(url) : parseAccountURL(url);
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(target?.hostname);
  if (!target || (target.protocol !== 'https:' && !(local && target.protocol === 'http:'))
      || target.username || target.password || target.pathname !== '/' || target.search || target.hash) {
    throw new Error('NOTA_SUPABASE_URL must be an HTTPS project origin, or an HTTP loopback origin for development.');
  }
  if (!/^sb_publishable_[a-zA-Z0-9_-]+$/.test(key) && !isLegacyAnonKey(key)) {
    throw new Error('NOTA_SUPABASE_PUBLISHABLE_KEY must be a Supabase publishable key or legacy public anon key.');
  }
  return { url: target.origin, key };
}

function parseAccountURL(value) {
  try { return new URL(value); } catch { return null; }
}

function isLegacyAnonKey(key) {
  const parts = key.split('.');
  if (parts.length !== 3 || !parts.every(part => /^[a-zA-Z0-9_-]+$/.test(part))) return false;
  try { return JSON.parse(Buffer.from(parts[1], 'base64url')).role === 'anon'; } catch { return false; }
}

export function accountConfigModule(config) {
  return 'export default ' + JSON.stringify(config) + ';\n';
}

export function accountSDKPath() {
  return join(dirname(require.resolve('@supabase/supabase-js')), 'umd', 'supabase.js');
}
