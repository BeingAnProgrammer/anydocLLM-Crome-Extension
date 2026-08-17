type PdfInspectorModule = typeof import('@firecrawl/pdf-inspector-wasm');
type WasmSource = Parameters<PdfInspectorModule['default']>[0];

/** Matches AnyDoc's error vocabulary so convert.ts maps both engines the same way. */
type NormalizedErrorCode = 'unsupported' | 'malformed' | 'encrypted' | 'resourceLimit' | 'missingPart';

function normalizedError(code: NormalizedErrorCode, message: string): Error {
  return Object.assign(new Error(message), { code });
}

/**
 * Unlike @firecrawl/anydoc-wasm, pdf-inspector-wasm doesn't throw a typed
 * `{code}` error for "no usable content" — it returns a result with
 * `markdown: undefined` instead (e.g. a scanned PDF needing OCR), and its
 * genuine throws (not a PDF, wrong/missing password) carry no `code` at all,
 * just a message. Both are normalized here into the same error shape AnyDoc
 * already produces, so convert.ts doesn't need to know which engine ran.
 */
function toNormalizedError(thrown: unknown): Error {
  const message = thrown instanceof Error ? thrown.message : String(thrown);
  if (/encrypted/i.test(message)) return normalizedError('encrypted', message);
  if (/not a pdf/i.test(message)) return normalizedError('malformed', message);
  return normalizedError('unsupported', message);
}

let modulePromise: Promise<PdfInspectorModule> | null = null;

/**
 * Isolates @firecrawl/pdf-inspector-wasm from the rest of the extension —
 * nothing outside this file imports the package directly.
 *
 * The WASM module (~5 MB) loads lazily, only the first time `convert()` is
 * actually called with a PDF, and only once per popup session.
 *
 * `wasmSource` defaults to the packaged extension resource; tests override it
 * with the real .wasm bytes read from disk, since `chrome.runtime` doesn't
 * exist outside an extension context.
 */
function load(wasmSource: WasmSource = chrome.runtime.getURL('pdf_inspector_wasm_bg.wasm')): Promise<PdfInspectorModule> {
  if (!modulePromise) {
    modulePromise = import('@firecrawl/pdf-inspector-wasm').then(async (mod) => {
      await mod.default(wasmSource);
      return mod;
    });
  }
  return modulePromise;
}

/** Converts PDF bytes to Markdown. */
export async function convertWithPdfInspector(bytes: Uint8Array, wasmSource?: WasmSource): Promise<string> {
  const mod = await load(wasmSource);

  let result;
  try {
    result = mod.processPdf(bytes);
  } catch (thrown) {
    throw toNormalizedError(thrown);
  }

  if (!result.markdown) {
    throw normalizedError(
      'unsupported',
      `PDF Inspector found no extractable text (${result.pdfType}, ${result.pageCount} page(s)) — likely a scanned or image-only PDF.`,
    );
  }
  return result.markdown;
}
