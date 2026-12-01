import { useState, useRef, useCallback } from "react"
import Toolbar from "./Toolbar"
import { useCanvas } from "../hooks/useCanvas"
import { useOCR } from "../hooks/useOCR"

export default function DrawingCanvas({ noteId, initialCanvas, onSave, theme }) {
  const isDark = theme === "dark"

  const [penSize, setPenSize] = useState(3)
  const [penColor, setPenColor] = useState(isDark ? "#ffffff" : "#000000")
  const [tool, setTool] = useState("pen")
  const [converted, setConverted] = useState(false)
  const [saveStatus, setSaveStatus] = useState("saved")

  const autoSaveTimer = useRef(null)

  const {
    canvasRef,
    startDrawing,
    draw,
    stopDrawing,
    clearCanvas,
    saveSnapshot,
    revertCanvas,
    renderTextOnCanvas,
    exportCanvas,
  } = useCanvas(noteId, isDark, initialCanvas)

  const { convert, converting } = useOCR()

  const triggerAutoSave = useCallback(() => {
    setSaveStatus("unsaved")
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current)
    autoSaveTimer.current = setTimeout(() => {
      const dataUrl = exportCanvas()
      if (!dataUrl) return
      setSaveStatus("saving")
      onSave(dataUrl)
      setSaveStatus("saved")
    }, 1000)
  }, [exportCanvas, onSave])

  const handleClear = () => {
    clearCanvas()
    setConverted(false)
    triggerAutoSave()
  }

  const handleRevert = () => {
    revertCanvas()
    setConverted(false)
    triggerAutoSave()
  }

  const handleConvert = async () => {
    saveSnapshot()
    const dataUrl = exportCanvas()
    const text = await convert(dataUrl)
    renderTextOnCanvas(text)
    setConverted(true)
    triggerAutoSave()
  }

  const handleStopDrawing = () => {
    stopDrawing()
    triggerAutoSave()
  }

  return (
    <div className="flex flex-col gap-4 p-6 h-full bg-gray-50 dark:bg-gray-950">
      <Toolbar
        tool={tool}
        setTool={setTool}
        penSize={penSize}
        setPenSize={setPenSize}
        penColor={penColor}
        setPenColor={setPenColor}
        converting={converting}
        converted={converted}
        saveStatus={saveStatus}
        onClear={handleClear}
        onRevert={handleRevert}
        onConvert={handleConvert}
      />
      <canvas
        ref={canvasRef}
        onMouseDown={(e) => startDrawing(e, () => setConverted(false))}
        onMouseMove={(e) => draw(e, tool, penColor, penSize)}
        onMouseUp={handleStopDrawing}
        onMouseLeave={handleStopDrawing}
        className="flex-1 border border-gray-200 dark:border-gray-700 rounded-xl cursor-crosshair"
        style={{ touchAction: "none" }}
      />
    </div>
  )
}
