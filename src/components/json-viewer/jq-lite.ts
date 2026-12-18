/**
 * Zero-dependency, non-eval `jq`-lite query parser and evaluator for browser
 * observability consoles. Supports ~90% of day-to-day `jq` inspection queries:
 *
 * - Identity & field access: `.`, `.foo.bar`, `.["a-b"]`, optional `.foo?`
 * - Array index, slice & iterator: `.[0]`, `.[-1]`, `.[1:4]`, `.[]`, `.items[]`
 * - Pipes & commas: `.items[] | .name`, `.a, .b`
 * - Predicates & filtering: `select(.status == "error" and .ms > 50)`
 * - Comparisons & boolean logic: `==`, `!=`, `<`, `<=`, `>`, `>=`, `and`, `or`, `not`
 * - Builtins: `keys`, `keys_unsorted`, `values`, `length`, `type`, `has("k")`,
 *   `contains(...)`, `startswith(...)`, `endswith(...)`, `test("re")`, `map(...)`,
 *   `sort`, `sort_by(...)`, `unique`, `unique_by(...)`, `reverse`, `flatten`,
 *   `first`, `last`, `min`, `max`, `add`, `empty`, `to_entries`, `from_entries`,
 *   `ascii_downcase`, `ascii_upcase`
 * - Object & array construction: `[ .items[] | .id ]`, `{ id: .id, ms: .latency }`
 */

export type JqLiteResult =
  | { ok: true; results: unknown[] }
  | { ok: false; error: string };

type TokType =
  | 'dot'
  | 'pipe'
  | 'comma'
  | 'colon'
  | 'question'
  | 'lbrack'
  | 'rbrack'
  | 'lbrace'
  | 'rbrace'
  | 'lparen'
  | 'rparen'
  | 'op'
  | 'string'
  | 'number'
  | 'ident'
  | 'eof';

interface Tok {
  type: TokType;
  value: string;
  pos: number;
}

type Expr =
  | { kind: 'identity' }
  | { kind: 'literal'; value: unknown }
  | { kind: 'pipe'; left: Expr; right: Expr }
  | { kind: 'comma'; left: Expr; right: Expr }
  | { kind: 'binary'; op: string; left: Expr; right: Expr }
  | { kind: 'field'; target: Expr; name: string; optional: boolean }
  | { kind: 'index'; target: Expr; index: Expr; optional: boolean }
  | { kind: 'slice'; target: Expr; start: Expr | null; end: Expr | null; optional: boolean }
  | { kind: 'iter'; target: Expr; optional: boolean }
  | { kind: 'array'; body: Expr | null }
  | { kind: 'object'; entries: Array<{ key: string | Expr; value: Expr }> }
  | { kind: 'call'; name: string; args: Expr[] };

