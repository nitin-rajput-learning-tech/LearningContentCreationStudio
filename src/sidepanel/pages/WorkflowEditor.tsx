import { useState, useEffect } from 'preact/hooks';
import { WorkflowStorage } from '../../lib/storage-provider';
import { Workflow, Step } from '../../types/workflow';
import { ExportPanel } from './ExportPanel';
import { ScreenshotEditor } from '../components/ScreenshotEditor';
import { generateAiDescription, generateAiQuiz } from '../../lib/ai';
import { StorageProvider } from '../../lib/storage-provider';
import { TrainerWaveform } from '../components/TrainerWaveform';
import { OcrService } from '../../lib/ocr-service';
import { VoiceService } from '../../lib/voice';
import { TranslatorHub } from '../../lib/translator-hub';
import { DapPlayer } from '../../lib/runtime/dap-player';
import { TtsService } from '../../lib/tts';

interface EditorProps {
  workflowId: string | null;
  onBack: () => void;
}

export function WorkflowEditor({ workflowId, onBack }: EditorProps) {
  const [workflow, setWorkflow] = useState<Workflow | null>(null);
  const [showExport, setShowExport] = useState(false);
  const [editingScreenshotId, setEditingScreenshotId] = useState<string | null>(null);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);

  useEffect(() => {
    if (workflowId) {
      WorkflowStorage.getWorkflow(workflowId).then((w: any) => {
        if (w) {
          // Platinum Upgrade: Ensure Doc ID exists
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
    const steps = workflow.steps.map(s => s.id === stepId ? { ...s, ...updates } : s);
    updateWorkflowSteps(steps);
  };

  const updateStepDescription = (stepId: string, newDesc: string) => {
    if (!workflow) return;
    const steps = workflow.steps.map(s => s.id === stepId ? { ...s, description: newDesc } : s);
    updateWorkflowSteps(steps);
  };

  const updateQuiz = (stepId: string, quiz: any) => {
    if (!workflow) return;
    const steps = workflow.steps.map((s: Step) => s.id === stepId ? { ...s, quiz } : s);
    updateWorkflowSteps(steps);
  };

  const updateBranches = (stepId: string, branches: any) => {
    if (!workflow) return;
    const steps = workflow.steps.map((s: Step) => s.id === stepId ? { ...s, branches } : s);
    updateWorkflowSteps(steps);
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

  const startGuidedTour = () => {
    if (!workflow) return;
    alert('🚀 Starting Interactive Guided Tour...\n\nIn the production browser, this will overlay step-by-step tooltips directly on the target website.');
    DapPlayer.start(workflow);
  };

  const handleNarrate = async (stepId: string) => {
    if (!workflow) return;
    const step = workflow.steps.find(s => s.id === stepId);
    if (!step) return;

    try {
      const config = await TtsService.getConfig();
      const audioUrl = await TtsService.generateSpeech(step.description || step.title, config);
      
      if (audioUrl) {
        // Update step with audio URL for persistent playback in this session
        const newSteps = workflow.steps.map(s => s.id === stepId ? { ...s, audioDataUrl: audioUrl } : s);
        updateWorkflowSteps(newSteps);
        
        // Auto-play the new clip
        const audio = new Audio(audioUrl);
        audio.play();
      }
    } catch (err: any) {
      alert(`Narration failed: ${err.message}`);
    }
  };

  const captureScreenshot = (stepId: string) => {
    chrome.tabs.captureVisibleTab({ format: 'png' }, (dataUrl) => {
      if (!chrome.runtime.lastError) saveScreenshot(stepId, dataUrl);
    });
  };

  const handleImageUpload = (e: any, stepId: string) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => saveScreenshot(stepId, ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const saveScreenshot = async (stepId: string, newDataUrl: string) => {
    if (!workflow) return;
    const steps = workflow.steps.map((s: Step) => s.id === stepId ? { ...s, screenshotDataUrl: newDataUrl } : s);
    updateWorkflowSteps(steps);
    setEditingScreenshotId(null);
  };

  const moveStep = (index: number, direction: -1 | 1) => {
    if (!workflow) return;
    const steps = [...workflow.steps];
    if (index + direction < 0 || index + direction >= steps.length) return;
    const temp = steps[index];
    steps[index] = steps[index + direction];
    steps[index + direction] = temp;
    steps.forEach((s, idx) => s.order = idx + 1);
    updateWorkflowSteps(steps);
  };

  const deleteStep = (stepId: string) => {
    if (!workflow || !window.confirm("Delete this step?")) return;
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
    };
    updateWorkflowSteps([...workflow.steps, newStep]);
  };

  if (!workflow) return <div>Loading Studio Session...</div>;

  return (
    <div className="workflow-editor">
      {showExport && <ExportPanel workflow={workflow} onClose={() => setShowExport(false)} />}
      
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '16px', gap: '8px' }}>
        <button className="btn btn-secondary" onClick={onBack}>&larr; Exit</button>
        <input 
          type="text" 
          value={workflow.title} 
          onInput={updateTitle}
          style={{ flex: 1, fontSize: '18px', fontWeight: 'bold', padding: '4px', border: '1px solid #ccc', borderRadius: '4px' }}
        />
        <button 
          className="btn btn-secondary" 
          onClick={generateAllAiDescriptions} 
          disabled={isGeneratingAi}
          style={{ fontSize: '11px', whiteSpace: 'nowrap' }}
        >
          {isGeneratingAi ? '✨ Writing...' : '✨ Master Magic Write'}
        </button>
        <button 
          className="btn btn-secondary" 
          style={{ fontSize: '11px', whiteSpace: 'nowrap', border: '1px solid #FFD700' }}
          onClick={async () => {
            setIsGeneratingAi(true);
            try {
              for (const step of workflow.steps) {
                 if (step.screenshotDataUrl && !step.title) {
                    const text = await OcrService.scan(step.screenshotDataUrl);
                    step.title = text.split('\n')[0].substring(0, 50) || "Detected Step";
                    step.description = text.substring(0, 200);
                 }
              }
              await WorkflowStorage.saveWorkflow(workflow);
            } catch (e) {
              console.error(e);
            } finally {
              setIsGeneratingAi(false);
            }
          }}
        >
           ✨ Vision Scan
        </button>
         <button 
           className="btn btn-secondary" 
           style={{ fontSize: '11px', whiteSpace: 'nowrap', border: '1px solid #00AAFF' }}
           onClick={async () => {
              const lang = prompt("Enter target language code (e.g., hi, fr, es, de, ja):", "hi");
              if (!lang || !workflow) return;
              setIsGeneratingAi(true);
              try {
                const translated = await TranslatorHub.translateWorkflow(workflow, lang);
                setWorkflow(translated);
                await WorkflowStorage.saveWorkflow(translated);
              } finally {
                setIsGeneratingAi(false);
              }
           }}
         >
            🌍 Global Translate
         </button>
         <button 
           className="btn btn-secondary" 
           style={{ fontSize: '11px', whiteSpace: 'nowrap', border: '1px solid #4caf50', color: '#4caf50' }}
           onClick={startGuidedTour}
         >
            ▶️ Play Guided Tour
         </button>
         <button className="btn" style={{ backgroundColor: '#0066A7' }} onClick={() => setShowExport(true)}>EXPORT</button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', minHeight: '1000px' }}>
        {workflow.steps.map((step, index) => (
          <div 
            key={step.id} 
            className="card step-card glass" 
            style={{ borderLeft: '4px solid #8b5cf6', minHeight: '200px' }}
            id={`step-${step.id}`}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
               <div style={{ fontWeight: 'bold', fontSize: '16px' }}>Step {index + 1}</div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={() => handleNarrate(step.id)} title="Narrate with AI" style={{ background: '#7C3AED', color: 'white', border: 'none', borderRadius: '4px', padding: '2px 6px' }}>📢</button>
                <button onClick={() => generateStepAiDescription(step.id)} title="AI Magic Write">✨</button>
                <button onClick={() => moveStep(index, -1)} disabled={index === 0}>↑</button>
                <button onClick={() => moveStep(index, 1)} disabled={index === workflow.steps.length - 1}>↓</button>
                <button onClick={() => deleteStep(step.id)} style={{ color: 'red' }}>🗑</button>
              </div>
            </div>

            {step.screenshotDataUrl ? (
              <div style={{ position: 'relative', marginBottom: '12px', minHeight: '150px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px' }}>
                <img 
                  src={step.screenshotDataUrl} 
                  loading="lazy"
                  style={{ width: '100%', borderRadius: '8px', display: 'block', border: '1px solid var(--surface-border)' }} 
                />
                <div style={{ position: 'absolute', top: '8px', right: '8px', display: 'flex', gap: '4px' }}>
                   <button className="btn btn-secondary" onClick={() => setEditingScreenshotId(step.id)}>✏️ Edit</button>
                   <button className="btn btn-secondary" onClick={() => captureScreenshot(step.id)}>📸 Retake</button>
                </div>
              </div>
            ) : (
              <div style={{ padding: '20px', background: '#f5f5f5', textAlign: 'center', borderRadius: '4px', marginBottom: '12px', border: '1px dashed #ccc' }}>
                <button className="btn btn-secondary" style={{ marginBottom: '8px' }} onClick={() => captureScreenshot(step.id)}>📸 Capture Visible Tab</button>
                <div style={{ fontSize: '11px', color: '#666' }}>OR</div>
                <input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, step.id)} style={{ fontSize: '11px', marginTop: '8px' }} />
              </div>
            )}

             <div style={{ marginBottom: '12px' }}>
               <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', marginBottom: '4px' }}>Step Title</label>
               <input 
                 value={step.title} 
                 onInput={(e: any) => updateStep(step.id, { title: e.target.value })}
                 style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
               />
             </div>

             {step.audioDataUrl && (
               <div style={{ marginBottom: '12px', padding: '8px', background: '#f5f5f5', borderRadius: '4px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '12px' }}>🎧 Audio Clip:</span>
                  <audio src={step.audioDataUrl} controls style={{ height: '30px', flex: 1 }} />
               </div>
             )}

            <div style={{ marginBottom: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label style={{ display: 'block', fontSize: '12px', color: '#666' }}>Description</label>
                <div style={{ display: 'flex', gap: '4px' }}>
                   <button 
                    style={{ fontSize: '10px', background: 'none', border: '1px solid #ccc', borderRadius: '4px' }}
                    onClick={() => VoiceService.startListening((text: string) => updateStepDescription(step.id, text), (err: any) => console.error(err))}
                   >🎙️ Dictate</button>
                   <button 
                    style={{ fontSize: '10px', background: 'none', border: '1px solid #ccc', borderRadius: '4px' }}
                    onClick={() => VoiceService.speak(step.description)}
                   >🔊 Listen</button>
                </div>
              </div>
              <textarea 
                value={step.description} 
                onInput={(e: any) => updateStepDescription(step.id, e.target.value)}
                style={{ width: '100%', minHeight: '60px', padding: '6px' }}
              />
            </div>

            {/* Tool 9: Localization Studio */}
            <div style={{ marginTop: '16px', background: '#f0f7ff', padding: '12px', borderRadius: '8px', border: '1px solid #d0e4ff' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <strong style={{ fontSize: '13px' }}>🌍 Tool 9: Localization Studio (Side-by-Side)</strong>
                <select 
                  onInput={(e: any) => {
                    if (!e.target.value) return;
                    const newTrans = { ...(step.translations || {}) };
                    newTrans[e.target.value] = { title: step.title, description: step.description };
                    updateWorkflowSteps(workflow.steps.map(s => s.id === step.id ? { ...s, translations: newTrans } : s));
                  }}
                  style={{ fontSize: '11px' }}
                >
                  <option value="">+ Add Lang...</option>
                  <option value="hi">Hindi</option>
                  <option value="mr">Marathi</option>
                  <option value="kn">Kannada</option>
                </select>
              </div>
              {step.translations && Object.entries(step.translations).map(([lang, data]) => (
                <div key={lang} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '8px', padding: '8px', background: 'white', borderRadius: '4px' }}>
                   <div style={{ fontSize: '11px', color: '#888' }}>
                     <strong>EN:</strong> {step.title.substring(0, 30)}...
                   </div>
                   <div>
                     <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <strong style={{ fontSize: '10px' }}>{lang.toUpperCase()}</strong>
                        <button onClick={() => {
                          const nt = { ...step.translations };
                          delete nt[lang];
                          updateWorkflowSteps(workflow.steps.map(s => s.id === step.id ? { ...s, translations: nt } : s));
                        }} style={{ border: 'none', background: 'none', color: 'red', fontSize: '10px' }}>× Remove</button>
                     </div>
                     <input value={data.title} onInput={(e: any) => {
                        const nt = { ...step.translations, [lang]: { ...data, title: e.target.value } };
                        updateWorkflowSteps(workflow.steps.map(s => s.id === step.id ? { ...s, translations: nt } : s));
                     }} style={{ width: '100%', fontSize: '11px', marginBottom: '2px' }} />
                     <textarea value={data.description} onInput={(e: any) => {
                        const nt = { ...step.translations, [lang]: { ...data, description: e.target.value } };
                        updateWorkflowSteps(workflow.steps.map(s => s.id === step.id ? { ...s, translations: nt } : s));
                     }} style={{ width: '100%', fontSize: '11px', minHeight: '40px' }} />
                   </div>
                </div>
              ))}
            </div>

            {/* Tool 10: Voiceover Studio */}
            <div style={{ marginTop: '12px', background: '#fff9f0', padding: '12px', borderRadius: '8px', border: '1px solid #ffe8cc' }}>
               <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                 <strong style={{ fontSize: '13px' }}>🎙️ Tool 10: Voiceover Studio</strong>
                 <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    {step.audioDataUrl && <button className="btn btn-secondary" onClick={() => updateWorkflowSteps(workflow.steps.map(s => s.id === step.id ? { ...s, audioDataUrl: undefined } : s))}>Delete</button>}
                    <button 
                      className="btn" 
                      style={{ fontSize: '11px', padding: '4px 8px', background: '#F05A28', color: 'white', border: 'none' }}
                      onClick={async () => {
                        try {
                          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                          // Set local stream for waveform feedback
                          (window as any).currentStream = stream;
                          
                          const recorder = new MediaRecorder(stream);
                          const chunks: any[] = [];
                          recorder.ondataavailable = e => chunks.push(e.data);
                          recorder.onstop = () => {
                            const blob = new Blob(chunks, { type: 'audio/webm' });
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              updateWorkflowSteps(workflow.steps.map(s => s.id === step.id ? { ...s, audioDataUrl: reader.result as string } : s));
                            };
                            reader.readAsDataURL(blob);
                            (window as any).currentStream = null;
                            stream.getTracks().forEach(t => t.stop());
                          };

                          if (confirm("Recording... (Check Waveform above) Click OK to save.")) {
                            recorder.stop();
                          } else {
                            recorder.start();
                          }
                        } catch (e) {
                          alert("Microphone access denied.");
                        }
                      }}
                    >
                      {step.audioDataUrl ? '🔴 Re-record' : '🎙️ Record Narration'}
                    </button>
                 </div>
               </div>
               
               <div style={{ marginTop: '8px', display: 'flex', justifyContent: 'center' }}>
                  <TrainerWaveform stream={(window as any).currentStream} />
               </div>

               {step.audioDataUrl && (
                 <audio controls src={step.audioDataUrl} style={{ width: '100%', height: '30px', marginTop: '8px' }} />
               )}
            </div>

            {/* Knowledge Check (Quiz) - Tool 6 */}
            <div style={{ marginTop: '12px', background: '#f9f9f9', padding: '12px', borderRadius: '8px', border: '1px solid #eee' }}>
               <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <strong style={{ fontSize: '13px', color: '#0066A7' }}>🎓 Tool 6: Knowledge Check (Quiz)</strong>
                  <div style={{ display: 'flex', gap: '4px' }}>
                     <button 
                       className="btn btn-secondary" 
                       style={{ fontSize: '10px', background: '#e1f5fe' }} 
                       onClick={async () => {
                         const { geminiKey } = await StorageProvider.get(['geminiKey']);
                         if (!geminiKey) return alert("Gemini Key needed for AI Quiz Forge");
                         setIsGeneratingAi(true);
                         try {
                           const quiz = await generateAiQuiz(step, String(geminiKey));
                           updateQuiz(step.id, quiz);
                         } finally { setIsGeneratingAi(false); }
                       }}
                      >✨ AI Quiz Forge</button>
                     {!step.quiz ? (
                        <button className="btn btn-secondary" style={{ fontSize: '10px' }} onClick={() => updateQuiz(step.id, { question: 'Scenario Quiz Question?', options: ['Option A', 'Option B'], answerIndex: 0 })}>+ Add Quiz</button>
                     ) : (
                        <button style={{ background: 'none', border: 'none', color: 'red', fontSize: '10px' }} onClick={() => updateQuiz(step.id, undefined)}>Remove Quiz</button>
                     )}
                  </div>
               </div>
               {step.quiz && (
                 <div>
                    <input value={step.quiz.question} onInput={(e: any) => updateQuiz(step.id, { ...step.quiz, question: e.target.value })} style={{ width: '100%', marginBottom: '8px', fontSize: '12px' }} placeholder="The scenario question..." />
                    {step.quiz.options.map((opt: string, oi: number) => (
                      <div key={oi} style={{ display: 'flex', gap: '8px', marginBottom: '4px', alignItems: 'center' }}>
                         <input type="radio" name={`q-${step.id}`} checked={step.quiz!.answerIndex === oi} onChange={() => updateQuiz(step.id, { ...step.quiz, answerIndex: oi })} />
                         <input value={opt} onInput={(e: any) => {
                           const no = [...step.quiz!.options];
                           no[oi] = e.target.value;
                           updateQuiz(step.id, { ...step.quiz, options: no });
                         }} style={{ flex: 1, fontSize: '11px' }} />
                         <button onClick={() => updateQuiz(step.id, { ...step.quiz, options: step.quiz!.options.filter((_: any, i: number) => i !== oi) })} style={{ color: 'red' }}>×</button>
                      </div>
                    ))}
                    <button className="btn btn-secondary" style={{ fontSize: '10px' }} onClick={() => updateQuiz(step.id, { ...step.quiz, options: [...step.quiz!.options, 'New Option'] })}>+ Add Option</button>
                 </div>
               )}
            </div>

            {/* Logic Engine (Branching) */}
            <div style={{ marginTop: '16px', borderTop: '1px dashed #ccc', paddingTop: '12px' }}>
               <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                 <strong style={{ fontSize: '13px' }}>🌿 Tool 3: Logic Engine (Branching)</strong>
                 <button className="btn btn-secondary" style={{ fontSize: '10px' }} onClick={() => updateBranches(step.id, [...(step.branches || []), { id: crypto.randomUUID(), label: 'Condition', targetStepId: step.id }])}>+ Add Path</button>
               </div>
               {step.branches?.map((branch, bIdx) => (
                 <div key={branch.id} style={{ display: 'flex', gap: '4px', marginTop: '4px' }}>
                    <input value={branch.label} onInput={(e: any) => {
                      const nb = [...step.branches!];
                      nb[bIdx].label = e.target.value;
                      updateBranches(step.id, nb);
                    }} style={{ flex: 1, fontSize: '11px' }} />
                    <select value={branch.targetStepId} onInput={(e: any) => {
                      const nb = [...step.branches!];
                      nb[bIdx].targetStepId = e.target.value;
                      updateBranches(step.id, nb);
                    }} style={{ fontSize: '11px' }}>
                      {workflow.steps.map(s => <option key={s.id} value={s.id}>Step {s.order}</option>)}
                    </select>
                    <button onClick={() => updateBranches(step.id, step.branches!.filter((_, i) => i !== bIdx))} style={{ color: 'red' }}>×</button>
                 </div>
               ))}
            </div>

            {/* Screenshot Editor Integration */}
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

      <div style={{ marginTop: '20px', textAlign: 'center' }}>
        <button onClick={addStep} style={{ width: '100%', padding: '12px', border: '2px dashed #ccc', background: 'none', cursor: 'pointer' }}>➕ Add Manual Instruction Step</button>
      </div>
    </div>
  );
}
