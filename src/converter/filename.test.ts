import { formatFileSize, toMarkdownFileName } from './filename';

describe('toMarkdownFileName', () => {
  it('swaps the extension for .md', () => {
    expect(toMarkdownFileName('report.pdf')).toBe('report.md');
  });

  it('handles multiple dots in the name', () => {
    expect(toMarkdownFileName('q3.final.report.docx')).toBe('q3.final.report.md');
  });

  it('handles a name with no extension', () => {
    expect(toMarkdownFileName('README')).toBe('README.md');
  });
});

describe('formatFileSize', () => {
  it('formats bytes', () => {
    expect(formatFileSize(500)).toBe('500 B');
  });

  it('formats kilobytes', () => {
    expect(formatFileSize(48 * 1024)).toBe('48.0 KB');
  });

  it('formats megabytes', () => {
    expect(formatFileSize(4.2 * 1024 * 1024)).toBe('4.2 MB');
  });
});
