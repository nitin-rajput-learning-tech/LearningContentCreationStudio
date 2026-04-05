import { Workflow, Step } from '../types/workflow';

let currentWorkflow: Workflow | null = null;
let currentStepIndex = 0;
let overlayElement: HTMLElement | null = null;

chrome.runtime.onMessage.addListener((message: any, _sender: chrome.runtime.MessageSender, sendResponse: (response?: any) => void) => {
  if (message.type === 'START_TUTORIAL') {
    currentWorkflow = message.workflow;
    currentStepIndex = 0;
    showStep(0);
    sendResponse({ success: true });
    return true;
  }
  return false;
});

function showStep(index: number) {
  if (!currentWorkflow) return;
  const step = currentWorkflow.steps[index];
  if (!step) {
    removeOverlay();
    return;
  }

  currentStepIndex = index;
  createOrUpdateOverlay(step);
}

function createOrUpdateOverlay(step: Step) {
  if (!overlayElement) {
    overlayElement = document.createElement('div');
    overlayElement.id = 'process-capture-player';
    const shadow = overlayElement.attachShadow({ mode: 'open' });
    
    const style = document.createElement('style');
    style.textContent = `
      :host {
        position: fixed;
        top: 0; left: 0; width: 100vw; height: 100vh;
        z-index: 9999999;
        pointer-events: none;
      }
      .spotlight {
        position: absolute;
        box-shadow: 0 0 0 9999px rgba(0,0,0,0.6);
        border: 3px solid #F05A28;
        border-radius: 4px;
        transition: all 0.3s ease;
        pointer-events: none;
      }
      .card {
        position: absolute;
        width: 300px;
        background: white;
        border-radius: 8px;
        box-shadow: 0 10px 25px rgba(0,0,0,0.2);
        padding: 16px;
        pointer-events: auto;
        font-family: sans-serif;
        display: flex;
        flex-direction: column;
        gap: 12px;
        transition: all 0.3s ease;
      }
      .title { font-weight: bold; font-size: 16px; color: #333; }
      .desc { font-size: 14px; color: #666; line-height: 1.4; }
      .controls { display: flex; justify-content: space-between; align-items: center; margin-top: 10px; }
      button { 
        padding: 6px 12px; border: none; border-radius: 4px; cursor: pointer; font-size: 12px; font-weight: bold;
      }
      .btn-primary { background: #0066A7; color: white; }
      .btn-secondary { background: #eee; color: #333; }
      .branch-btn { border: 1px solid #0066A7; background: white; color: #0066A7; width: 100%; text-align: left; }
      .branch-btn:hover { background: #f0f7ff; }
    `;
    shadow.appendChild(style);
    
    const container = document.createElement('div');
    container.innerHTML = `
      <div class="spotlight" id="spotlight"></div>
      <div class="card" id="card">
        <div class="title" id="title"></div>
        <div class="desc" id="desc"></div>
        <div id="branches-container" style="display: flex; flex-direction: column; gap: 4px;"></div>
        <div class="controls">
          <button class="btn-secondary" id="back-btn">Back</button>
          <div style="font-size: 12px; color: #999;" id="step-count"></div>
          <button class="btn-primary" id="next-btn">Next</button>
        </div>
        <button id="close-btn" style="position: absolute; top: 8px; right: 8px; background: none; color: #999; font-size: 16px;">×</button>
      </div>
    `;
    shadow.appendChild(container);
    document.body.appendChild(overlayElement);
    
    shadow.querySelector('#next-btn')?.addEventListener('click', () => showStep(currentStepIndex + 1));
    shadow.querySelector('#back-btn')?.addEventListener('click', () => showStep(currentStepIndex - 1));
    shadow.querySelector('#close-btn')?.addEventListener('click', removeOverlay);
  }

  const shadow = overlayElement.shadowRoot!;
  const spotlight = shadow.querySelector('#spotlight') as HTMLElement;
  const card = shadow.querySelector('#card') as HTMLElement;
  const title = shadow.querySelector('#title') as HTMLElement;
  const desc = shadow.querySelector('#desc') as HTMLElement;
  const stepCount = shadow.querySelector('#step-count') as HTMLElement;
  const branchesContainer = shadow.querySelector('#branches-container') as HTMLElement;

  title.innerText = step.title;
  desc.innerText = step.description || 'Follow the highlighted area.';
  stepCount.innerText = `${currentStepIndex + 1} / ${currentWorkflow!.steps.length}`;

  // Position Spotlight
  if (step.element?.boundingRect) {
    const rect = step.element.boundingRect;
    spotlight.style.display = 'block';
    spotlight.style.top = `${rect.top + window.scrollY}px`;
    spotlight.style.left = `${rect.left + window.scrollX}px`;
    spotlight.style.width = `${rect.width}px`;
    spotlight.style.height = `${rect.height}px`;
    
    // Position Card near spotlight
    card.style.top = `${rect.top + rect.height + window.scrollY + 20}px`;
    card.style.left = `${rect.left + window.scrollX}px`;
    
    // Boundary check for card
    if (rect.top + rect.height + 400 > window.innerHeight + window.scrollY) {
      card.style.top = `${rect.top + window.scrollY - 320}px`;
    }
  } else {
    spotlight.style.display = 'none';
    card.style.top = '50%';
    card.style.left = '50%';
    card.style.transform = 'translate(-50%, -50%)';
  }

  // Handle Branches
  branchesContainer.innerHTML = '';
  if (step.branches && step.branches.length > 0) {
    step.branches.forEach(branch => {
      const btn = document.createElement('button');
      btn.className = 'branch-btn';
      btn.innerText = `Branch: ${branch.label}`;
      btn.onclick = () => {
        const targetIdx = currentWorkflow!.steps.findIndex(s => s.id === branch.targetStepId);
        if (targetIdx !== -1) showStep(targetIdx);
      };
      branchesContainer.appendChild(btn);
    });
  }

  // Visibility
  (shadow.querySelector('#next-btn') as HTMLElement).style.display = 
    (currentStepIndex === currentWorkflow!.steps.length - 1) ? 'none' : 'block';
  (shadow.querySelector('#back-btn') as HTMLElement).style.display = 
    (currentStepIndex === 0) ? 'none' : 'block';
}

function removeOverlay() {
  if (overlayElement) {
    overlayElement.remove();
    overlayElement = null;
  }
}
