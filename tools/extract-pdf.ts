// Extracts raw text from the scripture PDF, one "=== PAGE n ===" block per page,
// preserving line breaks (inferred from text-item y positions).
// Usage: npm run extract:pdf -- [input.pdf] [output.raw.txt]
import { readFileSync, writeFileSync } from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const input = process.argv[2] ?? 'content/scripture/source/book_of_mormon_text.pdf';
const output = process.argv[3] ?? input.replace(/\.pdf$/i, '.raw.txt');

const doc = await getDocument({ data: new Uint8Array(readFileSync(input)) }).promise;
const pages: string[] = [];

for (let p = 1; p <= doc.numPages; p++) {
  const page = await doc.getPage(p);
  const content = await page.getTextContent();
  let lastY: number | null = null;
  let line = '';
  const lines: string[] = [];
  for (const item of content.items) {
    if (!('str' in item)) continue;
    const y = item.transform[5];
    if (lastY !== null && Math.abs(y - lastY) > 2) {
      lines.push(line);
      line = '';
    }
    line += item.str;
    if (item.hasEOL) {
      lines.push(line);
      line = '';
    }
    lastY = y;
  }
  if (line) lines.push(line);
  pages.push(`=== PAGE ${p} ===\n${lines.map((l) => l.trimEnd()).filter(Boolean).join('\n')}`);
}

writeFileSync(output, pages.join('\n'), 'utf8');
console.log(`Extracted ${doc.numPages} pages to ${output}`);
