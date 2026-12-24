/** A PDF page of plain text and lines needs no library: it is a short text file. */

/** Characters of the standard fonts of PDF, in the order of the Windows-1252 code page. */
const EXTRA: Record<string, number> = { '€': 0x80, '’': 0x92, '–': 0x96, œ: 0x9c, Œ: 0x8c };

/** Letters that these fonts do not have lose their accent, or become a question mark. */
function encode(text: string): string {
  return Array.from(text)
    .map((char) => {
      for (const candidate of [char, char.normalize('NFD').charAt(0)]) {
        const code = EXTRA[candidate] ?? candidate.charCodeAt(0);
        const isKnown = candidate in EXTRA || (code >= 0x20 && code < 0x7f) || (code >= 0xa0 && code <= 0xff);
        if (isKnown) return '()\\'.includes(candidate) ? `\\${candidate}` : `\\${code.toString(8).padStart(3, '0')}`;
      }
      return '?';
    })
    .join('');
}

export interface Page {
  text(x: number, y: number, size: number, text: string, bold?: boolean): void;
  line(y: number): void;
  band(y: number, height: number): void;
}

const WIDTH = 595;
const HEIGHT = 842;
export const MARGIN = 48;

/** One A4 page. `y` goes down from the top. */
export function createPdf(title: string, draw: (page: Page) => void): Uint8Array<ArrayBuffer> {
  const content: string[] = [];
  draw({
    text: (x, y, size, text, bold = false) => {
      content.push(`BT /${bold ? 'B' : 'R'} ${size} Tf ${x} ${HEIGHT - y} Td (${encode(text)}) Tj ET`);
    },
    line: (y) => {
      content.push(`0.85 G 0.6 w ${MARGIN} ${HEIGHT - y} m ${WIDTH - MARGIN} ${HEIGHT - y} l S`);
    },
    band: (y, height) => {
      content.push(`0.97 0.93 0.84 rg ${MARGIN} ${HEIGHT - y - height} ${WIDTH - 2 * MARGIN} ${height} re f 0 g`);
    },
  });
  const stream = content.join('\n');
  const font = (name: string) => `<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R /Lang (fr) >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${WIDTH} ${HEIGHT}] /Contents 4 0 R /Resources << /Font << /R 5 0 R /B 6 0 R >> >> >>`,
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    font('Helvetica'),
    font('Helvetica-Bold'),
    `<< /Title (${encode(title)}) >>`,
  ];
  let file = '%PDF-1.4\n';
  const offsets = objects.map((object, index) => {
    const offset = file.length;
    file += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const start = file.length;
  file += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  file += offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('');
  file += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 7 0 R >>\nstartxref\n${start}\n%%EOF\n`;
  // Every character is ASCII: accents are written as octal codes.
  return new TextEncoder().encode(file);
}
