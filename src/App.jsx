import { useState, useEffect, useRef, useCallback } from 'react'
import './App.css'

function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

function toSeconds(timer) {
  return timer.minutes * 60 + timer.seconds
}

function App() {
  const [timers, setTimers] = useState([
    { id: 1, name: 'Warm Up', minutes: 3, seconds: 30 },
    { id: 2, name: 'Workout 1', minutes: 10, seconds: 0 },
  ])
  const [name, setName] = useState('')
  const [minutes, setMinutes] = useState(0)
  const [seconds, setSeconds] = useState(0)
  const nextId = useRef(3)

  const [running, setRunning] = useState(false)
  const [paused, setPaused] = useState(false)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [remaining, setRemaining] = useState(0)
  const [finished, setFinished] = useState(false)

  // Use refs so the interval callback always sees fresh values
  const remainingRef = useRef(0)
  const currentIndexRef = useRef(0)
  const timersRef = useRef(timers)
  const intervalRef = useRef(null)

  // Keep refs in sync with state
  timersRef.current = timers

  const stopInterval = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])

  const tick = useCallback(() => {
    if (remainingRef.current > 1) {
      remainingRef.current -= 1
      setRemaining(remainingRef.current)
      return
    }

    // Current timer finished, advance to next
    const nextIdx = currentIndexRef.current + 1
    if (nextIdx >= timersRef.current.length) {
      // All done
      stopInterval()
      remainingRef.current = 0
      setRemaining(0)
      setCurrentIndex(nextIdx)
      currentIndexRef.current = nextIdx
      setRunning(false)
      setPaused(false)
      setFinished(true)
      return
    }

    // Start next timer
    const nextRemaining = toSeconds(timersRef.current[nextIdx])
    remainingRef.current = nextRemaining
    currentIndexRef.current = nextIdx
    setRemaining(nextRemaining)
    setCurrentIndex(nextIdx)
  }, [stopInterval])

  const startTimers = useCallback(() => {
    if (timers.length === 0) return
    const initial = toSeconds(timers[0])
    remainingRef.current = initial
    currentIndexRef.current = 0
    setFinished(false)
    setCurrentIndex(0)
    setRemaining(initial)
    setRunning(true)
    setPaused(false)
    stopInterval()
    intervalRef.current = setInterval(tick, 1000)
  }, [timers, tick, stopInterval])

  const pauseTimers = useCallback(() => {
    setPaused(true)
    stopInterval()
  }, [stopInterval])

  const resumeTimers = useCallback(() => {
    setPaused(false)
    intervalRef.current = setInterval(tick, 1000)
  }, [tick])

  const resetTimers = useCallback(() => {
    stopInterval()
    remainingRef.current = 0
    currentIndexRef.current = 0
    setRunning(false)
    setPaused(false)
    setCurrentIndex(0)
    setRemaining(0)
    setFinished(false)
  }, [stopInterval])

  useEffect(() => {
    return () => stopInterval()
  }, [stopInterval])

  const addTimer = (e) => {
    e.preventDefault()
    if (!name.trim()) return
    if (minutes === 0 && seconds === 0) return
    setTimers((prev) => [
      ...prev,
      { id: nextId.current++, name: name.trim(), minutes, seconds },
    ])
    setName('')
    setMinutes(0)
    setSeconds(0)
  }

  const removeTimer = (id) => {
    if (running) return
    setTimers((prev) => prev.filter((t) => t.id !== id))
  }

  return (
    <div className="app">
      <h1>Timer Sequence</h1>

      {!running && !finished && (
        <form className="timer-form" onSubmit={addTimer}>
          <label>
            Name
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Warm Up"
            />
          </label>
          <label>
            Min
            <input
              type="number"
              min="0"
              max="99"
              value={minutes}
              onChange={(e) => setMinutes(Math.max(0, parseInt(e.target.value) || 0))}
            />
          </label>
          <label>
            Sec
            <input
              type="number"
              min="0"
              max="59"
              value={seconds}
              onChange={(e) => setSeconds(Math.min(59, Math.max(0, parseInt(e.target.value) || 0)))}
            />
          </label>
          <button type="submit">Add</button>
        </form>
      )}

      {running && currentIndex < timers.length && (
        <div className="current-display">
          <div className="label">Current Timer</div>
          <div className="name">{timers[currentIndex].name}</div>
          <div className="countdown">{formatTime(remaining)}</div>
        </div>
      )}

      {finished && (
        <div className="done-message">All timers complete!</div>
      )}

      {timers.length === 0 ? (
        <p className="empty-message">No timers yet. Add one above.</p>
      ) : (
        <ul className="timer-list">
          {timers.map((timer, idx) => {
            const isDone = (running && idx < currentIndex) || finished
            const isActive = running && idx === currentIndex
            const className = [
              'timer-item',
              isDone ? 'done' : '',
              isActive ? 'active' : '',
            ]
              .filter(Boolean)
              .join(' ')

            const display = isActive
              ? formatTime(remaining)
              : formatTime(toSeconds(timer))

            return (
              <li key={timer.id} className={className}>
                <span className="timer-name">{timer.name}</span>
                <span className="timer-duration">{display}</span>
                {!running && !finished && (
                  <button
                    className="remove-btn"
                    onClick={() => removeTimer(timer.id)}
                    title="Remove"
                  >
                    ×
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}

      <div className="controls">
        {!running && !finished && (
          <button
            className="start-btn"
            onClick={startTimers}
            disabled={timers.length === 0}
          >
            Start
          </button>
        )}
        {running && !paused && (
          <button className="pause-btn" onClick={pauseTimers}>
            Pause
          </button>
        )}
        {running && paused && (
          <button className="start-btn" onClick={resumeTimers}>
            Resume
          </button>
        )}
        {(running || finished) && (
          <button className="reset-btn" onClick={resetTimers}>
            Reset
          </button>
        )}
      </div>
    </div>
  )
}

export default App
