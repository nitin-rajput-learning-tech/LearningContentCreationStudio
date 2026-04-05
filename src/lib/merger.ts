import { Workflow, Step } from '../types/workflow';

export function mergeWorkflows(workflows: Workflow[], masterTitle: string): Workflow {
  const allSteps: Step[] = [];
  let currentOrder = 1;

  workflows.forEach((wf, wfIdx) => {
    // Add a section header step for each original workflow
    allSteps.push({
      id: crypto.randomUUID(),
      order: currentOrder++,
      type: 'custom',
      title: `Chapter ${wfIdx + 1}: ${wf.title}`,
      description: wf.description || `Merged from ${wf.title}`,
      screenshotDataUrl: wf.steps[0]?.screenshotDataUrl // Use first screenshot as chapter cover
    });

    wf.steps.forEach(step => {
      allSteps.push({
        ...step,
        id: crypto.randomUUID(), // New ID for the merged version
        order: currentOrder++
      });
    });
  });

  return {
    id: crypto.randomUUID(),
    title: masterTitle,
    description: `Master Guide consolidated from ${workflows.length} processes.`,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    status: 'published',
    steps: allSteps,
    brand: workflows[0]?.brand, // Inherit brand from the first one
    tags: ['master-guide', 'merged']
  };
}
