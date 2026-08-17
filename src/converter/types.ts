import type { Format } from '@firecrawl/anydoc-wasm';

export type { Format };

export interface SelectedDocument {
  readonly file: File;
  readonly name: string;
  readonly extension: string;
  /** The format hint to pass to AnyDoc at conversion time. */
  readonly format: Format;
  readonly sizeLabel: string;
}

export type ConverterState = 'idle' | 'selected' | 'converting' | 'completed' | 'error';

/** A conversion stage the engine reports progress through, in order. */
export const CONVERSION_STAGES = ['Reading document', 'Converting document'] as const;

export interface ConversionResult {
  readonly markdown: string;
}

export type ConversionErrorReason =
  | 'unsupported-format'
  | 'file-too-large'
  | 'invalid-file'
  | 'parser-failure'
  | 'browser-unsupported';

export interface ConversionError {
  readonly reason: ConversionErrorReason;
  /** User-facing message only — never a stack trace or raw exception text. */
  readonly message: string;
}
