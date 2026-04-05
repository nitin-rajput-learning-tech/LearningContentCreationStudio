import { Workflow, BrandConfig } from '../../types/workflow';

export function generateHtmlExport(workflow: Workflow, brand: BrandConfig, options: any = {}): string {
  const layout = options.layout || brand.layout || 'standard';
  const showToC = options.showToC !== false;
  const includeTimestamp = options.includeTimestamp !== false;

  const tocHtml = showToC ? `
    <nav class="toc">
      <h2>Table of Contents</h2>
      <ul>
        ${workflow.steps.map((step, idx) => `
          <li><a href="#step-${step.id}">Step ${idx + 1}: ${step.title || 'Action'}</a></li>
        `).join('')}
      </ul>
    </nav>
  ` : '';

  const stepsHtml = workflow.steps.map((step, index) => {
    if (layout === 'split') {
      return `
        <div class="step-container split" id="step-${step.id}">
          <div class="step-text">
            <div class="step-header">
              <div class="step-number">${index + 1}</div>
              <h3 class="step-title">${step.title || 'Untitled Step'}</h3>
            </div>
            ${step.description ? `<p class="step-desc">${step.description}</p>` : ''}
            ${step.branches && step.branches.length > 0 ? `
              <div class="branching-options">
                <p style="font-weight: bold; font-size: 14px; margin-bottom: 8px;">Decision Path:</p>
                ${step.branches.map((b: any) => `
                  <a href="#step-${b.targetStepId}" class="branch-link">${b.label} &rarr;</a>
                `).join('')}
              </div>
            ` : ''}
          </div>
          <div class="step-media">
            ${step.screenshotDataUrl ? `<img src="${step.screenshotDataUrl}" alt="${step.title}" class="step-img"/>` : '<div class="no-img">No screenshot available</div>'}
          </div>
        </div>
      `;
    } else if (layout === 'compact') {
      return `
        <div class="step-container compact" id="step-${step.id}">
          <div class="step-number">${index + 1}</div>
          <div style="flex: 1">
            <h3 class="step-title">${step.title || 'Untitled Step'}</h3>
            ${step.description ? `<p class="step-desc">${step.description}</p>` : ''}
          </div>
          ${step.screenshotDataUrl ? `<img src="${step.screenshotDataUrl}" alt="${step.title}" class="step-img thumbnail"/>` : ''}
        </div>
      `;
    } else {
      // Standard Stacked
      return `
        <div class="step-container" id="step-${step.id}">
          <div class="step-header">
            <div class="step-number">${index + 1}</div>
            <h3 class="step-title">${step.title || 'Untitled Step'}</h3>
          </div>
          ${step.description ? `<p class="step-desc">${step.description}</p>` : ''}
          ${step.screenshotDataUrl ? `<img src="${step.screenshotDataUrl}" alt="${step.title}" class="step-img"/>` : ''}
          ${step.branches && step.branches.length > 0 ? `
            <div class="branching-options">
              <p style="font-weight: bold; font-size: 14px; margin-bottom: 8px;">Decision Path:</p>
              ${step.branches.map((b: any) => `
                <a href="#step-${b.targetStepId}" class="branch-link">${b.label} &rarr; Go to Step</a>
              `).join('')}
            </div>
          ` : ''}
        </div>
      `;
    }
  }).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${workflow.title}</title>
  <style>
    :root {
      --primary: ${brand.primaryColor || '#0066A7'};
      --secondary: ${brand.secondaryColor || '#666666'};
      --heading: ${brand.headingColor || brand.primaryColor};
      --font: '${brand.fontFamily || 'Inter'}', sans-serif;
    }
    body {
      font-family: var(--font);
      line-height: 1.6;
      color: #333;
      max-width: ${layout === 'split' ? '1200px' : '800px'};
      margin: 0 auto;
      padding: 40px 20px;
      background: #fdfdfd;
    }
    .cover {
      text-align: ${brand.logoAlignment || 'center'};
      padding: 60px 0;
      border-bottom: 2px solid var(--primary);
      margin-bottom: 40px;
    }
    .cover h1 {
      color: var(--heading);
      font-size: 36px;
      margin-bottom: 10px;
    }
    .search-box {
      margin-bottom: 24px;
      width: 100%;
      padding: 12px;
      font-size: 16px;
      border: 1px solid #ddd;
      border-radius: 8px;
    }
    .toc {
      background: #f8f9fa;
      padding: 24px;
      border-radius: 8px;
      margin-bottom: 40px;
      border-left: 4px solid var(--primary);
    }
    .toc h2 { margin-top: 0; font-size: 18px; color: var(--heading); }
    .toc ul { list-style: none; padding: 0; margin: 0; }
    .toc li { margin-bottom: 8px; }
    .toc a { text-decoration: none; color: #0066A7; font-size: 14px; }
    .toc a:hover { text-decoration: underline; }

    .step-container {
      background: white;
      border: 1px solid #eee;
      border-radius: 8px;
      padding: 24px;
      margin-bottom: 32px;
      box-shadow: 0 4px 6px rgba(0,0,0,0.05);
    }
    .step-container.split {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
      align-items: start;
    }
    .step-container.compact {
      display: flex;
      gap: 16px;
      align-items: center;
      padding: 16px;
    }
    .step-header {
      display: flex;
      align-items: center;
      gap: 16px;
      margin-bottom: 16px;
    }
    .step-number {
      background: var(--primary);
      color: white;
      width: 32px;
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      font-weight: bold;
      flex-shrink: 0;
    }
    .step-title {
      margin: 0;
      font-size: 20px;
      color: var(--heading);
    }
    .step-desc {
      color: var(--secondary);
      margin-bottom: 16px;
    }
    .step-img {
      max-width: 100%;
      border: 1px solid #ddd;
      border-radius: 4px;
    }
    .thumbnail {
      max-width: 150px;
      max-height: 100px;
      object-fit: cover;
    }
    .branching-options {
      margin-top: 16px;
      padding: 12px;
      background: #f8f9fa;
      border-radius: 4px;
      border-left: 4px solid var(--primary);
    }
    .branch-link {
      display: inline-block;
      padding: 6px 12px;
      background: white;
      border: 1px solid var(--primary);
      color: var(--primary);
      text-decoration: none;
      border-radius: 4px;
      font-size: 13px;
      font-weight: bold;
      margin-right: 8px;
      margin-bottom: 8px;
    }
    .branch-link:hover {
      background: var(--primary);
      color: white;
    }
    .footer {
      text-align: center;
      margin-top: 60px;
      color: #888;
      font-size: 14px;
      border-top: 1px solid #eee;
      padding-top: 20px;
    }
    @media print {
      body { background: white; padding: 0; }
      .step-container { box-shadow: none; border: none; break-inside: avoid; }
      .search-box, .toc { display: none; }
    }
  </style>
</head>
<body>
  <div class="cover">
    ${brand.logoDataUrl ? `<img src="${brand.logoDataUrl}" alt="${brand.workspaceName} Logo" style="max-height: ${brand.logoSize === 'large' ? '120px' : brand.logoSize === 'small' ? '40px' : '80px'}; margin-bottom: 20px;" />` : ''}
    <h1>${workflow.title}</h1>
    <p>${brand.workspaceName || ''}</p>
    <p>Exported on ${new Date().toLocaleDateString()} ${includeTimestamp ? new Date().toLocaleTimeString() : ''}</p>
  </div>

  <input type="text" class="search-box" id="search" placeholder="Search workflow steps..." oninput="filterSteps()">
  
  ${tocHtml}
  
  <div class="steps-wrapper" id="steps">
    ${stepsHtml}
  </div>

  <script>
    function filterSteps() {
      const q = document.getElementById('search').value.toLowerCase();
      const steps = document.querySelectorAll('.step-container');
      steps.forEach(s => {
        const text = s.innerText.toLowerCase();
        s.style.display = text.includes(q) ? '' : 'none';
      });
    }
  </script>

  ${workflow.steps.some((s: any) => s.quiz) ? `
  <div id="quiz-container" style="margin-top: 40px; padding: 24px; border: 2px solid var(--primary); border-radius: 8px; background: white;">
    <h2 style="color: var(--primary); margin-top: 0;">Knowledge Check</h2>
    <form id="quiz-form">
      ${workflow.steps.filter((s: any) => s.quiz).map((step: any, qIndex: number) => `
        <div class="quiz-question" style="margin-bottom: 24px;">
          <p style="font-size: 16px; font-weight: bold; margin-bottom: 12px;">${qIndex + 1}. ${step.quiz.question}</p>
          ${step.quiz.options.map((opt: string, oIdx: number) => `
            <label style="display: flex; gap: 8px; margin-bottom: 8px; cursor: pointer;">
              <input type="radio" name="q${step.id}" value="${oIdx}" data-correct="${step.quiz.answerIndex === oIdx}" required>
              <span>${opt}</span>
            </label>
          `).join('')}
        </div>
      `).join('')}
      <button type="submit" style="background: var(--primary); color: white; border: none; padding: 12px 24px; border-radius: 4px; cursor: pointer; font-size: 16px; font-weight: bold;">Submit Quiz</button>
    </form>
    <div id="quiz-result" style="margin-top: 20px; font-weight: bold; font-size: 18px; display: none; padding: 12px; border-radius: 4px;"></div>
  </div>
  <script>
    document.getElementById('quiz-form').addEventListener('submit', function(e) {
        e.preventDefault();
        var total = ${workflow.steps.filter((s: any) => s.quiz).length};
        var correct = 0;
        var radios = document.querySelectorAll('input[type="radio"]:checked');
        radios.forEach(function(r) {
            if (r.getAttribute('data-correct') === 'true') {
                correct++;
            }
        });
        var score = Math.round((correct / total) * 100);
        var resultDiv = document.getElementById('quiz-result');
        resultDiv.style.display = 'block';
        
        var passed = score >= ${options?.masteryScore || 70};
        if (passed) {
           resultDiv.style.backgroundColor = '#d4edda';
           resultDiv.style.color = '#155724';
           resultDiv.innerHTML = '✅ Passed! You scored ' + score + '% (' + correct + '/' + total + ')';
        } else {
           resultDiv.style.backgroundColor = '#f8d7da';
           resultDiv.style.color = '#721c24';
           resultDiv.innerHTML = '❌ Did not pass. You scored ' + score + '% (' + correct + '/' + total + ')';
        }
        
        var inputs = document.querySelectorAll('#quiz-form input, #quiz-form button');
        for (var i = 0; i < inputs.length; i++) {
           inputs[i].disabled = true;
        }
        
        if (typeof window.completeScorm === 'function') {
            window.completeScorm(score);
        }
    });
  </script>
  ` : '<script>window.addEventListener("load", function() { if (typeof window.completeScorm === "function") window.completeScorm(100); });</script>'}

  <div class="footer">
    ${brand.footerText || 'Generated with Learning Content Creation Studio'}
  </div>
</body>
</html>`;
}
