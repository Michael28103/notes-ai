export default function Toolbar({
  tool,
  setTool,
  penSize,
  setPenSize,
  penColor,
  setPenColor,
  converting,
  converted,
  saveStatus,
  onClear,
  onRevert,
  onConvert,
}) {
  const statusLabel = {
    saved: "✓ Saved",
    unsaved: "Unsaved...",
    saving: "Saving...",
  }

  const statusColor = {
    saved: "text-green-500 dark:text-green-400",
    unsaved: "text-gray-400 dark:text-gray-500",
    saving: "text-yellow-500 dark:text-yellow-400",
  }

  return (
    <div className="flex items-center gap-4 p-3 bg-gray-100 dark:bg-gray-800 rounded-xl flex-wrap">
      <button
        onClick={() => setTool("pen")}
        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
          tool === "pen"
            ? "bg-white dark:bg-gray-700 shadow text-black dark:text-white"
            : "text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white"
        }`}
      >
        Pen
      </button>
      <button
        onClick={() => setTool("eraser")}
        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
          tool === "eraser"
            ? "bg-white dark:bg-gray-700 shadow text-black dark:text-white"
            : "text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white"
        }`}
      >
        Eraser
      </button>

      <div className="flex items-center gap-2">
        <label className="text-sm text-gray-500 dark:text-gray-400">Size</label>
        <input
          type="range" min="1" max="20" value={penSize}
          onChange={(e) => setPenSize(Number(e.target.value))}
          className="w-24"
        />
        <span className="text-sm text-gray-500 dark:text-gray-400 w-4">{penSize}</span>
      </div>

      <input
        type="color" value={penColor}
        onChange={(e) => setPenColor(e.target.value)}
        className="w-8 h-8 rounded cursor-pointer border border-gray-300 dark:border-gray-600"
      />

      <button
        onClick={onClear}
        className="text-sm font-medium text-red-400 hover:text-red-600 transition-colors"
      >
        Clear
      </button>

      <div className="ml-auto flex items-center gap-3">
        <span className={`text-xs font-medium transition-colors ${statusColor[saveStatus]}`}>
          {statusLabel[saveStatus]}
        </span>

        {converted && (
          <button
            onClick={onRevert}
            className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-sm font-medium rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
          >
            Revert
          </button>
        )}
        <button
          onClick={onConvert}
          disabled={converting}
          className="px-4 py-2 bg-gray-800 dark:bg-gray-600 text-white text-sm font-medium rounded-lg hover:bg-gray-700 dark:hover:bg-gray-500 disabled:opacity-50 transition-colors"
        >
          {converting ? "Converting..." : "Convert to text"}
        </button>
      </div>
    </div>
  )
}
