const startBtn = document.getElementById('start-btn') as HTMLButtonElement;
const stopBtn = document.getElementById('stop-btn') as HTMLButtonElement;
const statusText = document.getElementById('status-text') as HTMLParagraphElement;

function updateUI(isRecording: boolean) {
  if (isRecording) {
    document.body.classList.add('recording');
    startBtn.style.display = 'none';
    stopBtn.style.display = 'block';
    statusText.textContent = 'Recording active. Click anywhere in the browser.';
  } else {
    document.body.classList.remove('recording');
    startBtn.style.display = 'block';
    stopBtn.style.display = 'none';
    statusText.textContent = 'Click to start capturing.';
  }
}

// Initial status check
chrome.runtime.sendMessage({ type: 'GET_STATUS' }, (response) => {
  if (response) {
    updateUI(response.isRecording);
  }
});

startBtn.addEventListener('click', () => {
  chrome.runtime.sendMessage({ type: 'START_RECORDING' }, (response) => {
    if (response && response.success) {
      updateUI(true);
    }
  });
});

stopBtn.addEventListener('click', () => {
  chrome.runtime.sendMessage({ type: 'STOP_RECORDING' }, (response) => {
    if (response && response.success) {
      updateUI(false);
      // Optional: open the sidepanel or editor
      // For now, in Phase 1, we just stop recording.
      statusText.textContent = 'Recording stopped. Open IndexedDB to inspect data.';
    }
  });
});

document.getElementById('view-btn')!.addEventListener('click', async () => {
  // @ts-ignore
  if (chrome.sidePanel && chrome.sidePanel.open) {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.id) {
      // @ts-ignore
      chrome.sidePanel.open({ windowId: tab.windowId });
      window.close();
      return;
    }
  }
  
  // Fallback to opening full tab for older browsers
  chrome.tabs.create({ url: chrome.runtime.getURL('src/sidepanel/index.html') });
});
