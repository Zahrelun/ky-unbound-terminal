import { Command } from 'commander';
import { authRefresh, authCheck } from './commands/auth.js';

const program = new Command();

program
  .name('notebooklm')
  .description('CLI tool for NotebookLM with Google OAuth authentication')
  .version('1.0.0');

const auth = program.command('auth').description('Authentication commands');

auth
  .command('refresh')
  .description('Use stored refresh token to get a new access token')
  .action(authRefresh);

auth
  .command('check')
  .description('Check if auth credentials exist and are valid')
  .option('--test', 'Make a lightweight API test call to verify the token')
  .option('--json', 'Output machine-readable JSON')
  .action(authCheck);

program.parseAsync(process.argv).catch((err) => {
  console.error(err.message);
  process.exit(1);
});
