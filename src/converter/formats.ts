import type { Format } from './types';

export interface SupportedFormatInfo {
  /** The format hint AnyDoc expects — typed against the package's own Format union. */
  readonly format: Format;
  readonly label: string;
  readonly extension: string;
}

/**
 * Single source of truth for what this extension accepts, kept in sync with
 * AnyDoc's own `Format` type (see types.ts) so a version bump that drops or
 * renames a format fails the build here instead of drifting quietly. Mirrors
 * the web app's supported-file.model.ts exactly — same formats, same routing.
 * `xls` has no distinct AnyDoc format of its own; it resolves to `'xlsx'`.
 */
export const SUPPORTED_FORMATS: readonly SupportedFormatInfo[] = [
  { format: 'pdf', extension: 'pdf', label: 'PDF' },
  { format: 'docx', extension: 'docx', label: 'DOCX' },
  { format: 'xlsx', extension: 'xlsx', label: 'XLSX' },
  { format: 'pptx', extension: 'pptx', label: 'PPTX' },
  { format: 'csv', extension: 'csv', label: 'CSV' },
  { format: 'doc', extension: 'doc', label: 'DOC' },
  { format: 'ppt', extension: 'ppt', label: 'PPT' },
  { format: 'xlsx', extension: 'xls', label: 'XLS' },
  { format: 'odt', extension: 'odt', label: 'ODT' },
  { format: 'ods', extension: 'ods', label: 'ODS' },
  { format: 'odp', extension: 'odp', label: 'ODP' },
  { format: 'rtf', extension: 'rtf', label: 'RTF' },
  { format: 'epub', extension: 'epub', label: 'EPUB' },
];

export const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024;

export const ACCEPT_ATTRIBUTE = SUPPORTED_FORMATS.map((f) => `.${f.extension}`).join(',');

export function formatInfoForExtension(extension: string): SupportedFormatInfo | undefined {
  const normalized = extension.toLowerCase();
  return SUPPORTED_FORMATS.find((f) => f.extension === normalized);
}
