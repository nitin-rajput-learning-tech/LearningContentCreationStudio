import { Workflow, BrandConfig } from '../../types/workflow';

/**
 * Google Workspace Sync Integration (Phase 17)
 * 
 * Provides transformation logic for seamless 
 * export to Google Docs and Google Slides.
 */

export const WorkspaceSync = {
  /**
   * Formats a workflow as a Google Doc structured object.
   */
  async formatForGoogleDoc(workflow: Workflow, _brand: BrandConfig): Promise<any[]> {
    const requests: any[] = [];
    
    // Title
    requests.push({
      insertText: {
        text: `${workflow.title}\n`,
        location: { index: 1 }
      }
    });

    // Each Step
    let currIdx = workflow.title.length + 2;
    workflow.steps.forEach((step, i) => {
       const stepText = `Step ${i + 1}: ${step.title}\n${step.description}\n\n`;
       requests.push({
         insertText: {
           text: stepText,
           location: { index: currIdx }
         }
       });
       currIdx += stepText.length;
    });

    return requests;
  },

  /**
   * Formats a workflow as a Google Slides presentation (One step per slide).
   */
  async formatForGoogleSlides(workflow: Workflow, _brand: BrandConfig): Promise<any[]> {
    const requests: any[] = [];

    // Title Slide
    requests.push({
      createSlide: {
        objectId: 'title_slide',
        slideLayoutReference: { predefinedLayout: 'TITLE' }
      }
    });
    
    // Steps
    workflow.steps.forEach((step, i) => {
       const slideId = `step_${i + 1}`;
       requests.push({
         createSlide: {
           objectId: slideId,
           slideLayoutReference: { predefinedLayout: 'TITLE_AND_BODY' }
         }
       });
       
       // Populate Slide Title
       requests.push({
         insertText: {
           objectId: `${slideId}_title`,
           text: `${i + 1}. ${step.title}`
         }
       });

       // Populate Slide Body
       requests.push({
         insertText: {
           objectId: `${slideId}_body`,
           text: step.description
         }
       });
    });

    return requests;
  },

  /**
   * Triggers the "Platinum Sync" process.
   * In a real environment, this would call GAPI.
   * For this Studio, we provide a "Copy to Clipboard" rich-text for manual pasting 
   * into Workspace apps as a premium fallback.
   */
  async triggerRichTextSync(workflow: Workflow): Promise<void> {
    const html = `
      <div style="font-family: Arial, sans-serif;">
         <h1 style="color: #0066A7; text-align: center;">${workflow.title}</h1>
         <p>${workflow.description}</p>
         ${workflow.steps.map((s, i) => `
           <div style="margin-bottom: 20px; border-left: 4px solid #0066A7; padding-left: 15px;">
              <h3 style="margin: 0;">Step ${i + 1}: ${s.title}</h3>
              <p>${s.description}</p>
              ${s.screenshotDataUrl ? `<img src="${s.screenshotDataUrl}" style="max-width: 100%; border-radius: 8px;" />` : ''}
           </div>
         `).join('')}
      </div>
    `;
    
    try {
      const type = 'text/html';
      const blob = new Blob([html], { type });
      const data = [new ClipboardItem({ [type]: blob })];
      await navigator.clipboard.write(data);
      alert('SOP synced to clipboard in High-Fidelity Rich Text! You can now paste directly into Google Docs or Word.');
    } catch (err) {
      console.error('Sync to clipboard failed', err);
    }
  }
};