function tokenize(input: string): Tok[] {
  const tokens: Tok[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i]!;
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    const pos = i;
    if (ch === '.') {
      tokens.push({ type: 'dot', value: '.', pos });
      i += 1;
    } else if (ch === '|') {
      tokens.push({ type: 'pipe', value: '|', pos });
      i += 1;
    } else if (ch === ',') {
      tokens.push({ type: 'comma', value: ',', pos });
      i += 1;
    } else if (ch === ':') {
      tokens.push({ type: 'colon', value: ':', pos });
      i += 1;
    } else if (ch === '?') {
      tokens.push({ type: 'question', value: '?', pos });
      i += 1;
    } else if (ch === '[') {
      tokens.push({ type: 'lbrack', value: '[', pos });
      i += 1;
    } else if (ch === ']') {
      tokens.push({ type: 'rbrack', value: ']', pos });
      i += 1;
    } else if (ch === '{') {
      tokens.push({ type: 'lbrace', value: '{', pos });
      i += 1;
    } else if (ch === '}') {
      tokens.push({ type: 'rbrace', value: '}', pos });
      i += 1;
    } else if (ch === '(') {
      tokens.push({ type: 'lparen', value: '(', pos });
      i += 1;
    } else if (ch === ')') {
      tokens.push({ type: 'rparen', value: ')', pos });
      i += 1;
    } else if (ch === '=' && input[i + 1] === '=') {
      tokens.push({ type: 'op', value: '==', pos });
      i += 2;
    } else if (ch === '!' && input[i + 1] === '=') {
      tokens.push({ type: 'op', value: '!=', pos });
      i += 2;
    } else if ((ch === '<' || ch === '>') && input[i + 1] === '=') {
      tokens.push({ type: 'op', value: ch + '=', pos });
      i += 2;
    } else if (ch === '<' || ch === '>' || ch === '+' || ch === '-' || ch === '*' || ch === '/') {
      // Check for negative number literal when `-` is followed by digit and preceded by start/operator/open bracket
      const prev = tokens[tokens.length - 1];
      const canBeNegNum =
        ch === '-' &&
        /\d/.test(input[i + 1] ?? '') &&
        (!prev ||
          ['pipe', 'comma', 'colon', 'lbrack', 'lparen', 'op'].includes(prev.type));
      if (canBeNegNum) {
        let j = i + 1;
        while (j < input.length && /[\d.eE+-]/.test(input[j]!)) j += 1;
        tokens.push({ type: 'number', value: input.slice(i, j), pos });
        i = j;
      } else {
        tokens.push({ type: 'op', value: ch, pos });
        i += 1;
      }
    } else if (ch === '"' || ch === "'") {
      const quote = ch;
      let j = i + 1;
      let str = '';
      let closed = false;
      while (j < input.length) {
        const c = input[j]!;
        if (c === '\\' && j + 1 < input.length) {
          const next = input[j + 1]!;
          if (next === 'n') str += '\n';
          else if (next === 't') str += '\t';
          else if (next === 'r') str += '\r';
          else str += next;
          j += 2;
        } else if (c === quote) {
          closed = true;
          j += 1;
          break;
        } else {
          str += c;
          j += 1;
        }
      }
      if (!closed) throw new Error(`Unterminated string at position ${pos}`);
      tokens.push({ type: 'string', value: str, pos });
      i = j;
    } else if (/\d/.test(ch)) {
      let j = i;
      while (j < input.length && /[\d.]/.test(input[j]!)) j += 1;
      if (input[j] === 'e' || input[j] === 'E') {
        j += 1;
        if (input[j] === '+' || input[j] === '-') j += 1;
        while (j < input.length && /\d/.test(input[j]!)) j += 1;
      }
      tokens.push({ type: 'number', value: input.slice(i, j), pos });
      i = j;
    } else if (/[A-Za-z_$]/.test(ch)) {
      let j = i;
      while (j < input.length && /[A-Za-z0-9_$-]/.test(input[j]!)) {
        // Stop before `-` if followed by space or digit/dot (binary minus)
        if (input[j] === '-') break;
        j += 1;
      }
      tokens.push({ type: 'ident', value: input.slice(i, j), pos });
      i = j;
    } else {
      throw new Error(`Unexpected character "${ch}" at position ${pos}`);
    }
  }

  tokens.push({ type: 'eof', value: '', pos: input.length });
  return tokens;
}

class Parser {
  private readonly tokens: Tok[];
  private idx = 0;

  constructor(tokens: Tok[]) {
    this.tokens = tokens;
  }

  private peek(offset = 0): Tok {
    return this.tokens[this.idx + offset] ?? this.tokens[this.tokens.length - 1]!;
  }

  private next(): Tok {
    const tok = this.peek();
    if (this.idx < this.tokens.length - 1) this.idx += 1;
    return tok;
  }

  private expect(type: TokType, msg?: string): Tok {
    const tok = this.peek();
    if (tok.type !== type) {
      throw new Error(msg ?? `Expected ${type}, got "${tok.value || tok.type}" at pos ${tok.pos}`);
    }
    return this.next();
  }

  parse(): Expr {
    const expr = this.parsePipe();
    if (this.peek().type !== 'eof') {
      const t = this.peek();
      throw new Error(`Unexpected token "${t.value || t.type}" at position ${t.pos}`);
    }
    return expr;
  }

  private parsePipe(): Expr {
    let left = this.parseComma();
    while (this.peek().type === 'pipe') {
      this.next();
      const right = this.parseComma();
      left = { kind: 'pipe', left, right };
    }
    return left;
  }

  private parseComma(): Expr {
    let left = this.parseOr();
    while (this.peek().type === 'comma') {
      this.next();
      const right = this.parseOr();
      left = { kind: 'comma', left, right };
    }
    return left;
  }

