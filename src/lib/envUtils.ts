import type { EnvItem, EnvProfile, ExampleDiff, ValidationIssue } from '../types/env';

export const ALLOWED_PROFILES: readonly EnvProfile[] = [
  '.env',
  '.env.local',
  '.env.development',
  '.env.production',
  '.env.test',
] as const;

export function isAllowedProfile(name: unknown): name is EnvProfile {
  return typeof name === 'string' && (ALLOWED_PROFILES as readonly string[]).includes(name);
}

export function isSecretKey(key: string): boolean {
  const k = key.toUpperCase();
  return (
    k.includes('KEY') ||
    k.includes('SECRET') ||
    k.includes('PASSWORD') ||
    k.includes('PASS') ||
    k.includes('TOKEN') ||
    k.includes('AUTH') ||
    k.includes('PRIVATE') ||
    k.includes('CREDENTIAL')
  );
}

/**
 * Strip optional markdown code fences (```env ... ```) from AI output.
 */
export function stripMarkdownCodeFence(text: string): string {
  const trimmed = text.trim();
  const match = trimmed.match(/^```(?:[a-zA-Z0-9_-]+)?\r?\n([\s\S]*?)\r?\n```$/);
  return match ? match[1] : text;
}

/**
 * Split a value+comment tail where the value may be single/double quoted.
 */
function splitValueAndInlineComment(valuePart: string): { value: string; comment: string } {
  const trimmedStart = valuePart.trimStart();
  if (!trimmedStart) {
    return { value: '', comment: '' };
  }

  const quote = trimmedStart[0];
  if (quote === '"' || quote === "'") {
    let escaped = false;
    for (let i = 1; i < trimmedStart.length; i++) {
      const ch = trimmedStart[i];
      if (escaped) {
        escaped = false;
        continue;
      }
      if (ch === '\\' && quote === '"') {
        escaped = true;
        continue;
      }
      if (ch === quote) {
        const quotedValue = trimmedStart.slice(0, i + 1);
        const rest = trimmedStart.slice(i + 1).trim();
        const comment = rest.startsWith('#') ? rest : '';
        return { value: quotedValue, comment };
      }
    }
    return { value: trimmedStart.trim(), comment: '' };
  }

  const hashIdx = valuePart.search(/\s+#/);
  if (hashIdx !== -1) {
    return {
      value: valuePart.slice(0, hashIdx).trim(),
      comment: valuePart.slice(hashIdx).trim(),
    };
  }

  return { value: valuePart.trim(), comment: '' };
}

/**
 * Parse raw .env text into structured EnvItem records.
 */
export function parseEnvContent(content: string, idPrefix = 'line'): EnvItem[] {
  const lines = content.split(/\r?\n/);
  return lines.map((line, idx) => {
    const trimmed = line.trim();
    const id = `${idPrefix}_${idx}_${Math.random().toString(36).substring(2, 7)}`;

    if (!trimmed) {
      return { id, key: '', value: '', comment: '', isCommentLine: false, isEmptyLine: true, rawLine: line };
    }

    if (trimmed.startsWith('#')) {
      return { id, key: '', value: '', comment: line, isCommentLine: true, isEmptyLine: false, rawLine: line };
    }

    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) {
      return { id, key: trimmed, value: '', comment: '', isCommentLine: false, isEmptyLine: false, rawLine: line };
    }

    const key = line.substring(0, eqIdx).trim();
    const valuePart = line.substring(eqIdx + 1);
    const { value, comment } = splitValueAndInlineComment(valuePart);

    return { id, key, value, comment, isCommentLine: false, isEmptyLine: false, rawLine: line };
  });
}

/**
 * Serialize structured EnvItem records back into .env text.
 */
export function serializeEnvItems(items: EnvItem[]): string {
  return items
    .map((item) => {
      if (item.isEmptyLine) return '';
      if (item.isCommentLine) {
        const text = (item.comment || item.rawLine || '').trim();
        if (!text) return '#';
        return text.startsWith('#') ? text : `# ${text}`;
      }
      if (!item.key) return '';
      let line = `${item.key}=${item.value}`;
      if (item.comment) {
        const cmt = item.comment.trim().startsWith('#') ? item.comment.trim() : `# ${item.comment.trim()}`;
        line = `${line}  ${cmt}`;
      }
      return line;
    })
    .join('\n');
}

const VALID_ENV_KEY_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;

/**
 * Validate EnvItem list for duplicate keys, invalid names, empty secrets, and unquoted spaces.
 */
