import { useEffect, useState } from "react"

export function useTheme() {
  const getSystemTheme = () =>
    window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"

  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem("notes-ai-theme")
    return saved || getSystemTheme()
  })

  useEffect(() => {
    const root = document.documentElement
    if (theme === "dark") {
      root.classList.add("dark")
    } else {
      root.classList.remove("dark")
    }
    localStorage.setItem("notes-ai-theme", theme)
  }, [theme])

  // Listen for system preference changes
  useEffect(() => {
    const saved = localStorage.getItem("notes-ai-theme")
    if (saved) return // User manually set it, don't override

    const media = window.matchMedia("(prefers-color-scheme: dark)")
    const handler = (e) => setTheme(e.matches ? "dark" : "light")
    media.addEventListener("change", handler)
    return () => media.removeEventListener("change", handler)
  }, [])

  const toggleTheme = () => setTheme(t => t === "dark" ? "light" : "dark")

  return { theme, toggleTheme }
}