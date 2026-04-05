import { Workflow, BrandConfig } from '../../types/workflow';
import { StorageProvider } from '../storage-provider';

/**
 * Universal Sync Integration (Phase 17-18 - Platinum Update)
 * 
 * Provides transformation logic for seamless 
 * sync to Google Workspace, Microsoft 365, and Gamma.app.
 */

export const UniversalSync = {
  /**
   * Sync to Google Workspace (Docs/Slides) via Rich-Text
   */
  async syncToGoogle(workflow: Workflow, _brand: BrandConfig): Promise<void> {
    const html = this.buildSyncHtml(workflow, 'Google Doc/Slides', '#0066A7');
    await this.copyToClipboard(html, 'Google Workspace');
  },

  /**
   * Sync to Microsoft 365 (Word/PowerPoint) via Rich-Text
   */
  async syncToMicrosoft(workflow: Workflow, _brand: BrandConfig): Promise<void> {
    const html = this.buildSyncHtml(workflow, 'Word/PowerPoint', '#D83B01'); 
    await this.copyToClipboard(html, 'Microsoft 365');
  },

  /**
   * Sync to Gamma.app using their Public API
   */
  async syncToGamma(workflow: Workflow): Promise<void> {
    const { gammaApiKey } = await StorageProvider.get(['gammaApiKey']);
    if (!gammaApiKey) {
      alert('Please set your Gamma API Key in Settings first (Pro/Team required).');
      return;
    }

    // Format content for Gamma AI Generation
    const content = `
      # ${workflow.title}
      ${workflow.description}
      
      ${workflow.steps.map((s, i) => `
      ## Step ${i + 1}: ${s.title}
      ${s.description}
      `).join('\n')}
    `;

    try {
      const response = await fetch('https://public-api.gamma.app/v1.0/generations', {
        method: 'POST',
        headers: {
          'X-API-KEY': String(gammaApiKey),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          source_text: content,
          generation_type: 'presentation'
        })
      });

      const data = await response.json();
      if (data.error) throw new Error(data.error.message || JSON.stringify(data.error));

      // Gamma returns a generationId. In a real app, we would poll.
      // For this demo, we'll inform the user and give them the link if available.
      if (data.gammaUrl || data.url) {
         window.open(data.gammaUrl || data.url, '_blank');
      } else {
         alert('Gamma presentation generation started! Check your Gamma dashboard to view the result.');
      }
    } catch (err: any) {
      console.error('Gamma sync failed', err);
      alert(`Gamma Sync Failed: ${err.message}`);
    }
  },

  /**
   * Builds high-fidelity HTML for syncing to productivity suites.
   */
  buildSyncHtml(workflow: Workflow, targetName: string, themeColor: string): string {
    return `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 800px; margin: auto;">
         <div style="background-color: ${themeColor}; color: white; padding: 20px; border-radius: 8px 8px 0 0; text-align: center;">
            <h1 style="margin: 0; font-size: 24px;">${workflow.title}</h1>
            <p style="margin: 5px 0 0 0; font-size: 12px; opacity: 0.8;">Synced to ${targetName} via Learning Content Creation Studio</p>
         </div>
         <div style="padding: 20px; border: 1px solid #eee; border-top: none; border-radius: 0 0 8px 8px;">
            <p style="font-size: 14px; line-height: 1.6; color: #333;">${workflow.description}</p>
            ${workflow.steps.map((s, i) => `
              <div style="margin-top: 30px; border-bottom: 1px solid #f0f0f0; padding-bottom: 20px;">
                 <h3 style="color: ${themeColor}; margin: 0 0 10px 0;">Step ${i + 1}: ${s.title}</h3>
                 <p style="font-size: 13px; color: #444; line-height: 1.5;">${s.description}</p>
                 ${s.screenshotDataUrl ? `<div style="margin-top: 15px; border: 1px solid #ddd; border-radius: 6px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.05);"><img src="${s.screenshotDataUrl}" style="display: block; width: 100%; max-width: 1000px;" /></div>` : ''}
              </div>
            `).join('')}
         </div>
         <div style="margin-top: 20px; font-size: 10px; color: #999; text-align: center;">
            &copy; ${new Date().getFullYear()} Learning Content Creation Studio. Professional Tier.
         </div>
      </div>
    `;
  },

  async copyToClipboard(html: string, platformName: string): Promise<void> {
    try {
      const type = 'text/html';
      const blob = new Blob([html], { type });
      const data = [new ClipboardItem({ [type]: blob })];
      await navigator.clipboard.write(data);
      alert(`🚀 Platinum Sync: SOP formatted for ${platformName} and copied to clipboard!\n\nYou can now PASTE directly into your ${platformName} document or presentation.`);
    } catch (err) {
      console.error('Clipboard sync failed', err);
      alert('Sync failed. Please ensure the browser supports the Clipboard API.');
    }
  }
};
