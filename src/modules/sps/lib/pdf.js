/**
 * Minimal PDF writer for report exports: landscape A4, Helvetica (WinAnsi), wrapped table
 * cells, page breaks, stamped header/footer on every page and a diagonal watermark.
 */
const W = 842;
const H = 595;
const M = 36;
const WIN = { '–': 0x96, '—': 0x97, '•': 0x95, '…': 0x85, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '€': 0x80, '·': 0xb7, '×': 0xd7, '≥': 0x3e, '≤': 0x3c, '→': 0x3e };

const enc = (s) => Array.from(String(s ?? ''), (ch) => {
  const code = WIN[ch] ?? ch.charCodeAt(0);
  return code < 256 ? String.fromCharCode(code) : '?';
}).join('').replace(/([\\()])/g, '\\$1');

const textWidth = (s, size) => String(s).length * size * 0.5; // Helvetica average glyph width

function wrap(text, width, size, maxLines = 5) {
  const words = String(text ?? '').split(/\s+/);
  const lines = [];
  let line = '';
  words.forEach((w) => {
    const next = line ? `${line} ${w}` : w;
    if (textWidth(next, size) <= width) line = next;
    else {
      if (line) lines.push(line);
      line = w;
      while (textWidth(line, size) > width) { lines.push(line.slice(0, Math.floor(width / (size * 0.5)))); line = line.slice(Math.floor(width / (size * 0.5))); }
    }
  });
  if (line) lines.push(line);
  if (lines.length > maxLines) { lines.length = maxLines; lines[maxLines - 1] += '…'; }
  return lines.length ? lines : [''];
}

const txt = (x, y, s, size = 8, font = 'F1', gray = 0) => `BT ${gray} g /${font} ${size} Tf ${x.toFixed(1)} ${y.toFixed(1)} Td (${enc(s)}) Tj ET`;

/**
 * @param {{ title, stamp: Array<[string,string]>, header: string[], rows: any[][], footer: string, watermark: string }} spec
 * @returns {Uint8Array}
 */
export function buildPdf({ title, stamp = [], header, rows, footer = '', watermark = '' }) {
  const usable = W - 2 * M;
  const raw = header.map((h, c) => Math.max(String(h).length, ...rows.slice(0, 100).map((r) => Math.min(60, String(r[c] ?? '').length))));
  const total = raw.reduce((a, b) => a + b, 0) || 1;
  const widths = raw.map((n) => Math.max(40, (n / total) * usable));
  const scale = usable / widths.reduce((a, b) => a + b, 0);
  const colW = widths.map((w) => w * scale);
  const xs = colW.map((_, i) => M + colW.slice(0, i).reduce((a, b) => a + b, 0));

  const pages = [];
  let ops = [];
  let y = 0;
  const headerBlock = () => {
    if (watermark) ops.push(`q 0.88 g BT /F2 40 Tf 0.819 0.574 -0.574 0.819 170 120 Tm (${enc(watermark)}) Tj ET Q`);
    y = H - M;
    ops.push(txt(M, y, title, 14, 'F2'));
    y -= 16;
    for (let i = 0; i < stamp.length; i += 2) {
      ops.push(txt(M, y, `${stamp[i][0]}: ${stamp[i][1]}`, 8, 'F1', 0.3));
      if (stamp[i + 1]) ops.push(txt(M + usable / 2, y, `${stamp[i + 1][0]}: ${stamp[i + 1][1]}`, 8, 'F1', 0.3));
      y -= 11;
    }
    y -= 6;
    ops.push(`0.906 0.937 0.914 rg ${M} ${y - 4} ${usable} 14 re f`);
    header.forEach((h, c) => ops.push(txt(xs[c] + 2, y, wrap(h, colW[c] - 4, 8, 1)[0], 8, 'F2')));
    y -= 16;
  };
  const finishPage = () => { pages.push(ops); ops = []; };

  headerBlock();
  if (!rows.length) ops.push(txt(M, y, 'No records match the filters.', 9));
  rows.forEach((row) => {
    const cells = row.map((v, c) => wrap(v, colW[c] - 4, 7.5));
    const h = Math.max(...cells.map((l) => l.length)) * 9 + 4;
    if (y - h < M + 20) { finishPage(); headerBlock(); }
    cells.forEach((lines, c) => lines.forEach((l, i) => ops.push(txt(xs[c] + 2, y - i * 9, l, 7.5))));
    y -= h;
    ops.push(`0.85 G 0.4 w ${M} ${y + 6} m ${W - M} ${y + 6} l S`);
  });
  finishPage();

  const objs = [];
  const add = (s) => { objs.push(s); return objs.length; };
  add('<< /Type /Catalog /Pages 2 0 R >>');
  add(null);
  const f1 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  const f2 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  const kids = pages.map((p, i) => {
    const content = [...p, txt(M, 20, `${footer}   ·   Page ${i + 1} of ${pages.length}`, 7, 'F1', 0.4)].join('\n');
    const c = add(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
    return add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> >> /Contents ${c} 0 R >>`);
  });
  objs[1] = `<< /Type /Pages /Kids [${kids.map((k) => `${k} 0 R`).join(' ')}] /Count ${kids.length} >>`;

  let out = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
  const offsets = objs.map((o, i) => { const at = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return at; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Info << /Producer (SPS-NEMS demo) >> >>\nstartxref\n${xref}\n%%EOF`;
  return Uint8Array.from(out, (ch) => ch.charCodeAt(0) & 0xff);
}
