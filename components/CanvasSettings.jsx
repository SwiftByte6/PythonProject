import React, { useEffect, useState } from 'react'

const CanvasSettings = ({ canvas }) => {
  const [artboardWidth, setArtboardWidth] = useState(800)
  const [artboardHeight, setArtboardHeight] = useState(600)
  const [artboardObj, setArtboardObj] = useState(null)

  useEffect(() => {
    if (!canvas) return
    const board = canvas.getObjects().find((obj) => obj.name === 'Artboard')
    if (board) {
      setArtboardObj(board)
      setArtboardWidth(Math.round(board.width || 800))
      setArtboardHeight(Math.round(board.height || 600))
    }
  }, [canvas])

  const applySize = (w, h) => {
    if (artboardObj && canvas) {
      artboardObj.set({ width: w, height: h })
      canvas.renderAll()
    }
  }

  const handleWidthChange = (e) => {
    const intValue = parseInt(e.target.value.replace(/,/g, ''), 10)
    if (Number.isFinite(intValue) && intValue > 0) {
      setArtboardWidth(intValue)
      applySize(intValue, artboardHeight)
    }
  }

  const handleHeightChange = (e) => {
    const intValue = parseInt(e.target.value.replace(/,/g, ''), 10)
    if (Number.isFinite(intValue) && intValue > 0) {
      setArtboardHeight(intValue)
      applySize(artboardWidth, intValue)
    }
  }

  return (
    <div className='w-full mb-2'>
      <h3 className='text-xs font-medium text-[#caced4] mb-3 uppercase tracking-wider'>Artboard</h3>
      <div className='flex gap-2'>
        <label className='flex-1 block text-[11px] text-[#9CA3AF]'>
          W
          <input
            type='number'
            min='1'
            value={artboardWidth}
            onChange={handleWidthChange}
            className='mt-1 w-full rounded box-border bg-[#1F2937] border-none px-2 py-1.5 text-xs text-[#E5E7EB] outline-none focus:ring-1 focus:ring-[#22C55E]'
          />
        </label>

        <label className='flex-1 block text-[11px] text-[#9CA3AF]'>
          H
          <input
            type='number'
            min='1'
            value={artboardHeight}
            onChange={handleHeightChange}
            className='mt-1 w-full rounded box-border bg-[#1F2937] border-none px-2 py-1.5 text-xs text-[#E5E7EB] outline-none focus:ring-1 focus:ring-[#22C55E]'
          />
        </label>
      </div>
    </div>
  )
}

export default CanvasSettings
