// A deliberately small notation for mathematics in content files, compiled to
// native MathML at build time (no client-side library, nothing loaded from the network).
//
//   $ ... $    inline formula        $$ ... $$   displayed formula
//   x_i  x_{i,j}  x^2  x^{−1}        sub- and superscripts (one character or a {group})
//   \text{ finite }                  upright text inside a formula
//   \tilde A                          accent over the next atom
//   \,  \;                           thin / medium space (e.g. dim \, Hom)
//   \{  \}  \$  \_  \^  \\           literal characters
//
// Runs of two or more ASCII letters are upright words (deg, max, Hom, gl, osp);
// a single letter, or any other letter (Greek, ℂ, 𝔤 …), is an italic identifier.
// Digits are numbers, everything else is an operator. Spaces only separate tokens.

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const FENCES = new Set(['(', ')', '[', ']', '{', '}', '|', '⟨', '⟩']);

function tokenize(src) {
  const chars = Array.from(src);
  const out = [];
  let i = 0;
  while (i < chars.length) {
    const c = chars[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === '\\') {
      const next = chars[i + 1];
      if (next && /[{}$_^\\]/.test(next)) { out.push({ t: 'mo', v: next }); i += 2; continue; }
      if (next === ',' || next === ';') { out.push({ t: 'space', v: next === ',' ? '0.1667em' : '0.2778em' }); i += 2; continue; }
      let j = i + 1; let name = '';
      while (j < chars.length && /[A-Za-z]/.test(chars[j])) name += chars[j++];
      if (name === 'text') {
        if (chars[j] !== '{') throw new Error(`\\text needs {…} in: ${src}`);
        let k = j + 1; let depth = 1; let text = '';
        while (k < chars.length) {
          if (chars[k] === '{') depth++;
          if (chars[k] === '}' && --depth === 0) break;
          text += chars[k++];
        }
        out.push({ t: 'mtext', v: text }); i = k + 1; continue;
      }
      if (name === 'tilde' || name === 'bar' || name === 'hat') { out.push({ t: 'accent', v: { tilde: '~', bar: '¯', hat: '^' }[name] }); i = j; continue; }
      throw new Error(`Unknown command \\${name} in: ${src}`);
    }
    if (c === '{' || c === '}' || c === '_' || c === '^') { out.push({ t: c }); i++; continue; }
    if (/[A-Za-z]/.test(c)) {
      let j = i; let w = '';
      while (j < chars.length && /[A-Za-z]/.test(chars[j])) w += chars[j++];
      out.push({ t: 'mi', v: w }); i = j; continue;
    }
    if (/[0-9]/.test(c)) {
      let j = i; let n = '';
      while (j < chars.length && /[0-9.]/.test(chars[j])) n += chars[j++];
      out.push({ t: 'mn', v: n }); i = j; continue;
    }
    if (/\p{L}/u.test(c)) { out.push({ t: 'mi', v: c }); i++; continue; }
    out.push({ t: 'mo', v: c }); i++;
  }
  return out;
}

function parse(tokens) {
  let pos = 0;
  function atom() {
    const tok = tokens[pos];
    if (!tok) throw new Error('Unexpected end of formula');
    if (tok.t === '{') {
      pos++;
      const items = seq('}');
      pos++; // closing brace
      return items.length === 1 ? items[0] : `<mrow>${items.join('')}</mrow>`;
    }
    pos++;
    switch (tok.t) {
      case 'mi': return tok.v.length > 1 && /^[A-Za-z]+$/.test(tok.v) ? `<mi mathvariant="normal">${esc(tok.v)}</mi>` : `<mi>${esc(tok.v)}</mi>`;
      case 'mn': return `<mn>${esc(tok.v)}</mn>`;
      case 'space': return `<mspace width="${tok.v}"></mspace>`;
      case 'mtext': return `<mtext>${esc(tok.v).replace(/^ | $/g, ' ')}</mtext>`;
      case 'accent': return `<mover accent="true">${atom()}<mo>${tok.v}</mo></mover>`;
      case 'mo': return FENCES.has(tok.v) ? `<mo stretchy="false">${esc(tok.v)}</mo>` : `<mo>${esc(tok.v)}</mo>`;
      default: throw new Error(`Unexpected "${tok.t}"`);
    }
  }
  function seq(end) {
    const items = [];
    while (pos < tokens.length && !(end && tokens[pos].t === end)) {
      let base = atom();
      let sub = null; let sup = null;
      while (tokens[pos] && (tokens[pos].t === '_' || tokens[pos].t === '^')) {
        const kind = tokens[pos].t; pos++;
        if (kind === '_') sub = atom(); else sup = atom();
      }
      if (sub && sup) base = `<msubsup>${base}${sub}${sup}</msubsup>`;
      else if (sub) base = `<msub>${base}${sub}</msub>`;
      else if (sup) base = `<msup>${base}${sup}</msup>`;
      items.push(base);
    }
    if (end && pos >= tokens.length) throw new Error('Unclosed {');
    return items;
  }
  const items = seq(null);
  return items.join('');
}

export function mathml(src, display = false) {
  const body = parse(tokenize(src));
  return display
    ? `<math display="block"><mrow>${body}</mrow></math>`
    : `<math><mrow>${body}</mrow></math>`;
}

// Plain-text form of a formula, for search indexes and attributes.
export function mathText(src) {
  return src.replace(/\\text\{([^}]*)\}/g, '$1').replace(/\\(tilde|bar|hat)\s*/g, '').replace(/\\[,;]/g, ' ').replace(/\\([{}$_^\\])/g, '$1').replace(/[_^{}]/g, '');
}

// Replace $$…$$ and $…$ in a rich string. Literal dollars outside formulas are not supported.
export function renderMath(str) {
  return str
    .replace(/\$\$([\s\S]+?)\$\$/g, (_, m) => mathml(m, true))
    .replace(/\$((?:\\\$|[^$])+?)\$/g, (_, m) => mathml(m, false));
}

export function stripToText(str) {
  return str
    .replace(/\$\$([\s\S]+?)\$\$/g, (_, m) => mathText(m))
    .replace(/\$((?:\\\$|[^$])+?)\$/g, (_, m) => mathText(m))
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
}
