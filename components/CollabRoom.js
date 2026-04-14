"use client";

import { useMemo, useState, useEffect, useRef, useCallback } from "react";
import {
  LiveblocksProvider,
  RoomProvider,
  useOthers,
  useMyPresence,
  useMutation,
  useStorage,
  ClientSideSuspense,
} from "@liveblocks/react";
import { LiveList } from "@liveblocks/client";
import GlassCard from "@/components/GlassCard";
import { FiTrash2, FiCircle, FiMousePointer, FiSquare, FiType, FiMove, FiMaximize2 } from "react-icons/fi";
import { useUserIdentity } from "@/lib/useUserIdentity";

const COLORS = ["#8b5cf6", "#ec4899", "#10b981", "#3b82f6", "#f59e0b"];
const SNAP_DISTANCE = 10;

function uid() {
   if (typeof crypto !== "undefined" && crypto.randomUUID) {
      return crypto.randomUUID();
   }
   return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function clampSize(value, min = 32) {
   return Math.max(min, Math.round(value));
}

function computeSnapGuides(nextX, nextY, layers, selectedId, width, height, surfaceWidth, surfaceHeight) {
   let x = nextX;
   let y = nextY;
   const guides = [];

   const xTargets = [surfaceWidth / 2];
   const yTargets = [surfaceHeight / 2];

   layers.forEach((layer) => {
      if (layer.id === selectedId) return;
      xTargets.push(layer.x);
      yTargets.push(layer.y);
      xTargets.push(layer.x - (layer.width || 0) / 2, layer.x + (layer.width || 0) / 2);
      yTargets.push(layer.y - (layer.height || 0) / 2, layer.y + (layer.height || 0) / 2);
   });

   let bestXDelta = Number.POSITIVE_INFINITY;
   let bestYDelta = Number.POSITIVE_INFINITY;
   let bestX = null;
   let bestY = null;

   xTargets.forEach((target) => {
      const delta = Math.abs(nextX - target);
      if (delta <= SNAP_DISTANCE && delta < bestXDelta) {
         bestXDelta = delta;
         bestX = target;
      }
   });

   yTargets.forEach((target) => {
      const delta = Math.abs(nextY - target);
      if (delta <= SNAP_DISTANCE && delta < bestYDelta) {
         bestYDelta = delta;
         bestY = target;
      }
   });

   if (bestX != null) {
      x = bestX;
      guides.push({ x1: bestX, y1: 0, x2: bestX, y2: surfaceHeight });
   }
   if (bestY != null) {
      y = bestY;
      guides.push({ x1: 0, y1: bestY, x2: surfaceWidth, y2: bestY });
   }

   // keep layers inside visible surface
   const halfW = (width || 0) / 2;
   const halfH = (height || 0) / 2;
   x = Math.max(halfW, Math.min(surfaceWidth - halfW, x));
   y = Math.max(halfH, Math.min(surfaceHeight - halfH, y));

   return { x, y, guides };
}

function Cursor({ x, y, color, name }) {
  return (
    <div
      className="absolute top-0 left-0 pointer-events-none drop-shadow-md z-50 transition-all duration-100 ease-out"
      style={{
        transform: `translate(${x}px, ${y}px)`,
      }}
    >
      <svg width="24" height="36" viewBox="0 0 24 36" fill="none" className="drop-shadow-xl" style={{ fill: color }}>
        <path d="M5.65376 21.1597L2.45781 1.95462C2.10093 -0.188478 4.70773 -1.02672 5.92248 0.844391L21.5794 25.0454C22.6974 26.7725 21.3654 28.9863 19.3486 28.7513L13.8291 28.109C13.4475 28.0645 13.0645 28.2323 12.8532 28.5544L9.04359 34.3411C7.88795 36.0967 5.17646 35.6366 4.67389 33.6062L3.89679 30.468M5.65376 21.1597L3.89679 30.468M5.65376 21.1597L10.3697 19.8665C10.7423 19.7644 11.1444 19.8808 11.3934 20.1633L13.8291 22.926L12.8532 28.5544" stroke="white" strokeWidth="2" strokeLinejoin="round"/>
      </svg>
      {name && (
        <div
          className="absolute left-6 top-6 px-2 py-1 rounded-md text-[10px] font-black text-white whitespace-nowrap shadow-xl"
          style={{ backgroundColor: color }}
        >
          {name}
        </div>
      )}
    </div>
  );
}

function Canvas() {
  const others = useOthers();
   const [, updateMyPresence] = useMyPresence();
  const identity = useUserIdentity();
  const layers = useStorage((root) => root.layers);
   const surfaceRef = useRef(null);
  
  const [currentColor, setCurrentColor] = useState(COLORS[0]);
   const [currentTool, setCurrentTool] = useState("select");
   const [selectedLayerId, setSelectedLayerId] = useState(null);
   const [guides, setGuides] = useState([]);
   const [editingTextId, setEditingTextId] = useState(null);
   const [editingTextValue, setEditingTextValue] = useState("");
   const dragRef = useRef(null);
   const resizeRef = useRef(null);

  const insertLayer = useMutation((
      { storage },
      layer
  ) => {
    const liveLayers = storage.get("layers");
    if (liveLayers) {
         liveLayers.push(layer);
    }
   }, []);

   const updateLayer = useMutation(({ storage }, layerId, patch) => {
      const liveLayers = storage.get("layers");
      if (!liveLayers) return;

      const foundIndex = liveLayers.findIndex((layer) => layer.id === layerId);
      if (foundIndex === -1) return;

      const next = { ...liveLayers.get(foundIndex), ...patch };
      liveLayers.set(foundIndex, next);
   }, []);

  const removeAllLayers = useMutation(({ storage }) => {
     const liveLayers = storage.get("layers");
     if (liveLayers) {
        liveLayers.clear();
     }
  }, []);

   const selectedLayer = useMemo(() => {
      return layers?.find((layer) => layer.id === selectedLayerId) || null;
   }, [layers, selectedLayerId]);

   const beginDrag = useCallback((event, layer) => {
      if (currentTool !== "select") return;
      event.stopPropagation();
      event.preventDefault();
      const rect = surfaceRef.current?.getBoundingClientRect();
      if (!rect) return;

      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      setSelectedLayerId(layer.id);
      dragRef.current = {
         layerId: layer.id,
         offsetX: x - layer.x,
         offsetY: y - layer.y,
         width: layer.width,
         height: layer.height,
      };
   }, [currentTool]);

   const beginResize = useCallback((event, layer) => {
      if (currentTool !== "select") return;
      event.stopPropagation();
      event.preventDefault();
      const rect = surfaceRef.current?.getBoundingClientRect();
      if (!rect) return;

      resizeRef.current = {
         layerId: layer.id,
         startX: event.clientX - rect.left,
         startY: event.clientY - rect.top,
         startWidth: layer.width,
         startHeight: layer.height,
      };
      setSelectedLayerId(layer.id);
   }, [currentTool]);

  const handlePointerMove = (e) => {
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    updateMyPresence({ cursor: { x, y } });

      if (dragRef.current && layers) {
         const active = layers.find((layer) => layer.id === dragRef.current.layerId);
         if (!active) return;

         const rawX = x - dragRef.current.offsetX;
         const rawY = y - dragRef.current.offsetY;

         const snapped = computeSnapGuides(
            rawX,
            rawY,
            layers,
            active.id,
            dragRef.current.width,
            dragRef.current.height,
            rect.width,
            rect.height
         );

         setGuides(snapped.guides);
         updateLayer(active.id, { x: snapped.x, y: snapped.y });
      }

      if (resizeRef.current && layers) {
         const active = layers.find((layer) => layer.id === resizeRef.current.layerId);
         if (!active) return;

         const deltaX = (x - resizeRef.current.startX) * 2;
         const deltaY = (y - resizeRef.current.startY) * 2;
         const nextWidth = clampSize(resizeRef.current.startWidth + deltaX);
         const nextHeight = clampSize(resizeRef.current.startHeight + deltaY);

         updateLayer(active.id, { width: nextWidth, height: nextHeight });
      }
  };

  const handlePointerLeave = () => {
    updateMyPresence({ cursor: null });
      dragRef.current = null;
      resizeRef.current = null;
      setGuides([]);
  };

  const handlePointerDown = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
      setGuides([]);

      if (currentTool === "select") {
         setSelectedLayerId(null);
         setEditingTextId(null);
         return;
      }

      const baseLayer = {
         id: uid(),
         x,
         y,
         color: currentColor,
         width: 160,
         height: 100,
         type: currentTool,
         text: currentTool === "text" ? "Type here" : "",
         fontSize: 24,
      };

      if (currentTool === "circle") {
         baseLayer.width = 120;
         baseLayer.height = 120;
      }

      if (currentTool === "text") {
         baseLayer.width = 220;
         baseLayer.height = 56;
         setEditingTextId(baseLayer.id);
         setEditingTextValue(baseLayer.text || "");
      }

      insertLayer(baseLayer);
      setSelectedLayerId(baseLayer.id);
      setCurrentTool("select");
  };

   const handlePointerUp = useCallback(() => {
      dragRef.current = null;
      resizeRef.current = null;
      setGuides([]);
   }, []);

   useEffect(() => {
      window.addEventListener("pointerup", handlePointerUp);
      return () => window.removeEventListener("pointerup", handlePointerUp);
   }, [handlePointerUp]);

   useEffect(() => {
      if (!editingTextId || !layers) return;
      const activeTextLayer = layers.find((layer) => layer.id === editingTextId);
      if (!activeTextLayer) return;
      const nextText = activeTextLayer.text || "";
      setEditingTextValue((prev) => (prev === nextText ? prev : nextText));
   }, [editingTextId, layers]);

  // Sync user info to presence once on mount
  useEffect(() => {
     if (identity) {
        updateMyPresence({ info: { name: identity.name || "Anonymous", color: currentColor } });
     }
  }, [identity, currentColor, updateMyPresence]);

   const renderLayer = (layer) => {
      const isSelected = selectedLayerId === layer.id;
      const baseStyle = {
         left: layer.x,
         top: layer.y,
         width: layer.width,
         height: layer.height,
         transform: "translate(-50%, -50%)",
      };

      if (layer.type === "text") {
         return (
            <div
               key={layer.id}
               className={`absolute select-none ${isSelected ? "ring-2 ring-sky-400" : ""}`}
               style={baseStyle}
               onPointerDown={(event) => beginDrag(event, layer)}
               onDoubleClick={() => {
                  setEditingTextId(layer.id);
                  setEditingTextValue(layer.text || "");
               }}
            >
               <div
                  contentEditable={editingTextId === layer.id}
                  suppressContentEditableWarning
                  onInput={(event) => {
                     const nextText = event.currentTarget.textContent || "";
                     setEditingTextValue(nextText);
                     // Broadcast text changes as the user types so collaborators see updates immediately.
                     updateLayer(layer.id, { text: nextText });
                  }}
                  onBlur={(event) => {
                     const nextText = event.currentTarget.textContent || "";
                     setEditingTextValue(nextText);
                     updateLayer(layer.id, { text: nextText });
                     setEditingTextId(null);
                     setEditingTextValue("");
                  }}
                  onKeyDown={(event) => {
                     if (event.key === "Escape") {
                        event.currentTarget.blur();
                     }
                  }}
                  onPointerDown={(event) => {
                     event.stopPropagation();
                  }}
                  className="w-full h-full outline-none font-black text-sm text-white px-2 py-1"
                  style={{ fontSize: layer.fontSize || 24, color: layer.color }}
               >
                  {editingTextId === layer.id ? editingTextValue : (layer.text || "Type here")}
               </div>
               {isSelected && (
                  <button
                     type="button"
                     className="absolute -bottom-2 -right-2 w-4 h-4 rounded-full bg-sky-400 border border-white/70"
                     onPointerDown={(event) => beginResize(event, layer)}
                     aria-label="Resize text box"
                  />
               )}
            </div>
         );
      }

      const layerClass = layer.type === "circle"
         ? "rounded-full border-2 border-white/20"
         : "rounded-xl border-2 border-white/20";

      return (
         <div
            key={layer.id}
            className={`absolute ${layerClass} ${isSelected ? "ring-2 ring-sky-400" : ""}`}
            style={{
               ...baseStyle,
               backgroundColor: `${layer.color}40`,
               boxShadow: `0 0 20px ${layer.color}40`,
               backdropFilter: "blur(2px)",
            }}
            onPointerDown={(event) => beginDrag(event, layer)}
         >
            {isSelected && (
               <button
                  type="button"
                  className="absolute -bottom-2 -right-2 w-4 h-4 rounded-full bg-sky-400 border border-white/70"
                  onPointerDown={(event) => beginResize(event, layer)}
                  aria-label="Resize layer"
               />
            )}
         </div>
      );
   };

  return (
    <div className="w-full h-full flex flex-col relative z-20"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {/* Top Toolbar */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 flex items-center justify-center gap-6 p-3 rounded-2xl bg-[#111] border border-white/10 shadow-2xl z-50 animate-fade-in backdrop-blur-xl">
         
         {/* Tools */}
         <div className="flex items-center gap-2 pr-4 border-r border-white/10">
            <button 
               onClick={() => setCurrentTool("select")} 
               className={`p-2 rounded-xl transition-all ${currentTool === "select" ? "bg-white/10 text-white" : "text-white/40 hover:text-white/80"}`}
               title="Select"
            >
               <FiMousePointer size={18} />
            </button>
            <button 
               onClick={() => setCurrentTool("square")} 
               className={`p-2 rounded-xl transition-all ${currentTool === "square" ? "bg-white/10 text-white" : "text-white/40 hover:text-white/80"}`}
               title="Draw Square"
            >
               <FiSquare size={18} />
            </button>
            <button 
               onClick={() => setCurrentTool("circle")} 
               className={`p-2 rounded-xl transition-all ${currentTool === "circle" ? "bg-white/10 text-white" : "text-white/40 hover:text-white/80"}`}
               title="Draw Circle"
            >
               <FiCircle size={18} />
            </button>
            <button 
               onClick={() => setCurrentTool("text")} 
               className={`p-2 rounded-xl transition-all ${currentTool === "text" ? "bg-white/10 text-white" : "text-white/40 hover:text-white/80"}`}
               title="Text"
            >
               <FiType size={18} />
            </button>
         </div>

         {/* Colors */}
         <div className="flex items-center gap-2 pr-4 border-r border-white/10">
            {COLORS.map((c) => (
               <button
                  key={c}
                  onClick={() => setCurrentColor(c)}
                  className={`w-5 h-5 rounded-full transition-all ${currentColor === c ? "scale-125 ring-2 ring-white/50" : "hover:scale-110 opacity-70"}`}
                  style={{ backgroundColor: c }}
               />
            ))}
         </div>
         
         <div className="flex items-center gap-4 text-white/50">
            <button onClick={removeAllLayers} className="hover:text-rose-400 transition-colors flex items-center gap-2 text-xs font-black uppercase tracking-widest"><FiTrash2 size={16} /> Clear</button>
         </div>

         <div className="pl-4 border-l border-white/10 flex items-center gap-2">
            <div className="flex -space-x-2">
               {others.map(({ connectionId, presence }) => {
                  if (!presence?.info) return null;
                  return (
                     <div key={connectionId} className="w-8 h-8 rounded-full border-2 border-[#111] flex items-center justify-center text-xs font-bold text-white shadow-lg" style={{ backgroundColor: presence.info.color || "#888" }}>
                        {presence.info.name.charAt(0)}
                     </div>
                  );
               })}
            </div>
            <span className="text-[10px] font-black tracking-widest uppercase text-violet-400 ml-2">{others.length} Linked</span>
         </div>
      </div>

      {/* Interactive Surface */}
      <div 
            ref={surfaceRef}
            className={`flex-1 w-full relative touch-none bg-grid-pattern overflow-hidden rounded-b-3xl ${currentTool === "select" ? "cursor-default" : "cursor-crosshair"}`}
        onPointerDown={handlePointerDown}
      >
            {/* Render stored layers */}
            {layers?.map((layer) => renderLayer(layer))}

            {/* Snapping guides */}
            {guides.length > 0 && (
               <svg className="absolute inset-0 pointer-events-none z-30" width="100%" height="100%">
                  {guides.map((guide, index) => (
                     <line
                        key={`guide-${index}`}
                        x1={guide.x1}
                        y1={guide.y1}
                        x2={guide.x2}
                        y2={guide.y2}
                        stroke="#22d3ee"
                        strokeWidth="1.5"
                        strokeDasharray="6 4"
                     />
                  ))}
               </svg>
            )}

        {/* Render other users' cursors */}
        {others.map(({ connectionId, presence }) => {
          if (presence == null || !presence.cursor) {
            return null;
          }

          return (
            <Cursor
              key={connectionId}
              color={presence?.info?.color || "#e2e8f0"}
              x={presence.cursor.x}
              y={presence.cursor.y}
              name={presence?.info?.name || "Pilot"}
            />
          );
        })}

            {/* Mini inspector */}
            {selectedLayer && (
               <div className="absolute bottom-4 right-4 bg-[#111]/95 border border-white/10 rounded-xl p-3 z-40 w-64 backdrop-blur-xl">
                  <p className="text-[10px] uppercase tracking-widest text-white/60 font-black mb-2">Selected Layer</p>
                  <div className="grid grid-cols-2 gap-2 text-white/80 text-[11px]">
                     <label className="flex flex-col gap-1">
                        X
                        <input
                           type="number"
                           value={Math.round(selectedLayer.x)}
                           onChange={(event) => updateLayer(selectedLayer.id, { x: Number(event.target.value) || selectedLayer.x })}
                           className="bg-black/40 border border-white/20 rounded px-2 py-1 text-white"
                        />
                     </label>
                     <label className="flex flex-col gap-1">
                        Y
                        <input
                           type="number"
                           value={Math.round(selectedLayer.y)}
                           onChange={(event) => updateLayer(selectedLayer.id, { y: Number(event.target.value) || selectedLayer.y })}
                           className="bg-black/40 border border-white/20 rounded px-2 py-1 text-white"
                        />
                     </label>
                     <label className="flex flex-col gap-1">
                        W
                        <input
                           type="number"
                           min={32}
                           value={Math.round(selectedLayer.width || 0)}
                           onChange={(event) => updateLayer(selectedLayer.id, { width: clampSize(Number(event.target.value) || selectedLayer.width) })}
                           className="bg-black/40 border border-white/20 rounded px-2 py-1 text-white"
                        />
                     </label>
                     <label className="flex flex-col gap-1">
                        H
                        <input
                           type="number"
                           min={32}
                           value={Math.round(selectedLayer.height || 0)}
                           onChange={(event) => updateLayer(selectedLayer.id, { height: clampSize(Number(event.target.value) || selectedLayer.height) })}
                           className="bg-black/40 border border-white/20 rounded px-2 py-1 text-white"
                        />
                     </label>
                  </div>
                  <div className="mt-2 flex items-center gap-2 text-[11px] text-white/70">
                     <FiMove size={14} /> Drag to move
                     <FiMaximize2 size={14} className="ml-2" /> Drag corner to resize
                  </div>
               </div>
            )}

            {/* In-room feature list */}
            <div className="absolute bottom-4 left-4 bg-[#111]/90 border border-white/10 rounded-xl px-3 py-2 z-40 max-w-sm">
               <p className="text-[10px] uppercase tracking-widest text-violet-300 font-black mb-1">Collab Features</p>
               <p className="text-[11px] text-white/80">Select and move, resize handles, text layers, color picker, snapping guides, live cursors, and shared real-time layer state.</p>
            </div>
      </div>
    </div>
  );
}

export default function CollabRoom({ roomId, onLeave }) {
  const publicApiKey = process.env.NEXT_PUBLIC_LIVEBLOCKS_PUBLIC_KEY;

  if (!publicApiKey) {
     return (
        <GlassCard className="p-10 text-center max-w-lg mx-auto mt-20 border-rose-500/20 bg-rose-500/5">
           <h2 className="text-xl font-black text-rose-400 mb-2 uppercase tracking-tighter">Connection Failed</h2>
           <p className="text-sm text-slate-300">Liveblocks Public Key is missing! Add NEXT_PUBLIC_LIVEBLOCKS_PUBLIC_KEY to .env.local to activate the Collaborative Matrix.</p>
        </GlassCard>
     );
  }

  return (
    <LiveblocksProvider publicApiKey={publicApiKey}>
      <RoomProvider 
        id={roomId} 
        initialPresence={{ cursor: null, info: null }}
        initialStorage={{ layers: new LiveList([]) }}
      >
         <div className="h-[80vh] flex flex-col relative w-full mb-10 shadow-[0_40px_100px_rgba(0,0,0,0.5)] rounded-3xl bg-[#0a0a0a] border border-white/5 overflow-hidden animate-fade-in group">
            
            {/* Room Header Overlay */}
            <div className="absolute top-0 left-0 right-0 h-16 bg-linear-to-b from-black/80 to-transparent z-40 p-4 flex justify-between items-start pointer-events-none">
               <div className="flex gap-4">
                  <div className="p-2 rounded-xl bg-violet-500/20 text-violet-400 border border-violet-500/20 shadow-lg pointer-events-auto">
                     <span className="text-[10px] uppercase font-black tracking-[0.2em] px-2">ROOM CODE: {roomId}</span>
                  </div>
               </div>
               <button 
                  onClick={onLeave}
                  className="px-4 py-2 rounded-xl bg-rose-500/20 text-rose-300 text-[10px] font-black uppercase tracking-widest border border-rose-500/20 hover:bg-rose-500/30 transition-all pointer-events-auto"
               >
                  Disconnect
               </button>
            </div>

            <ClientSideSuspense fallback={
               <div className="w-full h-full flex items-center justify-center bg-[#0a0a0a]">
                  <div className="flex flex-col items-center gap-4">
                     <div className="w-12 h-12 rounded-full border-2 border-violet-500 border-t-transparent animate-spin" />
                     <p className="text-[10px] font-black text-violet-400 uppercase tracking-widest animate-pulse">Establishing Neural Link...</p>
                  </div>
               </div>
            }>
              {() => <Canvas />}
            </ClientSideSuspense>
         </div>
      </RoomProvider>
    </LiveblocksProvider>
  );
}
