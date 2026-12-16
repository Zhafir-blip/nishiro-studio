import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { HARDWARE_SPRING } from './MotionPrimitives';
import {
  Check,
  Eraser,
  Paintbrush,
  RotateCcw,
  Sparkles,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

interface StickerBrushModalProps {
  open: boolean;
  slotLabel: string;
  imageUrl: string;
  onClose: () => void;
  onSaveSticker: (stickerPngDataUrl: string) => void;
}

const CANVAS_SIZE = 560;

export const StickerBrushModal: React.FC<StickerBrushModalProps> = ({
  open,
  slotLabel,
  imageUrl,
  onClose,
  onSaveSticker,
}) => {
  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sourceCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const undoStackRef = useRef<ImageData[]>([]);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);

  const [tool, setTool] = useState<'erase' | 'restore'>('erase');
  const [brushSize, setBrushSize] = useState(28);
  const [zoom, setZoom] = useState(1);
  const [showHalo, setShowHalo] = useState(true);
  const [undoCount, setUndoCount] = useState(0);
  const [imageReady, setImageReady] = useState(false);
  const [fitRect, setFitRect] = useState({ x: 0, y: 0, w: CANVAS_SIZE, h: CANVAS_SIZE });

  const renderComposite = useCallback(() => {
    const display = displayCanvasRef.current;
    const source = sourceCanvasRef.current;
    const mask = maskCanvasRef.current;
    if (!display || !source || !mask) return;
    const ctx = display.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    if (showHalo) {
      // Soft die-cut vinyl halo preview
      ctx.save();
      ctx.filter = 'drop-shadow(0 0 0 8px #ffffff) drop-shadow(0 6px 12px rgba(0,0,0,0.22))';
      const temp = document.createElement('canvas');
      temp.width = CANVAS_SIZE;
      temp.height = CANVAS_SIZE;
      const tCtx = temp.getContext('2d');
      if (tCtx) {
        tCtx.drawImage(source, 0, 0);
        tCtx.globalCompositeOperation = 'destination-in';
        tCtx.drawImage(mask, 0, 0);
        ctx.drawImage(temp, 0, 0);
      }
      ctx.restore();
    } else {
      ctx.save();
      ctx.drawImage(source, 0, 0);
      ctx.globalCompositeOperation = 'destination-in';
      ctx.drawImage(mask, 0, 0);
      ctx.restore();
    }
  }, [showHalo]);

  const applyInitialMask = useCallback(
    (mode: 'full' | 'oval' | 'smart-bg', rect = fitRect) => {
      const mask = maskCanvasRef.current;
      const source = sourceCanvasRef.current;
      if (!mask || !source) return;
      const mCtx = mask.getContext('2d');
      const sCtx = source.getContext('2d');
      if (!mCtx || !sCtx) return;

      const snap = mCtx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      undoStackRef.current = [...undoStackRef.current.slice(-19), snap];
      setUndoCount(undoStackRef.current.length);

      mCtx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

      if (mode === 'full') {
        mCtx.fillStyle = '#ffffff';
        mCtx.fillRect(rect.x, rect.y, rect.w, rect.h);
      } else if (mode === 'oval') {
        mCtx.fillStyle = '#ffffff';
        mCtx.beginPath();
        mCtx.ellipse(
          rect.x + rect.w / 2,
          rect.y + rect.h * 0.48,
          rect.w * 0.37,
          rect.h * 0.43,
          0,
          0,
          Math.PI * 2
        );
        mCtx.fill();
      } else {
        // Smart light/edge background removal heuristic from corner color
        const srcData = sCtx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE);
        const maskData = mCtx.createImageData(CANVAS_SIZE, CANVAS_SIZE);
        const cornerIdx = (Math.floor(rect.y + 4) * CANVAS_SIZE + Math.floor(rect.x + 4)) * 4;
        const bgR = srcData.data[cornerIdx];
        const bgG = srcData.data[cornerIdx + 1];
        const bgB = srcData.data[cornerIdx + 2];

        for (let y = 0; y < CANVAS_SIZE; y++) {
          for (let x = 0; x < CANVAS_SIZE; x++) {
            const idx = (y * CANVAS_SIZE + x) * 4;
            const a = srcData.data[idx + 3];
            if (a === 0) continue;
            const dr = srcData.data[idx] - bgR;
            const dg = srcData.data[idx + 1] - bgG;
            const db = srcData.data[idx + 2] - bgB;
            const dist = Math.sqrt(dr * dr + dg * dg + db * db);

            // Keep center subject strongly, trim matching outer background
            const nx = (x - (rect.x + rect.w / 2)) / (rect.w * 0.45);
            const ny = (y - (rect.y + rect.h / 2)) / (rect.h * 0.46);
            const radial = Math.sqrt(nx * nx + ny * ny);
            const keep = radial < 0.72 || dist > 48;

            maskData.data[idx] = 255;
            maskData.data[idx + 1] = 255;
            maskData.data[idx + 2] = 255;
            maskData.data[idx + 3] = keep ? 255 : 0;
          }
        }
        mCtx.putImageData(maskData, 0, 0);
      }
      renderComposite();
    },
    [fitRect, renderComposite]
  );

  useEffect(() => {
    if (!open || !imageUrl) return;
    setImageReady(false);
    undoStackRef.current = [];
    setUndoCount(0);
    setZoom(1);

    const source = document.createElement('canvas');
    source.width = CANVAS_SIZE;
    source.height = CANVAS_SIZE;
    sourceCanvasRef.current = source;

    const mask = document.createElement('canvas');
    mask.width = CANVAS_SIZE;
    mask.height = CANVAS_SIZE;
    maskCanvasRef.current = mask;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const padding = 36;
      const avail = CANVAS_SIZE - padding * 2;
      const scale = Math.min(avail / img.width, avail / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      const x = (CANVAS_SIZE - w) / 2;
      const y = (CANVAS_SIZE - h) / 2;
      const rect = { x, y, w, h };
      setFitRect(rect);

      const sCtx = source.getContext('2d');
      const mCtx = mask.getContext('2d');
      if (sCtx && mCtx) {
        sCtx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
        sCtx.drawImage(img, x, y, w, h);

        mCtx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
        mCtx.fillStyle = '#ffffff';
        mCtx.fillRect(x, y, w, h);
      }
      setImageReady(true);
      window.requestAnimationFrame(() => renderComposite());
    };
    img.src = imageUrl;
  }, [open, imageUrl, renderComposite]);

  useEffect(() => {
    if (imageReady) renderComposite();
  }, [imageReady, showHalo, renderComposite]);

  const pushUndoSnapshot = () => {
    const mask = maskCanvasRef.current;
    if (!mask) return;
    const mCtx = mask.getContext('2d');
    if (!mCtx) return;
    const snap = mCtx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    undoStackRef.current = [...undoStackRef.current.slice(-19), snap];
    setUndoCount(undoStackRef.current.length);
  };

  const handleUndo = useCallback(() => {
    const mask = maskCanvasRef.current;
    if (!mask || undoStackRef.current.length === 0) return;
    const mCtx = mask.getContext('2d');
    if (!mCtx) return;
    const prev = undoStackRef.current[undoStackRef.current.length - 1];
    undoStackRef.current = undoStackRef.current.slice(0, -1);
    setUndoCount(undoStackRef.current.length);
    mCtx.putImageData(prev, 0, 0);
    renderComposite();
  }, [renderComposite]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, handleUndo]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = displayCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const paintStroke = (from: { x: number; y: number }, to: { x: number; y: number }) => {
    const mask = maskCanvasRef.current;
    if (!mask) return;
    const mCtx = mask.getContext('2d');
    if (!mCtx) return;

    mCtx.save();
    mCtx.lineCap = 'round';
    mCtx.lineJoin = 'round';
    mCtx.lineWidth = brushSize;
    mCtx.globalCompositeOperation = tool === 'erase' ? 'destination-out' : 'source-over';
    mCtx.strokeStyle = '#ffffff';
    mCtx.beginPath();
    mCtx.moveTo(from.x, from.y);
    mCtx.lineTo(to.x, to.y);
    mCtx.stroke();
    mCtx.restore();
    renderComposite();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!imageReady) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pushUndoSnapshot();
    const pt = getCanvasPoint(e);
    isDrawingRef.current = true;
    lastPointRef.current = pt;
    paintStroke(pt, { x: pt.x + 0.01, y: pt.y + 0.01 });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !lastPointRef.current) return;
    const pt = getCanvasPoint(e);
    paintStroke(lastPointRef.current, pt);
    lastPointRef.current = pt;
  };

  const handlePointerUp = () => {
    isDrawingRef.current = false;
    lastPointRef.current = null;
  };

  const handleSave = () => {
    const source = sourceCanvasRef.current;
    const mask = maskCanvasRef.current;
    if (!source || !mask) return;
    const out = document.createElement('canvas');
    out.width = CANVAS_SIZE;
    out.height = CANVAS_SIZE;
    const ctx = out.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(source, 0, 0);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(mask, 0, 0);
    onSaveSticker(out.toDataURL('image/png'));
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-5 backdrop-blur-[2px]"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={HARDWARE_SPRING}
            className="module-panel flex w-full max-w-4xl flex-col overflow-hidden max-h-[92vh]"
          >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#C6C6BE] bg-[#DCDCD4] px-5 py-3">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#2E6BE6]" />
            <div>
              <h3 className="font-display text-sm sm:text-base font-bold text-[#18191B]">
                Kuas Rapihin Stiker — {slotLabel}
              </h3>
              <p className="font-mono-tech text-[10px] text-[#585A60]">
                CANVAS ALPHA MASK EDITOR // HAPUS & KEMBALIKAN POTONGAN SUBJEK
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-[#585A60] hover:bg-[#C6C6BE] hover:text-[#18191B] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="grid flex-1 overflow-y-auto md:grid-cols-12">
          {/* Canvas Stage */}
          <div
            className="md:col-span-8 flex items-center justify-center overflow-auto border-b md:border-b-0 md:border-r border-[#C6C6BE] p-4 min-h-[340px]"
            style={{
              backgroundColor: showHalo ? '#E7DFCE' : '#DCDCD4',
              backgroundImage: showHalo
                ? 'radial-gradient(rgba(24,25,27,0.08) 1px, transparent 1px)'
                : 'linear-gradient(45deg, #cfcfc6 25%, transparent 25%), linear-gradient(-45deg, #cfcfc6 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #cfcfc6 75%), linear-gradient(-45deg, transparent 75%, #cfcfc6 75%)',
              backgroundSize: showHalo ? '16px 16px' : '20px 20px',
              backgroundPosition: showHalo ? '0 0' : '0 0, 0 10px, 10px -10px, -10px 0px',
            }}
          >
            <div
              className="relative transition-transform duration-150"
              style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
            >
              <canvas
                ref={displayCanvasRef}
                width={CANVAS_SIZE}
                height={CANVAS_SIZE}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="h-[310px] w-[310px] sm:h-[410px] sm:w-[410px] touch-none rounded-xl border border-[#9f9f96] shadow-inner cursor-crosshair"
              />
            </div>
          </div>

          {/* Tool Controls */}
          <div className="md:col-span-4 flex flex-col justify-between gap-4 bg-[#F4F4F0] p-4 sm:p-5">
            <div className="space-y-4">
              {/* Auto Cutout Presets */}
              <div>
                <p className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[#7E8087] mb-2">
                  POTONGAN OTOMATIS (PRESET)
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => applyInitialMask('smart-bg')}
                    className="keycap px-2.5 py-2 text-xs font-semibold"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#FF4D00]" />
                    <span>Auto Subjek</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => applyInitialMask('oval')}
                    className="keycap px-2.5 py-2 text-xs font-semibold"
                  >
                    <span>Potong Oval</span>
                  </button>
                </div>
              </div>

              {/* Brush Mode */}
              <div>
                <p className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[#7E8087] mb-2">
                  MODE KUAS MANUAL
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTool('erase')}
                    className={`keycap px-3 py-2 text-xs font-bold ${
                      tool === 'erase' ? 'ring-2 ring-[#FF4D00] bg-white' : ''
                    }`}
                  >
                    <Eraser className="h-3.5 w-3.5 text-[#FF4D00]" />
                    <span>Hapus</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTool('restore')}
                    className={`keycap px-3 py-2 text-xs font-bold ${
                      tool === 'restore' ? 'ring-2 ring-[#00A859] bg-white' : ''
                    }`}
                  >
                    <Paintbrush className="h-3.5 w-3.5 text-[#00A859]" />
                    <span>Kembalikan</span>
                  </button>
                </div>
              </div>

              {/* Brush Size */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[#7E8087]">
                    UKURAN KUAS
                  </span>
                  <span className="font-mono-tech text-xs font-bold text-[#18191B]">
                    {brushSize}px
                  </span>
                </div>
                <input
                  type="range"
                  min={8}
                  max={72}
                  value={brushSize}
                  onChange={(e) => setBrushSize(Number(e.target.value))}
                  className="deck-slider"
                />
              </div>

              {/* Zoom & Undo */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.2).toFixed(1))))}
                    className="keycap p-2"
                    title="Perkecil"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <span className="lcd-screen px-2 py-1 font-mono-tech text-[11px] font-bold">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.2).toFixed(1))))}
                    className="keycap p-2"
                    title="Perbesar"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={undoCount === 0}
                  className="keycap px-3 py-2 text-xs font-semibold"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  <span>Undo ({undoCount})</span>
                </button>
              </div>

              {/* Halo Preview & Reset */}
              <div className="flex items-center justify-between rounded-xl border border-[#C6C6BE] bg-[#E8E8E3] px-3 py-2.5">
                <span className="text-xs font-semibold text-[#18191B]">
                  Pratinjau Outline Stiker
                </span>
                <button
                  type="button"
                  onClick={() => setShowHalo((v) => !v)}
                  className={`rounded-md px-2.5 py-1 font-mono-tech text-[11px] font-bold cursor-pointer ${
                    showHalo
                      ? 'bg-[#00A859] text-white'
                      : 'bg-[#DCDCD4] text-[#585A60] border border-[#b4b4ab]'
                  }`}
                >
                  {showHalo ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="space-y-2 border-t border-[#C6C6BE] pt-3">
              <button
                type="button"
                onClick={() => applyInitialMask('full')}
                className="keycap w-full py-2 text-xs font-semibold"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Penuh ke Foto Asli</span>
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="keycap-primary w-full py-2.5 text-xs font-bold"
              >
                <Check className="h-4 w-4" />
                <span>Simpan Potongan Stiker ✓</span>
              </button>
            </div>
          </div>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
