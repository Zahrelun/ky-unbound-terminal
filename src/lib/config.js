import Conf from 'conf';

const store = new Conf({
  projectName: 'notebooklm',
  cwd: `${process.env.HOME}/.config/notebooklm`,
});

export function getTokens() {
  return store.get('tokens') || null;
}

export function saveTokens(tokens) {
  store.set('tokens', tokens);
}

export function getOAuthConfig() {
  const client_id = process.env.NOTEBOOKLM_CLIENT_ID || store.get('oauth.client_id');
  const client_secret = process.env.NOTEBOOKLM_CLIENT_SECRET || store.get('oauth.client_secret');

  if (!client_id || !client_secret) {
    console.error(
      'Error: OAuth credentials not found.\n' +
      'Set the following environment variables:\n' +
      '  NOTEBOOKLM_CLIENT_ID=<your client id>\n' +
      '  NOTEBOOKLM_CLIENT_SECRET=<your client secret>'
    );
    process.exit(1);
  }

  return { client_id, client_secret };
}
