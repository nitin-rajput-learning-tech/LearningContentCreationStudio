import { Step, Workflow } from '../../types/workflow';

/**
 * Digital Adoption Platform (DAP) Player (Phase 18)
 * 
 * Provides interactive "In-Situ" guidance by projecting tooltips 
 * onto the live website based on captured selectors.
 */

export interface DapState {
  isPlaying: boolean;
  currentStepIndex: number;
  workflow: Workflow | null;
}

export const DapPlayer = {
  state: {
    isPlaying: false,
    currentStepIndex: -1,
    workflow: null as Workflow | null,
  },

  /**
   * Start a guided tour of a workflow.
   * Smart detection: Sends message if in Sidepanel, projects DOM if in Content Script.
   */
  start(workflow: Workflow) {
    if (typeof chrome !== 'undefined' && chrome.tabs && chrome.tabs.query) {
      // Sidepanel Context: Dispatch to active tab
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]?.id) {
          chrome.tabs.sendMessage(tabs[0].id, { type: 'START_TUTORIAL', workflow });
        }
      });
      return;
    }

    // Content Script Context: Direct Render
    this.state.workflow = workflow;
    this.state.isPlaying = true;
    this.state.currentStepIndex = 0;
    this.showStep(0);
  },

  stop() {
    this.state.isPlaying = false;
    this.state.currentStepIndex = -1;
    this.removeTooltips();
  },

  next() {
    if (this.state.workflow && this.state.currentStepIndex < this.state.workflow.steps.length - 1) {
      this.state.currentStepIndex++;
      this.showStep(this.state.currentStepIndex);
    } else {
      this.stop();
    }
  },

  prev() {
    if (this.state.workflow && this.state.currentStepIndex > 0) {
      this.state.currentStepIndex--;
      this.showStep(this.state.currentStepIndex);
    }
  },

  /**
   * Projects a tooltip onto the target element in the DOM.
   */
  showStep(index: number) {
    if (!this.state.workflow) return;
    const step = this.state.workflow.steps[index];
    this.removeTooltips();

    // Strategy 1: Find by exact selector captured during recording
    let el: HTMLElement | null = null;
    if (step.element?.selector) {
       el = document.querySelector(step.element.selector);
    }

    // Strategy 2: If no exact match, try fuzzy matching by text/tag (Platinum logic)
    if (!el && step.element?.text) {
       const tags = document.getElementsByTagName(step.element.tagName);
       for (const tag of Array.from(tags)) {
         if (tag.textContent?.includes(step.element.text)) {
           el = tag as HTMLElement;
           break;
         }
       }
    }

    this.renderTooltip(step, el, index);
  },

  removeTooltips() {
    const existing = document.getElementById('pcs-dap-overlay');
    if (existing) existing.remove();
  },

  renderTooltip(step: Step, element: HTMLElement | null, index: number) {
    const totalSteps = this.state.workflow?.steps.length || 0;
    const overlay = document.createElement('div');
    overlay.id = 'pcs-dap-overlay';
    
    // Add premium styling (Google Material 3 inspired)
    Object.assign(overlay.style, {
      position: 'fixed',
      zIndex: '10000',
      background: 'white',
      borderRadius: '12px',
      boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
      padding: '20px',
      width: '320px',
      fontFamily: "'Inter', sans-serif",
      border: '1px solid #eee',
      transition: 'all 0.3s ease',
    });

    if (element) {
      const rect = element.getBoundingClientRect();
      overlay.style.top = `${rect.bottom + 10}px`;
      overlay.style.left = `${rect.left}px`;
      
      // Ensure tooltip is on screen
      if (rect.bottom + 10 + 200 > window.innerHeight) {
         overlay.style.top = `${rect.top - 200}px`;
      }

      // Highlight target element
      element.style.outline = '3px solid #0066A7';
      element.style.outlineOffset = '2px';
      
      // Auto-cleanup outline on next step
      const originalOutline = element.style.outline;
      const originalOffset = element.style.outlineOffset;
      const cleanup = () => {
         element.style.outline = originalOutline;
         element.style.outlineOffset = originalOffset;
      };
      this._lastCleanup = cleanup;
    } else {
      // Center if element not found
      overlay.style.top = '50%';
      overlay.style.left = '50%';
      overlay.style.transform = 'translate(-50%, -50%)';
    }

    overlay.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
         <span style="font-size: 10px; text-transform: uppercase; letter-spacing: 1px; color: #666;">Step ${index + 1} of ${totalSteps}</span>
         <button id="pcs-dap-close" style="background: none; border: none; cursor: pointer; font-size: 18px; color: #999;">&times;</button>
      </div>
      <h4 style="margin: 0 0 8px 0; color: #1a1a1a;">${step.title}</h4>
      <p style="margin: 0 0 16px 0; font-size: 13px; color: #444; line-height: 1.5;">${step.description}</p>
      ${!element ? '<div style="background: #fff3e0; padding: 8px; border-radius: 4px; font-size: 11px; color: #e65100; margin-bottom: 12px;">⚠️ Target element not found on this page. Showing general guidance.</div>' : ''}
      <div style="display: flex; gap: 8px; justify-content: flex-end;">
         ${index > 0 ? '<button id="pcs-dap-prev" style="padding: 6px 12px; border-radius: 6px; border: 1px solid #ddd; background: white; cursor: pointer; font-size: 12px;">Previous</button>' : ''}
         <button id="pcs-dap-next" style="padding: 6px 12px; border-radius: 6px; border: none; background: #0066A7; color: white; cursor: pointer; font-size: 12px; font-weight: 500;">
            ${index === totalSteps - 1 ? 'Finish' : 'Next Step'}
         </button>
      </div>
    `;

    document.body.appendChild(overlay);

    // Event Listeners
    document.getElementById('pcs-dap-close')?.addEventListener('click', () => this.stop());
    document.getElementById('pcs-dap-next')?.addEventListener('click', () => {
      if (this._lastCleanup) this._lastCleanup();
      this.next();
    });
    document.getElementById('pcs-dap-prev')?.addEventListener('click', () => {
      if (this._lastCleanup) this._lastCleanup();
      this.prev();
    });
  },

  _lastCleanup: null as (() => void) | null,
};
