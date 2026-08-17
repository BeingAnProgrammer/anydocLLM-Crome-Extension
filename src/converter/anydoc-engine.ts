import type { Format } from './types';

type AnyDocModule = typeof import('@firecrawl/anydoc-wasm');
type WasmSource = Parameters<AnyDocModule['default']>[0];

let modulePromise: Promise<AnyDocModule> | null = null;

/**
 * Isolates @firecrawl/anydoc-wasm from the rest of the extension — nothing
 * outside this file imports the package directly.
 *
 * The WASM module (~6.7 MB) loads lazily, only the first time `convert()` is
 * actually called with a non-PDF file, and only once per popup session —
 * every call after the first shares the same init promise. PDFs never reach
 * this module (see pdf-engine.ts), so the two ~6 MB engines never both load
 * for a single conversion.
 *
 * `wasmSource` defaults to the packaged extension resource; tests override it
 * with the real .wasm bytes read from disk, since `chrome.runtime` doesn't
 * exist outside an extension context.
 */
function load(wasmSource: WasmSource = chrome.runtime.getURL('anydoc_wasm_bg.wasm')): Promise<AnyDocModule> {
  if (!modulePromise) {
    modulePromise = import('@firecrawl/anydoc-wasm').then(async (mod) => {
      await mod.default(wasmSource);
      return mod;
    });
  }
  return modulePromise;
}

/** Converts document bytes to Markdown. `format` is required for signature-less formats (CSV). */
export async function convertWithAnyDoc(bytes: Uint8Array, format?: Format, wasmSource?: WasmSource): Promise<string> {
  const mod = await load(wasmSource);
  return mod.toMarkdownBytes(bytes, format);
}
