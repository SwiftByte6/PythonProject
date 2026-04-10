import React from 'react';
import Setting from './Setting';
import StyleEditor from './StyleEditor';
import LayerList from './LayerList';
import CanvasSettings from './CanvasSettings';

const InspectorPanel = ({ canvas }) => {
  return (
    <aside className="absolute right-4 top-4 bottom-4 w-[260px] glass-panel flex flex-col z-50 overflow-hidden">
      <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 flex flex-col gap-6">
        <CanvasSettings canvas={canvas} />
        <div className="border-t border-[#1F2937]" />
        <Setting canvas={canvas} />
        <div className="border-t border-[#1F2937]" />
        <StyleEditor canvas={canvas} />
        <div className="border-t border-[#1F2937]" />
        <LayerList canvas={canvas} />
      </div>
    </aside>
  );
};

export default InspectorPanel;
