'use client'
import React, { useState, useEffect } from 'react'


const Setting = ({canvas}) => {

        const [selectedObject, setSelectedObject] = useState(null)
        const [shapeType, setShapeType] = useState('')
        const [width, setWidth] = useState('')
        const [height, setHeight] = useState('')
        const [diameter, setDiameter] = useState('')
        const [color, setColor] = useState('#22c55e')

        const clearSettings = () => {
            setSelectedObject(null)
            setShapeType('')
            setWidth('')
            setHeight('')
            setDiameter('')
            setColor('#22c55e')
        }

        const handleObjectSelection = (object) => {
            if (!object) return

            setSelectedObject(object)
            setShapeType(object.type || '')
            setColor(object.fill || '#22c55e')

            if (object.type === 'rect') {
                setWidth(String(Math.round((object.width || 0) * (object.scaleX || 1))))
                setHeight(String(Math.round((object.height || 0) * (object.scaleY || 1))))
                setDiameter('')
            } else if (object.type === 'circle') {
                const radius = object.radius || 0
                const scaleX = object.scaleX || 1
                setDiameter(String(Math.round(radius * 2 * scaleX)))
                setWidth('')
                setHeight('')
            } else {
                setWidth('')
                setHeight('')
                setDiameter('')
            }
        }

        useEffect(() => {
            if (!canvas) {
                clearSettings()
                return
            }

            const onSelectionCreated = (event) => {
                handleObjectSelection(event.selected?.[0])
            }
            const onSelectionUpdated = (event) => {
                handleObjectSelection(event.selected?.[0])
            }
            const onSelectionCleared = () => {
                clearSettings()
            }

            canvas.on('selection:created', onSelectionCreated)
            canvas.on('selection:updated', onSelectionUpdated)
            canvas.on('selection:cleared', onSelectionCleared)

            return () => {
                canvas.off('selection:created', onSelectionCreated)
                canvas.off('selection:updated', onSelectionUpdated)
                canvas.off('selection:cleared', onSelectionCleared)
            }
        }, [canvas])

        useEffect(() => {
            if (!canvas || !selectedObject) return

            selectedObject.set({ fill: color })
            canvas.renderAll()
        }, [color, canvas, selectedObject])

        const applySettings = () => {
            if (!canvas || !selectedObject) return

            if (shapeType === 'rect') {
                const nextWidth = Number(width)
                const nextHeight = Number(height)
                if (Number.isFinite(nextWidth) && nextWidth > 0) {
                    const baseWidth = selectedObject.width || 1
                    selectedObject.set({ scaleX: nextWidth / baseWidth })
                }
                if (Number.isFinite(nextHeight) && nextHeight > 0) {
                    const baseHeight = selectedObject.height || 1
                    selectedObject.set({ scaleY: nextHeight / baseHeight })
                }
            }

            if (shapeType === 'circle') {
                const nextDiameter = Number(diameter)
                if (Number.isFinite(nextDiameter) && nextDiameter > 0) {
                    const baseDiameter = (selectedObject.radius || 1) * 2
                    selectedObject.set({ scaleX: nextDiameter / baseDiameter, scaleY: nextDiameter / baseDiameter })
                }
            }

            selectedObject.set({ fill: color })
            canvas.renderAll()
            handleObjectSelection(selectedObject)
        }

  return (
        <div className='w-full'>
            <h3 className='text-xs font-medium text-[#caced4] mb-3 uppercase tracking-wider'>Properties</h3>

            {!selectedObject && (
                <p className='text-[11px] text-[#a5afbf]'>Select a shape</p>
            )}

            {selectedObject && (
                <div className='space-y-2'>
                    <div className='text-[11px] text-[#a5afbf]'>Type: {shapeType}</div>

                    {shapeType === 'rect' && (
                        <>
                            <div className="flex gap-2">
                                <label className='flex-1 block text-[11px] text-[#9CA3AF]'>
                                    X
                                    <input
                                        type='number'
                                        value={Math.round(selectedObject.left || 0)}
                                        onChange={(e) => {
                                            selectedObject.set({ left: Number(e.target.value) });
                                            canvas.renderAll();
                                        }}
                                        className='mt-1 w-full rounded box-border bg-[#1F2937] border-none px-2 py-1.5 text-xs text-[#E5E7EB] outline-none focus:ring-1 focus:ring-[#22C55E]'
                                    />
                                </label>
                                <label className='flex-1 block text-[11px] text-[#9CA3AF]'>
                                    Y
                                    <input
                                        type='number'
                                        value={Math.round(selectedObject.top || 0)}
                                        onChange={(e) => {
                                            selectedObject.set({ top: Number(e.target.value) });
                                            canvas.renderAll();
                                        }}
                                        className='mt-1 w-full rounded box-border bg-[#1F2937] border-none px-2 py-1.5 text-xs text-[#E5E7EB] outline-none focus:ring-1 focus:ring-[#22C55E]'
                                    />
                                </label>
                            </div>
                            <div className="flex gap-2 mt-2">
                                <label className='flex-1 block text-[11px] text-[#9CA3AF]'>
                                    W
                                    <input
                                        type='number'
                                        min='1'
                                        value={width}
                                        onChange={(e) => setWidth(e.target.value)}
                                        className='mt-1 w-full rounded box-border bg-[#1F2937] border-none px-2 py-1.5 text-xs text-[#E5E7EB] outline-none focus:ring-1 focus:ring-[#22C55E]'
                                    />
                                </label>

                                <label className='flex-1 block text-[11px] text-[#9CA3AF]'>
                                    H
                                    <input
                                        type='number'
                                        min='1'
                                        value={height}
                                        onChange={(e) => setHeight(e.target.value)}
                                        className='mt-1 w-full rounded box-border bg-[#1F2937] border-none px-2 py-1.5 text-xs text-[#E5E7EB] outline-none focus:ring-1 focus:ring-[#22C55E]'
                                    />
                                </label>
                            </div>
                        </>
                    )}

                    {shapeType === 'circle' && (
                        <label className='block text-[11px] text-[#9CA3AF]'>
                            Diameter
                            <input
                                type='number'
                                min='1'
                                value={diameter}
                                onChange={(e) => setDiameter(e.target.value)}
                                className='mt-1 w-full rounded box-border bg-[#1F2937] border-none px-2 py-1.5 text-xs text-[#E5E7EB] outline-none focus:ring-1 focus:ring-[#22C55E]'
                            />
                        </label>
                    )}



                    <button
                        type='button'
                        onClick={applySettings}
                        className='w-full rounded bg-[#22C55E] hover:bg-[#16a34a] text-[#0B0F1A] font-medium text-xs py-2 transition-colors mt-2'
                    >
                        Apply Size Updates
                    </button>
                </div>
            )}
        </div>
  )
}

export default Setting
