'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Rnd } from 'react-rnd';
import { FiX, FiCopy, FiLock, FiUnlock, FiRotateCw } from 'react-icons/fi';

const FONT_FAMILY_MAP = {
  sans: 'ui-sans-serif, system-ui, -apple-system, sans-serif',
  serif: 'Georgia, Cambria, "Times New Roman", Times, serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
};

const CORNER_HANDLE_STYLE = {
  width: '12px',
  height: '12px',
  background: '#f5d34e',
  border: '2px solid #000000',
  borderRadius: '2px',
  zIndex: 30,
};

const EDGE_HANDLE_H_STYLE = {
  width: '20px',
  height: '8px',
  background: '#ffffff',
  border: '2px solid #000000',
  borderRadius: '2px',
  left: '50%',
  transform: 'translateX(-50%)',
  zIndex: 25,
};

const EDGE_HANDLE_V_STYLE = {
  width: '8px',
  height: '20px',
  background: '#ffffff',
  border: '2px solid #000000',
  borderRadius: '2px',
  top: '50%',
  transform: 'translateY(-50%)',
  zIndex: 25,
};

export function CanvasItem({
  item,
  isSelected,
  onSelect,
  onUpdate,
  onDelete,
  onDuplicate,
  onBringToFront,
  onCommitHistory,
  scale = 1,
  snapStep = 1,
  snapEnabled = false,
  freeBounds = true,
  dragAxis = 'both',
  globalLockAspect = false,
  panMode = false,
  onComputeSmartSnap,
  onClearGuides,
}) {
  const [hovering, setHovering] = useState(false);
  const [position, setPosition] = useState({ x: item.x, y: item.y });
  const [size, setSize] = useState({ width: item.width, height: item.height });
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [isRotating, setIsRotating] = useState(false);
  const [liveRotation, setLiveRotation] = useState(item.rotation || 0);
  const [isEditingText, setIsEditingText] = useState(false);
  const [draftText, setDraftText] = useState(item.text_content || '');
  const [shiftHeld, setShiftHeld] = useState(false);

  const boxRef = useRef(null);
  const textareaRef = useRef(null);
  const latestPosRef = useRef({ x: item.x, y: item.y });
  const latestRotRef = useRef(item.rotation || 0);

  useEffect(() => {
    setPosition({ x: item.x, y: item.y });
    latestPosRef.current = { x: item.x, y: item.y };
  }, [item.x, item.y]);

  useEffect(() => {
    setSize({ width: item.width, height: item.height });
  }, [item.width, item.height]);

  useEffect(() => {
    setLiveRotation(item.rotation || 0);
    latestRotRef.current = item.rotation || 0;
  }, [item.rotation]);

  useEffect(() => {
    setDraftText(item.text_content || '');
  }, [item.text_content]);

  useEffect(() => {
    if (!isSelected && isEditingText) {
      commitTextEdit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSelected]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Shift') setShiftHeld(true);
    };
    const onKeyUp = (e) => {
      if (e.key === 'Shift') setShiftHeld(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const commitTextEdit = useCallback(() => {
    setIsEditingText(false);
    const trimmed = draftText.trim();
    if (!trimmed) {
      setDraftText(item.text_content || '');
      return;
    }
    if (draftText !== item.text_content) {
      onUpdate(item.id, { text_content: draftText });
    }
  }, [draftText, item.id, item.text_content, onUpdate]);

  const handleDragStart = () => {
    if (item.locked || panMode) return;
    setIsDragging(true);
    onSelect(item.id);
  };

  const handleDrag = (e, d) => {
    let nextX = d.x;
    let nextY = d.y;
    if (onComputeSmartSnap && !snapEnabled) {
      const snapped = onComputeSmartSnap(item.id, nextX, nextY, size.width, size.height);
      nextX = snapped.x;
      nextY = snapped.y;
    }
    latestPosRef.current = { x: nextX, y: nextY };
    setPosition({ x: nextX, y: nextY });
  };

  const handleDragStop = (e, d) => {
    setIsDragging(false);
    if (onClearGuides) onClearGuides();

    const finalX = latestPosRef.current.x ?? d.x;
    const finalY = latestPosRef.current.y ?? d.y;
    setPosition({ x: finalX, y: finalY });

    if (Math.round(finalX) !== Math.round(item.x) || Math.round(finalY) !== Math.round(item.y)) {
      onUpdate(item.id, { x: finalX, y: finalY });
    }
  };

  const handleResizeStart = () => {
    if (item.locked || panMode) return;
    setIsResizing(true);
    onSelect(item.id);
  };

  const handleResize = (e, direction, ref, delta, resizePosition) => {
    setSize({
      width: parseFloat(ref.style.width),
      height: parseFloat(ref.style.height),
    });
    setPosition({ x: resizePosition.x, y: resizePosition.y });
  };

  const handleResizeStop = (e, direction, ref, delta, finalPos) => {
    setIsResizing(false);
    const width = Math.max(20, parseFloat(ref.style.width));
    const height = Math.max(20, parseFloat(ref.style.height));
    setSize({ width, height });
    setPosition({ x: finalPos.x, y: finalPos.y });

    onUpdate(item.id, {
      width,
      height,
      x: finalPos.x,
      y: finalPos.y,
    });
  };

  const handleRotateStart = (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (item.locked || !boxRef.current) return;

    const rect = boxRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    setIsRotating(true);

    const onPointerMove = (moveEvent) => {
      const dx = moveEvent.clientX - centerX;
      const dy = moveEvent.clientY - centerY;
      let deg = Math.round((Math.atan2(dy, dx) * 180) / Math.PI + 90);
      if (deg > 180) deg -= 360;
      if (deg < -180) deg += 360;
      if (moveEvent.shiftKey) {
        deg = Math.round(deg / 15) * 15;
      }
      latestRotRef.current = deg;
      setLiveRotation(deg);
      onUpdate(item.id, { rotation: deg }, { skipHistory: true });
    };

    const onPointerUp = () => {
      setIsRotating(false);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      if (onCommitHistory) onCommitHistory();
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  const activeGrid = snapEnabled ? [snapStep, snapStep] : [1, 1];
  const isLocked = Boolean(item.locked);
  const canManipulate = !isLocked && !panMode;
  const shouldLockAspect = Boolean(item.aspectLocked || globalLockAspect || shiftHeld);

  const shadowValue =
    item.shadowStyle === 'none'
      ? 'none'
      : item.shadowStyle === 'soft'
      ? '0 12px 28px rgba(0, 0, 0, 0.18)'
      : isSelected
      ? '6px 6px 0px #000'
      : '3px 3px 0px #000';

  const borderWidth = item.borderWidth ?? 2;
  const borderColor = item.borderColor || '#000000';

  return (
    <Rnd
      size={size}
      position={position}
      scale={scale}
      minWidth={24}
      minHeight={24}
      dragGrid={activeGrid}
      resizeGrid={activeGrid}
      dragAxis={dragAxis}
      lockAspectRatio={shouldLockAspect}
      disableDragging={!canManipulate || isEditingText}
      enableResizing={
        canManipulate && isSelected && !isEditingText
          ? {
              top: true,
              right: true,
              bottom: true,
              left: true,
              topRight: true,
              bottomRight: true,
              bottomLeft: true,
              topLeft: true,
            }
          : false
      }
      resizeHandleStyles={
        isSelected && canManipulate
          ? {
              topLeft: { ...CORNER_HANDLE_STYLE, top: '-6px', left: '-6px' },
              topRight: { ...CORNER_HANDLE_STYLE, top: '-6px', right: '-6px' },
              bottomLeft: { ...CORNER_HANDLE_STYLE, bottom: '-6px', left: '-6px' },
              bottomRight: { ...CORNER_HANDLE_STYLE, bottom: '-6px', right: '-6px' },
              top: { ...EDGE_HANDLE_H_STYLE, top: '-4px' },
              bottom: { ...EDGE_HANDLE_H_STYLE, bottom: '-4px' },
              left: { ...EDGE_HANDLE_V_STYLE, left: '-4px' },
              right: { ...EDGE_HANDLE_V_STYLE, right: '-4px' },
            }
          : undefined
      }
      onDragStart={handleDragStart}
      onDrag={handleDrag}
      onDragStop={handleDragStop}
      onResizeStart={handleResizeStart}
      onResize={handleResize}
      onResizeStop={handleResizeStop}
      dragHandleClassName="drag-handle"
      cancel=".no-drag"
      bounds={freeBounds ? undefined : 'parent'}
      style={{
        zIndex: item.zIndex,
        pointerEvents: panMode ? 'none' : 'auto',
      }}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onClick={(e) => {
        if (panMode) return;
        e.stopPropagation();
        onSelect(item.id);
        onBringToFront(item.id);
      }}
    >
      <div
        ref={boxRef}
        className="relative w-full h-full select-none"
        style={{
          transform: `rotate(${liveRotation}deg)`,
          opacity: (item.opacity ?? 100) / 100,
        }}
      >
        {/* Selection outline */}
        {isSelected && (
          <div
            className={`pointer-events-none absolute -inset-[2px] border-2 ${
              isLocked ? 'border-amber-500 border-dashed' : 'border-sky-500'
            } z-20`}
            style={{ borderRadius: `${item.borderRadius || 0}px` }}
          />
        )}

        {/* Interactive rotation knob above selected item */}
        {isSelected && canManipulate && !isEditingText && (
          <div className="no-drag absolute -top-9 left-1/2 -translate-x-1/2 flex flex-col items-center z-30">
            <button
              type="button"
              onPointerDown={handleRotateStart}
              title="Drag to rotate (Hold Shift for 15° snap)"
              className="w-6 h-6 rounded-full bg-[#f5d34e] hover:bg-[#efc932] text-black border-2 border-black shadow-[2px_2px_0px_#000] flex items-center justify-center cursor-grab active:cursor-grabbing"
            >
              <FiRotateCw className="w-3 h-3" />
            </button>
            <div className="w-0.5 h-3 bg-black" />
          </div>
        )}

        {/* Item Content Frame */}
        <div
          className="relative w-full h-full overflow-hidden"
          style={{
            borderRadius: `${item.borderRadius || 0}px`,
            border: borderWidth > 0 ? `${borderWidth}px solid ${borderColor}` : 'none',
            boxShadow: shadowValue,
            backgroundColor:
              item.bgColor && item.bgColor !== 'transparent' ? item.bgColor : 'transparent',
          }}
        >
          {item.type === 'image' ? (
            <img
              src={item.src}
              alt="Canvas item"
              draggable={false}
              className={`w-full h-full drag-handle ${
                canManipulate ? 'cursor-move' : isLocked ? 'cursor-not-allowed' : 'cursor-default'
              }`}
              style={{
                objectFit: item.objectFit || 'cover',
                transform: `scaleX(${item.flipX ? -1 : 1}) scaleY(${item.flipY ? -1 : 1})`,
              }}
            />
          ) : isEditingText ? (
            <textarea
              ref={textareaRef}
              autoFocus
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              onBlur={commitTextEdit}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) {
                  e.preventDefault();
                  commitTextEdit();
                }
              }}
              className="no-drag w-full h-full p-2 resize-none outline-none bg-transparent"
              style={{
                fontSize: `${item.font_size || 24}px`,
                color: item.font_color || '#000000',
                fontWeight: item.fontWeight || 'normal',
                fontStyle: item.fontStyle || 'normal',
                textDecoration: item.textDecoration || 'none',
                textAlign: item.textAlign || 'center',
                fontFamily: FONT_FAMILY_MAP[item.fontFamily || 'sans'],
              }}
            />
          ) : (
            <div
              onDoubleClick={(e) => {
                if (isLocked) return;
                e.stopPropagation();
                onSelect(item.id);
                setDraftText(item.text_content || '');
                setIsEditingText(true);
              }}
              title={isLocked ? 'Item is locked' : 'Double-click to edit text'}
              className={`w-full h-full p-2 drag-handle flex items-center ${
                item.textAlign === 'left'
                  ? 'justify-start'
                  : item.textAlign === 'right'
                  ? 'justify-end'
                  : 'justify-center'
              } ${
                canManipulate ? 'cursor-move' : isLocked ? 'cursor-not-allowed' : 'cursor-default'
              }`}
              style={{
                fontSize: `${item.font_size || 24}px`,
                color: item.font_color || '#000000',
                fontWeight: item.fontWeight || 'normal',
                fontStyle: item.fontStyle || 'normal',
                textDecoration: item.textDecoration || 'none',
                textAlign: item.textAlign || 'center',
                fontFamily: FONT_FAMILY_MAP[item.fontFamily || 'sans'],
                wordBreak: 'break-word',
                whiteSpace: 'pre-wrap',
                overflow: 'auto',
              }}
            >
              {item.text_content}
            </div>
          )}
        </div>

        {/* Floating Quick Actions (Lock / Duplicate / Delete) */}
        {(isSelected || hovering) && !isEditingText && !isDragging && !isResizing && !isRotating && (
          <div className="no-drag absolute top-2 right-2 flex items-center gap-1 z-30">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onUpdate(item.id, { locked: !isLocked });
              }}
              title={isLocked ? 'Unlock item' : 'Lock item'}
              className={`border-2 border-black rounded-full p-1.5 shadow-[2px_2px_0px_#000] transition-transform active:translate-y-0.5 ${
                isLocked
                  ? 'bg-amber-300 text-black'
                  : 'bg-white hover:bg-gray-100 text-black'
              }`}
            >
              {isLocked ? <FiLock className="w-3 h-3" /> : <FiUnlock className="w-3 h-3" />}
            </button>
            {onDuplicate && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDuplicate(item.id);
                }}
                title="Duplicate item (Ctrl+D)"
                className="bg-white hover:bg-gray-100 text-black border-2 border-black rounded-full p-1.5 shadow-[2px_2px_0px_#000] transition-transform active:translate-y-0.5"
              >
                <FiCopy className="w-3 h-3" />
              </button>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(item.id);
              }}
              title="Delete item (Del)"
              className="bg-[#f5d34e] hover:bg-[#efc932] text-black border-2 border-black rounded-full p-1.5 shadow-[2px_2px_0px_#000] transition-transform active:translate-y-0.5"
            >
              <FiX className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* Live Telemetry HUD during drag/resize/rotate */}
        {(isDragging || isResizing || isRotating) && (
          <div className="pointer-events-none absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap bg-black text-white text-[10px] font-bold px-2 py-0.5 rounded z-40">
            {isRotating
              ? `${liveRotation}°`
              : isResizing
              ? `${Math.round(size.width)} × ${Math.round(size.height)} px`
              : `X: ${Math.round(position.x)}, Y: ${Math.round(position.y)}`}
          </div>
        )}
      </div>
    </Rnd>
  );
}
