const SNAP_DISTANCE = 10

const getCanvasWidth = (canvas) => {
  if (typeof canvas?.getWidth === 'function') return canvas.getWidth()
  return canvas?.width || 0
}

const getCanvasHeight = (canvas) => {
  if (typeof canvas?.getHeight === 'function') return canvas.getHeight()
  return canvas?.height || 0
}

const snapToTarget = (value, target, distance) => {
  if (Math.abs(value - target) <= distance) {
    return target
  }
  return null
}

export const clearGuidelines = (setGuideLines) => {
  if (typeof setGuideLines === 'function') {
    setGuideLines([])
  }
}

export const handleObjectMoving = (
  canvas,
  object,
  guidelines,
  setGuideLines,
  snappingDistance = SNAP_DISTANCE,
) => {
  if (!canvas || !object) return

  const canvasWidth = getCanvasWidth(canvas)
  const canvasHeight = getCanvasHeight(canvas)
  const objectRect = object.getBoundingRect()
  const objectCenter = object.getCenterPoint()

  let deltaX = 0
  let deltaY = 0
  const nextGuides = []

  const trySnapX = (sourceX, targetX) => {
    const snapped = snapToTarget(sourceX, targetX, snappingDistance)
    if (snapped === null) return false
    deltaX = snapped - sourceX
    nextGuides.push({ x1: targetX, y1: 0, x2: targetX, y2: canvasHeight })
    return true
  }

  const trySnapY = (sourceY, targetY) => {
    const snapped = snapToTarget(sourceY, targetY, snappingDistance)
    if (snapped === null) return false
    deltaY = snapped - sourceY
    nextGuides.push({ x1: 0, y1: targetY, x2: canvasWidth, y2: targetY })
    return true
  }

  const centerSnappedX = trySnapX(objectCenter.x, canvasWidth / 2)
  const centerSnappedY = trySnapY(objectCenter.y, canvasHeight / 2)

  if (!centerSnappedX || !centerSnappedY) {
    const others = canvas
      .getObjects()
      .filter((item) => item !== object && item.visible !== false)

    for (const other of others) {
      const otherRect = other.getBoundingRect()
      const otherCenter = other.getCenterPoint()

      if (!centerSnappedX) {
        const snapped =
          trySnapX(objectCenter.x, otherCenter.x) ||
          trySnapX(objectRect.left, otherRect.left) ||
          trySnapX(objectRect.left + objectRect.width, otherRect.left + otherRect.width)

        if (snapped) {
          break
        }
      }
    }

    for (const other of others) {
      const otherRect = other.getBoundingRect()
      const otherCenter = other.getCenterPoint()

      if (!centerSnappedY) {
        const snapped =
          trySnapY(objectCenter.y, otherCenter.y) ||
          trySnapY(objectRect.top, otherRect.top) ||
          trySnapY(objectRect.top + objectRect.height, otherRect.top + otherRect.height)

        if (snapped) {
          break
        }
      }
    }
  }

  if (deltaX !== 0 || deltaY !== 0) {
    object.set({
      left: (object.left || 0) + deltaX,
      top: (object.top || 0) + deltaY,
    })
    object.setCoords()
  }

  if (typeof setGuideLines === 'function') {
    setGuideLines(nextGuides)
  }
}

export default handleObjectMoving
