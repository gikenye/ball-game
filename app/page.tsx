"use client"

import { GameCanvas } from "@/components/game-canvas"

export default function GamePage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 p-4 px-0 py-0">
      <GameCanvas />
    </div>
  )
}
