// Pure rules for turning Dot's checklist lines into job leads.

const TRACKING = /^(utm_|gh_src$|source$|src$|ref$|lever-)/i;

// "Company · Role | pay | date | url". Dot writes these by hand, so only the
// URL is required to be well formed.
export function parseLead(text) {
  const raw = String(text).match(/https?:\/\/\S+/)?.[0];
  if (!raw) return null;
  let url;
  try { url = new URL(raw); } catch { return null; }
  url.hash = '';
  for (const key of [...url.searchParams.keys()]) if (TRACKING.test(key)) url.searchParams.delete(key);
  // Dot links to the form. The posting itself is one level up.
  if (/(^|\.)ashbyhq\.com$/.test(url.hostname)) url.pathname = url.pathname.replace(/\/application\/?$/, '');
  const [head, ...rest] = text.replace(raw, '').split('|').map((part) => part.trim());
  const [company, ...role] = head.split(' · ');
  const pay = rest.find((part) => /[$€£]/.test(part)) ?? '';
  if (!company || !role.length) return null;
  return { url: url.href, company: company.trim(), title: role.join(' · ').trim(), pay };
}

// Only these reasons mean the same opening. The rest (a similar title, a
// sister company) are worth importing.
export function sameOpening(candidates) {
  return candidates.find((c) => ['url', 'req', 'same-title'].includes(c.reason)) ?? null;
}

export function livenessOf(output) {
  const word = String(output).match(/^\s*\S+\s+(active|expired|uncertain)\b/m)?.[1];
  return { active: 'open', expired: 'closed' }[word] ?? 'unconfirmed';
}

export function parseVerdict(text) {
  const m = [...String(text).matchAll(/^\W*VERDICT:\s*(\d(?:\.\d+)?)\s*\/\s*5\s*[—–:-]*\s*(.*)$/gm)].at(-1);
  if (!m) return null;
  return { score: Number(m[1]), reason: m[2].replace(/https?:\/\/\S+/g, '').replace(/[*`]/g, '').trim().slice(0, 160) };
}

const name = (l) => `${l.company}, ${l.title}`;

export function reportMessage({ graded = [], failed = [], unconfirmed = [], closed = [], duplicate = [], unreadable = [], note = '' }) {
  const parts = [];
  if (note) parts.push(note);
  for (const l of [...graded].sort((a, b) => b.score - a.score)) {
    parts.push(`${l.score.toFixed(1)}/5  ${name(l)}${l.pay ? `\n${l.pay}` : ''}\n${l.reason}${l.flagged ? '\nWarning: some wording in this posting may be aimed at AI tools.' : ''}\n${l.url}`);
  }
  if (closed.length) parts.push(`Closed: ${closed.map(name).join('; ')}`);
  if (duplicate.length) parts.push(`Already in your tracker: ${duplicate.map((l) => `${name(l)} (#${l.num}, ${l.status})`).join('; ')}`);
  if (unconfirmed.length) parts.push(`Could not confirm these are open, so they stay on the checklist:\n${unconfirmed.map((l) => `${name(l)}\n${l.url}`).join('\n')}`);
  if (unreadable.length) parts.push(`Could not read these checklist lines:\n${unreadable.map((t) => t.slice(0, 120)).join('\n')}`);
  if (failed.length) parts.push(`Not graded:\n${failed.map((l) => `${name(l)}: ${l.error}`).join('\n')}`);
  return parts.length ? `Dot's leads\n\n${parts.join('\n\n')}` : '';
}
