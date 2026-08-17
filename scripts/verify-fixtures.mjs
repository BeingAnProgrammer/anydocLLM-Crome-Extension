// One-off verification — confirms each hand-built fixture is real, parseable
// input for the actual WASM engines before trusting it in vitest. Not part
// of the build or test suite.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const fixtures = `${root}src/converter/__fixtures__`;

const anydoc = await import('@firecrawl/anydoc-wasm');
await anydoc.default(readFileSync(`${root}node_modules/@firecrawl/anydoc-wasm/anydoc_wasm_bg.wasm`));

const pdfInspector = await import('@firecrawl/pdf-inspector-wasm');
await pdfInspector.default(readFileSync(`${root}node_modules/@firecrawl/pdf-inspector-wasm/pdf_inspector_wasm_bg.wasm`));

function report(name, fn) {
  try {
    const result = fn();
    console.log(`OK   ${name}:`, JSON.stringify(result).slice(0, 200));
  } catch (err) {
    console.log(`FAIL ${name}:`, err.message);
  }
}

report('csv', () => anydoc.toMarkdownBytes(readFileSync(`${fixtures}/sample.csv`), 'csv'));
report('docx', () => anydoc.toMarkdownBytes(readFileSync(`${fixtures}/sample.docx`), 'docx'));
report('xlsx', () => anydoc.toMarkdownBytes(readFileSync(`${fixtures}/sample.xlsx`), 'xlsx'));
report('pptx', () => anydoc.toMarkdownBytes(readFileSync(`${fixtures}/sample.pptx`), 'pptx'));
report('pdf', () => pdfInspector.processPdf(readFileSync(`${fixtures}/sample.pdf`)));
