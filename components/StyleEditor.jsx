'use client'
import React, { useEffect, useState } from 'react'

const PRESET_STORAGE_KEY = 'collab-color-presets-v2'
const DEFAULT_COLOR = '#1b2fc5'
const DEFAULT_PRESETS = [
  { id: 'color_1741448998267', color: '#1b2fc5' },
  { id: 'color_1741449004098', color: '#888ebf' },
  { id: 'color_1741457071489', color: '#b3658b' },
  { id: 'color_1741457078200', color: '#01e91c' },
  { id: 'color_1741497127567', color: '#004bfa' },
]

const readPresets = () => {
  if (typeof window === 'undefined') return []

  try {
    const raw = window.localStorage.getItem(PRESET_STORAGE_KEY)
    if (!raw) return []

    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((preset) => preset && typeof preset.id === 'string' && typeof preset.color === 'string')
  } catch {
    return []
  }
}

const writePresets = (presets) => {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(PRESET_STORAGE_KEY, JSON.stringify(presets))
}

const StyleEditor = ({ canvas }) => {
  const [selectedObject, setSelectedObject] = useState(null)
  const [currentColor, setCurrentColor] = useState(DEFAULT_COLOR)
  const [presets, setPresets] = useState([])

  useEffect(() => {
    const stored = readPresets()
    setPresets(stored.length > 0 ? stored : DEFAULT_PRESETS)
  }, [])

  useEffect(() => {
    if (!canvas) {
      setSelectedObject(null)
      setCurrentColor(DEFAULT_COLOR)
      return
    }

    const onSelectionCreated = (event) => {
      const object = event.selected?.[0] || null
      setSelectedObject(object)
      if (object?.fill) {
        setCurrentColor(object.fill)
      }
    }

    const onSelectionUpdated = (event) => {
      const object = event.selected?.[0] || null
      setSelectedObject(object)
      if (object?.fill) {
        setCurrentColor(object.fill)
      }
    }

    const onSelectionCleared = () => {
      setSelectedObject(null)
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

    selectedObject.set({ fill: currentColor })

    canvas.renderAll()
    
    // Explicitly notify canvas that the object properties have drifted
    canvas.fire('object:modified', { target: selectedObject })
  }, [currentColor, canvas, selectedObject])

  const addColor = () => {
    const nextId = `color_${Date.now()}`
    const exists = presets.some((preset) => preset.color.toLowerCase() === currentColor.toLowerCase())
    if (exists) return

    setPresets((prev) => [{ id: nextId, color: currentColor }, ...prev].slice(0, 8))
  }

  const saveColors = () => {
    writePresets(presets)
  }

  const applyColor = (color) => {
    setCurrentColor(color)
  }

  return (
    <div className='w-full'>
      <h3 className='text-xs font-medium text-[#caced4] mb-3 uppercase tracking-wider'>Fill & Stroke</h3>

      {!selectedObject && <p className='text-[11px] text-[#9CA3AF] mb-3'>Select shape to edit colors</p>}

      <div className='flex items-center gap-2 mb-3'>
        <input
          type='color'
          value={currentColor}
          onChange={(event) => setCurrentColor(event.target.value)}
          className='w-8 h-8 rounded border border-[#374151] p-0 block cursor-pointer bg-transparent focus:ring-1 focus:ring-[#22C55E]'
        />
        <button
          type='button'
          onClick={addColor}
          className='flex-1 h-8 px-2 rounded bg-[#1F2937] border border-[#374151] text-xs hover:bg-[#374151] transition-colors'
        >
          Save to Presets
        </button>
      </div>

      <div className='border-t border-[#4f5867] my-3' />

      <div className='grid grid-cols-5 gap-2 mb-3'>
        {presets.slice(0, 5).map((preset) => (
          <button
            key={`quick_${preset.id}`}
            type='button'
            onClick={() => applyColor(preset.color)}
            className='w-6 h-6 rounded cursor-pointer ring-1 ring-black/20 shadow-sm hover:scale-110 transition-transform'
            style={{ backgroundColor: preset.color }}
            title={preset.color}
          />
        ))}
      </div>

      <div className='border-t border-[#1F2937] my-3' />

      <h4 className='text-xs font-medium text-[#caced4] mb-2 uppercase tracking-wider'>Library</h4>

      <div className='space-y-2 max-h-44 overflow-auto pr-1'>
        {presets.map((preset) => (
          <button
            key={preset.id}
            type='button'
            onClick={() => applyColor(preset.color)}
            className='w-full flex flex-row items-center gap-2 text-left hover:bg-[#1F2937] rounded p-1 transition-colors group'
          >
            <div className='flex items-center gap-2 flex-1 min-w-0'>
              <span
                className='w-4 h-4 rounded-full border border-[#374151] shrink-0'
                style={{ backgroundColor: preset.color }}
              />
              <span className='text-xs text-[#E5E7EB]'>{preset.color}</span>
            </div>
            <span className='text-[10px] text-[#9CA3AF] opacity-0 group-hover:opacity-100 transition-opacity truncate'>Apply</span>
          </button>
        ))}
      </div>
    </div>
  )
}

export default StyleEditor
