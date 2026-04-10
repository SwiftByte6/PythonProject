import React, { useEffect, useState } from 'react'
import { IoArrowUp, IoArrowDown } from 'react-icons/io5'
import { IoEyeOutline, IoEyeOffOutline } from 'react-icons/io5'

const getLayerLabel = (object, index) => {
  if (object?.name) return object.name
  if (object?.type === 'rect') return `Rectangle ${index + 1}`
  if (object?.type === 'circle') return `Circle ${index + 1}`
  return `Layer ${index + 1}`
}

const isCanvasLayer = (object) => {
  return !!object
}

const LayerList = ({ canvas }) => {
  const [layers, setLayers] = useState([])
  const [activeLayerId, setActiveLayerId] = useState(null)
  const [activeOpacity, setActiveOpacity] = useState(1)

  const refreshLayers = () => {
    if (!canvas) {
      setLayers([])
      setActiveLayerId(null)
      return
    }

    const objects = canvas.getObjects().filter(isCanvasLayer)

    objects.forEach((obj) => {
      if (!obj.__layerId) {
        obj.__layerId = `layer_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
      }
    })

    const computed = objects.map((obj, index) => ({
      id: obj.__layerId,
      object: obj,
      name: getLayerLabel(obj, index),
      type: obj.type,
      zIndex: index,
    }))

    const active = canvas.getActiveObject?.()
    setActiveLayerId(active?.__layerId || null)
    setActiveOpacity(typeof active?.opacity === 'number' ? active.opacity : 1)
    setLayers(computed.reverse())
  }

  useEffect(() => {
    if (!canvas) return

    const events = [
      'object:added',
      'object:removed',
      'object:modified',
      'selection:created',
      'selection:updated',
      'selection:cleared',
    ]

    events.forEach((eventName) => canvas.on(eventName, refreshLayers))
    refreshLayers()

    return () => {
      events.forEach((eventName) => canvas.off(eventName, refreshLayers))
    }
  }, [canvas])

  const selectLayer = (layer) => {
    if (!canvas || !layer?.object) return
    canvas.setActiveObject(layer.object)
    canvas.renderAll()
    setActiveLayerId(layer.id)
  }

  const applyZChange = (layer, action) => {
    if (!canvas || !layer?.object) return

    const object = layer.object

    if (action === 'front') {
      if (typeof canvas.bringObjectToFront === 'function') {
        canvas.bringObjectToFront(object)
      } else if (typeof object.bringToFront === 'function') {
        object.bringToFront()
      }
    }

    if (action === 'back') {
      if (typeof canvas.sendObjectToBack === 'function') {
        canvas.sendObjectToBack(object)
      } else if (typeof object.sendToBack === 'function') {
        object.sendToBack()
      }
    }

    if (action === 'up') {
      if (typeof canvas.bringObjectForward === 'function') {
        canvas.bringObjectForward(object)
      } else if (typeof object.bringForward === 'function') {
        object.bringForward()
      }
    }

    if (action === 'down') {
      if (typeof canvas.sendObjectBackwards === 'function') {
        canvas.sendObjectBackwards(object)
      } else if (typeof object.sendBackwards === 'function') {
        object.sendBackwards()
      }
    }

    canvas.setActiveObject(object)
    canvas.renderAll()
    refreshLayers()
  }

  const getActiveLayer = () => {
    return layers.find((layer) => layer.id === activeLayerId) || null
  }

  const moveActive = (action) => {
    const active = getActiveLayer()
    if (!active) return
    applyZChange(active, action)
  }

  const toggleVisibility = () => {
    const active = getActiveLayer()
    if (!canvas || !active?.object) return
    const nextVisible = active.object.visible === false
    active.object.set({ visible: nextVisible, evented: nextVisible })

    if (!nextVisible) {
      canvas.discardActiveObject()
      setActiveLayerId(null)
    } else {
      canvas.setActiveObject(active.object)
      setActiveLayerId(active.id)
    }

    canvas.renderAll()
    refreshLayers()
  }

  const toggleLayerVisibility = (layer) => {
    if (!canvas || !layer?.object) return

    const nextVisible = layer.object.visible === false
    layer.object.set({ visible: nextVisible, evented: nextVisible })

    if (!nextVisible && activeLayerId === layer.id) {
      canvas.discardActiveObject()
      setActiveLayerId(null)
    }

    if (nextVisible) {
      canvas.setActiveObject(layer.object)
      setActiveLayerId(layer.id)
    }

    canvas.renderAll()
    refreshLayers()
  }

  const updateActiveOpacity = (value) => {
    const active = getActiveLayer()
    if (!canvas || !active?.object) return

    const nextOpacity = Number(value)
    if (!Number.isFinite(nextOpacity)) return

    active.object.set({ opacity: nextOpacity })
    setActiveOpacity(nextOpacity)
    canvas.renderAll()
    refreshLayers()
  }

  const activeIsVisible = getActiveLayer()?.object?.visible !== false

  return (
    <div className='w-full'>
      <h3 className='text-xs font-medium text-[#caced4] mb-3 uppercase tracking-wider'>Layer Layout</h3>
      <div className='flex items-center gap-1 mb-3'>
        <button
          type='button'
          onClick={() => moveActive('up')}
          className='w-7 h-7 rounded border border-[#374151] bg-[#1F2937] text-[#9CA3AF] flex items-center justify-center hover:bg-[#374151] hover:text-[#E5E7EB] disabled:opacity-40 transition-colors'
          disabled={!activeLayerId}
          aria-label='Move layer up'
        >
          <IoArrowUp className='text-sm' />
        </button>
        <button
          type='button'
          onClick={() => moveActive('down')}
          className='w-7 h-7 rounded border border-[#374151] bg-[#1F2937] text-[#9CA3AF] flex items-center justify-center hover:bg-[#374151] hover:text-[#E5E7EB] disabled:opacity-40 transition-colors'
          disabled={!activeLayerId}
          aria-label='Move layer down'
        >
          <IoArrowDown className='text-sm' />
        </button>
        <button
          type='button'
          onClick={toggleVisibility}
          className={`w-7 h-7 rounded border border-[#374151] bg-[#1F2937] flex items-center justify-center transition-colors ${!activeIsVisible ? 'text-[#ef4444]' : 'text-[#9CA3AF] hover:bg-[#374151] hover:text-[#E5E7EB]'} disabled:opacity-40`}
          disabled={!activeLayerId}
          aria-label='Toggle layer visibility'
        >
          {activeIsVisible ? <IoEyeOutline className='text-sm' /> : <IoEyeOffOutline className='text-sm' />}
        </button>
      </div>

      {layers.length === 0 && (
        <p className='text-[11px] text-[#a5afbf]'>No layers yet.</p>
      )}

      <div className='mb-3 border-t border-[#1F2937] pt-3'>
        <div className="flex justify-between items-center mb-1">
          <label className='text-xs font-medium text-[#caced4] uppercase tracking-wider'>Opacity</label>
          <div className='text-[10px] text-[#22C55E] font-medium'>
            {Math.round(activeOpacity * 100)}%
          </div>
        </div>
        <input
          type='range'
          min='0'
          max='1'
          step='0.05'
          value={activeOpacity}
          onChange={(event) => updateActiveOpacity(event.target.value)}
          disabled={!activeLayerId}
          className='w-full accent-[#22C55E] disabled:opacity-40 cursor-pointer h-1.5 bg-[#1F2937] rounded-lg appearance-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-[#22C55E] [&::-webkit-slider-thumb]:rounded-full'
          aria-label='Adjust active layer opacity'
        />
      </div>

      <div className='flex flex-col gap-1 max-h-52 overflow-auto pr-0.5 border-t border-[#1F2937] pt-3'>
        {layers.map((layer) => (
          <div
            key={layer.id}
            className={`w-full text-left rounded px-2 py-1.5 transition-colors cursor-pointer ${activeLayerId === layer.id ? 'bg-[#22C55E]/10 text-[#22C55E]' : 'hover:bg-[#1F2937] text-[#E5E7EB]'}`}
            onClick={() => selectLayer(layer)}
          >
            <div className='flex items-center justify-between gap-2'>
              <span
                className='text-xs leading-none truncate flex-1'
              >
                {layer.name || layer.type} <span className="text-[#9CA3AF] opacity-50 ml-1">({layer.zIndex})</span>
              </span>
              <button
                type='button'
                onClick={(e) => {
                  e.stopPropagation();
                  toggleLayerVisibility(layer);
                }}
                className='text-[#c7ceda] hover:text-white'
                aria-label={layer.object.visible === false ? 'Show layer' : 'Hide layer'}
              >
                {layer.object.visible === false ? <IoEyeOffOutline className='text-sm' /> : <IoEyeOutline className='text-sm' />}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default LayerList
