// Code-drawn figures. Each returns an SVG string; colours come from CSS classes
// (see assets/styles.css, ".fig-*"), so the figures follow the site palette.
// Figures are illustrations; captions live in the content files.

const f = (n) => Number(n.toFixed(2));
const deg = (a) => (a * Math.PI) / 180;
const pt = (r, a) => [f(r * Math.cos(deg(a))), f(-r * Math.sin(deg(a)))]; // y up

function svg(viewBox, body, { label, compact }) {
  return `<svg class="fig${compact ? ' fig--compact' : ''}" viewBox="${viewBox}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"${label ? ` data-figure="${label}"` : ''}>${body}</svg>`;
}

function arrow(x, y, cls, head = 9) {
  const len = Math.hypot(x, y); const ux = x / len; const uy = y / len;
  const bx = x - ux * head; const by = y - uy * head;
  const px = -uy * head * 0.45; const py = ux * head * 0.45;
  return `<line class="${cls}" x1="0" y1="0" x2="${f(bx)}" y2="${f(by)}"/><path class="${cls}-head" d="M${f(x)} ${f(y)}L${f(bx + px)} ${f(by + py)}L${f(bx - px)} ${f(by - py)}Z"/>`;
}

// Lines {x : x·u(θ) = k h} clipped to a circle of radius R.
function family(theta, h, R, cls) {
  const out = [];
  const nx = Math.cos(deg(theta)); const ny = -Math.sin(deg(theta));
  for (let k = -Math.floor(R / h); k <= Math.floor(R / h); k++) {
    const d = k * h; if (Math.abs(d) >= R) continue;
    const t = Math.sqrt(R * R - d * d);
    out.push(`<line class="${cls}" x1="${f(d * nx - t * ny)}" y1="${f(d * ny + t * nx)}" x2="${f(d * nx + t * ny)}" y2="${f(d * ny - t * nx)}"/>`);
  }
  return out.join('');
}

// The root system A2 on its weight lattice, with the dominant chamber.
export function lattice({ compact = false } = {}) {
  const R = 190; const a = 120; const w = a / Math.sqrt(3);
  let dots = '';
  const w1 = pt(w, 30); const w2 = pt(w, 90);
  for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) {
    const x = i * w1[0] + j * w2[0]; const y = i * w1[1] + j * w2[1];
    if (Math.hypot(x, y) < R - 6) dots += `<circle class="fig-dot" cx="${f(x)}" cy="${f(y)}" r="2.2"/>`;
  }
  const [cx1, cy1] = pt(R, 30); const [cx2, cy2] = pt(R, 90);
  const chamber = `<path class="fig-chamber" d="M0 0L${cx1} ${cy1}A${R} ${R} 0 0 0 ${cx2} ${cy2}Z"/>`;
  const walls = [90, 150, 210].map((t) => { const [x1, y1] = pt(R, t); const [x2, y2] = pt(R, t + 180); return `<line class="fig-wall" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`; }).join('');
  const roots = [0, 60, 120, 180, 240, 300].map((t) => { const [x, y] = pt(a, t); return arrow(x, y, t === 0 || t === 120 ? 'fig-root-simple' : 'fig-root'); }).join('');
  const labels = compact ? '' : [
    ['α₁', ...pt(a + 18, 0)], ['α₂', ...pt(a + 20, 120)], ['ω₁', ...pt(w + 14, 30)], ['ω₂', ...pt(w + 16, 90)],
  ].map(([s, x, y]) => `<text class="fig-label" x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle">${s}</text>`).join('');
  const marks = `<circle class="fig-weight" cx="${w1[0]}" cy="${w1[1]}" r="4.5"/><circle class="fig-weight" cx="${w2[0]}" cy="${w2[1]}" r="4.5"/>`;
  return svg(`${-R} ${-R} ${2 * R} ${2 * R}`, `<circle class="fig-frame" r="${R}"/>${chamber}${walls}${dots}${roots}${marks}${labels}<circle class="fig-origin" r="3.5"/>`, { label: 'lattice', compact });
}

