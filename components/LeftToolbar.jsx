import React from 'react';
import { FiMousePointer, FiImage, FiDownload } from 'react-icons/fi';
import { BiRectangle, BiMinus } from 'react-icons/bi';
import { GoCircle } from 'react-icons/go';
import { MdOutlineTextFields, MdPanTool } from 'react-icons/md';

const LeftToolbar = ({ activeTool, setActiveTool, exportPng }) => {
  const tools = [
    { id: 'select', icon: <FiMousePointer size={18} />, label: 'Select (V)' },
    { id: 'rect', icon: <BiRectangle size={20} />, label: 'Rectangle (R)' },
    { id: 'circle', icon: <GoCircle size={18} />, label: 'Circle (O)' },
    { id: 'line', icon: <BiMinus size={22} />, label: 'Line (L)' },
    { id: 'text', icon: <MdOutlineTextFields size={18} />, label: 'Text (T)' },
    { id: 'image', icon: <FiImage size={18} />, label: 'Image (I)' },
    { id: 'pan', icon: <MdPanTool size={18} />, label: 'Hand Tool (H)' },
  ];

  return (
    <aside className="absolute left-4 top-1/2 -translate-y-1/2 glass-panel p-2 flex flex-col items-center gap-2 z-50">
      {tools.map((tool) => (
        <button
          key={tool.id}
          type="button"
          onClick={() => setActiveTool(tool.id)}
          className={`relative group flex items-center justify-center w-9 h-9 rounded text-[#9CA3AF] transition-colors hover:bg-white/5 hover:text-[#E5E7EB] ${activeTool === tool.id ? '!bg-[#22C55E]/15 !text-[#22C55E]' : ''}`}
          aria-label={tool.label}
        >
          {tool.icon}
          <span className="absolute left-full ml-2 w-max px-2 py-1 bg-[#1F2937] text-[#E5E7EB] text-[11px] rounded shadow-sm opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity">
            {tool.label}
          </span>
        </button>
      ))}

      <div className="w-6 border-b border-[#1F2937] my-1" />

      <button
        type="button"
        onClick={exportPng}
        className="relative group flex items-center justify-center w-9 h-9 rounded text-[#9CA3AF] transition-colors hover:bg-white/5 hover:text-[#E5E7EB]"
        aria-label="Export PNG"
      >
        <FiDownload size={18} />
        <span className="absolute left-full ml-2 w-max px-2 py-1 bg-[#1F2937] text-[#E5E7EB] text-[11px] rounded shadow-sm opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity">
          Export PNG
        </span>
      </button>
    </aside>
  );
};

export default LeftToolbar;
