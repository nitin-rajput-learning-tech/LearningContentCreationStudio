import { Workflow } from '../../types/workflow';

export function generatePlaywrightScript(workflow: Workflow): string {
  let script = `const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  // Starting at ${workflow.steps[0]?.element?.pageUrl || 'about:blank'}
  await page.goto('${workflow.steps[0]?.element?.pageUrl || 'https://google.com'}');

`;

  workflow.steps.forEach((step, index) => {
    script += `  // Step ${index + 1}: ${step.title}\n`;
    
    if (step.type === 'click' && step.element?.selector) {
      script += `  await page.click('${step.element.selector}');\n`;
    } else if (step.type === 'type' && step.element?.selector) {
      const text = step.element.text || '';
      script += `  await page.fill('${step.element.selector}', '${text.replace(/'/g, "\\'")}');\n`;
    } else if (step.type === 'navigate' && step.element?.pageUrl) {
      script += `  await page.goto('${step.element.pageUrl}');\n`;
    }
    
    script += `  await page.waitForTimeout(500); // Wait for transition\n\n`;
  });

  script += `  console.log('Workflow complete!');
  // await browser.close();
})();
`;

  return script;
}
