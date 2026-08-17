import { ACCEPT_ATTRIBUTE, formatInfoForExtension } from './formats';

describe('formatInfoForExtension', () => {
  it('resolves a known extension', () => {
    expect(formatInfoForExtension('pdf')?.format).toBe('pdf');
  });

  it('matches case-insensitively', () => {
    expect(formatInfoForExtension('PDF')?.format).toBe('pdf');
  });

  it('maps legacy .xls onto the xlsx AnyDoc format', () => {
    expect(formatInfoForExtension('xls')?.format).toBe('xlsx');
  });

  it('returns undefined for an unknown extension', () => {
    expect(formatInfoForExtension('txt')).toBeUndefined();
  });
});

describe('ACCEPT_ATTRIBUTE', () => {
  it('lists every supported extension with a leading dot', () => {
    expect(ACCEPT_ATTRIBUTE).toContain('.pdf');
    expect(ACCEPT_ATTRIBUTE).toContain('.docx');
    expect(ACCEPT_ATTRIBUTE).toContain('.csv');
  });
});
