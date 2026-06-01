import { google } from 'googleapis';
import http from 'http';
import { URL } from 'url';
import open from 'open';
import { getOAuthConfig, getTokens, saveTokens } from './config.js';

const DEFAULT_REDIRECT_URI = 'http://localhost:3456/oauth2callback';
const SCOPES = [
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
];

export function createOAuth2Client() {
  const { client_id, client_secret, redirect_uri } = getOAuthConfig();
  const resolvedRedirect = redirect_uri || DEFAULT_REDIRECT_URI;
  return new google.auth.OAuth2(client_id, client_secret, resolvedRedirect);
}

export async function refreshAccessToken(oauth2Client) {
  const response = await oauth2Client.refreshAccessToken();
  const tokens = response.credentials;

  const existing = getTokens() || {};
  const merged = { ...existing, ...tokens };
  saveTokens(merged);

  return merged;
}

export async function verifyToken(oauth2Client) {
  const tokenInfo = await oauth2Client.getAccessToken();
  const accessToken = tokenInfo.token;

  const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    throw new Error(`Userinfo request failed: ${res.status} ${res.statusText}`);
  }

  return res.json();
}

export async function startLoginFlow() {
  const { redirect_uri } = getOAuthConfig();
  const resolvedRedirect = redirect_uri || DEFAULT_REDIRECT_URI;
  const redirectUrl = new URL(resolvedRedirect);
  const port = parseInt(redirectUrl.port, 10) || 80;
  const callbackPath = redirectUrl.pathname || '/oauth2callback';

  const oauth2Client = createOAuth2Client();

  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent',
  });

  console.log('Opening browser for Google login...');
  await open(authUrl);

  const code = await waitForAuthCode(port, callbackPath);
  const { tokens } = await oauth2Client.getToken(code);

  oauth2Client.setCredentials(tokens);

  let email = null;
  try {
    const userInfo = await verifyToken(oauth2Client);
    email = userInfo.email;
  } catch {}

  const toSave = { ...tokens, email };
  saveTokens(toSave);

  console.log(`Logged in as ${email || 'unknown'}`);
  return toSave;
}

function waitForAuthCode(port, callbackPath) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const url = new URL(req.url, `http://localhost:${port}`);
      if (url.pathname !== callbackPath) {
        res.writeHead(404);
        res.end();
        return;
      }

      const code = url.searchParams.get('code');
      const error = url.searchParams.get('error');

      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end('<html><body><h2>Authentication complete. You may close this tab.</h2></body></html>');

      server.close();

      if (error) {
        reject(new Error(`OAuth error: ${error}`));
      } else if (code) {
        resolve(code);
      } else {
        reject(new Error('No code received from OAuth callback'));
      }
    });

    server.listen(port, '127.0.0.1', () => {
      console.log(`Waiting for OAuth callback on http://localhost:${port}${callbackPath} ...`);
    });

    server.on('error', reject);
  });
}
