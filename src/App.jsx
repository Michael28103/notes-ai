import { useState, useEffect } from "react"
import Sidebar from "./components/Sidebar"
import DrawingCanvas from "./components/DrawingCanvas"
import { useTheme } from "./hooks/useTheme"

const STORAGE_KEY = "notes-ai-notes"

export default function App() {
  const [notes, setNotes] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })

  const [activeNote, setActiveNote] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      const parsed = saved ? JSON.parse(saved) : []
      return parsed.length > 0 ? parsed[0].id : null
    } catch {
      return null
    }
  })

  const { theme, toggleTheme } = useTheme()

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notes))
    } catch {
      console.warn("Could not save notes to localStorage")
    }
  }, [notes])

  const createNote = () => {
    const newNote = {
      id: Date.now(),
      title: `Note ${notes.length + 1}`,
      canvas: null,
      createdAt: new Date().toLocaleDateString(),
    }
    setNotes([newNote, ...notes])
    setActiveNote(newNote.id)
  }

  const saveCanvas = (id, dataUrl) => {
    setNotes(prev => prev.map(n => n.id === id ? { ...n, canvas: dataUrl } : n))
  }

  const deleteNote = (id) => {
    const remaining = notes.filter(n => n.id !== id)
    setNotes(remaining)
    setActiveNote(remaining.length > 0 ? remaining[0].id : null)
  }

  const renameNote = (id, title) => {
    setNotes(prev => prev.map(n => n.id === id ? { ...n, title } : n))
  }

  const active = notes.find(n => n.id === activeNote)

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-950">
      <Sidebar
        notes={notes}
        activeNote={activeNote}
        onSelect={setActiveNote}
        onCreate={createNote}
        onDelete={deleteNote}
        onRename={renameNote}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
      <div className="flex-1 overflow-y-auto">
        {active ? (
          <DrawingCanvas
            key={active.id}
            noteId={active.id}
            initialCanvas={active.canvas}
            onSave={(dataUrl) => saveCanvas(active.id, dataUrl)}
            theme={theme}
          />
        ) : (
          <div className="flex items-center justify-center h-full text-gray-400 dark:text-gray-600 text-sm">
            Select a note or create a new one
          </div>
        )}
      </div>
    </div>
  )
}
