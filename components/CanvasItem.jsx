'use client';

import React, { useEffect, useState } from 'react';
import { Rnd } from 'react-rnd';
import { FiX } from 'react-icons/fi';

export function CanvasItem({
  item,
  isSelected,
  onSelect,
  onUpdate,
  onDelete,
  onBringToFront,
  boardWidth,
  boardHeight,
}) {
  const [hovering, setHovering] = useState(false);
  const [position, setPosition] = useState({ x: item.x, y: item.y });
  const [size, setSize] = useState({ width: item.width, height: item.height });

  useEffect(() => {
    setPosition({ x: item.x, y: item.y });
    setSize({ width: item.width, height: item.height });
  }, [item.x, item.y, item.width, item.height]);

  const handleDrag = (e, d) => {
    setPosition({ x: d.x, y: d.y });
  };

  const handleDragStop = (e, d) => {
    setPosition({ x: d.x, y: d.y });
    onUpdate(item.id, { x: d.x, y: d.y });
  };

  const handleResize = (e, direction, ref, delta, resizePosition) => {
    setSize({
      width: parseFloat(ref.style.width),
      height: parseFloat(ref.style.height),
    });
    setPosition({ x: resizePosition.x, y: resizePosition.y });
  };

  const handleResizeStop = (e, direction, ref, delta, position) => {
    const width = parseFloat(ref.style.width);
    const height = parseFloat(ref.style.height);
    setSize({ width, height });
    setPosition({ x: position.x, y: position.y });

    onUpdate(item.id, {
      width,
      height,
      x: position.x,
      y: position.y,
    });
  };

  return (
    <Rnd
      size={size}
      position={position}
      onDrag={handleDrag}
      onDragStop={handleDragStop}
      onResize={handleResize}
      onResizeStop={handleResizeStop}
      dragHandleClassName="drag-handle"
      bounds="parent"
      style={{ zIndex: item.zIndex }}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(item.id);
        onBringToFront(item.id);
      }}
    >
      <div
        className={`relative w-full h-full overflow-hidden transition-all ${
          isSelected 
            ? 'border-2 border-black shadow-[6px_6px_0px_#000]' 
            : 'border-2 border-black shadow-[3px_3px_0px_#000]'
        }`}
      >
        {item.type === 'image' ? (
          <img
            src={item.src}
            alt="Canvas item"
            className="w-full h-full object-cover drag-handle cursor-move"
          />
        ) : (
          <div
            className="w-full h-full p-2 drag-handle cursor-move flex items-center justify-center bg-white"
            style={{
              fontSize: `${item.font_size}px`,
              color: item.font_color,
              wordWrap: 'break-word',
              whiteSpace: 'pre-wrap',
              overflow: 'auto',
            }}
          >
            {item.text_content}
          </div>
        )}

        {(isSelected || hovering) && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(item.id);
            }}
            className="absolute top-2 right-2 bg-[#f5d34e] hover:bg-[#efc932] text-black border-2 border-black rounded-full p-1.5 shadow-[3px_3px_0px_#000] transition-all active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0px_#000]"
          >
            <FiX className="w-3 h-3" />
          </button>
        )}
      </div>
    </Rnd>
  );
}
