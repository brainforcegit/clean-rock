"use client"

import { createContext, useContext, useState, useEffect } from "react"

interface FeatureSidebarContextType {
  isOpen: boolean
  toggle: () => void
  open: () => void
  close: () => void
}

const FeatureSidebarContext = createContext<FeatureSidebarContextType | undefined>(undefined)

export function FeatureSidebarProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(true) // Default to open

  // Read from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem('feature-sidebar-open')
    if (stored !== null) {
      setIsOpen(stored === 'true')
    }
  }, [])

  // Save to localStorage when state changes
  useEffect(() => {
    localStorage.setItem('feature-sidebar-open', isOpen.toString())
  }, [isOpen])

  const toggle = () => setIsOpen(prev => !prev)
  const open = () => setIsOpen(true)
  const close = () => setIsOpen(false)

  return (
    <FeatureSidebarContext.Provider value={{ isOpen, toggle, open, close }}>
      {children}
    </FeatureSidebarContext.Provider>
  )
}

export function useFeatureSidebar() {
  const context = useContext(FeatureSidebarContext)
  if (context === undefined) {
    throw new Error('useFeatureSidebar must be used within a FeatureSidebarProvider')
  }
  return context
}