// Alcoves of the affine Weyl group of type Ã2, with the finite parabolic hexagon at the origin.
export function alcoves({ compact = false } = {}) {
  const R = 190; const h = 46; const s = h / Math.cos(deg(30));
  const lines = [0, 60, 120].map((t) => family(t, h, R, 'fig-alcove')).join('');
  const hex = [30, 90, 150, 210, 270, 330].map((t) => pt(s, t).join(' ')).join('L');
  const base = `M0 0L${pt(s, 30).join(' ')}L${pt(s, 90).join(' ')}Z`;
  // a second finite parabolic block (another vertex of the base alcove), drawn faintly
  const v = pt(s, 90);
  const hex2 = [30, 90, 150, 210, 270, 330].map((t) => { const [x, y] = pt(s, t); return `${f(x + v[0])} ${f(y + v[1])}`; }).join('L');
  const labels = compact ? '' : `<text class="fig-label fig-label--small" x="${f(pt(s * 0.55, 60)[0])}" y="${f(pt(s * 0.55, 60)[1])}" text-anchor="middle" dominant-baseline="middle">A₀</text><text class="fig-label" x="${f(pt(s + 30, 255)[0])}" y="${f(pt(s + 30, 255)[1])}" text-anchor="middle" dominant-baseline="middle">W<tspan baseline-shift="sub" font-size="70%">I</tspan></text>`;
  return svg(`${-R} ${-R} ${2 * R} ${2 * R}`, `<defs><clipPath id="alc-clip-${compact ? 'c' : 'f'}"><circle r="${R}"/></clipPath></defs><circle class="fig-frame" r="${R}"/><g clip-path="url(#alc-clip-${compact ? 'c' : 'f'})"><path class="fig-block-faint" d="M${hex2}Z"/><path class="fig-block" d="M${hex}Z"/><path class="fig-base" d="${base}"/>${lines}</g><path class="fig-block-edge" d="M${hex}Z"/>${labels}<circle class="fig-origin" r="3.5"/>`, { label: 'alcoves', compact });
}

// Roots of sl(2|1) in a plane: even roots filled, odd (isotropic) roots as rings.
export function superroots({ compact = false } = {}) {
  const R = 190; const a = 118;
  const roots = [
    { t: 0, even: true, pos: true, label: 'ε₁ − ε₂' },
    { t: 60, even: false, pos: true, label: 'ε₁ − δ' },
    { t: 120, even: false, pos: true, label: 'ε₂ − δ' },
    { t: 180, even: true, pos: false },
    { t: 240, even: false, pos: false },
    { t: 300, even: false, pos: false },
  ];
  let body = `<circle class="fig-frame" r="${R}"/>`;
  for (let r = 40; r < R; r += 40) body += `<circle class="fig-orbit" r="${r}"/>`;
  body += `<path class="fig-hull" d="M${[0, 60, 120, 180, 240, 300].map((t) => pt(a, t).join(' ')).join('L')}Z"/>`;
  for (const r of roots) {
    const [x, y] = pt(a, r.t);
    body += arrow(f(x * 0.86), f(y * 0.86), r.pos ? 'fig-root-pos' : 'fig-root', 8);
    body += r.even
      ? `<circle class="fig-even${r.pos ? ' is-pos' : ''}" cx="${x}" cy="${y}" r="9"/>`
      : `<circle class="fig-odd${r.pos ? ' is-pos' : ''}" cx="${x}" cy="${y}" r="10"/>`;
    if (!compact && r.label) {
      const [lx, ly] = pt(a + 40, r.t);
      body += `<text class="fig-label fig-label--small" x="${lx}" y="${ly}" text-anchor="middle" dominant-baseline="middle">${r.label}</text>`;
    }
  }
  body += `<circle class="fig-origin" r="3.5"/>`;
  return svg(`${-R} ${-R} ${2 * R} ${2 * R}`, body, { label: 'superroots', compact });
}

export const figures = { lattice, alcoves, superroots };
