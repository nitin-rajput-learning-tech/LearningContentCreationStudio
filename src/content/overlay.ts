import { StorageProvider } from '../lib/storage-provider';

let overlayDiv: HTMLDivElement | null = null;
let recordingIndicator: HTMLDivElement | null = null;
let isRecording = false;

StorageProvider.get(['isRecording']).then((result) => {
  isRecording = !!result.isRecording;
  updateIndicator();
});

StorageProvider.onChanged((changes) => {
  if ('isRecording' in changes) {
    isRecording = !!changes.isRecording;
    updateIndicator();
  }
});

function updateIndicator() {
  if (isRecording) {
    if (!recordingIndicator) {
      recordingIndicator = document.createElement('div');
      recordingIndicator.className = 'process-capture-overlay';
      recordingIndicator.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: #222;
        border-radius: 8px;
        padding: 8px 12px;
        z-index: 999999;
        display: flex;
        align-items: center;
        gap: 12px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        border: 1px solid #444;
      `;
      
      const dot = document.createElement('div');
      dot.style.cssText = `
        width: 12px;
        height: 12px;
        background-color: red;
        border-radius: 50%;
        animation: pulse-red 2s infinite;
      `;
      
      const fullPageBtn = document.createElement('button');
      fullPageBtn.innerText = '📸 Full-Page Scan';
      fullPageBtn.style.cssText = `
        background: #0066A7;
        color: white;
        border: none;
        border-radius: 4px;
        padding: 4px 8px;
        font-size: 11px;
        cursor: pointer;
        font-weight: bold;
      `;
      fullPageBtn.onclick = () => {
        chrome.runtime.sendMessage({ 
          type: 'RECORD_FULL_STEP', 
          payload: { type: 'click', title: 'Full Page Capture' } 
        });
        fullPageBtn.innerText = '⌛ Capturing...';
        fullPageBtn.disabled = true;
        setTimeout(() => {
          fullPageBtn.innerText = '📸 Full-Page Scan';
          fullPageBtn.disabled = false;
        }, 5000); // Reset after typical capture time
      };

      const videoBiteBtn = document.createElement('button');
      videoBiteBtn.innerText = '📹 Record Motion';
      videoBiteBtn.style.cssText = `
        background: #F05A28;
        color: white;
        border: none;
        border-radius: 4px;
        padding: 4px 8px;
        font-size: 11px;
        cursor: pointer;
        font-weight: bold;
      `;
      videoBiteBtn.onclick = () => {
        chrome.runtime.sendMessage({ type: 'RECORD_VIDEO_BITE' });
        videoBiteBtn.innerText = '🎞️ Capturing...';
        videoBiteBtn.disabled = true;
        setTimeout(() => {
          videoBiteBtn.innerText = '📹 Record Motion';
          videoBiteBtn.disabled = false;
        }, 3000);
      };

      recordingIndicator.appendChild(dot);
      recordingIndicator.appendChild(fullPageBtn);
      recordingIndicator.appendChild(videoBiteBtn);

      const style = document.createElement('style');
      style.textContent = `
        @keyframes pulse-red {
          0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(255, 0, 0, 0.7); }
          70% { transform: scale(1); box-shadow: 0 0 0 6px rgba(255, 0, 0, 0); }
          100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(255, 0, 0, 0); }
        }
      `;
      document.head.appendChild(style);
      document.body.appendChild(recordingIndicator);
    }
    recordingIndicator.style.display = 'flex';
  } else {
    if (recordingIndicator) {
      recordingIndicator.style.display = 'none';
    }
  }
}

window.addEventListener('PROCESS_CAPTURE_HIGHLIGHT', (e: any) => {
  if (!isRecording) return;
  const rect = e.detail.rect;
  
  if (!overlayDiv) {
    overlayDiv = document.createElement('div');
    overlayDiv.className = 'process-capture-overlay';
    document.body.appendChild(overlayDiv);
  }
  
  overlayDiv.style.cssText = `
    position: fixed;
    top: ${rect.top}px;
    left: ${rect.left}px;
    width: ${rect.width}px;
    height: ${rect.height}px;
    border: 3px solid #ff0000;
    background-color: rgba(255, 0, 0, 0.1);
    z-index: 999998;
    pointer-events: none;
    transition: all 0.2s ease-out;
  `;
  
  setTimeout(() => {
    if (overlayDiv) {
      overlayDiv.style.opacity = '0';
      setTimeout(() => {
        if (overlayDiv && overlayDiv.parentNode) {
          overlayDiv.parentNode.removeChild(overlayDiv);
          overlayDiv = null;
        }
      }, 200);
    }
  }, 300);
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'HIDE_INDICATOR') {
    if (recordingIndicator) recordingIndicator.style.display = 'none';
    sendResponse({ success: true });
  }
  if (message.type === 'SHOW_INDICATOR') {
    if (isRecording && recordingIndicator) recordingIndicator.style.display = 'block';
    sendResponse({ success: true });
  }
});
