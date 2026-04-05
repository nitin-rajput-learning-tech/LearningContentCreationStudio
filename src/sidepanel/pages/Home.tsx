import { useState, useEffect } from 'preact/hooks';
import { WorkflowStorage } from '../../lib/storage-provider';
import { ExportPanel } from './ExportPanel';
import { Workflow } from '../../types/workflow';

interface HomeProps {
  onOpenWorkflow: (id: string) => void;
}

export function Home({ onOpenWorkflow }: HomeProps) {
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [exportingWorkflow, setExportingWorkflow] = useState<Workflow | null>(null);

  const loadWorkflows = async () => {
    const wfs = await WorkflowStorage.getAllWorkflows();
    // Sort by updated latest first
    wfs.sort((a: any, b: any) => b.updatedAt - a.updatedAt);
    setWorkflows(wfs);
  };

  useEffect(() => {
    loadWorkflows();
    
    // Poll for changes when home is active or listen to storage events
    const interval = setInterval(loadWorkflows, 2000);
    return () => clearInterval(interval);
  }, []);

  const deleteWorkflow = async (id: string, e: Event) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this workflow?')) {
      await WorkflowStorage.deleteWorkflow(id);
      loadWorkflows();
    }
  };

  const duplicateWorkflow = async (id: string, e: Event) => {
    e.stopPropagation();
    const wf = await WorkflowStorage.getWorkflow(id);
    if (!wf) return;
    const clonedWf: Workflow = {
       ...wf,
       id: crypto.randomUUID(),
       title: wf.title + ' (Copy)',
       createdAt: Date.now(),
       updatedAt: Date.now(),
       steps: wf.steps.map((s: any) => ({ ...s, id: crypto.randomUUID() })) // Also clone step IDs theoretically
    };
    await WorkflowStorage.saveWorkflow(clonedWf);
    loadWorkflows();
  };

  const openExport = async (id: string, e: Event) => {
    e.stopPropagation();
    const wf = await WorkflowStorage.getWorkflow(id);
    if (wf) setExportingWorkflow(wf);
  };

  return (
    <div>
      {exportingWorkflow && <ExportPanel workflow={exportingWorkflow} onClose={() => setExportingWorkflow(null)} />}
      <h3 style={{ display: 'flex', justifyContent: 'space-between' }}>
        <span>Your Workflows</span>
      </h3>
      {workflows.length === 0 ? (
        <p>No workflows found. Start recording from the extension popup!</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {workflows.map(wf => (
            <div 
              key={wf.id} 
              className="card" 
              style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
              onClick={() => onOpenWorkflow(wf.id)}
            >
              <div>
                <h4 style={{ margin: '0 0 4px 0' }}>{wf.title || 'Untitled Workflow'}</h4>
                <div style={{ fontSize: '12px', color: '#666' }}>
                  {wf.steps.length} steps • {new Date(wf.createdAt).toLocaleDateString()}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button 
                  className="btn btn-secondary" 
                  style={{ padding: '4px 8px' }}
                  onClick={(e) => duplicateWorkflow(wf.id, e)}
                  title="Duplicate"
                >
                  📋
                </button>
                <button 
                  className="btn btn-primary" 
                  style={{ padding: '4px 8px' }}
                  onClick={(e) => openExport(wf.id, e)}
                  title="Export"
                >
                  🚀
                </button>
                <button 
                  className="btn btn-secondary" 
                  style={{ padding: '4px 8px', color: 'red' }}
                  onClick={(e) => deleteWorkflow(wf.id, e)}
                  title="Delete"
                >
                  🗑
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