  private parseOr(): Expr {
    let left = this.parseAnd();
    while (this.peek().type === 'ident' && this.peek().value === 'or') {
      this.next();
      const right = this.parseAnd();
      left = { kind: 'binary', op: 'or', left, right };
    }
    return left;
  }

  private parseAnd(): Expr {
    let left = this.parseComparison();
    while (this.peek().type === 'ident' && this.peek().value === 'and') {
      this.next();
      const right = this.parseComparison();
      left = { kind: 'binary', op: 'and', left, right };
    }
    return left;
  }

  private parseComparison(): Expr {
    let left = this.parseAdditive();
    while (
      this.peek().type === 'op' &&
      ['==', '!=', '<', '<=', '>', '>='].includes(this.peek().value)
    ) {
      const op = this.next().value;
      const right = this.parseAdditive();
      left = { kind: 'binary', op, left, right };
    }
    return left;
  }

  private parseAdditive(): Expr {
    let left = this.parseMultiplicative();
    while (this.peek().type === 'op' && (this.peek().value === '+' || this.peek().value === '-')) {
      const op = this.next().value;
      const right = this.parseMultiplicative();
      left = { kind: 'binary', op, left, right };
    }
    return left;
  }

  private parseMultiplicative(): Expr {
    let left = this.parsePostfix();
    while (this.peek().type === 'op' && (this.peek().value === '*' || this.peek().value === '/')) {
      const op = this.next().value;
      const right = this.parsePostfix();
      left = { kind: 'binary', op, left, right };
    }
    return left;
  }

  private parsePostfix(): Expr {
    let expr = this.parsePrimary();
    while (true) {
      if (this.peek().type === 'dot') {
        this.next();
        const nameTok = this.peek();
        if (nameTok.type === 'ident' || nameTok.type === 'string') {
          this.next();
          const optional = this.consumeOptional();
          expr = { kind: 'field', target: expr, name: nameTok.value, optional };
        } else {
          throw new Error(`Expected field name after "." at position ${nameTok.pos}`);
        }
      } else if (this.peek().type === 'lbrack') {
        this.next();
        if (this.peek().type === 'rbrack') {
          this.next();
          const optional = this.consumeOptional();
          expr = { kind: 'iter', target: expr, optional };
        } else if (this.peek().type === 'colon') {
          this.next();
          const end = this.peek().type === 'rbrack' ? null : this.parsePipe();
          this.expect('rbrack', 'Expected "]" after slice');
          const optional = this.consumeOptional();
          expr = { kind: 'slice', target: expr, start: null, end, optional };
        } else {
          const first = this.parsePipe();
          if (this.peek().type === 'colon') {
            this.next();
            const end = this.peek().type === 'rbrack' ? null : this.parsePipe();
            this.expect('rbrack', 'Expected "]" after slice');
            const optional = this.consumeOptional();
            expr = { kind: 'slice', target: expr, start: first, end, optional };
          } else {
            this.expect('rbrack', 'Expected "]" after index');
            const optional = this.consumeOptional();
            expr = { kind: 'index', target: expr, index: first, optional };
          }
        }
      } else {
        break;
      }
    }
    return expr;
  }

  private consumeOptional(): boolean {
    if (this.peek().type === 'question') {
      this.next();
      return true;
    }
    return false;
  }

