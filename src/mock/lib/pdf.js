// Minimal single-font PDF writer, enough for demo report downloads.
// Lines are { text, size?, bold? }; pages break automatically.
const esc = (s) => String(s).replace(/[^\x20-\x7e]/g, '-').replace(/([\\()])/g, '\\$1');

export const buildPdf = (lines) => {
    const pages = [[]];
    let y = 800;
    lines.forEach(l => {
        const size = l.size ?? 11;
        if (y < 60) { pages.push([]); y = 800; }
        pages[pages.length - 1].push(`BT /${l.bold ? 'F2' : 'F1'} ${size} Tf 50 ${y} Td (${esc(l.text ?? '')}) Tj ET`);
        y -= size + 7;
    });
    pages.forEach((p, i) => p.push(`BT /F1 8 Tf 50 30 Td (Demo document - not an official BFDA record.  Page ${i + 1} of ${pages.length}) Tj ET`));

    const objs = [];
    const add = (body) => { objs.push(body); return objs.length; };
    const catalog = add(null);
    const pagesId = add(null);
    const f1 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
    const f2 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');
    const kids = pages.map(p => {
        const stream = p.join('\n');
        const content = add(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
        return add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> >> /Contents ${content} 0 R >>`);
    });
    objs[catalog - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
    objs[pagesId - 1] = `<< /Type /Pages /Kids [${kids.map(k => `${k} 0 R`).join(' ')}] /Count ${kids.length} >>`;

    let out = '%PDF-1.4\n';
    const offsets = objs.map((body, i) => {
        const at = out.length;
        out += `${i + 1} 0 obj\n${body}\nendobj\n`;
        return at;
    });
    const xref = out.length;
    out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map(o => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
    out += `trailer\n<< /Size ${objs.length + 1} /Root ${catalog} 0 R >>\nstartxref\n${xref}\n%%EOF`;
    return new Blob([out], { type: 'application/pdf' });
};
