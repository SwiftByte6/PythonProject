'use client';
import { Canvas, Circle, Rect, Textbox, Line, Image, Point } from 'fabric';
import React, { useRef, useEffect, useState, useCallback } from 'react';

import { clearGuidelines, handleObjectMoving } from './Snappinghelpers';
import { exportCanvasAsPng } from './Cropping';

import LeftToolbar from './LeftToolbar';
import TopToolbar from './TopToolbar';
import InspectorPanel from './InspectorPanel';
import { usePresenceCursors } from '../hooks/usePresenceCursors';
import { useDatabaseCanvas } from '../hooks/useDatabaseCanvas';
import RealtimeCursors from './RealtimeCursors';

const CollabCanvas = ({ teamId }) => {
    const containerRef = useRef(null);
    const canvasRef = useRef(null);
    const fabricCanvasRef = useRef(null);
    const guideLinesRef = useRef([]);

    const [canvas, setCanvas] = useState(null);
    const [guideLines, setGuideLines] = useState([]);
    
    // Tools & States
    const [activeTool, setActiveTool] = useState('select');
    const [zoomLevel, setZoomLevel] = useState(1);
    const [showGrid, setShowGrid] = useState(false);

    // Multiplayer Hooks
    useDatabaseCanvas(canvas, teamId);
    const { updateCursor } = usePresenceCursors();
    
    // History State
    const [historyInfo, setHistoryInfo] = useState({ canUndo: false, canRedo: false });
    const historyStack = useRef([]);
    const redoStack = useRef([]);
    const isHistoryAction = useRef(false);

    // Snapshot mechanism
    const saveSnapshot = useCallback(() => {
        if (!fabricCanvasRef.current || isHistoryAction.current) return;
        const json = fabricCanvasRef.current.toJSON(['id', '__layerId', 'name', 'selectable', 'evented']);
        historyStack.current.push(JSON.stringify(json));
        redoStack.current = []; // clear redo on new action
        setHistoryInfo({ canUndo: historyStack.current.length > 1, canRedo: false });
    }, []);

    const performUndo = useCallback(() => {
        if (historyStack.current.length <= 1 || !fabricCanvasRef.current) return;
        isHistoryAction.current = true;
        const current = historyStack.current.pop();
        redoStack.current.push(current);
        const previous = historyStack.current[historyStack.current.length - 1];
        
        fabricCanvasRef.current.loadFromJSON(previous, () => {
            fabricCanvasRef.current.renderAll();
            isHistoryAction.current = false;
            setHistoryInfo({ canUndo: historyStack.current.length > 1, canRedo: redoStack.current.length > 0 });
        });
    }, []);

    const performRedo = useCallback(() => {
        if (redoStack.current.length === 0 || !fabricCanvasRef.current) return;
        isHistoryAction.current = true;
        const next = redoStack.current.pop();
        historyStack.current.push(next);
        
        fabricCanvasRef.current.loadFromJSON(next, () => {
            fabricCanvasRef.current.renderAll();
            isHistoryAction.current = false;
            setHistoryInfo({ canUndo: historyStack.current.length > 1, canRedo: redoStack.current.length > 0 });
        });
    }, []);

    useEffect(() => {
        if (containerRef.current && canvasRef.current && !fabricCanvasRef.current) {
            const width = containerRef.current ? containerRef.current.clientWidth : window.innerWidth;
            const height = containerRef.current ? containerRef.current.clientHeight : window.innerHeight;

            const initCanvas = new Canvas(canvasRef.current, {
                width,
                height,
                preserveObjectStacking: true,
                selection: true,
            });

            // Light workspace background
            initCanvas.backgroundColor = '#f1f5f9';

            // Create initial white artboard
            const artboard = new Rect({
                left: (width / 2) - 400,
                top: (height / 2) - 300,
                width: 800,
                height: 600,
                fill: '#ffffff',
                selectable: false,
                evented: false,
                hasControls: false,
                hasBorders: false,
                hoverCursor: 'default',
                name: 'Artboard',
                __layerId: 'artboard_layer',
                shadow: {
                    color: 'rgba(0,0,0,0.3)',
                    blur: 15,
                    offsetX: 0,
                    offsetY: 6
                }
            });
            initCanvas.add(artboard);
            initCanvas.sendObjectToBack(artboard);

            initCanvas.renderAll();
            fabricCanvasRef.current = initCanvas;
            setCanvas(initCanvas);
            
            // Initial save
            setTimeout(saveSnapshot, 100);

            // Handle Resize
            const resizeObserver = new ResizeObserver((entries) => {
                for (let entry of entries) {
                    initCanvas.setDimensions({
                        width: entry.contentRect.width,
                        height: entry.contentRect.height
                    });

                    const board = initCanvas.getObjects().find((obj) => obj.name === 'Artboard');
                    if (board) {
                        board.set({
                            left: (entry.contentRect.width / 2) - ((board.width || 800) / 2),
                            top: (entry.contentRect.height / 2) - ((board.height || 600) / 2),
                        });
                        board.setCoords();
                        initCanvas.sendObjectToBack(board);
                    }

                    initCanvas.renderAll();
                }
            });
            resizeObserver.observe(containerRef.current);

            return () => {
                resizeObserver.disconnect();
                initCanvas.dispose();
                fabricCanvasRef.current = null;
                setCanvas(null);
            };
        }
    }, [saveSnapshot]);

    useEffect(() => {
        guideLinesRef.current = guideLines;
    }, [guideLines]);

    // Canvas Events Integration
    useEffect(() => {
        if (!canvas) return;

        let isDragging = false;
        let lastPosX = null;
        let lastPosY = null;

        const onObjectMoving = (event) => {
            if (activeTool === 'pan') return;
            handleObjectMoving(canvas, event.target, guideLinesRef.current, setGuideLines);
        };

        const onPointerUp = () => {
            clearGuidelines(setGuideLines);
            isDragging = false;
            canvas.defaultCursor = activeTool === 'pan' ? 'grab' : 'default';
        };

        const onMouseWheel = (opt) => {
            const evt = opt.e;
            if (evt.ctrlKey || evt.metaKey) {
                evt.preventDefault();
                evt.stopPropagation();
                let zoom = canvas.getZoom();
                zoom *= 0.999 ** evt.deltaY;
                if (zoom > 20) zoom = 20;
                if (zoom < 0.05) zoom = 0.05;
                canvas.zoomToPoint(new Point(evt.offsetX, evt.offsetY), zoom);
                setZoomLevel(zoom);
            } else {
                // Pan using trackpad 2-finger scroll
                const vpt = canvas.viewportTransform;
                vpt[4] -= evt.deltaX;
                vpt[5] -= evt.deltaY;
                canvas.setViewportTransform(vpt);
                canvas.requestRenderAll();
            }
        };

        const onMouseDown = (opt) => {
            const evt = opt.e;
            if (activeTool === 'pan' || (evt.buttons === 4) || evt.altKey) {
                isDragging = true;
                lastPosX = evt.clientX;
                lastPosY = evt.clientY;
                canvas.selection = false;
                canvas.defaultCursor = 'grabbing';
            }
        };

        const onMouseMove = (opt) => {
            if (isDragging) {
                const e = opt.e;
                const vpt = canvas.viewportTransform;
                vpt[4] += e.clientX - lastPosX;
                vpt[5] += e.clientY - lastPosY;
                canvas.setViewportTransform(vpt);
                canvas.requestRenderAll();
                lastPosX = e.clientX;
                lastPosY = e.clientY;
            }
            if (opt.absolutePointer) {
                 updateCursor(opt.absolutePointer.x, opt.absolutePointer.y);
            }
        };
        
        const onObjectModified = () => {
            saveSnapshot();
        };

        canvas.on('object:moving', onObjectMoving);
        canvas.on('mouse:up', onPointerUp);
        canvas.on('mouse:wheel', onMouseWheel);
        canvas.on('mouse:down', onMouseDown);
        canvas.on('mouse:move', onMouseMove);
        
        canvas.on('object:modified', onObjectModified);
        canvas.on('object:added', onObjectModified);
        canvas.on('object:removed', onObjectModified);

        return () => {
            canvas.off('object:moving', onObjectMoving);
            canvas.off('mouse:up', onPointerUp);
            canvas.off('mouse:wheel', onMouseWheel);
            canvas.off('mouse:down', onMouseDown);
            canvas.off('mouse:move', onMouseMove);
            canvas.off('object:modified', onObjectModified);
            canvas.off('object:added', onObjectModified);
            canvas.off('object:removed', onObjectModified);
        };
    }, [canvas, activeTool, saveSnapshot]);

    // Keyboard Shortcuts
    useEffect(() => {
        if (!canvas) return;
        const handleKeyDown = (e) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

            // Delete object
            if (e.key === 'Delete' || e.key === 'Backspace') {
                const activeObjects = canvas.getActiveObjects();
                if (activeObjects.length) {
                    canvas.discardActiveObject();
                    activeObjects.forEach(obj => canvas.remove(obj));
                    saveSnapshot();
                }
            }

            // Undo / Redo
            if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
                e.preventDefault();
                if (e.shiftKey) {
                    performRedo();
                } else {
                    performUndo();
                }
            }
            if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
                e.preventDefault();
                performRedo();
            }

            // Tool shortcuts
            if (e.key === 'v') setActiveTool('select');
            if (e.key === 'r') setActiveTool('rect');
            if (e.key === 'o') setActiveTool('circle');
            if (e.key === 't') setActiveTool('text');
            if (e.key === 'l') setActiveTool('line');
            if (e.key === 'h') setActiveTool('pan');
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [canvas, performUndo, performRedo, saveSnapshot]);

    // Handle Tool Additions
    useEffect(() => {
        if (!canvas) return;
        
        canvas.selection = activeTool === 'select';
        canvas.defaultCursor = activeTool === 'pan' ? 'grab' : 'default';

        if (activeTool === 'rect' || activeTool === 'circle' || activeTool === 'text' || activeTool === 'line') {
            const vpt = canvas.viewportTransform;
            const center = canvas.getCenterPoint();
            
            // Adjust center point based on current pan level so objects drop in middle of view
            const dropX = (center.x - vpt[4]) / vpt[0];
            const dropY = (center.y - vpt[5]) / vpt[3];

            let newObj = null;

            if (activeTool === 'rect') {
                newObj = new Rect({ left: dropX - 70, top: dropY - 45, width: 140, height: 90, fill: '#E5E7EB', stroke: '#1F2937', strokeWidth: 2, rx: 8, ry: 8 });
            } else if (activeTool === 'circle') {
                newObj = new Circle({ left: dropX - 60, top: dropY - 60, radius: 60, fill: '#E5E7EB', stroke: '#1F2937', strokeWidth: 2 });
            } else if (activeTool === 'text') {
                newObj = new Textbox('Type something', { left: dropX - 100, top: dropY - 15, width: 200, fontSize: 24, fill: '#E5E7EB', fontFamily: 'Inter' });
            } else if (activeTool === 'line') {
                newObj = new Line([dropX - 50, dropY, dropX + 50, dropY], { stroke: '#E5E7EB', strokeWidth: 4 });
            }

            if (newObj) {
                canvas.add(newObj);
                canvas.setActiveObject(newObj);
                canvas.renderAll();
                setTimeout(() => setActiveTool('select'), 50); // Revert to select
            }
        }
    }, [activeTool, canvas]);

    const handleZoomIn = () => {
        if (!canvas) return;
        let zoom = canvas.getZoom() * 1.2;
        if (zoom > 20) zoom = 20;
        canvas.zoomToPoint(new Point(canvas.width / 2, canvas.height / 2), zoom);
        setZoomLevel(zoom);
    };

    const handleZoomOut = () => {
        if (!canvas) return;
        let zoom = canvas.getZoom() / 1.2;
        if (zoom < 0.05) zoom = 0.05;
        canvas.zoomToPoint(new Point(canvas.width / 2, canvas.height / 2), zoom);
        setZoomLevel(zoom);
    };

    const handleZoomFit = () => {
        if (!canvas) return;
        setZoomLevel(1);
        canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
        canvas.renderAll();
    };

    const toggleGrid = () => {
        setShowGrid(prev => !prev);
        // Note: Full Fabric grid implementation will require overriding rendering or adding a pattern rect
    };

    const handleExport = () => {
        if (canvas) exportCanvasAsPng(canvas);
    };

    return (
        <div className="relative w-full h-screen bg-[#f1f5f9] overflow-hidden" ref={containerRef}>
            {/* Stone side backplates behind floating toolbars */}
            <div className="absolute left-0 top-0 h-full w-[92px] bg-[#d6d3d1]/75 border-r border-[#cbd5e1] z-10" />
            <div className="absolute right-0 top-0 h-full w-[300px] bg-[#d6d3d1]/75 border-l border-[#cbd5e1] z-10" />

            {/* Background Grid Pattern Rendering (Optional) */}
            {showGrid && (
                <div 
                    className="absolute inset-0 pointer-events-none opacity-20"
                    style={{ backgroundImage: 'radial-gradient(circle, #9CA3AF 2px, transparent 1px)', backgroundSize: '20px 20px' }}
                />
            )}

            <TopToolbar 
                canUndo={historyInfo.canUndo}
                canRedo={historyInfo.canRedo}
                onUndo={performUndo}
                onRedo={performRedo}
                onZoomIn={handleZoomIn}
                onZoomOut={handleZoomOut}
                onZoomFit={handleZoomFit}
                showGrid={showGrid}
                onToggleGrid={toggleGrid}
                zoomLevel={zoomLevel}
            />
            
            <LeftToolbar 
                activeTool={activeTool} 
                setActiveTool={setActiveTool} 
                exportPng={handleExport}
            />

            <canvas id='canvas' ref={canvasRef} className='outline-none block' />

            {canvas && <RealtimeCursors canvas={canvas} />}

            <svg
                className='absolute inset-0 pointer-events-none z-40'
                width="100%"
                height="100%"
            >
                {guideLines.map((line, index) => (
                    <line
                        key={`guide-${index}`}
                        x1={line.x1}
                        y1={line.y1}
                        x2={line.x2}
                        y2={line.y2}
                        stroke='#ef4444'
                        strokeWidth='1.5'
                        strokeDasharray='6 6'
                        className="opacity-75"
                    />
                ))}
            </svg>

            <InspectorPanel canvas={canvas} />
        </div>
    );
};

export default CollabCanvas;
