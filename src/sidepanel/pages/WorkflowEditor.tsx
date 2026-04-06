import { useState, useEffect, useRef } from 'preact/hooks';
import { WorkflowStorage } from '../../lib/storage-provider';
import { Workflow, Step } from '../../types/workflow';
import { ExportPanel } from './ExportPanel';
import { ScreenshotEditor } from '../components/ScreenshotEditor';
import { generateAiDescription } from '../../lib/ai';
import { TrainerWaveform } from '../components/TrainerWaveform';
import { OcrService } from '../../lib/ocr-service';
import { TranslatorHub } from '../../lib/translator-hub';
import { DapPlayer } from '../../lib/runtime/dap-player';
import { TtsService } from '../../lib/tts';

interface EditorProps {
  workflowId: string | null;
  onBack: () => void;
}

/** Collapsible tool panel — Studio Minimal Style */
function ToolSection({ title, children }: { title: string; children: any }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ marginTop: '12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--surface-border)', overflow: 'hidden', background: 'rgba(255,255,255,0.01)' }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '10px 16px', background: 'rgba(255,255,255,0.03)', border: 'none',
          cursor: 'pointer', fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)',
          textAlign: 'left', textTransform: 'uppercase', letterSpacing: '0.05em'
        }}
      >
        <span>{title}</span>
        <span style={{ fontSize: '12px' }}>{open ? '−' : '+'}</span>
      </button>
      {open && <div style={{ padding: '16px' }}>{children}</div>}
    </div>
  );
}

