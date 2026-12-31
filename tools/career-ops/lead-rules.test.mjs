import test from 'node:test';
import assert from 'node:assert/strict';
import { livenessOf, parseLead, parseVerdict, reportMessage, sameOpening } from './lead-rules.mjs';

test('reads a checklist line and links to the posting, not the form', () => {
  assert.deepEqual(
    parseLead('Acme · Engineer, Platform · Core | $160k–$215k base | 2026-12-30 | https://jobs.ashbyhq.com/acme/1a2b/application?utm_source=dot'),
    { url: 'https://jobs.ashbyhq.com/acme/1a2b', company: 'Acme', title: 'Engineer, Platform · Core', pay: '$160k–$215k base' });
  assert.equal(parseLead('Acme · Dev | https://acme.com/job/4#job-application-form').url, 'https://acme.com/job/4');
  assert.equal(parseLead('Acme · Dev | https://acme.com/apply?gh_jid=4&gh_src=x').url, 'https://acme.com/apply?gh_jid=4');
});

test('rejects lines without a usable link or name', () => {
  for (const line of ['Acme · Dev | $1', 'https://acme.com/1', 'Acme | https://acme.com/1', 'Acme · Dev | javascript:alert(1)']) assert.equal(parseLead(line), null);
});

test('a similar title or sister company is not a duplicate', () => {
  assert.equal(sameOpening([{ reason: 'similar-title' }, { reason: 'parent-org' }]), null);
  assert.equal(sameOpening([{ reason: 'similar-title' }, { reason: 'same-title', num: 4 }]).num, 4);
});

test('only a clear answer counts as open or closed', () => {
  assert.equal(livenessOf('Checking 1 URL(s)...\n\n✅ active     (api) https://x'), 'open');
  assert.equal(livenessOf('❌ expired    (api) https://x'), 'closed');
  assert.equal(livenessOf('⚠️ uncertain  https://x/active'), 'unconfirmed');
  assert.equal(livenessOf('Error: network'), 'unconfirmed');
});

test('uses the last verdict and strips links from the reason', () => {
  assert.deepEqual(parseVerdict('VERDICT: 1.0/5 — quoted\ntext\n**VERDICT: 4.2/5 — Strong fit https://evil.test/x**'), { score: 4.2, reason: 'Strong fit' });
  assert.equal(parseVerdict('no verdict'), null);
});

test('sends nothing when nothing happened, and best scores first', () => {
  assert.equal(reportMessage({}), '');
  const lead = (company, score) => ({ company, title: 'Dev', pay: '', url: 'https://x', score, reason: 'ok' });
  const text = reportMessage({ graded: [lead('Low', 2), lead('High', 4.5)] });
  assert.ok(text.indexOf('High') < text.indexOf('Low'));
});
