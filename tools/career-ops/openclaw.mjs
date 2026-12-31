// Trello and Telegram, through the OpenClaw gateway that already holds both logins.
import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { promisify } from 'node:util';

const run = promisify(execFile);

export async function callTool(name, args) {
  const { stdout } = await run('openclaw', ['gateway', 'call', 'tools.invoke', '--json', '--timeout', '45000',
    '--params', JSON.stringify({ name, args })], { timeout: 60_000, maxBuffer: 16 * 1024 * 1024 });
  const reply = JSON.parse(stdout);
  const text = reply.output?.content?.find((part) => part.type === 'text')?.text ?? '';
  if (!reply.ok || reply.output?.isError) throw new Error(`${name} failed: ${text.slice(0, 200)}`);
  return JSON.parse(text);
}

// The owner's chat id comes from OpenClaw's own allowlist, so it never has to be stored here.
export async function telegram(message) {
  const { channels } = JSON.parse(readFileSync(`${homedir()}/.openclaw/openclaw.json`, 'utf8'));
  const owner = channels.telegram.accounts.default.allowFrom;
  if (owner.length !== 1) throw new Error('Expected exactly one allowed Telegram user');
  // Telegram's limit is 4096 characters. Break between entries.
  const chunks = [''];
  for (const part of message.split('\n\n')) {
    const next = chunks.at(-1) ? `${chunks.at(-1)}\n\n${part}` : part;
    if (next.length > 3800 && chunks.at(-1)) chunks.push(part.slice(0, 3800));
    else chunks[chunks.length - 1] = next.slice(0, 3800);
  }
  for (const chunk of chunks) {
    await run('openclaw', ['message', 'send', '--channel', 'telegram', '--account', 'default',
      '--target', String(owner[0]), '--message', chunk], { timeout: 60_000 });
  }
}
