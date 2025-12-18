"use client"

import { useEffect, useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { RotateCcw } from "lucide-react"
import confetti from "canvas-confetti"

type Prediction = {
  radius: number
  type: "expand" | "shrink"
}

type Bet = {
  id: number
  type: "expand" | "shrink"
  betRadius: number
  price: number
  timestamp: number
}

type GameState = "idle" | "playing" | "finished"

export function GameCanvas() {
  const [radius, setRadius] = useState(50)
  const [timeLeft, setTimeLeft] = useState(60)
  const [predictions, setPredictions] = useState<Prediction[]>([])
  const [bets, setBets] = useState<Bet[]>([])
  const [gameState, setGameState] = useState<GameState>("idle")
  const [balance, setBalance] = useState(500)
  const [isExpanding, setIsExpanding] = useState(true)
  const [roadOffset, setRoadOffset] = useState(0)
  const [envOffset, setEnvOffset] = useState(0)

  const thiefChance = Math.round(radius)
  const policeChance = Math.round(100 - radius)

  const thiefSpeed = Math.round((360 * thiefChance) / 100)
  const policeSpeed = Math.round((360 * policeChance) / 100)

  // Position calculations: thief at (100 - thiefChance), police at (200 - policeChance)
  const thiefPosition = 100 - thiefChance
  const policePosition = 200 - policeChance
  const distanceBetween = policePosition - thiefPosition

  const policePrice = (Math.round(((policeChance * 5) / 100) * 10) / 10).toFixed(1)
  const thiefPrice = (Math.round(((thiefChance * 5) / 100) * 10) / 10).toFixed(1)

  const animationRef = useRef<number>()
  const lastPhaseChange = useRef(Date.now())
  const currentPhaseLength = useRef(Math.random() * 2000 + 1000)
  const finalPhase = useRef<"expand" | "shrink" | null>(null)
  const betIdCounter = useRef(0)

  const MIN_RADIUS_CHANGE = 0.02
  const MAX_RADIUS_CHANGE = 0.05
  const FINAL_PHASE_MIN_CHANGE = 0.08
  const FINAL_PHASE_MAX_CHANGE = 0.15

  const getRandomRadiusChange = (min: number, max: number) => {
    return Math.random() * (max - min) + min
  }

  const calculateProfitLoss = (bet: Bet, currentRadius: number) => {
    let currentChance: number

    if (bet.type === "expand") {
      // For Police bets, use police chance (100 - radius)
      currentChance = 100 - currentRadius
    } else {
      // For Thief bets, use thief chance (radius)
      currentChance = currentRadius
    }

    // Calculate current value: X = (current chance / 100) * 5
    const currentValue = (currentChance / 100) * 5

    const profitLoss = currentValue - bet.price

    return profitLoss
  }

  const startGame = () => {
    setRadius(50)
    setTimeLeft(60)
    setPredictions([])
    setBets([])
    setBalance(500) // Reset balance to 500 when starting a new game
    setGameState("playing")
    setIsExpanding(Math.random() > 0.5)
    lastPhaseChange.current = Date.now()
    currentPhaseLength.current = Math.random() * 2000 + 1000
    finalPhase.current = null
    betIdCounter.current = 0
    setRoadOffset(0)
    setEnvOffset(0)
  }

  const closeBet = (betId: number) => {
    setBets((prev) => prev.filter((bet) => bet.id !== betId))
  }

  useEffect(() => {
    if (gameState !== "playing") return

    const animate = () => {
      const now = Date.now()

      setTimeLeft((prev) => {
        const newTime = Math.max(0, prev - 0.016)

        if (newTime <= 5 && newTime > 0 && !finalPhase.current) {
          finalPhase.current = Math.random() > 0.5 ? "expand" : "shrink"
          setIsExpanding(finalPhase.current === "expand")
        }

        if (newTime <= 0) {
          setGameState("finished")
          if (radius >= 100 || radius <= 0) {
            confetti({
              particleCount: 100,
              spread: 70,
              origin: { y: 0.5 },
            })
          }
          return 0
        }

        return newTime
      })

      setRadius((prev) => {
        let newRadius = prev

        if (timeLeft <= 5) {
          const changeAmount = getRandomRadiusChange(FINAL_PHASE_MIN_CHANGE, FINAL_PHASE_MAX_CHANGE)

          if (finalPhase.current === "expand") {
            newRadius = Math.min(100, prev + changeAmount)
          } else {
            newRadius = Math.max(0, prev - changeAmount)
          }
        } else {
          if (now - lastPhaseChange.current > currentPhaseLength.current) {
            setIsExpanding((prev) => !prev)
            lastPhaseChange.current = now
            currentPhaseLength.current = Math.random() * 2000 + 1000
          }

          const changeAmount = getRandomRadiusChange(MIN_RADIUS_CHANGE, MAX_RADIUS_CHANGE)

          if (isExpanding) {
            newRadius = Math.min(100, prev + changeAmount)
          } else {
            newRadius = Math.max(0, prev - changeAmount)
          }
        }

        return newRadius
      })

      setRoadOffset((prev) => (prev + 2) % 40)
      setEnvOffset((prev) => (prev + 1.5) % 300)

      animationRef.current = requestAnimationFrame(animate)
    }

    animationRef.current = requestAnimationFrame(animate)
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [gameState, timeLeft, isExpanding])

  const makePrediction = (type: "expand" | "shrink") => {
    if (gameState !== "playing") return

    const predictionRadius = radius

    const newPrediction: Prediction = {
      radius: predictionRadius,
      type,
    }

    setPredictions((prev) => [...prev, newPrediction])

    const price = Number.parseFloat(type === "expand" ? policePrice : thiefPrice)
    setBalance((prev) => prev - price)

    const newBet: Bet = {
      id: betIdCounter.current++,
      type,
      betRadius: predictionRadius,
      price,
      timestamp: Date.now(),
    }
    setBets((prev) => [...prev, newBet])
  }

  return (
    <div className="w-full min-h-screen bg-gradient-to-br from-slate-950 via-purple-950 to-slate-950 text-white flex justify-center">
      <div className="w-full max-w-[430px] flex flex-col">
        <div className="w-full h-2 bg-slate-900 border-2 border-slate-700">
          <div
            className="h-full bg-emerald-500 relative overflow-hidden transition-all duration-300 ease-linear"
            style={{ width: `${(timeLeft / 60) * 100}%` }}
          >
            <div
              className="absolute inset-0 opacity-30"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(45deg, transparent, transparent 10px, rgba(255,255,255,0.3) 10px, rgba(255,255,255,0.3) 20px)",
              }}
            />
          </div>
        </div>

        <div className="flex justify-between items-center mb-8 px-4">
          <div className="space-y-1">
            <div className="text-cyan-400 text-xs font-medium uppercase tracking-wider px-0.5 py-0 my-0 mb-0 mt-3">
              Time Left
            </div>
            <div className="text-lg font-bold text-white tabular-nums px-0.5">
              {Math.floor(timeLeft / 60)
                .toString()
                .padStart(2, "0")}
              :
              {Math.floor(timeLeft % 60)
                .toString()
                .padStart(2, "0")}
              :
              {Math.floor((timeLeft % 1) * 100)
                .toString()
                .padStart(2, "0")}
            </div>
          </div>
          <div className="space-y-1 text-right">
            <div className="text-emerald-400 text-xs font-medium uppercase tracking-wider mt-3">Demo funds</div>
            <div className="text-lg font-bold text-white">${balance.toFixed(2)}</div>
          </div>
        </div>

        <div className="flex justify-between items-start gap-2 mb-4 px-4">
          <div className="flex flex-col items-center flex-1">
            <svg width="120" height="70" viewBox="0 0 60 35" className="w-full max-w-[120px]">
              {/* Gauge background arc */}
              <path d="M 5 30 A 25 25 0 0 1 55 30" fill="none" stroke="#1e293b" strokeWidth="4" strokeLinecap="round" />
              {/* Speed indicator arc - red */}
              <path
                d="M 5 30 A 25 25 0 0 1 55 30"
                fill="none"
                stroke="#ef4444"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={`${(thiefSpeed / 360) * 78.5} 78.5`}
              />
              {/* Needle */}
              <line
                x1="30"
                y1="30"
                x2={30 + 20 * Math.cos((Math.PI * (thiefSpeed / 360) * 180) / 180 + Math.PI)}
                y2={30 + 20 * Math.sin((Math.PI * (thiefSpeed / 360) * 180) / 180 + Math.PI)}
                stroke="#fbbf24"
                strokeWidth="2"
                strokeLinecap="round"
              />
              {/* Center dot */}
              <circle cx="30" cy="30" r="2" fill="#fbbf24" />
              {/* 0 and 360 labels */}
              <text x="2" y="34" fontSize="5" fill="#64748b" fontWeight="bold">
                0
              </text>
              <text x="52" y="34" fontSize="5" fill="#64748b" fontWeight="bold">
                360
              </text>
            </svg>
            <div className="text-red-400 text-xl font-bold mt-1">{thiefSpeed}km/h</div>
          </div>

          <div className="flex flex-col items-center flex-1">
            <div className="bg-slate-900/90 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-slate-600/50">
              {/* Distance Display */}
              <div className="text-[10px] text-slate-400 uppercase tracking-wider font-bold text-center">
                Distance Apart
              </div>
              <div className="text-xl font-bold text-white tabular-nums text-center">
                {Math.round(distanceBetween)}m
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center flex-1">
            <svg width="120" height="70" viewBox="0 0 60 35" className="w-full max-w-[120px]">
              {/* Gauge background arc */}
              <path d="M 5 30 A 25 25 0 0 1 55 30" fill="none" stroke="#1e293b" strokeWidth="4" strokeLinecap="round" />
              {/* Speed indicator arc - blue */}
              <path
                d="M 5 30 A 25 25 0 0 1 55 30"
                fill="none"
                stroke="#3b82f6"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={`${(policeSpeed / 360) * 78.5} 78.5`}
              />
              {/* Needle */}
              <line
                x1="30"
                y1="30"
                x2={30 + 20 * Math.cos((Math.PI * (policeSpeed / 360) * 180) / 180 + Math.PI)}
                y2={30 + 20 * Math.sin((Math.PI * (policeSpeed / 360) * 180) / 180 + Math.PI)}
                stroke="#fbbf24"
                strokeWidth="2"
                strokeLinecap="round"
              />
              {/* Center dot */}
              <circle cx="30" cy="30" r="2" fill="#fbbf24" />
              {/* 0 and 360 labels */}
              <text x="2" y="34" fontSize="5" fill="#64748b" fontWeight="bold">
                0
              </text>
              <text x="52" y="34" fontSize="5" fill="#64748b" fontWeight="bold">
                360
              </text>
            </svg>
            <div className="text-blue-400 text-xl font-bold mt-1">{policeSpeed}km/h</div>
          </div>
        </div>

        {/* Race Track */}
        <div className="relative aspect-[3/1] bg-gradient-to-b from-slate-900 to-slate-800 rounded-none mb-1 overflow-hidden border-0">
          <svg className="w-full h-full" viewBox="0 0 320 100" xmlns="http://www.w3.org/2000/svg">
            <defs>
              {/* Asphalt texture pattern */}
              <pattern id="asphaltPattern" x={roadOffset} y="0" width="30" height="30" patternUnits="userSpaceOnUse">
                <rect width="30" height="30" fill="#3a3a3a" />
                <circle cx="5" cy="5" r="0.5" fill="#4a4a4a" opacity="0.3" />
                <circle cx="15" cy="10" r="0.5" fill="#2a2a2a" opacity="0.3" />
                <circle cx="25" cy="20" r="0.5" fill="#4a4a4a" opacity="0.3" />
                <circle cx="10" cy="25" r="0.5" fill="#2a2a2a" opacity="0.3" />
              </pattern>

              {/* Road edge gradient for depth */}
              <linearGradient id="roadGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#2a2a2a" />
                <stop offset="50%" stopColor="#3a3a3a" />
                <stop offset="100%" stopColor="#2a2a2a" />
              </linearGradient>
            </defs>

            {/* Road surface with gradient and texture */}
            <rect x="0" y="35" width="320" height="30" fill="url(#roadGradient)" />
            <rect x="0" y="35" width="320" height="30" fill="url(#asphaltPattern)" opacity="0.6" />

            {/* White edge lines (highway boundaries) */}
            <rect x="0" y="35" width="320" height="3" fill="#ffffff" />
            <rect x="0" y="62" width="320" height="3" fill="#ffffff" />

            {/* Yellow dashed center line (animated) */}
            {Array.from({ length: 16 }).map((_, i) => (
              <rect
                key={i}
                x={(i * 25 + ((roadOffset * 1.5) % 25)) % 320}
                y="48"
                width="15"
                height="4"
                fill="#fbbf24"
                rx="1"
              />
            ))}

            {/* Speed bumps */}
            {[60, 180].map((baseX, idx) => {
              const x = ((baseX + envOffset * 0.8) % 320) - 20
              if (x > -20 && x < 320) {
                return (
                  <g key={`bump-${idx}`}>
                    <ellipse cx={x} cy="50" rx="12" ry="4" fill="#fbbf24" opacity="0.8" />
                    <rect x={x - 10} y="48" width="20" height="1" fill="#000000" opacity="0.3" />
                  </g>
                )
              }
              return null
            })}

            {/* Trees on the left */}
            {[30, 90, 150, 210, 270].map((baseX, idx) => {
              const x = ((baseX + envOffset) % 300) - 10
              if (x > -10 && x < 320) {
                return (
                  <g key={`tree-left-${idx}`}>
                    <rect x={x} y="20" width="3" height="10" fill="#8b4513" />
                    <circle cx={x + 1.5} cy="18" r="5" fill="#22c55e" />
                  </g>
                )
              }
              return null
            })}

            {/* Trees on the right */}
            {[50, 110, 170, 230, 290].map((baseX, idx) => {
              const x = ((baseX + envOffset) % 300) - 10
              if (x > -10 && x < 320) {
                return (
                  <g key={`tree-right-${idx}`}>
                    <rect x={x} y="70" width="3" height="10" fill="#8b4513" />
                    <circle cx={x + 1.5} cy="72" r="5" fill="#22c55e" />
                  </g>
                )
              }
              return null
            })}

            {/* Houses on the left */}
            {[120, 250].map((baseX, idx) => {
              const x = ((baseX + envOffset) % 300) - 15
              if (x > -15 && x < 320) {
                return (
                  <g key={`house-left-${idx}`}>
                    <rect x={x} y="15" width="12" height="10" fill="#dc2626" />
                    <polygon points={`${x},15 ${x + 6},10 ${x + 12},15`} fill="#7f1d1d" />
                    <rect x={x + 3} y="18" width="3" height="4" fill="#fbbf24" />
                  </g>
                )
              }
              return null
            })}

            {/* Houses on the right */}
            {[170, 300].map((baseX, idx) => {
              const x = ((baseX + envOffset) % 300) - 15
              if (x > -15 && x < 320) {
                return (
                  <g key={`house-right-${idx}`}>
                    <rect x={x} y="15" width="12" height="10" fill="#dc2626" />
                    <polygon points={`${x},15 ${x + 6},10 ${x + 12},15`} fill="#7f1d1d" />
                    <rect x={x + 3} y="18" width="3" height="4" fill="#fbbf24" />
                  </g>
                )
              }
              return null
            })}

            <text
              x={(policePosition / 200) * 300 + 10}
              y="58"
              fontSize="24"
              textAnchor="middle"
              className="select-none"
            >
              🚓
            </text>
            <text
              x={(policePosition / 200) * 300 + 10}
              y="72"
              fontSize="5"
              textAnchor="middle"
              className="fill-blue-400 font-bold"
            >
              POLICE
            </text>

            <text x={(thiefPosition / 200) * 300 + 10} y="58" fontSize="24" textAnchor="middle" className="select-none">
              🚗
            </text>
            <text
              x={(thiefPosition / 200) * 300 + 10}
              y="72"
              fontSize="5"
              textAnchor="middle"
              className="fill-red-400 font-bold"
            >
              THIEF
            </text>
          </svg>
        </div>

        {gameState === "playing" && (
          <>
            <div className="space-y-3 px-4">
              <h2 className="text-center text-lg font-bold text-white mb-2">Will the police catch the thief?</h2>

              <div className="grid grid-cols-2 gap-6">
                <div className="flex flex-col items-center gap-2">
                  <div className="text-xs text-red-400 font-medium flex items-center gap-2">
                    Bet with <span className="text-white font-bold">${thiefPrice}</span>
                    <span className="text-emerald-400 font-semibold">Win $5.00</span>
                  </div>
                  <Button
                    onClick={() => makePrediction("shrink")}
                    className="bg-gradient-to-br from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-bold py-3 px-4 rounded-lg shadow-lg hover:scale-105 active:scale-95 transition-transform w-full"
                  >
                    <div className="flex flex-row items-center gap-2 whitespace-nowrap">
                      <span className="text-base font-bold">NO 🚗</span>
                      <span className="text-xs opacity-90">{thiefChance}% chance</span>
                    </div>
                  </Button>
                </div>

                <div className="flex flex-col items-center gap-2">
                  <div className="text-xs text-blue-400 font-medium flex items-center gap-2">
                    Bet with <span className="text-white font-bold">${policePrice}</span>
                    <span className="text-emerald-400 font-semibold">Win $5.00</span>
                  </div>
                  <Button
                    onClick={() => makePrediction("expand")}
                    className="bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-bold py-3 px-4 rounded-lg shadow-lg hover:scale-105 active:scale-95 transition-transform w-full"
                  >
                    <div className="flex flex-row items-center gap-2 whitespace-nowrap">
                      <span className="text-base font-bold">YES 🚓</span>
                      <span className="text-xs opacity-90">{policeChance}% chance</span>
                    </div>
                  </Button>
                </div>
              </div>
            </div>

            {bets.length > 0 && (
              <div className="bg-slate-950/30 rounded-lg p-1 border border-slate-700/20 mt-3">
                <div className="text-slate-400 text-xs font-medium mb-1 uppercase tracking-wider px-1">Active Bets</div>
                <div className="space-y-1">
                  {[...bets].reverse().map((bet) => {
                    const profitLoss = calculateProfitLoss(bet, radius)
                    const isProfit = profitLoss > 0
                    const displayProbability =
                      bet.type === "expand" ? 100 - Math.round(bet.betRadius) : Math.round(bet.betRadius)
                    const betProbability =
                      bet.type === "expand" ? 100 - Math.round(bet.betRadius) : Math.round(bet.betRadius)
                    const currentProbability = bet.type === "expand" ? 100 - Math.round(radius) : Math.round(radius)
                    const chanceDifference = currentProbability - betProbability
                    const differenceColor =
                      chanceDifference > 0 ? "text-green-400" : chanceDifference < 0 ? "text-red-400" : "text-white"
                    return (
                      <div
                        key={bet.id}
                        className="flex items-center justify-between bg-slate-900/40 rounded p-1.5 border border-slate-700/20"
                      >
                        <div className="flex items-center gap-1">
                          <div
                            className={`px-1.5 py-0.5 rounded text-2xl font-bold ${
                              bet.type === "expand"
                                ? "bg-blue-500/20 text-blue-400 border border-blue-500/30"
                                : "bg-red-500/20 text-red-400 border border-red-500/30"
                            }`}
                          >
                            {bet.type === "expand" ? "🚓" : "🚗"}
                          </div>
                          <div className="text-slate-400 text-xs">
                            <span className="text-slate-500">{bet.type === "expand" ? "YES to win" : "NO to win"}</span>{" "}
                            <span className="text-white font-semibold">{displayProbability}% chance</span>
                            <span className={`ml-1 font-semibold ${differenceColor}`}>
                              ({chanceDifference > 0 ? "+" : ""}
                              {chanceDifference}%)
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <div className="text-right">
                            <div
                              className={`text-xs font-semibold ${bet.type === "expand" ? "text-blue-400" : "text-red-400"}`}
                            >
                              ${bet.price.toFixed(2)}
                            </div>
                          </div>
                          <button
                            onClick={() => closeBet(bet.id)}
                            className="px-2 py-1.5 bg-slate-800 hover:bg-red-600 rounded transition-colors flex flex-col items-center min-w-[70px]"
                            title="Close bet"
                          >
                            <span className="text-xs font-medium text-slate-300 hover:text-white">Close bet</span>
                            <span
                              className={`text-xs font-bold ${
                                isProfit ? "text-emerald-400" : profitLoss < 0 ? "text-red-400" : "text-slate-400"
                              }`}
                            >
                              {profitLoss > 0
                                ? `↑ $${(profitLoss + bet.price).toFixed(2)}`
                                : profitLoss < 0
                                  ? `↓ $${(profitLoss + bet.price).toFixed(2)}`
                                  : `$${bet.price.toFixed(2)}`}
                            </span>
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </>
        )}

        {gameState === "idle" && (
          <div className="px-4">
            <Button
              onClick={startGame}
              size="lg"
              className="w-full bg-gradient-to-r from-blue-500 to-red-500 hover:from-blue-600 hover:to-red-600 text-white font-bold text-lg h-14 rounded-xl shadow-lg"
            >
              Start Chase
            </Button>
          </div>
        )}

        {gameState === "finished" && (
          <div className="space-y-4 px-4">
            <div className="text-center p-6 bg-gradient-to-r from-blue-500/20 to-red-500/20 rounded-xl border border-slate-700/50 mx-4">
              <div className="text-slate-400 text-sm uppercase tracking-wider mb-2">Chase Over</div>
              <div className="text-5xl font-bold text-white mb-2">{balance.toFixed(2)}</div>
              <div className="text-slate-300 text-lg">
                {policeChance >= 100
                  ? "🚓 Police Caught the Thief!"
                  : thiefChance >= 100
                    ? "🚗 Thief Escaped!"
                    : "Well Played!"}
              </div>
            </div>
            <Button
              onClick={startGame}
              size="lg"
              className="w-full bg-gradient-to-r from-blue-500 to-red-500 hover:from-blue-600 hover:to-red-600 text-white font-bold h-14 rounded-xl shadow-lg"
            >
              <RotateCcw className="w-5 h-5 mr-2" />
              Chase Again
            </Button>
          </div>
        )}

        {gameState === "idle" && (
          <div className="mt-6 p-4 bg-slate-800/50 rounded-xl border border-slate-700/30 mx-4">
            <h3 className="text-white font-semibold mb-2 text-sm">How to Play</h3>
            <ul className="text-slate-400 text-xs space-y-1 leading-relaxed">
              <li>• Bet on whether Police catches Thief or Thief escapes</li>
              <li>• Police chases for with changing speeds</li>
              <li>• Final 5 seconds: one outcome plays out</li>
              <li>• Track is 200m long, starting at 50/50 odds</li>
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
