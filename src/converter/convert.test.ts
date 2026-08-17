import type { Format } from './types';
import type { SelectedDocument } from './types';

const anyDocMock = vi.fn();
const pdfInspectorMock = vi.fn();

vi.mock('./anydoc-engine', () => ({ convertWithAnyDoc: anyDocMock }));
vi.mock('./pdf-engine', () => ({ convertWithPdfInspector: pdfInspectorMock }));

const { convertDocument, toConversionError } = await import('./convert');

function fakeDocument(format: Format, name: string): SelectedDocument {
  return {
    file: new File(['irrelevant bytes'], name),
    name,
    extension: name.split('.').pop() ?? '',
    format,
    sizeLabel: '17 B',
  };
}

describe('convertDocument routing', () => {
  beforeEach(() => {
    anyDocMock.mockReset().mockResolvedValue('# from anydoc');
    pdfInspectorMock.mockReset().mockResolvedValue('# from pdf inspector');
  });

  it('routes a PDF to PdfInspector, never to AnyDoc', async () => {
    const result = await convertDocument(fakeDocument('pdf', 'report.pdf'), () => {});
    expect(pdfInspectorMock).toHaveBeenCalledTimes(1);
    expect(anyDocMock).not.toHaveBeenCalled();
    expect(result.markdown).toBe('# from pdf inspector');
  });

  it.each<[Format, string]>([
    ['docx', 'report.docx'],
    ['xlsx', 'report.xlsx'],
    ['pptx', 'report.pptx'],
    ['csv', 'report.csv'],
  ])('routes %s to AnyDoc, never to PdfInspector', async (format, name) => {
    const result = await convertDocument(fakeDocument(format, name), () => {});
    expect(anyDocMock).toHaveBeenCalledTimes(1);
    expect(pdfInspectorMock).not.toHaveBeenCalled();
    expect(result.markdown).toBe('# from anydoc');
  });

  it('reports the reading stage then the converting stage, in order', async () => {
    const stages: number[] = [];
    await convertDocument(fakeDocument('csv', 'report.csv'), (stage) => stages.push(stage));
    expect(stages).toEqual([0, 1]);
  });

  it('repeated conversions each call the engine again (no stale caching of results)', async () => {
    const document = fakeDocument('csv', 'report.csv');
    await convertDocument(document, () => {});
    await convertDocument(document, () => {});
    expect(anyDocMock).toHaveBeenCalledTimes(2);
  });

  it('maps a PdfInspector failure through the shared error translator', async () => {
    pdfInspectorMock.mockRejectedValue(Object.assign(new Error('bad pdf'), { code: 'malformed' }));
    await expect(convertDocument(fakeDocument('pdf', 'bad.pdf'), () => {})).rejects.toMatchObject({
      reason: 'parser-failure',
    });
  });

  it('maps an AnyDoc failure through the shared error translator', async () => {
    anyDocMock.mockRejectedValue(Object.assign(new Error('bad docx'), { code: 'encrypted' }));
    await expect(convertDocument(fakeDocument('docx', 'bad.docx'), () => {})).rejects.toMatchObject({
      reason: 'parser-failure',
    });
  });
});

describe('toConversionError', () => {
  it('maps each AnyDoc error code to a distinct, friendly message', () => {
    const codes = ['encrypted', 'unsupported', 'malformed', 'missingPart', 'resourceLimit'];
    const messages = codes.map((code) => toConversionError(Object.assign(new Error('detail'), { code })).message);
    expect(new Set(messages).size).toBe(codes.length);
    for (const message of messages) {
      expect(message.length).toBeGreaterThan(0);
    }
  });

  it('maps every known code to reason "parser-failure"', () => {
    for (const code of ['encrypted', 'unsupported', 'malformed', 'missingPart', 'resourceLimit']) {
      expect(toConversionError(Object.assign(new Error('detail'), { code })).reason).toBe('parser-failure');
    }
  });

  it('treats an error with no code as a WASM/browser failure, not a document problem', () => {
    const result = toConversionError(new Error('Failed to fetch dynamically imported module'));
    expect(result.reason).toBe('browser-unsupported');
  });
});
