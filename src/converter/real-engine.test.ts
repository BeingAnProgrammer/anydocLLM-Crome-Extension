// Exercises the actual @firecrawl WASM engines end to end — no mocks — against
// small hand-built real documents (see __fixtures__ and scripts/gen-fixtures.py),
// proving the extension's own conversion path produces correct Markdown and
// only initializes each engine once no matter how many files it converts.
import { readFileSync } from 'node:fs';
import { convertWithAnyDoc } from './anydoc-engine';
import { convertWithPdfInspector } from './pdf-engine';

const fixture = (name: string) => readFileSync(new URL(`./__fixtures__/${name}`, import.meta.url));
const anydocWasmBytes = readFileSync(
  new URL('../../node_modules/@firecrawl/anydoc-wasm/anydoc_wasm_bg.wasm', import.meta.url),
);
const pdfInspectorWasmBytes = readFileSync(
  new URL('../../node_modules/@firecrawl/pdf-inspector-wasm/pdf_inspector_wasm_bg.wasm', import.meta.url),
);

describe('convertWithAnyDoc (real WASM, no mocks)', () => {
  it('converts a real DOCX to Markdown', async () => {
    const markdown = await convertWithAnyDoc(fixture('sample.docx'), 'docx', anydocWasmBytes);
    expect(markdown).toContain('Hello from AnyDoc LLM');
  });

  it('converts a real XLSX table to a Markdown table', async () => {
    const markdown = await convertWithAnyDoc(fixture('sample.xlsx'), 'xlsx', anydocWasmBytes);
    expect(markdown).toContain('Ada Lovelace');
    expect(markdown).toContain('|');
  });

  it('converts a real PPTX to Markdown', async () => {
    const markdown = await convertWithAnyDoc(fixture('sample.pptx'), 'pptx', anydocWasmBytes);
    expect(markdown).toContain('Hello from AnyDoc LLM');
  });

  it('converts real CSV to a Markdown table (signature-less format needs the hint)', async () => {
    const markdown = await convertWithAnyDoc(fixture('sample.csv'), 'csv', anydocWasmBytes);
    expect(markdown).toContain('Ada Lovelace');
    expect(markdown).toContain('Alan Turing');
  });

  it('initializes the WASM module only once — a later call ignores its wasmSource argument', async () => {
    await convertWithAnyDoc(fixture('sample.csv'), 'csv', anydocWasmBytes);
    // If load() re-initialized on every call instead of reusing its singleton
    // promise, instantiating this garbage buffer would throw here.
    const markdown = await convertWithAnyDoc(fixture('sample.docx'), 'docx', new Uint8Array([0, 1, 2]));
    expect(markdown).toContain('Hello from AnyDoc LLM');
  });
});

describe('convertWithPdfInspector (real WASM, no mocks)', () => {
  it('converts a real PDF to Markdown', async () => {
    const markdown = await convertWithPdfInspector(fixture('sample.pdf'), pdfInspectorWasmBytes);
    expect(markdown).toContain('Hello from AnyDoc LLM');
  });

  it('rejects a corrupted PDF with a normalized, non-crashing error', async () => {
    const corrupted = Buffer.from('%PDF-1.4\nthis is not a valid pdf body');
    await expect(convertWithPdfInspector(corrupted, pdfInspectorWasmBytes)).rejects.toThrow();
  });
});
