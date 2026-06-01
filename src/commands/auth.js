import { getTokens } from '../lib/config.js';
import { createOAuth2Client, refreshAccessToken, verifyToken } from '../lib/oauth.js';

export async function authRefresh() {
  const tokens = getTokens();

  if (!tokens || !tokens.refresh_token) {
    console.error('Error: No refresh token found. Run the login flow first.');
    process.exit(1);
  }

  const oauth2Client = createOAuth2Client();
  oauth2Client.setCredentials(tokens);

  try {
    const newTokens = await refreshAccessToken(oauth2Client);
    const expiry = newTokens.expiry_date ? new Date(newTokens.expiry_date).toISOString() : 'unknown';
    const email = newTokens.email || 'unknown';
    console.log(`Access token refreshed successfully.`);
    console.log(`  Email:   ${email}`);
    console.log(`  Expires: ${expiry}`);
  } catch (err) {
    console.error(`Error refreshing token: ${err.message}`);
    process.exit(1);
  }
}

export async function authCheck(options) {
  const tokens = getTokens();

  if (!tokens || !tokens.access_token) {
    if (options.json) {
      console.log(JSON.stringify({ status: 'missing', email: null, expiry_date: null }));
    } else {
      console.log('Status: missing — no credentials found.');
    }
    process.exit(1);
  }

  const now = Date.now();
  const expired = tokens.expiry_date ? tokens.expiry_date < now : false;
  const status = expired ? 'expired' : 'ok';
  const email = tokens.email || null;
  const expiry_date = tokens.expiry_date || null;

  let verified = undefined;

  if (options.test) {
    const oauth2Client = createOAuth2Client();
    oauth2Client.setCredentials(tokens);

    try {
      await verifyToken(oauth2Client);
      verified = true;
    } catch {
      verified = false;
    }
  }

  if (options.json) {
    const out = { status, email, expiry_date };
    if (options.test) out.verified = verified;
    console.log(JSON.stringify(out));
  } else {
    console.log(`Status:  ${status}`);
    console.log(`Email:   ${email || 'unknown'}`);
    console.log(`Expires: ${expiry_date ? new Date(expiry_date).toISOString() : 'unknown'}`);
    if (options.test) {
      console.log(`Verified: ${verified ? 'yes' : 'no'}`);
    }
  }

  if (status !== 'ok') {
    process.exit(1);
  }
}
