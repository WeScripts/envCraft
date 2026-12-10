import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildExampleTemplate,
  diffWithExample,
  mergeEnvItems,
  parseEnvContent,
  serializeEnvItems,
  stripMarkdownCodeFence,
  validateEnvItems,
} from './envUtils.js';

describe('envUtils', () => {
  it('preserves standalone, inline, tabbed, and quoted-hash comments on round-trip', () => {
    const sample = [
      '# Section A',
      'PORT=3000  # HTTP port',
      'URL="https://example.com/#hash"  # quoted hash comment',
      'TABBED=abc\t# tabbed comment',
      '',
      '# Section B',
      'KEEP=1',
    ].join('\n');

    const parsed = parseEnvContent(sample);
    const roundTrip = serializeEnvItems(parsed);

    assert.match(roundTrip, /# Section A/);
    assert.match(roundTrip, /PORT=3000  # HTTP port/);
    assert.match(roundTrip, /URL="https:\/\/example\.com\/#hash"  # quoted hash comment/);
    assert.match(roundTrip, /TABBED=abc  # tabbed comment/);
    assert.match(roundTrip, /# Section B/);
  });

  it('merges incoming items while preserving existing comments and avoiding duplicate headers', () => {
    const existing = parseEnvContent('# Section A\nPORT=3000  # HTTP port\nKEEP=1');
    const incoming = parseEnvContent('# Section A\nPORT=4000\n# Section C\nNEW_VAR=yes  # new comment');

    const merged = serializeEnvItems(mergeEnvItems(existing, incoming));
    assert.equal(merged.match(/# Section A/g)?.length ?? 0, 1);
    assert.match(merged, /PORT=4000  # HTTP port/);
    assert.match(merged, /# Section C/);
    assert.match(merged, /NEW_VAR=yes  # new comment/);
  });

  it('detects duplicate keys, invalid keys, empty secrets, and unquoted whitespace', () => {
    const items = parseEnvContent('PORT=3000\nPORT=4000\n1BAD=foo\nAPI_SECRET=\nTITLE=hello world');
    const issues = validateEnvItems(items);
    const codes = new Set(issues.map((i) => i.code));

    assert.ok(codes.has('duplicate_key'));
    assert.ok(codes.has('invalid_key'));
    assert.ok(codes.has('empty_secret'));
    assert.ok(codes.has('unquoted_whitespace'));
  });

  it('diffs against .env.example and redacts secrets in generated templates', () => {
    const env = parseEnvContent('PORT=3000\nAPI_KEY=supersecret');
    const ex = parseEnvContent('PORT=3000\nHOST=localhost');
    const diff = diffWithExample(env, ex);

    assert.equal(diff.matchedCount, 1);
    assert.deepEqual(
      diff.missingInEnv.map((i) => i.key),
      ['HOST']
    );
    assert.deepEqual(
      diff.extraInEnv.map((i) => i.key),
      ['API_KEY']
    );

    const template = buildExampleTemplate(env);
    assert.match(template, /API_KEY="YOUR_API_KEY"/);
    assert.doesNotMatch(template, /supersecret/);
  });

  it('strips optional markdown code fences from AI output', () => {
    const fenced = '```dotenv\nPORT=3000\n```';
    assert.equal(stripMarkdownCodeFence(fenced), 'PORT=3000');
  });
});
