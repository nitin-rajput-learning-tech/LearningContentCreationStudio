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
    redact: '#000000',
    highlight: 'rgba(255, 255, 0, 0.4)',
    blur: 'rgba(255, 255, 255, 0)' // Blur is transparent, we use filter instead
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

    // We set canvas size to exactly match image intrinsic size for 1:1 data preservation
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
         // Draw a filled rect with a source from the image itself to blur it
         ctx.drawImage(canvas, r.x, r.y, r.w, r.h, r.x, r.y, r.w, r.h);
         ctx.restore();
       } else {
         ctx.fillStyle = r.color;
         ctx.fillRect(r.x, r.y, r.w, r.h);
       }

       if (r.color === colors.highlight) {
           ctx.strokeStyle = '#eed202';
           ctx.lineWidth = 2;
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
    
    // Convert DOM coordinate to Canvas intrinsic coordinate
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    return {
      x: ((e as MouseEvent).clientX - rect.left) * scaleX,
      y: ((e as MouseEvent).clientY - rect.top) * scaleY
    };
  };

  const handlePointerDown = (e: any) => {
    e.preventDefault(); // prevent touch scroll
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
    if (isDrawing && currentRect) {
      setRects([...rects, currentRect]);
    }
    setIsDrawing(false);
    setStartPoint(null);
    setCurrentRect(null);
  };

  const handleSave = () => {
    if (canvasRef.current) {
       onSave(canvasRef.current.toDataURL('image/png', 0.9));
    }
  };

  const undo = () => setRects(rects.slice(0, -1));

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: '#111', zIndex: 10000, display: 'flex', flexDirection: 'column'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '16px', background: '#222', alignItems: 'center' }}>
        <div style={{ color: 'white', fontWeight: 'bold' }}>Screenshot Editor</div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button 
             className="btn" 
             style={{ backgroundColor: activeTool === 'redact' ? '#0066A7' : '#444' }}
             onClick={() => setActiveTool('redact')}>⬛ Redact (Black Box)</button>
          <button 
             className="btn" 
             style={{ backgroundColor: activeTool === 'highlight' ? '#0066A7' : '#444' }}
             onClick={() => setActiveTool('highlight')}>🟨 Highlight (Yellow)</button>
          <button 
             className="btn" 
             style={{ backgroundColor: activeTool === 'blur' ? '#0066A7' : '#444' }}
             onClick={() => setActiveTool('blur')}>💎 Professional Blur</button>
          
          <button className="btn btn-secondary" onClick={undo} disabled={rects.length === 0}>↶ Undo</button>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-secondary" onClick={onCancel}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave}>Burn & Save Changes</button>
        </div>
      </div>
      
      <div style={{ flex: 1, overflow: 'auto', padding: '24px', display: 'flex', justifyContent: 'center', alignItems: 'flex-start' }}>
         <canvas 
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            style={{ 
               cursor: 'crosshair', 
               maxWidth: '100%', 
               boxShadow: '0 0 20px rgba(0,0,0,0.5)', 
               display: 'block',
               touchAction: 'none'
            }} 
         />
      </div>
    </div>
  );
}
