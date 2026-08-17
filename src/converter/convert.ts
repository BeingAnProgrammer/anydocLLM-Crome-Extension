import { convertWithAnyDoc } from './anydoc-engine';
import { convertWithPdfInspector } from './pdf-engine';
import type { ConversionError, ConversionResult, SelectedDocument } from './types';

/** Reports which conversion stage (see CONVERSION_STAGES) just started. */
export type ConversionProgressCallback = (stageIndex: number) => void;

/**
 * Hides the document → Markdown engine behind one call. Nothing else in the
 * extension imports @firecrawl/anydoc-wasm or @firecrawl/pdf-inspector-wasm
 * directly, and nothing else knows which one ran — PDF gets pdf-inspector's
 * PDF-specific extraction, every other supported format goes through
 * AnyDoc's general-purpose engine. Mirrors the web app's ConversionService.
 */
export async function convertDocument(
  document: SelectedDocument,
  onProgress: ConversionProgressCallback,
): Promise<ConversionResult> {
  onProgress(0); // Reading document
  const bytes = new Uint8Array(await document.file.arrayBuffer());

  try {
    onProgress(1); // Converting document
    const markdown =
      document.format === 'pdf'
        ? await convertWithPdfInspector(bytes)
        : await convertWithAnyDoc(bytes, document.format);
    return { markdown };
  } catch (thrown) {
    console.error('AnyDoc LLM: conversion failed', thrown);
    throw toConversionError(thrown);
  }
}

export function toConversionError(thrown: unknown): ConversionError {
  const code = (thrown as { code?: string } | null)?.code;
  switch (code) {
    case 'encrypted':
      return {
        reason: 'parser-failure',
        message: 'This document is password-protected. Remove the password and try again.',
      };
    case 'unsupported':
      return {
        reason: 'parser-failure',
        message:
          "This document's content couldn't be converted — for example, a scanned PDF with no extractable text.",
      };
    case 'malformed':
      return {
        reason: 'parser-failure',
        message: 'This file appears to be corrupted or incomplete.',
      };
    case 'missingPart':
      return {
        reason: 'parser-failure',
        message: 'This file is missing a part it needs to convert — it may be an incomplete export.',
      };
    case 'resourceLimit':
      return {
        reason: 'parser-failure',
        message: 'This document is too large or complex to convert safely.',
      };
    default:
      // Anything without a recognized `code` is a WASM load/init failure, not
      // a document problem — most likely the module failed to fetch or the
      // browser can't run WebAssembly.
      return {
        reason: 'browser-unsupported',
        message: "Your browser couldn't load the document engine. Try reloading the extension, or use an up-to-date Chrome.",
      };
  }
}
