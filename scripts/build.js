const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'dist');
const expectedSupabaseUrl = 'https://bkxkyozktajudqaspyxf.supabase.co';
const supabaseUrl = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY || '';

function isLegacyAnonKey(key) {
  const parts = key.split('.');
  if (parts.length !== 3) return false;

  try {
    return JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')).role === 'anon';
  } catch {
    return false;
  }
}

if (supabaseUrl !== expectedSupabaseUrl) {
  throw new Error('SUPABASE_URL must point to the approved Supabase project.');
}

if (!supabaseKey.startsWith('sb_publishable_') && !isLegacyAnonKey(supabaseKey)) {
  throw new Error('SUPABASE_PUBLISHABLE_KEY must be a publishable key or a legacy anon key.');
}

fs.rmSync(output, { recursive: true, force: true });

for (const entry of ['assets', 'css', 'index.html', 'js']) {
  fs.cpSync(path.join(root, entry), path.join(output, entry), { recursive: true });
}

const configPath = path.join(output, 'js', 'config.js');
const mapsConfig = fs.readFileSync(configPath, 'utf8');
const supabaseConfig = [
  `const SB_URL = ${JSON.stringify(supabaseUrl)};`,
  `const SB_KEY = ${JSON.stringify(supabaseKey)};`,
  mapsConfig
].join('\n');

fs.writeFileSync(configPath, supabaseConfig);
fs.copyFileSync(path.join(output, 'index.html'), path.join(output, '404.html'));
