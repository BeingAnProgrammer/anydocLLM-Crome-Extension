import { convertDocument } from '../converter/convert';
import { ACCEPT_ATTRIBUTE } from '../converter/formats';
import { toMarkdownFileName, formatFileSize } from '../converter/filename';
import { validateFile } from '../converter/validate';
import { CONVERSION_STAGES } from '../converter/types';
import type { ConverterState, SelectedDocument } from '../converter/types';
import { aiSiteForHost } from './ai-sites';

function el<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`AnyDoc LLM: missing #${id} in popup.html`);
  return found as T;
}

const panels = {
  idle: el<HTMLElement>('panel-idle'),
  selected: el<HTMLElement>('panel-selected'),
  converting: el<HTMLElement>('panel-converting'),
  completed: el<HTMLElement>('panel-completed'),
  error: el<HTMLElement>('panel-error'),
} satisfies Record<ConverterState, HTMLElement>;

const idleHeading = el<HTMLHeadingElement>('idle-heading');
const idleSubheading = el<HTMLParagraphElement>('idle-subheading');
const idleError = el<HTMLParagraphElement>('idle-error');
const dropzone = el<HTMLElement>('dropzone');
const fileInput = el<HTMLInputElement>('file-input');

const selectedName = el<HTMLParagraphElement>('selected-name');
const selectedSize = el<HTMLParagraphElement>('selected-size');
const convertBtn = el<HTMLButtonElement>('convert-btn');
const chooseAnotherBtn = el<HTMLButtonElement>('choose-another-btn');

const convertingStage = el<HTMLParagraphElement>('converting-stage');
const progressFill = el<HTMLDivElement>('progress-fill');

const resultName = el<HTMLParagraphElement>('result-name');
const resultSize = el<HTMLParagraphElement>('result-size');
const downloadBtn = el<HTMLButtonElement>('download-btn');
const convertAnotherBtn = el<HTMLButtonElement>('convert-another-btn');

const errorMessage = el<HTMLParagraphElement>('error-message');
const retryBtn = el<HTMLButtonElement>('retry-btn');
const errorChooseAnotherBtn = el<HTMLButtonElement>('error-choose-another-btn');

fileInput.accept = ACCEPT_ATTRIBUTE;

let selectedDocument: SelectedDocument | null = null;
let resultMarkdown = '';
let resultFileName = 'document.md';
let downloadUrl: string | null = null;
let isConverting = false;

function showPanel(state: ConverterState): void {
  for (const [key, panel] of Object.entries(panels)) {
    panel.hidden = key !== state;
  }
}

function applyContextualCopy(hostname: string | undefined): void {
  const site = hostname ? aiSiteForHost(hostname) : undefined;
  if (site) {
    idleHeading.textContent = `Convert a document for ${site.name}`;
    idleSubheading.textContent = `Converts locally, then download the Markdown to attach to your ${site.name} chat.`;
  } else {
    idleHeading.textContent = 'Document → Markdown';
    idleSubheading.textContent = 'Convert a document to Markdown, locally in your browser.';
  }
}

function handleFile(file: File): void {
  const result = validateFile(file);
  if (!result.ok) {
    idleError.textContent = result.error.message;
    idleError.hidden = false;
    return;
  }
  idleError.hidden = true;
  selectedDocument = result.document;
  selectedName.textContent = result.document.name;
  selectedSize.textContent = result.document.sizeLabel;
  showPanel('selected');
}

function resetToIdle(): void {
  selectedDocument = null;
  fileInput.value = '';
  idleError.hidden = true;
  showPanel('idle');
}

async function onConvert(): Promise<void> {
  const doc = selectedDocument;
  if (!doc || isConverting) return;

  isConverting = true;
  convertBtn.disabled = true;
  progressFill.style.width = '0%';
  showPanel('converting');

  try {
    const result = await convertDocument(doc, (stageIndex) => {
      convertingStage.textContent = `${CONVERSION_STAGES[stageIndex]}…`;
      progressFill.style.width = stageIndex === 0 ? '35%' : '80%';
    });
    progressFill.style.width = '100%';
    resultMarkdown = result.markdown;
    resultFileName = toMarkdownFileName(doc.name);
    resultName.textContent = resultFileName;
    resultSize.textContent = formatFileSize(new Blob([resultMarkdown]).size);
    showPanel('completed');
  } catch (thrown) {
    const conversionError = thrown as { message: string };
    errorMessage.textContent = conversionError.message;
    showPanel('error');
  } finally {
    isConverting = false;
    convertBtn.disabled = false;
  }
}

function downloadMarkdown(): void {
  if (downloadUrl) URL.revokeObjectURL(downloadUrl);
  const blob = new Blob([resultMarkdown], { type: 'text/markdown' });
  downloadUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = downloadUrl;
  anchor.download = resultFileName;
  anchor.click();
  setTimeout(() => {
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    downloadUrl = null;
  }, 1000);
}

dropzone.addEventListener('click', () => fileInput.click());
dropzone.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    fileInput.click();
  }
});
dropzone.addEventListener('dragover', (event) => {
  event.preventDefault();
  dropzone.classList.add('drag-over');
});
dropzone.addEventListener('dragleave', () => dropzone.classList.remove('drag-over'));
dropzone.addEventListener('drop', (event) => {
  event.preventDefault();
  dropzone.classList.remove('drag-over');
  const file = event.dataTransfer?.files[0];
  if (file) handleFile(file);
});

fileInput.addEventListener('change', () => {
  const file = fileInput.files?.[0];
  if (file) handleFile(file);
});

// No separate listener on chooseFileBtn: it's inside dropzone, so its click
// bubbles up to dropzone's own listener, which opens the file picker once.

convertBtn.addEventListener('click', () => void onConvert());
chooseAnotherBtn.addEventListener('click', resetToIdle);
convertAnotherBtn.addEventListener('click', resetToIdle);
errorChooseAnotherBtn.addEventListener('click', resetToIdle);
retryBtn.addEventListener('click', () => void onConvert());
downloadBtn.addEventListener('click', downloadMarkdown);

chrome.tabs
  .query({ active: true, currentWindow: true })
  .then(([tab]) => {
    const hostname = tab?.url ? new URL(tab.url).hostname : undefined;
    applyContextualCopy(hostname);
  })
  .catch(() => applyContextualCopy(undefined));

showPanel('idle');
