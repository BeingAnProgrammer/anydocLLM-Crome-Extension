// @vitest-environment jsdom
import { readFileSync } from 'node:fs';

// jsdom's `import.meta.url` isn't a file:// URL, so resolve from cwd instead
// (vitest always runs from the project root).
const popupHtml = readFileSync('src/popup/popup.html', 'utf-8');
const convertDocumentMock = vi.fn();

vi.mock('../converter/convert', () => ({ convertDocument: convertDocumentMock }));

function panel(id: string): HTMLElement {
  const found = document.getElementById(id);
  if (!found) throw new Error(`missing #${id}`);
  return found;
}

/** Loads a fresh popup.ts into a fresh DOM built from the real popup.html body. */
async function loadPopup(activeTabUrl = 'https://example.com/'): Promise<void> {
  document.body.innerHTML = popupHtml.match(/<body>([\s\S]*)<\/body>/)?.[1] ?? '';
  vi.stubGlobal('chrome', {
    tabs: { query: vi.fn().mockResolvedValue([{ url: activeTabUrl }]) },
    runtime: { getURL: (path: string) => path },
  });
  vi.resetModules();
  await import('./popup');
  // Contextual copy is applied after an async chrome.tabs.query — flush it.
  await Promise.resolve();
  await Promise.resolve();
}

function dropFile(file: File): void {
  const event = new Event('drop', { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'dataTransfer', { value: { files: [file] } });
  panel('dropzone').dispatchEvent(event);
}

describe('popup state transitions', () => {
  beforeEach(() => {
    convertDocumentMock.mockReset();
  });

  it('shows generic copy on an unrecognized site', async () => {
    await loadPopup('https://example.com/');
    expect(panel('idle-heading').textContent).toBe('Document → Markdown');
  });

  it('shows contextual copy when opened on a supported AI site', async () => {
    await loadPopup('https://chatgpt.com/c/123');
    expect(panel('idle-heading').textContent).toContain('ChatGPT');
  });

  it('moves from idle to selected on a valid dropped file', async () => {
    await loadPopup();
    dropFile(new File(['hello'], 'report.pdf'));
    expect(panel('panel-idle').hidden).toBe(true);
    expect(panel('panel-selected').hidden).toBe(false);
    expect(panel('selected-name').textContent).toBe('report.pdf');
  });

  it('shows an inline error and stays on the idle panel for an unsupported file', async () => {
    await loadPopup();
    dropFile(new File(['hello'], 'notes.txt'));
    expect(panel('panel-idle').hidden).toBe(false);
    expect(panel('idle-error').hidden).toBe(false);
    expect(panel('idle-error').textContent).toContain("isn't supported");
  });

  it('moves from selected to completed on a successful conversion', async () => {
    convertDocumentMock.mockResolvedValue({ markdown: '# Hello' });
    await loadPopup();
    dropFile(new File(['hello'], 'report.pdf'));
    (panel('convert-btn') as HTMLButtonElement).click();
    await Promise.resolve();
    await Promise.resolve();
    expect(panel('panel-completed').hidden).toBe(false);
    expect(panel('result-name').textContent).toBe('report.md');
  });

  it('moves from selected to error on a failed conversion', async () => {
    convertDocumentMock.mockRejectedValue({ reason: 'parser-failure', message: 'This file is corrupted.' });
    await loadPopup();
    dropFile(new File(['hello'], 'report.pdf'));
    (panel('convert-btn') as HTMLButtonElement).click();
    await Promise.resolve();
    await Promise.resolve();
    expect(panel('panel-error').hidden).toBe(false);
    expect(panel('error-message').textContent).toBe('This file is corrupted.');
  });

  it('disables the convert button while converting and re-enables it after', async () => {
    let resolveConversion!: (value: { markdown: string }) => void;
    convertDocumentMock.mockReturnValue(new Promise((resolve) => (resolveConversion = resolve)));
    await loadPopup();
    dropFile(new File(['hello'], 'report.pdf'));
    const convertBtn = panel('convert-btn') as HTMLButtonElement;
    convertBtn.click();
    await Promise.resolve();
    expect(convertBtn.disabled).toBe(true);
    resolveConversion({ markdown: '# Hi' });
    await Promise.resolve();
    await Promise.resolve();
    expect(convertBtn.disabled).toBe(false);
  });

  it('ignores a second click while a conversion is already in flight', async () => {
    convertDocumentMock.mockReturnValue(new Promise(() => {}));
    await loadPopup();
    dropFile(new File(['hello'], 'report.pdf'));
    const convertBtn = panel('convert-btn') as HTMLButtonElement;
    convertBtn.click();
    convertBtn.click();
    await Promise.resolve();
    expect(convertDocumentMock).toHaveBeenCalledTimes(1);
  });

  it('"Convert another" resets to the idle panel and clears the file input', async () => {
    convertDocumentMock.mockResolvedValue({ markdown: '# Hello' });
    await loadPopup();
    dropFile(new File(['hello'], 'report.pdf'));
    (panel('convert-btn') as HTMLButtonElement).click();
    await Promise.resolve();
    await Promise.resolve();
    (panel('convert-another-btn') as HTMLButtonElement).click();
    expect(panel('panel-idle').hidden).toBe(false);
    expect((panel('file-input') as HTMLInputElement).value).toBe('');
  });
});
