function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load image for export'));
    img.src = src;
  });
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export async function exportSlideToPng(items, boardSettings, filename = 'infinite-canvas.png') {
  const background = boardSettings?.background || '#ffffff';
  const padding = 48;

  let minX = 0;
  let minY = 0;
  let maxX = 1200;
  let maxY = 800;

  if (items.length > 0) {
    minX = Infinity;
    minY = Infinity;
    maxX = -Infinity;
    maxY = -Infinity;
    for (const item of items) {
      const ix = item.x || 0;
      const iy = item.y || 0;
      const iw = item.width || 100;
      const ih = item.height || 100;
      minX = Math.min(minX, ix);
      minY = Math.min(minY, iy);
      maxX = Math.max(maxX, ix + iw);
      maxY = Math.max(maxY, iy + ih);
    }
    minX -= padding;
    minY -= padding;
    maxX += padding;
    maxY += padding;
  }

  const width = Math.max(200, Math.ceil(maxX - minX));
  const height = Math.max(200, Math.ceil(maxY - minY));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);

  const sorted = [...items].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));

  for (const item of sorted) {
    const x = (item.x || 0) - minX;
    const y = (item.y || 0) - minY;
    const w = item.width || 100;
    const h = item.height || 100;
    const cx = x + w / 2;
    const cy = y + h / 2;
    const rotation = ((item.rotation || 0) * Math.PI) / 180;
    const opacity = (item.opacity ?? 100) / 100;
    const radius = item.borderRadius || 0;
    const borderWidth = item.borderWidth ?? 2;
    const borderColor = item.borderColor || '#000000';

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(cx, cy);
    ctx.rotate(rotation);

    if (item.shadowStyle === 'hard') {
      ctx.save();
      ctx.fillStyle = '#000000';
      drawRoundedRectPath(ctx, -w / 2 + 4, -h / 2 + 4, w, h, radius);
      ctx.fill();
      ctx.restore();
    } else if (item.shadowStyle === 'soft') {
      ctx.shadowColor = 'rgba(0,0,0,0.2)';
      ctx.shadowBlur = 20;
      ctx.shadowOffsetY = 8;
    }

    ctx.save();
    drawRoundedRectPath(ctx, -w / 2, -h / 2, w, h, radius);
    ctx.clip();

    if (item.bgColor && item.bgColor !== 'transparent') {
      ctx.fillStyle = item.bgColor;
      ctx.fillRect(-w / 2, -h / 2, w, h);
    }

    if (item.type === 'image' && item.src) {
      try {
        const img = await loadImage(item.src);
        ctx.save();
        ctx.scale(item.flipX ? -1 : 1, item.flipY ? -1 : 1);
        const fit = item.objectFit || 'cover';
        if (fit === 'fill') {
          ctx.drawImage(img, -w / 2, -h / 2, w, h);
        } else {
          const imgRatio = img.width / img.height;
          const boxRatio = w / h;
          let drawW = w;
          let drawH = h;
          if (fit === 'cover') {
            if (imgRatio > boxRatio) {
              drawH = h;
              drawW = h * imgRatio;
            } else {
              drawW = w;
              drawH = w / imgRatio;
            }
          } else {
            if (imgRatio > boxRatio) {
              drawW = w;
              drawH = w / imgRatio;
            } else {
              drawH = h;
              drawW = h * imgRatio;
            }
          }
          ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
        }
        ctx.restore();
      } catch {
        ctx.fillStyle = '#e5e7eb';
        ctx.fillRect(-w / 2, -h / 2, w, h);
      }
    } else if (item.type === 'text') {
      const fontSize = item.font_size || 24;
      const weight = item.fontWeight === 'bold' ? 'bold' : 'normal';
      const style = item.fontStyle === 'italic' ? 'italic' : 'normal';
      const fam =
        item.fontFamily === 'serif'
          ? 'Georgia, serif'
          : item.fontFamily === 'mono'
          ? 'monospace'
          : 'sans-serif';

      ctx.font = `${style} ${weight} ${fontSize}px ${fam}`;
      ctx.fillStyle = item.font_color || '#000000';
      ctx.textBaseline = 'middle';
      const align = item.textAlign || 'center';
      ctx.textAlign = align;

      const textPad = 10;
      const maxWidth = Math.max(20, w - textPad * 2);
      const rawLines = String(item.text_content || '').split('\n');
      const wrappedLines = [];

      for (const rawLine of rawLines) {
        const words = rawLine.split(' ');
        let line = '';
        for (const word of words) {
          const test = line ? `${line} ${word}` : word;
          if (ctx.measureText(test).width > maxWidth && line) {
            wrappedLines.push(line);
            line = word;
          } else {
            line = test;
          }
        }
        wrappedLines.push(line);
      }

      const lineHeight = fontSize * 1.25;
      const totalHeight = wrappedLines.length * lineHeight;
      const startY = -totalHeight / 2 + lineHeight / 2;
      const textX =
        align === 'left' ? -w / 2 + textPad : align === 'right' ? w / 2 - textPad : 0;

      wrappedLines.forEach((line, idx) => {
        ctx.fillText(line, textX, startY + idx * lineHeight);
      });
    }

    ctx.restore();

    if (borderWidth > 0) {
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = borderWidth;
      ctx.strokeStyle = borderColor;
      drawRoundedRectPath(ctx, -w / 2, -h / 2, w, h, radius);
      ctx.stroke();
    }

    ctx.restore();
  }

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Failed to generate PNG');

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
