// canvasHelpers.js - Coordinate normalization and canvas rendering utilities

export function getNormalizedCoordinates(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  let clientX = 0;
  let clientY = 0;

  if (event.touches && event.touches.length > 0) {
    clientX = event.touches[0].clientX;
    clientY = event.touches[0].clientY;
  } else {
    clientX = event.clientX;
    clientY = event.clientY;
  }

  const x = (clientX - rect.left) / rect.width;
  const y = (clientY - rect.top) / rect.height;

  // Clamp within bounds [0, 1]
  return {
    x: Math.max(0, Math.min(1, x)),
    y: Math.max(0, Math.min(1, y)),
  };
}

export function drawStroke(ctx, stroke, canvasWidth, canvasHeight) {
  if (!ctx || !stroke) return;

  const fromX = stroke.prevX * canvasWidth;
  const fromY = stroke.prevY * canvasHeight;
  const toX = stroke.currX * canvasWidth;
  const toY = stroke.currY * canvasHeight;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = stroke.color;
  ctx.lineWidth = stroke.size;

  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.lineTo(toX, toY);
  ctx.stroke();
  ctx.closePath();
  ctx.restore();
}
