import { useState, useEffect, useRef } from 'preact/hooks';
import { PageFlip } from 'page-flip';
import { Workflow } from '../../types/workflow';
import { VoiceService } from '../../lib/voice';

interface Props {
  workflow: Workflow;
  onClose: () => void;
}

export function FlipbookViewer({ workflow, onClose }: Props) {
  const [currentPage, setCurrentPage] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isNarrating, setIsNarrating] = useState(false);
  const bookRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const pageFlip = useRef<PageFlip | null>(null);

  useEffect(() => {
    if (bookRef.current) {
      pageFlip.current = new PageFlip(bookRef.current, {
        width: 600,
        height: 800,
        size: 'stretch',
        minWidth: 400,
        maxWidth: 1000,
        minHeight: 600,
        maxHeight: 1400,
        maxShadowOpacity: 0.5,
        showCover: true,
        mobileScrollSupport: false,
        flippingTime: 800
      });

      const pages = bookRef.current.querySelectorAll('.page');
      pageFlip.current.loadFromHTML(pages as any);

      pageFlip.current.on('flip', (e: any) => {
        const pageIdx = e.data;
        setCurrentPage(pageIdx);
        
        // Auto-narrate if enabled
        if (isNarrating) {
           const stepIdx = pageIdx - 1; // 0 is cover
           if (stepIdx >= 0 && stepIdx < workflow.steps.length) {
              const step = workflow.steps[stepIdx];
              VoiceService.speak(step.description || step.title, 1.0, 1.1); // Friendly voice
           }
        }
      });
    }

    return () => {
      if (pageFlip.current) {
        pageFlip.current.destroy();
      }
    };
  }, [workflow, isNarrating]);

  return (
    <div className="flipbook-overlay">
      <audio 
        ref={audioRef} 
        src="https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" 
        loop 
        autoPlay 
        muted={isMuted} 
      />
      
      <div className="flipbook-header">
        <div className="wf-title">{workflow.title}</div>
        <div className="page-indicator">Page {currentPage + 1} of {workflow.steps.length + 2}</div>
        <div className="controls" style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
          <button 
            className="narrate-btn" 
            onClick={() => setIsNarrating(!isNarrating)} 
            style={{ 
              background: isNarrating ? '#28A745' : 'none', 
              border: '1px solid #444', color: 'white', padding: '4px 10px', borderRadius: '4px', cursor: 'pointer' 
            }}
          >
            {isNarrating ? '🎙️ Narrating...' : '🎙️ Auto-Narrate'}
          </button>
          <button className="mute-btn" onClick={() => setIsMuted(!isMuted)} style={{ background: 'none', border: '1px solid #444', color: 'white', padding: '4px 10px', borderRadius: '4px', cursor: 'pointer' }}>
            {isMuted ? '🔇 Unmute' : '🔊 Mute Ambience'}
          </button>
          <button className="close-btn" onClick={onClose}>&times;</button>
        </div>
      </div>

      <div className="flipbook-wrapper">
        <div className="container-book" ref={bookRef}>
          {/* Cover */}
          <div className="page hard cover">
            <div className="page-content">
              <h1 style={{ color: workflow.brand?.primaryColor || '#0066A7' }}>{workflow.title}</h1>
              <p>Process Documentation</p>
              {workflow.brand?.logoDataUrl && <img src={workflow.brand.logoDataUrl} style={{ maxWidth: '150px' }} />}
              <div className="footer-mark">{workflow.brand?.workspaceName || 'Capture Studio'}</div>
            </div>
          </div>

          {/* Step Pages */}
          {workflow.steps.map((step, idx) => (
            <div className="page" key={step.id}>
              <div className="page-content">
                <div className="page-header">
                  <span className="step-num">{idx + 1}</span>
                  <h3>{step.title}</h3>
                </div>
                {step.screenshotDataUrl && <img src={step.screenshotDataUrl} className="step-image" />}
                <p className="description">{step.description || 'Action required at this step.'}</p>
                {step.branches && step.branches.length > 0 && (
                  <div className="branches-box">
                    <strong>Decision Paths:</strong>
                    {step.branches.map(b => (
                      <div key={b.id} className="branch-item">→ {b.label}</div>
                    ))}
                  </div>
                )}
                <div className="page-footer">{idx + 1}</div>
              </div>
            </div>
          ))}

          {/* Back Cover */}
          <div className="page hard cover-back">
            <div className="page-content">
              <h2>Thank You</h2>
              <p>This process is now complete.</p>
              <div className="footer-mark">{workflow.brand?.footerText || 'Generated with Learning Content Creation Studio'}</div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .flipbook-overlay {
          position: fixed; top: 0; left: 0; right: 0; bottom: 0;
          background: #333; z-index: 2000; display: flex; flex-direction: column;
        }
        .flipbook-header {
          padding: 16px 32px; background: #222; color: #eee;
          display: flex; justify-content: space-between; align-items: center;
        }
        .wf-title { font-weight: bold; font-size: 18px; }
        .close-btn { background: none; border: none; color: white; font-size: 30px; cursor: pointer; }
        
        .flipbook-wrapper {
          flex: 1; display: flex; align-items: center; justify-content: center;
          padding: 40px; overflow: hidden;
        }
        
        .container-book { box-shadow: 0 20px 50px rgba(0,0,0,0.5); }
        .page { background-color: white; overflow: hidden; }
        .page.hard { background-color: #f8f9fa; border: 1px solid #ddd; }
        .page-content {
          padding: 40px; height: 100%; display: flex; flex-direction: column;
          border: 1px solid #eee; box-sizing: border-box;
        }
        
        .cover .page-content {
          justify-content: center; align-items: center; text-align: center;
          background: linear-gradient(135deg, #fff 0%, #f0f0f0 100%);
        }
        
        .page-header { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; }
        .step-num { background: #0066A7; color: white; width: 24px; height: 24px; border-radius: 50%; 
                    display: flex; align-items: center; justify-content: center; font-size: 12px; }
        
        .step-image { width: 100%; max-height: 400px; object-fit: contain; border-radius: 4px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); margin-bottom: 20px; }
        .description { font-size: 16px; line-height: 1.6; color: #444; flex: 1; }
        .page-footer { text-align: center; color: #999; font-size: 12px; padding-top: 10px; }
        
        .branches-box { background: #f0f7ff; padding: 12px; border-radius: 4px; margin-top: 12px; font-size: 13px; }
        .branch-item { margin-top: 4px; color: #0066A7; }
        
        .cover-back .page-content { justify-content: center; align-items: center; }
        .footer-mark { position: absolute; bottom: 20px; color: #999; font-size: 12px; }
      `}</style>
    </div>
  );
}
