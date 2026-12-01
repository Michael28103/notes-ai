import { useRef, useEffect, useCallback } from "react"

export function useCanvas(noteId, isDark = false, initialCanvas = null) {
  const canvasRef = useRef(null)
  const isDrawing = useRef(false)
  const lastPos = useRef({ x: 0, y: 0 })
  const originalSnapshot = useRef(null)

  // Only use initialCanvas on first mount — store in ref so it never causes re-runs
  const initialCanvasRef = useRef(initialCanvas)

  const bgColor = useRef(isDark ? "#1a1a1a" : "#ffffff")
  const textColor = useRef(isDark ? "#f0f0f0" : "#1a1a1a")

  useEffect(() => {
    bgColor.current = isDark ? "#1a1a1a" : "#ffffff"
    textColor.current = isDark ? "#f0f0f0" : "#1a1a1a"
  }, [isDark])

  const initCanvas = useCallback(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext("2d")
    canvas.width = canvas.offsetWidth
    canvas.height = canvas.offsetHeight

    if (initialCanvasRef.current) {
      const img = new Image()
      img.onload = () => {
        ctx.fillStyle = bgColor.current
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      }
      img.src = initialCanvasRef.current
    } else {
      ctx.fillStyle = bgColor.current
      ctx.fillRect(0, 0, canvas.width, canvas.height)
    }

    originalSnapshot.current = null
  }, [noteId, isDark]) // initialCanvas intentionally excluded — only load once on mount

  useEffect(() => {
    initCanvas()
  }, [initCanvas])

  
  const getPos = (e) => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    }
  }

  const startDrawing = (e, onStart) => {
    isDrawing.current = true
    lastPos.current = getPos(e)
    onStart?.()
  }

  const draw = (e, tool, penColor, penSize) => {
    if (!isDrawing.current) return
    const canvas = canvasRef.current
    const ctx = canvas.getContext("2d")
    const pos = getPos(e)

    ctx.beginPath()
    ctx.moveTo(lastPos.current.x, lastPos.current.y)
    ctx.lineTo(pos.x, pos.y)
    ctx.strokeStyle = tool === "eraser" ? bgColor.current : penColor
    ctx.lineWidth = tool === "eraser" ? 20 : penSize
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    ctx.stroke()

    lastPos.current = pos
  }

  const stopDrawing = () => {
    isDrawing.current = false
  }

  const clearCanvas = () => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext("2d")
    ctx.fillStyle = bgColor.current
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    originalSnapshot.current = null
  }

  const saveSnapshot = () => {
    originalSnapshot.current = canvasRef.current.toDataURL("image/png")
  }

  const revertCanvas = () => {
    if (!originalSnapshot.current) return
    const canvas = canvasRef.current
    const ctx = canvas.getContext("2d")
    const img = new Image()
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0)
    }
    img.src = originalSnapshot.current
  }

  const renderTextOnCanvas = (text) => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext("2d")

    ctx.fillStyle = bgColor.current
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    ctx.fillStyle = textColor.current
    ctx.font = "22px Georgia, serif"

    const padding = 32
    const lineHeight = 34
    const maxWidth = canvas.width - padding * 2
    const words = text.split(" ")
    let line = ""
    let y = padding + lineHeight

    for (let i = 0; i < words.length; i++) {
      const testLine = line + words[i] + " "
      const metrics = ctx.measureText(testLine)
      if (metrics.width > maxWidth && i > 0) {
        ctx.fillText(line, padding, y)
        line = words[i] + " "
        y += lineHeight
      } else {
        line = testLine
      }
    }
    ctx.fillText(line, padding, y)
  }

  const exportCanvas = () => {
    if (!canvasRef.current) return null
    return canvasRef.current.toDataURL("image/png")
  }
  return {
    canvasRef,
    startDrawing,
    draw,
    stopDrawing,
    clearCanvas,
    saveSnapshot,
    revertCanvas,
    renderTextOnCanvas,
    exportCanvas,
  }
}