"use client";

import { useMemo, useState, useEffect } from "react";
import {
  LiveblocksProvider,
  RoomProvider,
  useOthers,
  useMyPresence,
  useUpdateMyPresence,
  useHistory,
  useMutation,
  useStorage,
  ClientSideSuspense,
} from "@liveblocks/react";
import { LiveList } from "@liveblocks/client";
import GlassCard from "@/components/GlassCard";
import { FiMinimize2, FiMaximize2, FiTrash2, FiUsers, FiCircle, FiMousePointer, FiSquare } from "react-icons/fi";
import { useUserIdentity } from "@/lib/useUserIdentity";

const COLORS = ["#8b5cf6", "#ec4899", "#10b981", "#3b82f6", "#f59e0b"];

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
  const [myPresence, updateMyPresence] = useMyPresence();
  const identity = useUserIdentity();
  const layers = useStorage((root) => root.layers);
  
  const [currentColor, setCurrentColor] = useState(COLORS[0]);
  const [currentTool, setCurrentTool] = useState("node"); // "node", "square", "circle"

  const insertLayer = useMutation((
    { storage, setMyPresence },
    x,
    y
  ) => {
    const liveLayers = storage.get("layers");
    if (liveLayers) {
       liveLayers.push({ x, y, color: currentColor, type: currentTool });
    }
  }, [currentColor, currentTool]);

  const removeAllLayers = useMutation(({ storage }) => {
     const liveLayers = storage.get("layers");
     if (liveLayers) {
        liveLayers.clear();
     }
  }, []);

  const handlePointerMove = (e) => {
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    updateMyPresence({ cursor: { x, y } });
  };

  const handlePointerLeave = () => {
    updateMyPresence({ cursor: null });
  };

  const handlePointerDown = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    insertLayer(x, y);
  };

  // Sync user info to presence once on mount
  useEffect(() => {
     if (identity) {
        updateMyPresence({ info: { name: identity.name || "Anonymous", color: currentColor } });
     }
  }, [identity, currentColor, updateMyPresence]);

  const renderShape = (layer, index) => {
     const baseStyle = {
        left: layer.x,
        top: layer.y,
        backgroundColor: layer.color,
        boxShadow: `0 0 20px ${layer.color}40`,
     };

     switch (layer.type) {
        case "square":
           return (
              <div
                 key={index}
                 className="absolute animate-pop-in rounded-2xl border-2 border-white/20 backdrop-blur-md"
                 style={{
                    ...baseStyle,
                    width: 80,
                    height: 80,
                    transform: "translate(-50%, -50%)",
                    backgroundColor: `${layer.color}40`, // Add transparency for glass effect
                 }}
              />
           );
        case "circle":
           return (
              <div
                 key={index}
                 className="absolute animate-pop-in rounded-full border-2 border-white/20 backdrop-blur-md"
                 style={{
                    ...baseStyle,
                    width: 90,
                    height: 90,
                    transform: "translate(-50%, -50%)",
                    backgroundColor: `${layer.color}40`,
                 }}
              />
           );
        case "node":
        default:
           return (
              <div
                 key={index}
                 className="absolute animate-pop-in rounded-full"
                 style={{
                    ...baseStyle,
                    width: 16,
                    height: 16,
                    transform: "translate(-50%, -50%)",
                    boxShadow: `0 0 25px ${layer.color}, 0 0 10px white`,
                 }}
              />
           );
     }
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
               onClick={() => setCurrentTool("node")} 
               className={`p-2 rounded-xl transition-all ${currentTool === "node" ? "bg-white/10 text-white" : "text-white/40 hover:text-white/80"}`}
               title="Draw Node"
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
        className="flex-1 w-full relative touch-none bg-grid-pattern cursor-crosshair overflow-hidden rounded-b-3xl"
        onPointerDown={handlePointerDown}
      >
        {/* Render stored shapes */}
        {layers?.map((layer, index) => renderShape(layer, index))}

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