export function WorkflowEditor({ workflowId, onBack }: EditorProps) {
  const [workflow, setWorkflow] = useState<Workflow | null>(null);
  const [showExport, setShowExport] = useState(false);
  const [editingScreenshotId, setEditingScreenshotId] = useState<string | null>(null);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [isOcrScanning, setIsOcrScanning] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);

  // Per-step voice recording state
  const recorderRef = useRef<Record<string, MediaRecorder | null>>({});
  const streamRef = useRef<Record<string, MediaStream | null>>({});
  const [activeRecordingStepId, setActiveRecordingStepId] = useState<string | null>(null);
  const [currentRecordingStream, setCurrentRecordingStream] = useState<MediaStream | null>(null);
  const [ocrProgress, setOcrProgress] = useState<{ status: string; p: number } | null>(null);

  useEffect(() => {
    if (workflowId) {
      WorkflowStorage.getWorkflow(workflowId).then((w: any) => {
        if (w) {
          if (!w.docId) {
            w.docId = `PCS-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
            WorkflowStorage.saveWorkflow(w);
          }
          setWorkflow(w);
        }
      });
    }
  }, [workflowId]);

  const updateWorkflowSteps = async (steps: Step[]) => {
    if (!workflow) return;
    const newWf = { ...workflow, steps, updatedAt: Date.now() };
    setWorkflow(newWf);
    await WorkflowStorage.saveWorkflow(newWf);
  };

  const updateTitle = async (e: any) => {
    if (!workflow) return;
    const newWf = { ...workflow, title: e.target.value, updatedAt: Date.now() };
    setWorkflow(newWf);
    await WorkflowStorage.saveWorkflow(newWf);
  };

  const updateStep = (stepId: string, updates: Partial<Step>) => {
    if (!workflow) return;
    updateWorkflowSteps(workflow.steps.map(s => s.id === stepId ? { ...s, ...updates } : s));
  };

  const updateStepDescription = (stepId: string, newDesc: string) => {
    if (!workflow) return;
    updateWorkflowSteps(workflow.steps.map(s => s.id === stepId ? { ...s, description: newDesc } : s));
  };

  const updateQuiz = (stepId: string, quiz: any) => {
    if (!workflow) return;
    updateWorkflowSteps(workflow.steps.map((s: Step) => s.id === stepId ? { ...s, quiz } : s));
  };

  const updateBranches = (stepId: string, branches: any) => {
    if (!workflow) return;
    updateWorkflowSteps(workflow.steps.map((s: Step) => s.id === stepId ? { ...s, branches } : s));
  };

  const generateStepAiDescription = async (stepId: string) => {
    if (!workflow) return;
    const step = workflow.steps.find(s => s.id === stepId);
    if (!step) return;
    try {
      const aiDesc = await generateAiDescription(step);
      updateStepDescription(stepId, aiDesc);
    } catch (err: any) {
      alert(`AI Generation failed: ${err.message}`);
    }
  };

  const generateAllAiDescriptions = async () => {
    if (!workflow || isGeneratingAi) return;
    setIsGeneratingAi(true);
    try {
      const newSteps = [...workflow.steps];
      for (const step of newSteps) {
        if (!step.description || step.description === 'Performing default business action...') {
          step.description = await generateAiDescription(step);
        }
      }
      updateWorkflowSteps(newSteps);
    } catch (err: any) {
      alert(`Batch AI Generation failed: ${err.message}`);
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleNarrate = async (stepId: string) => {
    if (!workflow) return;
    const step = workflow.steps.find(s => s.id === stepId);
    if (!step) return;
    try {
      const config = await TtsService.getConfig();
      const audioUrl = await TtsService.generateSpeech(step.description || step.title, config);
      if (audioUrl) {
        updateWorkflowSteps(workflow.steps.map(s => s.id === stepId ? { ...s, audioDataUrl: audioUrl } : s));
        new Audio(audioUrl).play();
      }
    } catch (err: any) {
      alert(`Narration failed: ${err.message}`);
    }
  };

  const startVoiceRecording = async (stepId: string) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current[stepId] = stream;
      setCurrentRecordingStream(stream);
      const recorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          if (workflow) {
            updateWorkflowSteps(
              workflow.steps.map(s => s.id === stepId ? { ...s, audioDataUrl: reader.result as string } : s)
            );
          }
        };
        reader.readAsDataURL(blob);
        streamRef.current[stepId]?.getTracks().forEach(t => t.stop());
        streamRef.current[stepId] = null;
        setCurrentRecordingStream(null);
        recorderRef.current[stepId] = null;
        setActiveRecordingStepId(null);
      };
      recorder.start();
      recorderRef.current[stepId] = recorder;
      setActiveRecordingStepId(stepId);
    } catch {
      alert('Microphone access denied.');
    }
  };

  const stopVoiceRecording = (stepId: string) => {
    const recorder = recorderRef.current[stepId];
    if (recorder && recorder.state === 'recording') {
      recorder.stop();
    }
  };

  const captureScreenshot = (stepId: string) => {
    chrome.tabs.captureVisibleTab({ format: 'png' }, (dataUrl) => {
      if (!chrome.runtime.lastError) saveScreenshot(stepId, dataUrl);
    });
  };

  const captureFullPage = async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) return;
    chrome.tabs.sendMessage(tab.id, { 
      type: 'INIT_FULL_CAPTURE', 
      payload: { type: 'custom', title: 'FULL PAGE CAPTURE', element: null } 
    }, (res) => {
      if (res?.success) {
        window.location.reload(); // Refresh to show new step
      }
    });
  };

  const saveScreenshot = async (stepId: string, newDataUrl: string) => {
    if (!workflow) return;
    updateWorkflowSteps(workflow.steps.map((s: Step) => s.id === stepId ? { ...s, screenshotDataUrl: newDataUrl } : s));
    setEditingScreenshotId(null);
  };

  const moveStep = (index: number, direction: -1 | 1) => {
    if (!workflow) return;
    const steps = [...workflow.steps];
    if (index + direction < 0 || index + direction >= steps.length) return;
    [steps[index], steps[index + direction]] = [steps[index + direction], steps[index]];
    steps.forEach((s, idx) => s.order = idx + 1);
    updateWorkflowSteps(steps);
  };

  const deleteStep = (stepId: string) => {
    if (!workflow || !window.confirm('Delete this step?')) return;
    const steps = workflow.steps.filter((s: Step) => s.id !== stepId);
    steps.forEach((s, idx) => s.order = idx + 1);
    updateWorkflowSteps(steps);
  };

  const addStep = () => {
    if (!workflow) return;
    const newStep: any = {
      id: crypto.randomUUID(),
      order: workflow.steps.length + 1,
      type: 'manual',
      title: 'New Manual Step',
      description: '',
      screenshotDataUrl: '',
    };
    updateWorkflowSteps([...workflow.steps, newStep]);
  };

  const runOcrScan = async () => {
    if (!workflow || isOcrScanning) return;
    setIsOcrScanning(true);
    try {
      const newSteps = [...workflow.steps];
      for (let i = 0; i < newSteps.length; i++) {
        const step = newSteps[i];
        if (step.screenshotDataUrl && !step.title) {
          const text = await OcrService.scan(step.screenshotDataUrl, (status, p) => {
            setOcrProgress({ status: `STEP ${i+1}/${newSteps.length}: ${status}`, p });
          });
          step.title = text.split('\n')[0].substring(0, 50) || 'Detected Step';
          step.description = text.substring(0, 200);
        }
      }
      updateWorkflowSteps(newSteps);
    } catch (e) {
      alert('OCR failed.');
    } finally {
      setIsOcrScanning(false);
      setOcrProgress(null);
    }
  };

  const runTranslate = async () => {
    if (!workflow || isTranslating) return;
    const lang = prompt('Target language code (en, hi, fr, ja):', 'hi');
    if (!lang) return;
    setIsTranslating(true);
    try {
      const translated = await TranslatorHub.translateWorkflow(workflow, lang);
      setWorkflow(translated);
      await WorkflowStorage.saveWorkflow(translated);
    } catch (err: any) {
      alert(`Translation failed: ${err.message}`);
    } finally {
      setIsTranslating(false);
    }
  };

  if (!workflow) return <div style={{ padding: '48px', textAlign: 'center', fontFamily: 'JetBrains Mono' }}>STUDIO_INIT...</div>;

  return (
    <div className="workflow-editor">
      {showExport && <ExportPanel workflow={workflow} onClose={() => setShowExport(false)} />}

      {/* Row 1: Cockpit Controls */}
      <div className="cascade-item stagger-1" style={{ display: 'flex', alignItems: 'center', marginBottom: '12px', gap: '12px' }}>
        <button className="btn btn-secondary" onClick={onBack} style={{ whiteSpace: 'nowrap', padding: '8px 16px', fontSize: '12px' }}>EXIT STUDIO</button>
        <input
          type="text"
          value={workflow.title}
          onInput={updateTitle}
          placeholder="Workflow Title"
          style={{ flex: 1, fontSize: '16px', fontWeight: '700', padding: '8px 12px', border: 'none', background: 'transparent' }}
        />
      </div>

      {/* Row 2: Action Toolbar */}
      <div className="cascade-item stagger-2" style={{ display: 'flex', gap: '8px', marginBottom: '8px', flexWrap: 'wrap', alignItems: 'center', padding: '4px' }}>
        <button className="btn btn-secondary" onClick={generateAllAiDescriptions} disabled={isGeneratingAi} style={{ fontSize: '10px', padding: '6px 12px' }}>
          {isGeneratingAi ? 'PROCESSING...' : 'AI DESCRIBE'}
        </button>
        <button className="btn btn-secondary" onClick={runOcrScan} disabled={isOcrScanning} style={{ fontSize: '10px', padding: '6px 12px' }}>
          {isOcrScanning ? 'SCANNING...' : 'VISION SCAN'}
        </button>
        <button className="btn btn-secondary" onClick={runTranslate} disabled={isTranslating} style={{ fontSize: '10px', padding: '6px 12px' }}>
          LOCALIZE
        </button>
        <button className="btn btn-secondary" onClick={captureFullPage} style={{ fontSize: '10px', padding: '6px 12px' }}>
           FULL CAPTURE
        </button>
        <button className="btn btn-secondary" style={{ fontSize: '10px', borderColor: 'var(--primary)', color: 'var(--primary)', padding: '6px 12px' }} onClick={() => DapPlayer.start(workflow)}>
          GUIDED TOUR
        </button>
        <button className="btn" style={{ fontSize: '10px', marginLeft: 'auto', padding: '6px 16px' }} onClick={() => setShowExport(true)}>
          EXPORT STUDIO
        </button>
      </div>

      {ocrProgress && (
        <div style={{ marginBottom: '16px', padding: '12px', background: 'rgba(139,92,246,0.1)', borderRadius: '4px', border: '1px solid var(--primary)' }}>
           <div className="mono" style={{ fontSize: '9px', marginBottom: '4px' }}>OCR_VISION_STATUS: {ocrProgress.status.toUpperCase()}</div>
           <div style={{ height: '4px', background: 'rgba(255,255,255,0.1)', borderRadius: '2px', overflow: 'hidden' }}>
              <div style={{ Height: '100%', background: 'var(--primary)', width: `${ocrProgress.p}%`, transition: 'width 0.3s ease' }} />
           </div>
        </div>
      )}

      {/* Step List (Cascade) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {workflow.steps.map((step, index) => (
          <div
            key={step.id}
            className={`card step-card glass cascade-item stagger-${Math.min(index + 3, 5)}`}
            style={{ padding: '16px', overflow: 'hidden' }}
            id={`step-${step.id}`}
          >
            {/* Step header row */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="mono" style={{ fontWeight: '700', fontSize: '14px', color: 'var(--primary)', background: 'rgba(139,92,246,0.1)', padding: '2px 8px', borderRadius: '4px' }}>
                  STEP_{String(index + 1).padStart(2, '0')}
                </span>
                {step.audioDataUrl && <div className="recording-dot" />}
              </div>
              <div style={{ display: 'flex', gap: '4px' }}>
                <button className="btn btn-secondary" onClick={() => generateStepAiDescription(step.id)} title="AI Auto-Describe" style={{ padding: '4px 8px', fontSize: '10px' }}>AUTO</button>
                <button className="btn btn-secondary" onClick={() => moveStep(index, -1)} disabled={index === 0} style={{ padding: '4px 8px', fontSize: '10px' }}>↑</button>
                <button className="btn btn-secondary" onClick={() => moveStep(index, 1)} disabled={index === workflow.steps.length - 1} style={{ padding: '4px 8px', fontSize: '10px' }}>↓</button>
                <button className="btn btn-secondary" onClick={() => deleteStep(step.id)} style={{ padding: '4px 8px', fontSize: '10px', color: '#ef4444' }}>DEL</button>
              </div>
            </div>

            {/* Screenshot area */}
            {step.screenshotDataUrl ? (
              <div style={{ position: 'relative', marginBottom: '16px', borderRadius: 'var(--radius-sm)', overflow: 'hidden', border: '1px solid var(--surface-border)' }}>
                <img src={step.screenshotDataUrl} style={{ width: '100%', display: 'block' }} />
                <div style={{ position: 'absolute', bottom: '8px', right: '8px', display: 'flex', gap: '6px' }}>
                  <button className="btn btn-secondary" onClick={() => setEditingScreenshotId(step.id)} style={{ fontSize: '9px', padding: '3px 8px', background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}>EDIT</button>
                  <button className="btn btn-secondary" onClick={() => captureScreenshot(step.id)} style={{ fontSize: '9px', padding: '3px 8px', background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}>RETAKE</button>
                </div>
              </div>
            ) : (
              <div style={{ padding: '24px', background: 'rgba(255,255,255,0.02)', textAlign: 'center', borderRadius: 'var(--radius-sm)', marginBottom: '16px', border: '1px dashed var(--surface-border)' }}>
                <button className="btn btn-secondary" onClick={() => captureScreenshot(step.id)} style={{ fontSize: '11px' }}>CAPTURE VISUAL</button>
              </div>
            )}

            {/* Content Controls */}
            <div style={{ display: 'grid', gap: '12px' }}>
              <div>
                <label className="mono" style={{ display: 'block', fontSize: '9px', color: 'var(--text-muted)', marginBottom: '4px', textTransform: 'uppercase' }}>Label</label>
                <input
                  value={step.title}
                  onInput={(e: any) => updateStep(step.id, { title: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', fontSize: '13px', background: 'rgba(255,255,255,0.02)' }}
                />
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <label className="mono" style={{ fontSize: '9px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Description</label>
                  <button
                    className="btn btn-secondary"
                    style={{ fontSize: '9px', padding: '2px 8px', textTransform: 'uppercase' }}
                    onClick={() => { if (window.speechSynthesis) { const u = new SpeechSynthesisUtterance(step.description); window.speechSynthesis.speak(u); } }}
                  >
                    Audition
                  </button>
                </div>
                <textarea
                  value={step.description}
                  onInput={(e: any) => updateStepDescription(step.id, e.target.value)}
                  style={{ width: '100%', minHeight: '60px', padding: '8px 12px', fontSize: '12px', background: 'rgba(255,255,255,0.02)' }}
                />
              </div>
            </div>

            {/* Voiceover Section */}
            <ToolSection title="Vocal Narration">
              {activeRecordingStepId === step.id ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <TrainerWaveform stream={currentRecordingStream} />
                  <button className="btn" style={{ fontSize: '10px', background: '#ef4444' }} onClick={() => stopVoiceRecording(step.id)}>STOP & SAVE</button>
                </div>
              ) : (
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <button className="btn btn-secondary" style={{ fontSize: '10px' }} onClick={() => startVoiceRecording(step.id)}>
                    {step.audioDataUrl ? 'RECORD OVER' : 'RECORD VOICEOVER'}
                  </button>
                  <button className="btn btn-secondary" style={{ fontSize: '10px' }} onClick={() => handleNarrate(step.id)}>AI GEN</button>
                  {step.audioDataUrl && <audio src={step.audioDataUrl} controls style={{ height: '24px', flex: 1 }} />}
                </div>
              )}
            </ToolSection>

            {/* Localization Section */}
            <ToolSection title="Localization Hub">
              <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                <select
                  onInput={(e: any) => {
                    const lang = e.target.value; if (!lang) return;
                    const nt = { ...(step.translations || {}), [lang]: { title: step.title, description: step.description } };
                    updateWorkflowSteps(workflow.steps.map(s => s.id === step.id ? { ...s, translations: nt } : s));
                    e.target.value = '';
                  }}
                  style={{ fontSize: '10px', padding: '4px 8px' }}
                >
                  <option value="">+ ADD LANGUAGE</option>
                  <option value="hi">HINDI</option><option value="fr">FRENCH</option><option value="ja">JAPANESE</option>
                </select>
              </div>
              {step.translations && Object.entries(step.translations).map(([lang, data]) => (
                <div key={lang} style={{ marginBottom: '8px', padding: '12px', background: 'rgba(255,255,255,0.02)', borderRadius: '4px', border: '1px solid var(--surface-border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span className="mono" style={{ fontSize: '10px', fontWeight: '700' }}>{lang.toUpperCase()}</span>
                    <button style={{ color: '#ef4444', fontSize: '9px', background: 'none', border: 'none', cursor: 'pointer' }} onClick={() => { const nt = { ...step.translations }; delete nt[lang]; updateStep(step.id, { translations: nt }); }}>REMOVE</button>
                  </div>
                  <input value={data.title} onInput={(e: any) => { const nt = { ...step.translations, [lang]: { ...data, title: e.target.value } }; updateStep(step.id, { translations: nt }); }} style={{ width: '100%', fontSize: '11px', marginBottom: '4px' }} />
                  <textarea value={data.description} onInput={(e: any) => { const nt = { ...step.translations, [lang]: { ...data, description: e.target.value } }; updateStep(step.id, { translations: nt }); }} style={{ width: '100%', fontSize: '11px', minHeight: '40px' }} />
                </div>
              ))}
            </ToolSection>

            {/* Knowledge Section */}
            <ToolSection title="Interactive Quiz">
              {!step.quiz ? (
                <button className="btn btn-secondary" style={{ fontSize: '10px' }} onClick={() => updateQuiz(step.id, { question: 'Quiz Scenario?', options: ['Choice A', 'Choice B'], answerIndex: 0 })}>ADD INTERACTIVE QUIZ</button>
              ) : (
                <div style={{ display: 'grid', gap: '8px' }}>
                  <input value={step.quiz.question} onInput={(e: any) => updateQuiz(step.id, { ...step.quiz!, question: e.target.value })} style={{ width: '100%', fontSize: '11px' }} />
                  {step.quiz.options.map((opt: string, oi: number) => (
                    <div key={oi} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <input type="radio" checked={step.quiz!.answerIndex === oi} onChange={() => updateQuiz(step.id, { ...step.quiz!, answerIndex: oi })} />
                      <input value={opt} onInput={(e: any) => { const no = [...step.quiz!.options]; no[oi] = e.target.value; updateQuiz(step.id, { ...step.quiz!, options: no }); }} style={{ flex: 1, fontSize: '10px' }} />
                    </div>
                  ))}
                  <button className="btn btn-secondary" style={{ fontSize: '9px', color: '#ef4444' }} onClick={() => updateQuiz(step.id, undefined)}>PURGE QUIZ</button>
                </div>
              )}
            </ToolSection>

            {/* Logic Section */}
            <ToolSection title="Adaptive Logic">
              <button className="btn btn-secondary" style={{ fontSize: '10px' }} onClick={() => updateBranches(step.id, [...(step.branches || []), { id: crypto.randomUUID(), label: 'Logic Path...', targetStepId: step.id }])}>ADD BRANCH PATH</button>
            </ToolSection>

            {editingScreenshotId === step.id && (
              <ScreenshotEditor
                initialDataUrl={step.screenshotDataUrl}
                onSave={(data) => saveScreenshot(step.id, data)}
                onCancel={() => setEditingScreenshotId(null)}
              />
            )}
          </div>
        ))}
      </div>

      <div style={{ marginTop: '24px' }}>
        <button
          onClick={addStep}
          style={{ width: '100%', padding: '16px', border: '2px dashed var(--surface-border)', background: 'rgba(255,255,255,0.01)', cursor: 'pointer', borderRadius: 'var(--radius-sm)', color: 'var(--text-muted)', fontSize: '12px', fontWeight: '700' }}
        >
          APPEND MANUAL STEP
        </button>
      </div>
    </div>
  );
}
