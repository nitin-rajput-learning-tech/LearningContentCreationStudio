import { extractSmartText, generateStepTitle } from '../lib/dom-context';
import { StorageProvider } from '../lib/storage-provider';

let isRecording = false;
let autoPii = false;

StorageProvider.get(['isRecording', 'autoPii']).then((result) => {
  isRecording = !!result.isRecording;
  autoPii = !!result.autoPii;
});

StorageProvider.onChanged((changes) => {
  if ('isRecording' in changes) isRecording = !!changes.isRecording;
  if ('autoPii' in changes) autoPii = !!changes.autoPii;
});

function redactPII(text: string): string {
  if (!autoPii) return text;
  // Emails
  let redacted = text.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[EMAIL-REDACTED]');
  // Credit Cards (Simple 13-16 digits)
  redacted = redacted.replace(/\b(?:\d[ -]*?){13,16}\b/g, '[CC-REDACTED]');
  return redacted;
}

let lastClickTime = 0;

document.addEventListener('click', (e) => {
  if (!isRecording) return;
  
  const now = Date.now();
  if (now - lastClickTime < 500) return; // Debounce clicks
  
  const target = e.target as HTMLElement;
  
  // Ignore clicks on our own extensions UI if we inject any
  if (target.closest('.process-capture-overlay')) return;
  
  lastClickTime = now;
  
  const smartText = redactPII(extractSmartText(target));
  const title = generateStepTitle('click', smartText);
  
  const rect = target.getBoundingClientRect();
  
  // Dispatch custom event for overlay to show highlight
  window.dispatchEvent(new CustomEvent('PROCESS_CAPTURE_HIGHLIGHT', {
    detail: { rect }
  }));

  // Wait a bit for the highlight to render before screenshot
  setTimeout(() => {
    chrome.runtime.sendMessage({
      type: 'RECORD_STEP',
      payload: {
        type: 'click',
        title,
        element: {
          selector: generateSelector(target),
          tagName: target.tagName,
          text: smartText,
          boundingRect: {
            x: rect.x, y: rect.y, width: rect.width, height: rect.height, 
            top: rect.top, right: rect.right, bottom: rect.bottom, left: rect.left, 
            toJSON: () => {}
          },
          pageUrl: window.location.href,
          pageTitle: document.title
        }
      }
    });
  }, 100);
}, true);

// Add typing listener for 'change' or 'blur' on inputs
document.addEventListener('change', (e) => {
  if (!isRecording) return;
  
  const target = e.target as HTMLElement;
  if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement)) return;
  
  const smartText = redactPII(extractSmartText(target));
  const title = generateStepTitle('type', smartText);
  const rect = target.getBoundingClientRect();
  
  chrome.runtime.sendMessage({
    type: 'RECORD_STEP',
    payload: {
      type: 'type',
      title,
      element: {
        selector: generateSelector(target),
        tagName: target.tagName,
        text: smartText,
        boundingRect: {
          x: rect.x, y: rect.y, width: rect.width, height: rect.height, 
          top: rect.top, right: rect.right, bottom: rect.bottom, left: rect.left, 
          toJSON: () => {}
        },
        pageUrl: window.location.href,
        pageTitle: document.title
      }
    }
  });
}, true);


// PLATINUM: Full Page Capture (GoFullPage style)
chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
  if (request.type === 'INIT_FULL_CAPTURE') {
    captureFullPage(request.payload).then(() => sendResponse({ success: true }));
    return true;
  }
  return false;
});

async function captureFullPage(payload: any) {
  const originalScrollTop = window.scrollY;
  const totalHeight = document.documentElement.scrollHeight;
  const viewportHeight = window.innerHeight;
  const viewportWidth = window.innerWidth;
  
  // Hide sticky headers to prevent repetition
  const fixedElements = Array.from(document.querySelectorAll('*'))
    .filter(el => getComputedStyle(el).position === 'fixed' || getComputedStyle(el).position === 'sticky');
  fixedElements.forEach((el: any) => el.style.visibility = 'hidden');

  const chunks: string[] = [];
  let currentY = 0;

  while (currentY < totalHeight) {
    window.scrollTo(0, currentY);
    // Wait for lazy-loading / rendering
    await new Promise(resolve => setTimeout(resolve, 200));

    const response = await chrome.runtime.sendMessage({ type: 'CAPTURE_CHUNK' });
    chunks.push(response.dataUrl);
    
    currentY += viewportHeight;
  }

  // Restore state
  window.scrollTo(0, originalScrollTop);
  fixedElements.forEach((el: any) => el.style.visibility = '');

  // Finalize
  await chrome.runtime.sendMessage({
    type: 'FINALIZE_FULL_STEP',
    chunks,
    totalWidth: viewportWidth,
    totalHeight: totalHeight,
    viewportHeight: viewportHeight,
    payload
  });
}

function generateSelector(element: HTMLElement): string {
  if (element.id) return `#${element.id}`;
  if (element.className && typeof element.className === 'string') {
    const classes = element.className.split(' ').filter(c => c).join('.');
    if (classes) return `${element.tagName.toLowerCase()}.${classes}`;
  }
  return element.tagName.toLowerCase();
}
