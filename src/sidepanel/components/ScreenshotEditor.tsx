import { useState, useRef, useEffect } from 'preact/hooks';

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
}

interface ScreenshotEditorProps {
  initialDataUrl: string;
  onSave: (newDataUrl: string) => void;
  onCancel: () => void;
}

export function ScreenshotEditor({ initialDataUrl, onSave, onCancel }: ScreenshotEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [imageObject, setImageObject] = useState<HTMLImageElement | null>(null);
  const [rects, setRects] = useState<Rect[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPoint, setStartPoint] = useState<{x: number, y: number} | null>(null);
  const [currentRect, setCurrentRect] = useState<Rect | null>(null);
  const [activeTool, setActiveTool] = useState<'redact' | 'highlight' | 'blur'>('redact');

  const colors = {
    redact: '#020617', // Bipolar Deep
    highlight: 'rgba(139, 92, 246, 0.3)', // Studio Violet
    blur: 'rgba(255, 255, 255, 0)'
  };

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      setImageObject(img);
      redraw(img, rects, null);
    };
    img.src = initialDataUrl;
  }, [initialDataUrl]);

  useEffect(() => {
    if (imageObject) {
      redraw(imageObject, rects, currentRect);
    }
  }, [rects, currentRect, imageObject]);

  const redraw = (img: HTMLImageElement, savedRects: Rect[], drawingRect: Rect | null) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (canvas.width !== img.width || canvas.height !== img.height) {
      canvas.width = img.width;
      canvas.height = img.height;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);

    const drawRect = (r: Rect) => {
       if (r.color === colors.blur) {
         ctx.save();
         ctx.filter = 'blur(15px)';
         ctx.drawImage(canvas, r.x, r.y, r.w, r.h, r.x, r.y, r.w, r.h);
         ctx.restore();
       } else {
         ctx.fillStyle = r.color;
         ctx.fillRect(r.x, r.y, r.w, r.h);
       }
       if (r.color === colors.highlight) {
           ctx.strokeStyle = 'rgba(139, 92, 246, 0.6)';
           ctx.lineWidth = 1;
           ctx.strokeRect(r.x, r.y, r.w, r.h);
       }
    };
    savedRects.forEach(drawRect);
    if (drawingRect) drawRect(drawingRect);
  };

  const getCanvasCoordinates = (e: MouseEvent | UIEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: ((e as MouseEvent).clientX - rect.left) * scaleX,
      y: ((e as MouseEvent).clientY - rect.top) * scaleY
    };
  };

  const handlePointerDown = (e: any) => {
    e.preventDefault();
    const coords = getCanvasCoordinates(e.nativeEvent || e);
    setStartPoint(coords);
    setIsDrawing(true);
  };

  const handlePointerMove = (e: any) => {
    if (!isDrawing || !startPoint) return;
    e.preventDefault();
    const coords = getCanvasCoordinates(e.nativeEvent || e);
    setCurrentRect({
      x: Math.min(startPoint.x, coords.x),
      y: Math.min(startPoint.y, coords.y),
      w: Math.abs(coords.x - startPoint.x),
      h: Math.abs(coords.y - startPoint.y),
      color: colors[activeTool]
    });
  };

  const handlePointerUp = () => {
    if (isDrawing && currentRect) setRects([...rects, currentRect]);
    setIsDrawing(false);
    setStartPoint(null);
    setCurrentRect(null);
  };

  const handleSave = () => {
    if (canvasRef.current) onSave(canvasRef.current.toDataURL('image/png', 0.95));
  };

  const undo = () => setRects(rects.slice(0, -1));

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(2,6,23,0.95)', zIndex: 10000, display: 'flex', flexDirection: 'column', backdropFilter: 'blur(20px)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '24px 32px', background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border)', alignItems: 'center' }}>
        <div className="mono" style={{ color: 'var(--text-main)', fontSize: '12px', fontWeight: '700', letterSpacing: '0.1em' }}>VISUAL_ASSET_EDITOR</div>
        
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-secondary" style={{ fontSize: '10px', borderColor: activeTool === 'redact' ? 'var(--primary)' : 'var(--border)' }} onClick={() => setActiveTool('redact')}>REDACT_SENSITIVE</button>
          <button className="btn btn-secondary" style={{ fontSize: '10px', borderColor: activeTool === 'highlight' ? 'var(--primary)' : 'var(--border)' }} onClick={() => setActiveTool('highlight')}>FOCUS_HIGHLIGHT</button>
          <button className="btn btn-secondary" style={{ fontSize: '10px', borderColor: activeTool === 'blur' ? 'var(--primary)' : 'var(--border)' }} onClick={() => setActiveTool('blur')}>BLUR_PRECISION</button>
          <button className="btn btn-secondary" style={{ fontSize: '10px', opacity: rects.length === 0 ? 0.3 : 1 }} onClick={undo} disabled={rects.length === 0}>UNDO_LAST</button>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" style={{ fontSize: '11px', padding: '8px 20px' }} onClick={onCancel}>ABANDON</button>
          <button className="btn" style={{ fontSize: '11px', padding: '8px 24px' }} onClick={handleSave}>PERSIST_CHANGES</button>
        </div>
      </div>
      
      <div style={{ flex: 1, overflow: 'auto', padding: '40px', display: 'flex', justifyContent: 'center', alignItems: 'flex-start' }}>
         <canvas 
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            style={{ 
               cursor: 'crosshair', 
               maxWidth: '100%', 
               boxShadow: '0 20px 80px rgba(0,0,0,0.6)', 
               display: 'block',
               touchAction: 'none',
               border: '1px solid var(--border)',
               borderRadius: '4px'
            }} 
         />
      </div>
    </div>
  );
}
