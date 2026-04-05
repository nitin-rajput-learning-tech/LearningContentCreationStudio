import { StorageProvider, WorkflowStorage } from '../lib/storage-provider';
import { Workflow, Step } from '../types/workflow';
import { FullPageStitcher } from '../lib/export/stitcher';

let currentWorkflowId: string | null = null;
let isRecording = false;

StorageProvider.get(['isRecording', 'currentWorkflowId']).then((result) => {
  isRecording = !!result.isRecording;
  currentWorkflowId = result.currentWorkflowId || null;
});

StorageProvider.onChanged((changes) => {
  if ('isRecording' in changes) isRecording = !!changes.isRecording;
  if ('currentWorkflowId' in changes) currentWorkflowId = changes.currentWorkflowId || null;
});

async function startRecordingFlow() {
  isRecording = true;
  currentWorkflowId = crypto.randomUUID();
  const newWorkflow: Workflow = {
    id: currentWorkflowId,
    title: 'New Process',
    description: '',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    status: 'recording',
    steps: [],
    tags: [],
  };
  await WorkflowStorage.saveWorkflow(newWorkflow);
  await chrome.storage.local.set({ isRecording: true, currentWorkflowId });
  chrome.action.setBadgeText({ text: 'REC' });
  chrome.action.setBadgeBackgroundColor({ color: '#ff0000' });
  return currentWorkflowId;
}

async function stopRecordingFlow() {
  isRecording = false;
  currentWorkflowId = null;
  await chrome.storage.local.set({ isRecording: false, currentWorkflowId: null });
  chrome.action.setBadgeText({ text: '' });
}

chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
  if (request.type === 'START_RECORDING') {
    startRecordingFlow().then((id) => sendResponse({ success: true, workflowId: id }));
    return true;
  }
  if (request.type === 'STOP_RECORDING') {
    stopRecordingFlow().then(() => sendResponse({ success: true }));
    return true;
  }
  if (request.type === 'GET_STATUS') {
    chrome.storage.local.get(['isRecording', 'currentWorkflowId'], (res) => sendResponse(res));
    return true;
  }

  if (request.type === 'RECORD_STEP') {
    if (!isRecording || !currentWorkflowId) return false;
    chrome.tabs.captureVisibleTab(chrome.windows.WINDOW_ID_CURRENT, { format: 'png' }, async (dataUrl) => {
      const wf = await WorkflowStorage.getWorkflow(currentWorkflowId!);
      if (wf) {
        const step: Step = {
          id: crypto.randomUUID(),
          order: wf.steps.length + 1,
          type: request.payload.type,
          title: request.payload.title,
          description: '',
          screenshotDataUrl: dataUrl,
          element: request.payload.element
        };
        wf.steps.push(step);
        await WorkflowStorage.saveWorkflow(wf);
        sendResponse({ success: true });
      }
    });
    return true;
  }

  // PLATINUM: Full Page Multi-Chunk Capture
  if (request.type === 'CAPTURE_CHUNK') {
    chrome.tabs.captureVisibleTab(chrome.windows.WINDOW_ID_CURRENT, { format: 'png' }, (dataUrl) => {
      sendResponse({ dataUrl });
    });
    return true;
  }

  if (request.type === 'FINALIZE_FULL_STEP') {
    const { chunks, totalWidth, totalHeight, viewportHeight, payload } = request;
    FullPageStitcher.stitch(chunks, totalWidth, totalHeight, viewportHeight).then(async (finalUrl) => {
      const wf = await WorkflowStorage.getWorkflow(currentWorkflowId!);
      if (wf) {
          wf.steps.push({
            id: crypto.randomUUID(),
            order: wf.steps.length + 1,
            type: payload.type,
            title: payload.title,
            description: '[Platinum Full-Page Capture]',
            screenshotDataUrl: finalUrl,
            element: payload.element
          });
          await WorkflowStorage.saveWorkflow(wf);
          sendResponse({ success: true });
      }
    });
    return true;
  }

  if (request.type === 'RECORD_VIDEO_BITE') {
    if (!isRecording || !currentWorkflowId) return false;
    
    const frames: string[] = [];
    const captureFrame = () => {
      return new Promise<void>((resolve) => {
        chrome.tabs.captureVisibleTab(chrome.windows.WINDOW_ID_CURRENT, { format: 'jpeg', quality: 30 }, (url) => {
          if (url) frames.push(url);
          resolve();
        });
      });
    };

    (async () => {
      for (let i = 0; i < 8; i++) {
        await captureFrame();
        await new Promise(r => setTimeout(r, 200));
      }
      const wf = await WorkflowStorage.getWorkflow(currentWorkflowId!);
      if (wf) {
        wf.steps.push({
          id: crypto.randomUUID(),
          order: wf.steps.length + 1,
          type: 'custom',
          title: 'Action Burst (Video)',
          description: '[Platinum Motion Capture]',
          screenshotDataUrl: frames[0],
          videoDataUrl: JSON.stringify(frames) // Simple frame stack for demo
        });
        await WorkflowStorage.saveWorkflow(wf);
        sendResponse({ success: true });
      }
    })();
    return true;
  }

  return false;
});
