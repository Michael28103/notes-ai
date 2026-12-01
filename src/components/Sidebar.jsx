import { useState, useRef, useEffect } from "react"

export default function Sidebar({ notes, activeNote, onSelect, onCreate, onDelete, onRename, theme, onToggleTheme }) {
  const [editingId, setEditingId] = useState(null)
  const [editingTitle, setEditingTitle] = useState("")
  const inputRef = useRef(null)

  useEffect(() => {
    if (editingId && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select()
    }
  }, [editingId])

  const startEditing = (e, note) => {
    e.stopPropagation()
    setEditingId(note.id)
    setEditingTitle(note.title)
  }

  const commitEdit = () => {
    if (editingTitle.trim()) {
      onRename(editingId, editingTitle.trim())
    }
    setEditingId(null)
  }

  const handleKeyDown = (e) => {
    if (e.key === "Enter") commitEdit()
    if (e.key === "Escape") setEditingId(null)
  }

  return (
    <div className="w-64 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700 flex flex-col">
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2 mb-3">
          <img
            src={theme === "dark" ? "/favicon.svg" : "/favicon-light.svg"}
            alt="App logo"
            className="w-8 h-8"
          />
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white">Notes AI</h1>

          {/* Theme toggle */}
          <button
            onClick={onToggleTheme}
            title="Toggle theme"
            className="ml-auto flex items-center justify-center w-9 h-9 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 shadow-sm transition-all duration-200"
          >
            {theme === "dark" ? (
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-yellow-400" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2a1 1 0 011 1v1a1 1 0 01-2 0V3a1 1 0 011-1zm0 16a1 1 0 011 1v1a1 1 0 01-2 0v-1a1 1 0 011-1zm8-8a1 1 0 010 2h-1a1 1 0 010-2h1zM4 11a1 1 0 010 2H3a1 1 0 010-2h1zm13.657-5.657a1 1 0 010 1.414l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 0zM7.05 16.95a1 1 0 010 1.414l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 0zm9.9 0a1 1 0 011.414 0l.707.707a1 1 0 01-1.414 1.414l-.707-.707a1 1 0 010-1.414zM5.636 6.343a1 1 0 011.414 0l.707.707A1 1 0 016.343 8.464l-.707-.707a1 1 0 010-1.414zM12 7a5 5 0 110 10A5 5 0 0112 7z"/>
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-gray-600" viewBox="0 0 24 24" fill="currentColor">
                <path d="M21 12.79A9 9 0 1111.21 3a7 7 0 009.79 9.79z"/>
              </svg>
            )}
          </button>
        </div>

        <button
          onClick={onCreate}
          className="w-full py-2 px-4 bg-black dark:bg-white text-white dark:text-black text-sm font-medium rounded-lg hover:bg-gray-800 dark:hover:bg-gray-200 transition-colors"
        >
          + New note
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {notes.length === 0 && (
          <p className="text-sm text-gray-400 dark:text-gray-500 text-center mt-8 px-4">
            No notes yet. Create one!
          </p>
        )}
        {notes.map(note => (
          <div
            key={note.id}
            onClick={() => { if (editingId !== note.id) onSelect(note.id) }}
            className={`flex items-center justify-between px-4 py-3 cursor-pointer border-b border-gray-100 dark:border-gray-800 transition-colors
              ${activeNote === note.id
                ? "bg-gray-100 dark:bg-gray-800"
                : "hover:bg-gray-50 dark:hover:bg-gray-800/50"
              }`}
          >
            <div className="flex-1 min-w-0 mr-2">
              {editingId === note.id ? (
                <input
                  ref={inputRef}
                  value={editingTitle}
                  onChange={(e) => setEditingTitle(e.target.value)}
                  onBlur={commitEdit}
                  onKeyDown={handleKeyDown}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full text-sm font-medium bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 border border-gray-300 dark:border-gray-600 rounded px-1 py-0.5 outline-none focus:ring-2 focus:ring-gray-400 dark:focus:ring-gray-500"
                />
              ) : (
                <p
                  className="text-sm font-medium text-gray-800 dark:text-gray-100 truncate"
                  onDoubleClick={(e) => startEditing(e, note)}
                  title="Double-click to rename"
                >
                  {note.title}
                </p>
              )}
              <p className="text-xs text-gray-400 dark:text-gray-500">{note.createdAt}</p>
            </div>
            <button
              onClick={(e) => { e.stopPropagation(); onDelete(note.id) }}
              className="text-gray-300 dark:text-gray-600 hover:text-red-400 text-lg leading-none transition-colors flex-shrink-0"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