export function validateEnvItems(items: EnvItem[]): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const seenKeys = new Map<string, number>();

  for (const item of items) {
    if (item.isEmptyLine || item.isCommentLine) continue;
    const key = item.key.trim();

    if (!key || !VALID_ENV_KEY_RE.test(key)) {
      issues.push({
        itemId: item.id,
        key: item.key,
        severity: 'error',
        code: 'invalid_key',
        message: key
          ? `Invalid key "${key}" (use letters, digits, and underscores; cannot start with a digit).`
          : 'Variable key cannot be empty.',
      });
    } else {
      const count = (seenKeys.get(key) ?? 0) + 1;
      seenKeys.set(key, count);
      if (count > 1) {
        issues.push({
          itemId: item.id,
          key,
          severity: 'error',
          code: 'duplicate_key',
          message: `Duplicate key "${key}" overrides an earlier definition.`,
        });
      }
    }

    const val = item.value;
    if (key && isSecretKey(key) && (!val || val === '""' || val === "''")) {
      issues.push({
        itemId: item.id,
        key,
        severity: 'warning',
        code: 'empty_secret',
        message: `Secret variable "${key}" has an empty value.`,
      });
    }

    const isQuoted =
      (val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"));
    if (val && !isQuoted && /\s/.test(val)) {
      issues.push({
        itemId: item.id,
        key,
        severity: 'warning',
        code: 'unquoted_whitespace',
        message: `Value for "${key}" contains whitespace and should be quoted.`,
      });
    }
  }

  return issues;
}

/**
 * Compare active .env items against .env.example items.
 */
export function diffWithExample(envItems: EnvItem[], exampleItems: EnvItem[]): ExampleDiff {
  const envKeys = new Set(
    envItems.filter((i) => !i.isEmptyLine && !i.isCommentLine && i.key.trim()).map((i) => i.key.trim())
  );
  const exampleKeys = new Set(
    exampleItems.filter((i) => !i.isEmptyLine && !i.isCommentLine && i.key.trim()).map((i) => i.key.trim())
  );

  const missingInEnv = exampleItems.filter(
    (i) => !i.isEmptyLine && !i.isCommentLine && i.key.trim() && !envKeys.has(i.key.trim())
  );
  const extraInEnv = envItems.filter(
    (i) => !i.isEmptyLine && !i.isCommentLine && i.key.trim() && !exampleKeys.has(i.key.trim())
  );
  let matchedCount = 0;
  for (const k of exampleKeys) {
    if (envKeys.has(k)) matchedCount++;
  }

  return { missingInEnv, extraInEnv, matchedCount };
}

/**
 * Generate a sanitized .env.example template from current env items (redacting secret values).
 */
export function buildExampleTemplate(items: EnvItem[]): string {
  return items
    .map((item) => {
      if (item.isEmptyLine) return '';
      if (item.isCommentLine) {
        const text = (item.comment || item.rawLine || '').trim();
        return text.startsWith('#') ? text : `# ${text}`;
      }
      if (!item.key) return '';
      const safeValue = isSecretKey(item.key) ? `"YOUR_${item.key}"` : item.value;
      const cmt = item.comment
        ? `  ${item.comment.trim().startsWith('#') ? item.comment.trim() : `# ${item.comment.trim()}`}`
        : '';
      return `${item.key}=${safeValue}${cmt}`;
    })
    .join('\n');
}

/**
 * Merge incoming EnvItem records into existing ones:
 * - Matching keys update their value (and comment if provided).
 * - New keys (and comments) are appended.
 */
export function mergeEnvItems(existing: EnvItem[], incoming: EnvItem[]): EnvItem[] {
  const incomingByKey = new Map<string, EnvItem>();
  for (const item of incoming) {
    if (!item.isEmptyLine && !item.isCommentLine && item.key.trim()) {
      incomingByKey.set(item.key.trim(), item);
    }
  }

  const seenKeys = new Set<string>();
  const existingComments = new Set(
    existing
      .filter((i) => i.isCommentLine)
      .map((i) => (i.comment || i.rawLine).trim())
      .filter(Boolean)
  );

  const updated = existing.map((item) => {
    if (item.isEmptyLine || item.isCommentLine || !item.key.trim()) {
      return item;
    }
    const key = item.key.trim();
    seenKeys.add(key);
    const match = incomingByKey.get(key);
    if (!match) return item;
    return {
      ...item,
      value: match.value,
      comment: match.comment || item.comment,
    };
  });

  const additions = incoming.filter((item) => {
    if (item.isEmptyLine) return false;
    if (item.isCommentLine) {
      const cmt = (item.comment || item.rawLine).trim();
      return Boolean(cmt) && !existingComments.has(cmt);
    }
    const key = item.key.trim();
    return Boolean(key) && !seenKeys.has(key);
  });

  return [...updated, ...additions];
}