  private parsePrimary(): Expr {
    const tok = this.peek();

    if (tok.type === 'dot') {
      this.next();
      const next = this.peek();
      if (next.type === 'ident' || next.type === 'string') {
        this.next();
        const optional = this.consumeOptional();
        return { kind: 'field', target: { kind: 'identity' }, name: next.value, optional };
      }
      return { kind: 'identity' };
    }

    if (tok.type === 'number') {
      this.next();
      return { kind: 'literal', value: Number(tok.value) };
    }

    if (tok.type === 'string') {
      this.next();
      return { kind: 'literal', value: tok.value };
    }

    if (tok.type === 'lparen') {
      this.next();
      const inner = this.parsePipe();
      this.expect('rparen', 'Expected ")"');
      return inner;
    }

    if (tok.type === 'lbrack') {
      this.next();
      if (this.peek().type === 'rbrack') {
        this.next();
        return { kind: 'array', body: null };
      }
      const body = this.parsePipe();
      this.expect('rbrack', 'Expected "]"');
      return { kind: 'array', body };
    }

    if (tok.type === 'lbrace') {
      this.next();
      const entries: Array<{ key: string | Expr; value: Expr }> = [];
      while (this.peek().type !== 'rbrace' && this.peek().type !== 'eof') {
        let key: string | Expr;
        if (this.peek().type === 'lparen') {
          this.next();
          key = this.parsePipe();
          this.expect('rparen', 'Expected ")" around computed object key');
        } else if (this.peek().type === 'ident' || this.peek().type === 'string') {
          key = this.next().value;
        } else {
          throw new Error(`Expected object key at position ${this.peek().pos}`);
        }

        let value: Expr;
        if (this.peek().type === 'colon') {
          this.next();
          value = this.parseOr();
        } else if (typeof key === 'string') {
          value = { kind: 'field', target: { kind: 'identity' }, name: key, optional: false };
        } else {
          throw new Error(`Expected ":" after computed key at position ${this.peek().pos}`);
        }

        entries.push({ key, value });
        if (this.peek().type === 'comma') {
          this.next();
        } else {
          break;
        }
      }
      this.expect('rbrace', 'Expected "}"');
      return { kind: 'object', entries };
    }

    if (tok.type === 'ident') {
      this.next();
      if (tok.value === 'true') return { kind: 'literal', value: true };
      if (tok.value === 'false') return { kind: 'literal', value: false };
      if (tok.value === 'null') return { kind: 'literal', value: null };

      const args: Expr[] = [];
      if (this.peek().type === 'lparen') {
        this.next();
        if (this.peek().type !== 'rparen') {
          args.push(this.parsePipe());
          while (this.peek().type === 'comma') {
            this.next();
            args.push(this.parsePipe());
          }
        }
        this.expect('rparen', `Expected ")" after ${tok.value}(...)`);
      }
      return { kind: 'call', name: tok.value, args };
    }

    throw new Error(`Unexpected token "${tok.value || tok.type}" at position ${tok.pos}`);
  }
}

function isTruthy(v: unknown): boolean {
  return v !== false && v !== null && v !== undefined;
}

function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, idx) => deepEqual(v, b[idx]));
  }
  if (typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
    const ka = Object.keys(a as Record<string, unknown>);
    const kb = Object.keys(b as Record<string, unknown>);
    if (ka.length !== kb.length) return false;
    return ka.every(
      (k) =>
        Object.prototype.hasOwnProperty.call(b, k) &&
        deepEqual((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]),
    );
  }
  return false;
}

function deepContains(haystack: unknown, needle: unknown): boolean {
  if (typeof haystack === 'string' && typeof needle === 'string') {
    return haystack.includes(needle);
  }
  if (Array.isArray(haystack) && Array.isArray(needle)) {
    return needle.every((n) => haystack.some((h) => deepContains(h, n)));
  }
  if (
    haystack !== null &&
    needle !== null &&
    typeof haystack === 'object' &&
    typeof needle === 'object' &&
    !Array.isArray(haystack) &&
    !Array.isArray(needle)
  ) {
    return Object.entries(needle as Record<string, unknown>).every(
      ([k, v]) =>
        Object.prototype.hasOwnProperty.call(haystack, k) &&
        deepContains((haystack as Record<string, unknown>)[k], v),
    );
  }
  return deepEqual(haystack, needle);
}

function compareValues(a: unknown, b: unknown): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (typeof a === 'string' && typeof b === 'string') return a.localeCompare(b);
  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b);
  return String(a ?? '').localeCompare(String(b ?? ''));
}

function jqType(v: unknown): string {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  return typeof v;
}

