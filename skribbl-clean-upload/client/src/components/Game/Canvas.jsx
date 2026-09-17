import React, { useRef, useState, useEffect, useCallback } from 'react';
import { useSocket } from '../../context/SocketContext';
import { getNormalizedCoordinates, drawStroke } from '../../utils/canvasHelpers';
import { Eraser, Trash2, Eye, Paintbrush } from 'lucide-react';

const COLORS = [
  '#000000', // Black
  '#64748b', // Slate
  '#ffffff', // White
  '#ef4444', // Red
  '#f97316', // Orange
  '#facc15', // Yellow
  '#22c55e', // Green
  '#06b6d4', // Cyan
  '#2563eb', // Royal Blue
  '#7c3aed', // Purple
  '#ec4899', // Pink
  '#78350f', // Brown
];

const BRUSH_SIZES = [
  { label: 'S', size: 4 },
  { label: 'M', size: 8 },
  { label: 'L', size: 16 },
  { label: 'XL', size: 28 },
];

export const Canvas = () => {
  const canvasRef = useRef(null);
  const { socket, isDrawer, gameState } = useSocket();

  const [isDrawing, setIsDrawing] = useState(false);
  const [selectedColor, setSelectedColor] = useState('#000000');
  const [selectedSize, setSelectedSize] = useState(8);
  const [isEraser, setIsEraser] = useState(false);
  const prevPointRef = useRef(null);

  // Clear local canvas to clean white paper
  const clearLocalCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }, []);

  // Listen to remote drawing strokes and clear events
  useEffect(() => {
    if (!socket) return;

    const handleRemoteStroke = (stroke) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      drawStroke(ctx, stroke, canvas.width, canvas.height);
    };

    const handleRemoteClear = () => {
      clearLocalCanvas();
    };

    const handleCanvasSync = ({ history }) => {
      clearLocalCanvas();
      const canvas = canvasRef.current;
      if (!canvas || !history) return;
      const ctx = canvas.getContext('2d');
      history.forEach((stroke) => {
        drawStroke(ctx, stroke, canvas.width, canvas.height);
      });
    };

    socket.on('draw-stroke', handleRemoteStroke);
    socket.on('clear-canvas', handleRemoteClear);
    socket.on('canvas-sync', handleCanvasSync);

    return () => {
      socket.off('draw-stroke', handleRemoteStroke);
      socket.off('clear-canvas', handleRemoteClear);
      socket.off('canvas-sync', handleCanvasSync);
    };
  }, [socket, clearLocalCanvas]);

  // Reset canvas when game state transitions
  useEffect(() => {
    if (gameState === 'SELECTING_WORD' || gameState === 'ROUND_END') {
      clearLocalCanvas();
    }
  }, [gameState, clearLocalCanvas]);

  // Pointer event handlers
  const handlePointerDown = (e) => {
    if (!isDrawer || gameState !== 'DRAWING') return;
    e.target.setPointerCapture(e.pointerId);

    const canvas = canvasRef.current;
    const coords = getNormalizedCoordinates(e, canvas);
    prevPointRef.current = coords;
    setIsDrawing(true);

    const strokeData = {
      prevX: coords.x,
      prevY: coords.y,
      currX: coords.x,
      currY: coords.y,
      color: isEraser ? '#ffffff' : selectedColor,
      size: selectedSize,
    };

    const ctx = canvas.getContext('2d');
    drawStroke(ctx, strokeData, canvas.width, canvas.height);
    socket.emit('draw-stroke', strokeData);
  };

  const handlePointerMove = (e) => {
    if (!isDrawing || !isDrawer || gameState !== 'DRAWING') return;

    const canvas = canvasRef.current;
    const currentCoords = getNormalizedCoordinates(e, canvas);
    const prevCoords = prevPointRef.current;

    if (prevCoords) {
      const strokeData = {
        prevX: prevCoords.x,
        prevY: prevCoords.y,
        currX: currentCoords.x,
        currY: currentCoords.y,
        color: isEraser ? '#ffffff' : selectedColor,
        size: selectedSize,
      };

      const ctx = canvas.getContext('2d');
      drawStroke(ctx, strokeData, canvas.width, canvas.height);
      socket.emit('draw-stroke', strokeData);
    }

    prevPointRef.current = currentCoords;
  };

  const handlePointerUp = (e) => {
    if (!isDrawing) return;
    setIsDrawing(false);
    prevPointRef.current = null;
    try {
      e.target.releasePointerCapture(e.pointerId);
    } catch (_) {}
  };

  const handleClear = () => {
    if (!isDrawer || gameState !== 'DRAWING') return;
    clearLocalCanvas();
    socket.emit('clear-canvas');
  };

  return (
    <div className="flex flex-col items-center w-full h-full select-none">
      {/* Paper Sketchboard Canvas Box */}
      <div className="relative w-full aspect-[4/3] max-h-[560px] bg-white rounded-3xl shadow-xl border-4 border-slate-300 overflow-hidden cursor-crosshair">
        <canvas
          ref={canvasRef}
          width={800}
          height={600}
          className="w-full h-full block touch-none bg-white"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={handlePointerUp}
        />

        {/* Guesser Mode Badge (Clean icon, zero emojis) */}
        {!isDrawer && (
          <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-full text-xs font-bold text-slate-600 pointer-events-none border-2 border-slate-200 shadow-sm flex items-center gap-1.5">
            <Eye size={14} className="text-blue-600" />
            <span>Guessing Mode</span>
          </div>
        )}

        {/* Drawer Mode Badge */}
        {isDrawer && gameState === 'DRAWING' && (
          <div className="absolute top-3 left-3 bg-blue-50/90 backdrop-blur-md px-3 py-1.5 rounded-full text-xs font-bold text-blue-700 pointer-events-none border-2 border-blue-200 shadow-sm flex items-center gap-1.5">
            <Paintbrush size={14} className="text-blue-600" />
            <span>You Are Drawing</span>
          </div>
        )}
      </div>

      {/* Drawer Paper Toolbar */}
      {isDrawer && gameState === 'DRAWING' && (
        <div className="w-full mt-3 paper-card p-3 flex flex-wrap items-center justify-between gap-3 shadow-md border-2 border-slate-200">
          {/* Color Palette */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {COLORS.map((color) => (
              <button
                key={color}
                onClick={() => {
                  setSelectedColor(color);
                  setIsEraser(false);
                }}
                className={`w-7 h-7 rounded-full transition-transform border-2 ${
                  !isEraser && selectedColor === color
                    ? 'scale-125 border-blue-600 ring-2 ring-blue-300 shadow-md'
                    : 'border-slate-300 hover:scale-110 shadow-sm'
                }`}
                style={{ backgroundColor: color }}
                title={color}
              />
            ))}
          </div>

          {/* Tools: Eraser, Sizes, Clear */}
          <div className="flex items-center gap-2">
            {/* Brush Sizes */}
            <div className="flex items-center bg-slate-100 rounded-2xl p-1 border-2 border-slate-200">
              {BRUSH_SIZES.map((b) => (
                <button
                  key={b.label}
                  onClick={() => setSelectedSize(b.size)}
                  className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all ${
                    selectedSize === b.size
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-blue-600'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>

            {/* Eraser Tool */}
            <button
              onClick={() => setIsEraser(!isEraser)}
              className={`p-2 rounded-2xl border-2 transition-all shadow-sm ${
                isEraser
                  ? 'bg-blue-600 border-blue-700 text-white font-bold'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
              title="Eraser"
            >
              <Eraser size={18} />
            </button>

            {/* Clear Button */}
            <button
              onClick={handleClear}
              className="p-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-2xl border-2 border-red-200 transition-colors shadow-sm"
              title="Clear Canvas"
            >
              <Trash2 size={18} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
