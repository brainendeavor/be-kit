import { css, html, type TemplateResult } from 'lit';

export type JsonTokenType =
  | 'key'
  | 'string'
  | 'number'
  | 'boolean'
  | 'null'
  | 'punct'
  | 'text';

export interface JsonToken {
  type: JsonTokenType;
  value: string;
}

/**
 * Shared OKLCH WCAG 2.2 AA syntax highlighting styles for JSON tokens.
 * Consumer apps can override `--be-json-*` custom properties.
 */
export const beJsonSyntaxStyles = css`
  .tok-key {
    color: var(--be-json-key, var(--be-accent-text));
  }
  .tok-string {
    color: var(--be-json-string, var(--be-status-success));
  }
  .tok-number {
    color: var(--be-json-number, var(--be-status-info));
    font-variant-numeric: tabular-nums;
  }
  .tok-boolean {
    color: var(--be-json-boolean, var(--be-status-warn));
    font-weight: 600;
  }
  .tok-null {
    color: var(--be-json-null, var(--be-text-muted));
    font-style: italic;
  }
  .tok-punct {
    color: var(--be-json-punct, var(--be-text-secondary));
  }
`;

/**
 * Pretty-prints an unknown JS value or JSON string. Falls back to the raw
 * string if `input` is a string that is not valid JSON.
 */
export function formatJsonString(
  input: unknown,
  indent = 2,
): { text: string; parsed: unknown; valid: boolean } {
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) return { text: '', parsed: undefined, valid: false };
    try {
      const parsed: unknown = JSON.parse(trimmed);
      return { text: JSON.stringify(parsed, null, indent) ?? '', parsed, valid: true };
    } catch {
      return { text: input, parsed: undefined, valid: false };
    }
  }
  try {
    return {
      text: JSON.stringify(input, null, indent) ?? String(input),
      parsed: input,
      valid: true,
    };
  } catch {
    return { text: String(input), parsed: undefined, valid: false };
  }
}

const JSON_TOKEN_RE =
  /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false)\b|\b(null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|([{}\[\],:])/g;

/**
 * Tokenizes a JSON string into typed spans in linear time with zero dependencies.
 */
export function tokenizeJson(source: string): JsonToken[] {
  const tokens: JsonToken[] = [];
  let lastIndex = 0;

  for (const match of source.matchAll(JSON_TOKEN_RE)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      tokens.push({ type: 'text', value: source.slice(lastIndex, idx) });
    }

    const [full, str, colonPart, boolVal, nullVal, numVal, punct] = match;
    if (str !== undefined) {
      if (colonPart !== undefined) {
        tokens.push({ type: 'key', value: str });
        const wsLen = colonPart.length - 1;
        if (wsLen > 0) {
          tokens.push({ type: 'text', value: colonPart.slice(0, wsLen) });
        }
        tokens.push({ type: 'punct', value: ':' });
      } else {
        tokens.push({ type: 'string', value: str });
      }
    } else if (boolVal !== undefined) {
      tokens.push({ type: 'boolean', value: boolVal });
    } else if (nullVal !== undefined) {
      tokens.push({ type: 'null', value: nullVal });
    } else if (numVal !== undefined) {
      tokens.push({ type: 'number', value: numVal });
    } else if (punct !== undefined) {
      tokens.push({ type: 'punct', value: punct });
    } else {
      tokens.push({ type: 'text', value: full });
    }

    lastIndex = idx + full.length;
  }

  if (lastIndex < source.length) {
    tokens.push({ type: 'text', value: source.slice(lastIndex) });
  }

  return tokens;
}

/**
 * Renders syntax-highlighted JSON as a Lit `TemplateResult`.
 */
export function renderHighlightedJson(source: string): TemplateResult {
  const tokens = tokenizeJson(source);
  return html`${tokens.map((t) =>
    t.type === 'text' ? t.value : html`<span class="tok-${t.type}">${t.value}</span>`,
  )}`;
}