function evalExpr(expr: Expr, input: unknown): unknown[] {
  switch (expr.kind) {
    case 'identity':
      return [input];
    case 'literal':
      return [expr.value];
    case 'pipe': {
      const leftVals = evalExpr(expr.left, input);
      const out: unknown[] = [];
      for (const v of leftVals) {
        out.push(...evalExpr(expr.right, v));
      }
      return out;
    }
    case 'comma':
      return [...evalExpr(expr.left, input), ...evalExpr(expr.right, input)];
    case 'field': {
      const targets = evalExpr(expr.target, input);
      const out: unknown[] = [];
      for (const t of targets) {
        if (t === null || t === undefined) {
          out.push(null);
        } else if (typeof t === 'object' && !Array.isArray(t)) {
          const val = (t as Record<string, unknown>)[expr.name];
          out.push(val === undefined ? null : val);
        } else if (!expr.optional) {
          throw new Error(`Cannot index ${jqType(t)} with string "${expr.name}"`);
        }
      }
      return out;
    }
    case 'iter': {
      const targets = evalExpr(expr.target, input);
      const out: unknown[] = [];
      for (const t of targets) {
        if (Array.isArray(t)) {
          out.push(...t);
        } else if (t !== null && typeof t === 'object') {
          out.push(...Object.values(t as Record<string, unknown>));
        } else if (!expr.optional) {
          throw new Error(`Cannot iterate over ${jqType(t)}`);
        }
      }
      return out;
    }
    case 'index': {
      const targets = evalExpr(expr.target, input);
      const keys = evalExpr(expr.index, input);
      const out: unknown[] = [];
      for (const t of targets) {
        for (const k of keys) {
          if (t === null || t === undefined) {
            out.push(null);
          } else if (Array.isArray(t) && typeof k === 'number') {
            const idx = k < 0 ? t.length + k : k;
            out.push(idx >= 0 && idx < t.length ? t[idx] : null);
          } else if (typeof t === 'object' && !Array.isArray(t) && typeof k === 'string') {
            const val = (t as Record<string, unknown>)[k];
            out.push(val === undefined ? null : val);
          } else if (!expr.optional) {
            throw new Error(`Cannot index ${jqType(t)} with ${jqType(k)}`);
          }
        }
      }
      return out;
    }
    case 'slice': {
      const targets = evalExpr(expr.target, input);
      const startVal = expr.start ? evalExpr(expr.start, input)[0] : undefined;
      const endVal = expr.end ? evalExpr(expr.end, input)[0] : undefined;
      const out: unknown[] = [];
      for (const t of targets) {
        if (Array.isArray(t) || typeof t === 'string') {
          const s = typeof startVal === 'number' ? startVal : undefined;
          const e = typeof endVal === 'number' ? endVal : undefined;
          out.push(t.slice(s, e));
        } else if (t === null) {
          out.push(null);
        } else if (!expr.optional) {
          throw new Error(`Cannot slice ${jqType(t)}`);
        }
      }
      return out;
    }
    case 'array':
      return [expr.body ? evalExpr(expr.body, input) : []];
    case 'object': {
      const obj: Record<string, unknown> = {};
      for (const entry of expr.entries) {
        const keyStr =
          typeof entry.key === 'string'
            ? entry.key
            : String(evalExpr(entry.key, input)[0] ?? '');
        const vals = evalExpr(entry.value, input);
        obj[keyStr] = vals.length > 0 ? vals[0] : null;
      }
      return [obj];
    }
    case 'binary': {
      const leftVals = evalExpr(expr.left, input);
      const rightVals = evalExpr(expr.right, input);
      const out: unknown[] = [];
      for (const l of leftVals) {
        for (const r of rightVals) {
          switch (expr.op) {
            case '==':
              out.push(deepEqual(l, r));
              break;
            case '!=':
              out.push(!deepEqual(l, r));
              break;
            case '<':
              out.push(compareValues(l, r) < 0);
              break;
            case '<=':
              out.push(compareValues(l, r) <= 0);
              break;
            case '>':
              out.push(compareValues(l, r) > 0);
              break;
            case '>=':
              out.push(compareValues(l, r) >= 0);
              break;
            case 'and':
              out.push(isTruthy(l) && isTruthy(r));
              break;
            case 'or':
              out.push(isTruthy(l) || isTruthy(r));
              break;
            case '+':
              if (typeof l === 'number' && typeof r === 'number') out.push(l + r);
              else if (typeof l === 'string' && typeof r === 'string') out.push(l + r);
              else if (Array.isArray(l) && Array.isArray(r)) out.push([...l, ...r]);
              else if (
                l &&
                r &&
                typeof l === 'object' &&
                typeof r === 'object' &&
                !Array.isArray(l) &&
                !Array.isArray(r)
              ) {
                out.push({ ...(l as Record<string, unknown>), ...(r as Record<string, unknown>) });
              } else {
                out.push(l === null ? r : r === null ? l : null);
              }
              break;
            case '-':
              if (typeof l === 'number' && typeof r === 'number') out.push(l - r);
              else throw new Error(`Cannot subtract ${jqType(r)} from ${jqType(l)}`);
              break;
            case '*':
              if (typeof l === 'number' && typeof r === 'number') out.push(l * r);
              else throw new Error(`Cannot multiply ${jqType(l)} and ${jqType(r)}`);
              break;
            case '/':
              if (typeof l === 'number' && typeof r === 'number') {
                if (r === 0) throw new Error('Division by zero');
                out.push(l / r);
              } else {
                throw new Error(`Cannot divide ${jqType(l)} by ${jqType(r)}`);
              }
              break;
            default:
              throw new Error(`Unknown operator "${expr.op}"`);
          }
        }
      }
      return out;
    }
    case 'call':
      return evalBuiltin(expr.name, expr.args, input);
  }
}

