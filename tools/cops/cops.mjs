#!/usr/bin/env node
// Runs career-ops on valet from a PC or Mac. Nothing is kept locally except
// files fetched with `get`, which a browser needs in order to upload them.
import { spawn } from 'node:child_process';
import { createWriteStream, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const HOST = process.env.COPS_HOST || 'valet';
const USAGE = `Usage:
  cops run <script.mjs> [args...]   run a career-ops script on valet
  cops sh '<command>'               run a shell command in ~/career-ops
  cops cat <path>                   print a file
  cops get <path>                   copy a file here, print its local path
  cops put <path>                   write stdin to a file`;

export const quote = (s) => `'${String(s).replaceAll("'", `'\\''`)}'`;

export function checkPath(p) {
  if (!p || p.startsWith('/') || p.startsWith('~') || p.includes('\\') || p.split('/').includes('..')) {
    throw new Error(`Path must be relative to ~/career-ops: ${p}`);
  }
  return p;
}

// ssh hands its argument to malc's shell, which starts moltron's shell. Each
// layer unquotes once, so the inner script is quoted as a single word.
const wrap = (script) => `sudo -n -u moltron -H bash -lc ${quote(`cd ~/career-ops && ${script}`)}`;

export function remoteCommand([verb, ...args]) {
  switch (verb) {
    case 'run':
      if (!args.length) throw new Error(USAGE);
      return wrap(`node ${args.map(quote).join(' ')}`);
    case 'sh':
      if (args.length !== 1) throw new Error("cops sh takes one quoted command");
      return wrap(args[0]);
    case 'cat':
    case 'get':
      return wrap(`cat -- ${quote(checkPath(args[0]))}`);
    case 'put': {
      const p = checkPath(args[0]);
      // Hand-writing the tracker skips career-ops' locks and checks.
      if (path.posix.normalize(p) === 'data/applications.md') {
        throw new Error('Change the tracker with: cops run set-status.mjs or merge-tracker.mjs');
      }
      // Write beside the target, then rename, so a dropped connection cannot
      // leave half a file.
      const dir = quote(path.posix.dirname(p));
      return wrap(`mkdir -p ${dir} && t=$(mktemp ${dir}/.cops.XXXXXX) && cat > "$t" && chmod 644 "$t" && mv "$t" ${quote(p)}`);
    }
    default:
      throw new Error(USAGE);
  }
}

function ssh(command, stdio) {
  return new Promise((resolve, reject) => {
    const child = spawn('ssh', ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=10', HOST, command], { stdio });
    child.on('error', reject);
    child.on('close', (code) => resolve(code ?? 1));
    if (child.stdout) child.stdout.pipe(stdio.sink);
  });
}

async function main(argv) {
  const command = remoteCommand(argv);
  if (argv[0] !== 'get') {
    return ssh(command, [argv[0] === 'put' ? 'inherit' : 'ignore', 'inherit', 'inherit']);
  }
  const root = path.join(tmpdir(), 'cops');
  mkdirSync(root, { recursive: true });
  const dir = mkdtempSync(path.join(root, 'get-'));
  const local = path.join(dir, path.posix.basename(argv[1]));
  const sink = createWriteStream(local);
  const done = new Promise((r) => sink.on('close', r));
  const code = await ssh(command, Object.assign(['ignore', 'pipe', 'inherit'], { sink }));
  await done;
  if (code !== 0) rmSync(dir, { recursive: true, force: true });
  else console.log(local);
  return code;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then((c) => { process.exitCode = c; }, (e) => {
    console.error(e.message);
    process.exitCode = 2;
  });
}
