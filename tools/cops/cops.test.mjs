import test from 'node:test';
import assert from 'node:assert/strict';
import { checkPath, quote, remoteCommand } from './cops.mjs';

test('quote survives single quotes', () => {
  assert.equal(quote("it's"), `'it'\\''s'`);
});

test('paths outside the checkout are refused', () => {
  for (const p of ['', '/etc/passwd', '~/x', '../x', 'a/../../x', 'a\\b']) {
    assert.throws(() => checkPath(p), /relative/);
  }
  assert.equal(checkPath('reports/001-a.md'), 'reports/001-a.md');
});

test('every command runs as moltron inside the checkout', () => {
  for (const argv of [['run', 'doctor.mjs'], ['sh', 'ls'], ['cat', 'cv.md'], ['get', 'cv.md'], ['put', 'jds/a.md']]) {
    assert.match(remoteCommand(argv), /^sudo -n -u moltron -H bash -lc 'cd ~\/career-ops && /);
  }
});

test('put refuses the tracker, however it is spelled', () => {
  for (const p of ['data/applications.md', './data/applications.md', 'data//applications.md']) {
    assert.throws(() => remoteCommand(['put', p]), /set-status/);
  }
});

test('missing or unknown verbs show usage', () => {
  for (const argv of [[], ['run'], ['nope']]) assert.throws(() => remoteCommand(argv), /Usage/);
});