function evalBuiltin(name: string, args: Expr[], input: unknown): unknown[] {
  switch (name) {
    case 'empty':
      return [];
    case 'not':
      return [!isTruthy(input)];
    case 'select': {
      if (!args[0]) throw new Error('select() requires a condition expression');
      const conds = evalExpr(args[0], input);
      return conds.some(isTruthy) ? [input] : [];
    }
    case 'map': {
      if (!args[0]) throw new Error('map() requires an expression');
      if (!Array.isArray(input) && !(input !== null && typeof input === 'object')) {
        throw new Error(`map() cannot iterate over ${jqType(input)}`);
      }
      const items = Array.isArray(input)
        ? input
        : Object.values(input as Record<string, unknown>);
      const mapped: unknown[] = [];
      for (const item of items) {
        mapped.push(...evalExpr(args[0], item));
      }
      return [mapped];
    }
    case 'keys':
    case 'keys_unsorted': {
      if (Array.isArray(input)) return [input.map((_, i) => i)];
      if (input !== null && typeof input === 'object') {
        const ks = Object.keys(input as Record<string, unknown>);
        return [name === 'keys' ? ks.sort() : ks];
      }
      throw new Error(`${name} requires an object or array`);
    }
    case 'values': {
      if (Array.isArray(input)) return [input];
      if (input !== null && typeof input === 'object') {
        return [Object.values(input as Record<string, unknown>)];
      }
      return input === null || input === undefined ? [] : [input];
    }
    case 'length': {
      if (input === null || input === undefined) return [0];
      if (typeof input === 'string' || Array.isArray(input)) return [input.length];
      if (typeof input === 'object') return [Object.keys(input as Record<string, unknown>).length];
      if (typeof input === 'number') return [Math.abs(input)];
      throw new Error(`length not supported for ${jqType(input)}`);
    }
    case 'type':
      return [jqType(input)];
    case 'has': {
      if (!args[0]) throw new Error('has() requires a key argument');
      const key = evalExpr(args[0], input)[0];
      if (Array.isArray(input) && typeof key === 'number') {
        return [key >= 0 && key < input.length];
      }
      if (input !== null && typeof input === 'object' && typeof key === 'string') {
        return [Object.prototype.hasOwnProperty.call(input, key)];
      }
      return [false];
    }
    case 'contains': {
      if (!args[0]) throw new Error('contains() requires an argument');
      const needle = evalExpr(args[0], input)[0];
      return [deepContains(input, needle)];
    }
    case 'startswith': {
      if (!args[0]) throw new Error('startswith() requires a string argument');
      const prefix = String(evalExpr(args[0], input)[0] ?? '');
      return [typeof input === 'string' && input.startsWith(prefix)];
    }
    case 'endswith': {
      if (!args[0]) throw new Error('endswith() requires a string argument');
      const suffix = String(evalExpr(args[0], input)[0] ?? '');
      return [typeof input === 'string' && input.endsWith(suffix)];
    }
    case 'test': {
      if (!args[0]) throw new Error('test() requires a regex pattern');
      const pattern = String(evalExpr(args[0], input)[0] ?? '');
      const flags = args[1] ? String(evalExpr(args[1], input)[0] ?? '') : '';
      const re = new RegExp(pattern, flags);
      return [typeof input === 'string' && re.test(input)];
    }
    case 'sort': {
      if (!Array.isArray(input)) throw new Error('sort requires an array');
      return [[...input].sort(compareValues)];
    }
    case 'sort_by': {
      if (!Array.isArray(input)) throw new Error('sort_by() requires an array');
      if (!args[0]) throw new Error('sort_by() requires a key expression');
      const keyExpr = args[0];
      return [
        [...input].sort((a, b) =>
          compareValues(evalExpr(keyExpr, a)[0], evalExpr(keyExpr, b)[0]),
        ),
      ];
    }
    case 'unique': {
      if (!Array.isArray(input)) throw new Error('unique requires an array');
      const seen: unknown[] = [];
      for (const item of input) {
        if (!seen.some((s) => deepEqual(s, item))) seen.push(item);
      }
      return [seen.sort(compareValues)];
    }
    case 'unique_by': {
      if (!Array.isArray(input)) throw new Error('unique_by() requires an array');
      if (!args[0]) throw new Error('unique_by() requires a key expression');
      const keyExpr = args[0];
      const seenKeys: unknown[] = [];
      const out: unknown[] = [];
      for (const item of input) {
        const k = evalExpr(keyExpr, item)[0];
        if (!seenKeys.some((s) => deepEqual(s, k))) {
          seenKeys.push(k);
          out.push(item);
        }
      }
      return [out];
    }
    case 'reverse': {
      if (!Array.isArray(input)) throw new Error('reverse requires an array');
      return [[...input].reverse()];
    }
    case 'flatten': {
      if (!Array.isArray(input)) throw new Error('flatten requires an array');
      const depth = args[0] ? Number(evalExpr(args[0], input)[0] ?? Infinity) : Infinity;
      return [input.flat(depth)];
    }
    case 'first': {
      if (args[0]) {
        const res = evalExpr(args[0], input);
        return res.length > 0 ? [res[0]] : [];
      }
      if (!Array.isArray(input)) throw new Error('first requires an array');
      return [input.length > 0 ? input[0] : null];
    }
    case 'last': {
      if (args[0]) {
        const res = evalExpr(args[0], input);
        return res.length > 0 ? [res[res.length - 1]] : [];
      }
      if (!Array.isArray(input)) throw new Error('last requires an array');
      return [input.length > 0 ? input[input.length - 1] : null];
    }
    case 'min': {
      if (!Array.isArray(input)) throw new Error('min requires an array');
      if (input.length === 0) return [null];
      return [[...input].sort(compareValues)[0]];
    }
    case 'max': {
      if (!Array.isArray(input)) throw new Error('max requires an array');
      if (input.length === 0) return [null];
      const sorted = [...input].sort(compareValues);
      return [sorted[sorted.length - 1]];
    }
    case 'add': {
      if (!Array.isArray(input)) throw new Error('add requires an array');
      if (input.length === 0) return [null];
      if (input.every((v) => typeof v === 'number')) {
        return [(input as number[]).reduce((a, b) => a + b, 0)];
      }
      if (input.every((v) => typeof v === 'string')) {
        return [(input as string[]).join('')];
      }
      if (input.every(Array.isArray)) {
        return [(input as unknown[][]).flat(1)];
      }
      return [null];
    }
    case 'to_entries': {
      if (input === null || typeof input !== 'object' || Array.isArray(input)) {
        throw new Error('to_entries requires an object');
      }
      return [
        Object.entries(input as Record<string, unknown>).map(([key, value]) => ({ key, value })),
      ];
    }
    case 'from_entries': {
      if (!Array.isArray(input)) throw new Error('from_entries requires an array');
      const obj: Record<string, unknown> = {};
      for (const item of input) {
        if (item && typeof item === 'object') {
          const rec = item as Record<string, unknown>;
          const k = String(rec.key ?? rec.name ?? '');
          obj[k] = rec.value ?? null;
        }
      }
      return [obj];
    }
    case 'ascii_downcase':
      return [typeof input === 'string' ? input.toLowerCase() : input];
    case 'ascii_upcase':
      return [typeof input === 'string' ? input.toUpperCase() : input];
    default:
      throw new Error(`Unknown function "${name}"`);
  }
}

/**
 * Evaluates a `jq`-lite query expression against a JSON value.
 * Empty/whitespace queries default to `.` (identity).
 */
export function evaluateJqLite(data: unknown, expression: string): JqLiteResult {
  const trimmed = expression.trim() || '.';
  try {
    const tokens = tokenize(trimmed);
    const ast = new Parser(tokens).parse();
    const results = evalExpr(ast, data);
    return { ok: true, results };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
