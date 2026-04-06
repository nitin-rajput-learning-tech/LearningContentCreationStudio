import { useState, useEffect } from 'preact/hooks';
import { WorkflowStorage, StorageProvider } from '../../lib/storage-provider';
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

    // Listen for storage changes instead of polling every 2s
    const handleChange = (changes: any) => {
      if ('isRecording' in changes || Object.keys(changes).some(k => k.startsWith('wf_'))) {
        loadWorkflows();
      } else {
        // Always reload on any storage change (workflow saves use the IDB adapter
        // so changes come through via the pcs_storage_changed event)
        loadWorkflows();
      }
    };
    StorageProvider.onChanged(handleChange);

    // Also poll once on focus in case the extension popup changed state
    const onFocus = () => loadWorkflows();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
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
        <p className="cascade-item stagger-1" style={{ color: 'var(--text-muted)' }}>No workflows found. Start recording from the extension popup!</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {workflows.map((wf, idx) => (
            <div 
              key={wf.id} 
              className={`card cascade-item stagger-${Math.min(idx + 1, 5)}`} 
              style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px' }}
              onClick={() => onOpenWorkflow(wf.id)}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <h4 style={{ margin: '0 0 4px 0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{wf.title || 'Untitled Workflow'}</h4>
                <div className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  {wf.steps.length} STEPS • {new Date(wf.updatedAt).toLocaleDateString()}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px', marginLeft: '16px' }}>
                <button 
                  className="btn btn-secondary" 
                  style={{ padding: '6px 10px', fontSize: '12px' }}
                  onClick={(e) => duplicateWorkflow(wf.id, e)}
                  title="Duplicate Workflow"
                >
                  CLONE
                </button>
                <button 
                  className="btn" 
                  style={{ padding: '6px 12px', fontSize: '12px' }}
                  onClick={(e) => openExport(wf.id, e)}
                  title="Export Assets"
                >
                  EXPORT
                </button>
                <button 
                  className="btn btn-secondary" 
                  style={{ padding: '6px 10px', fontSize: '12px', color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.2)' }}
                  onClick={(e) => deleteWorkflow(wf.id, e)}
                  title="Delete Forever"
                >
                  DELETE
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
