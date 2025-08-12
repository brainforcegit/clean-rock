"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { Loading } from "@/components/loading"

export default function RootPage() {
  const router = useRouter()

  useEffect(() => {
    router.push("/dashboard")
  }, [router])

  return (
    <Loading 
      size="full" 
      title="Redirecting to Dashboard" 
      description="Please wait..."
    />
  )
} 