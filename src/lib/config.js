import Conf from 'conf';
import fs from 'fs';
import path from 'path';

const CONFIG_DIR = path.join(process.env.HOME, '.config', 'notebooklm');
const OAUTH_CONFIG_PATH = path.join(CONFIG_DIR, 'oauth_config.json');

const store = new Conf({
  projectName: 'notebooklm',
  cwd: CONFIG_DIR,
});

export function getTokens() {
  return store.get('tokens') || null;
}

export function saveTokens(tokens) {
  store.set('tokens', tokens);
}

export function getOAuthConfig() {
  if (fs.existsSync(OAUTH_CONFIG_PATH)) {
    const raw = fs.readFileSync(OAUTH_CONFIG_PATH, 'utf8');
    const { client_id, client_secret, redirect_uri } = JSON.parse(raw);
    if (client_id && client_secret) {
      return { client_id, client_secret, redirect_uri };
    }
  }

  const client_id = process.env.NOTEBOOKLM_CLIENT_ID || store.get('oauth.client_id');
  const client_secret = process.env.NOTEBOOKLM_CLIENT_SECRET || store.get('oauth.client_secret');

  if (!client_id || !client_secret) {
    console.error(
      'Error: OAuth credentials not found.\n' +
      'Set NOTEBOOKLM_CLIENT_ID and NOTEBOOKLM_CLIENT_SECRET, or place credentials in:\n' +
      `  ${OAUTH_CONFIG_PATH}`
    );
    process.exit(1);
  }

  return { client_id, client_secret, redirect_uri: null };
}
