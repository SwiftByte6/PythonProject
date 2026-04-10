import { Rect } from 'fabric'

const FRAME_STROKE = '#f75e5d'

const isFrameObject = (object) => {
  return typeof object?.name === 'string' && object.name.startsWith('frame_')
}

export const getActiveFrame = (canvas) => {
  if (!canvas) return null

  const active = canvas.getActiveObject?.()
  if (active && isFrameObject(active)) {
    return active
  }

  return null
}

export const addFrameToCanvas = (canvas, onFramesUpdate) => {
  if (!canvas) return null

  const frameName = `frame_${canvas.getObjects().filter(isFrameObject).length + 1}`
  const frame = new Rect({
    left: 100,
    top: 100,
    width: 220,
    height: 220,
    fill: 'transparent',
    stroke: FRAME_STROKE,
    strokeWidth: 1,
    strokeDashArray: [6, 4],
    strokeUniform: true,
    selectable: true,
    evented: true,
    name: frameName,
  })

  canvas.add(frame)
  canvas.setActiveObject(frame)
  canvas.renderAll()

  if (typeof onFramesUpdate === 'function') {
    onFramesUpdate(canvas.getObjects().filter(isFrameObject))
  }

  return frame
}

export const exportCanvasAsPng = (canvas) => {
  if (!canvas) return false

  const activeFrame = getActiveFrame(canvas)
  let dataUrl = ''

  if (activeFrame) {
    const rect = activeFrame.getBoundingRect()
    dataUrl = canvas.toDataURL({
      format: 'png',
      left: Math.max(0, rect.left),
      top: Math.max(0, rect.top),
      width: rect.width,
      height: rect.height,
      multiplier: 2,
    })
  } else {
    dataUrl = canvas.toDataURL({ format: 'png', multiplier: 2 })
  }

  const link = document.createElement('a')
  link.href = dataUrl
  link.download = activeFrame ? `${activeFrame.name}.png` : 'canvas-export.png'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)

  return true
}

export default addFrameToCanvas
