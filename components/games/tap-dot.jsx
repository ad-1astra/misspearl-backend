import React, { useState, useEffect, useRef } from "react";

/**
 * Tap the Dot Game Component
 * Test your reaction speed! Tap the dot as it jumps rapidly to random positions.
 * The dot moves very fast, challenging your hand-eye coordination.
 */

// Level configs: speed, dots, color, challenge, etc.
const LEVELS = [
  // Level 1: Slow, easy, blue
  { speed: 900, dots: 1, color: "#60a5fa", bg: "#e0f2fe", goal: 10, label: "Easy Start!" },
  // Level 2: Faster, purple
  { speed: 500, dots: 1, color: "#a78bfa", bg: "#ede9fe", goal: 12, label: "Getting Quicker!" },
  // Level 3: Two dots, slower, green
  { speed: 700, dots: 2, color: "#34d399", bg: "#d1fae5", goal: 8, label: "Double Trouble!" },
  // Level 4: Two dots, fast, orange
  { speed: 350, dots: 2, color: "#fb923c", bg: "#ffedd5", goal: 10, label: "Double Speed!" },
  // Level 5: Shrinking dot, pink
  { speed: 400, dots: 1, color: "#f472b6", bg: "#fce7f3", goal: 14, label: "Shrinking Dot!", shrink: true },
  // Level 6: Fake dot appears, teal
  { speed: 400, dots: 1, color: "#2dd4bf", bg: "#ccfbf1", goal: 15, label: "Spot the Real!", fake: true },
  // Level 7: Bonus dot, yellow
  { speed: 350, dots: 1, color: "#fde047", bg: "#fef9c3", goal: 16, label: "Bonus Dot!", bonus: true },
  // Level 8: Moving obstacle, red
  { speed: 300, dots: 1, color: "#f87171", bg: "#fee2e2", goal: 18, label: "Avoid the Block!", obstacle: true },
  // Level 9: Dot teleports and blinks, indigo
  { speed: 200, dots: 1, color: "#6366f1", bg: "#e0e7ff", goal: 20, label: "Blinking Dot!", blink: true },
  // Level 10: All challenges, rainbow
  { speed: 150, dots: 2, color: "linear-gradient(135deg,#f472b6,#60a5fa,#34d399,#fde047)", bg: "#fff7ed", goal: 25, label: "Ultimate!", shrink: true, fake: true, bonus: true, obstacle: true, blink: true },
];

function getRandomPosition(containerWidth, containerHeight, dotSize) {
  const x = Math.random() * (containerWidth - dotSize);
  const y = Math.random() * (containerHeight - dotSize);
  return { x, y };
}


export default function TapDotGame({ onGameOver }) {
  const [level, setLevel] = useState(0);
  const [score, setScore] = useState(0);
  const [dotPos, setDotPos] = useState([]);
  const [dotSize, setDotSize] = useState(60);
  const [timeLeft, setTimeLeft] = useState(15);
  const [running, setRunning] = useState(false);
  const [taps, setTaps] = useState([]); // For multi-dot
  const [showStart, setShowStart] = useState(true);
  const [showWin, setShowWin] = useState(false);
  const [obstacle, setObstacle] = useState({ x: 0, y: 0 });
  const [blink, setBlink] = useState(true);
  const [unlocked, setUnlocked] = useState(0); // Highest unlocked level
  const [showLevelSelect, setShowLevelSelect] = useState(false);
  const containerRef = useRef(null);
  const moveIntervalRef = useRef(null);
  const timerRef = useRef(null);
  const blinkIntervalRef = useRef(null);

  // Responsive container size
  const [containerSize, setContainerSize] = useState({ width: 320, height: 420 });
  useEffect(() => {
    function updateSize() {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setContainerSize({ width: rect.width, height: rect.height });
      }
    }
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  // Start/reset level
  function startLevel(lvl) {
    setScore(0);
    setTaps(Array(LEVELS[lvl].dots).fill(0));
    setDotSize(LEVELS[lvl].shrink ? 80 : 60);
    setTimeLeft(15);
    setShowStart(false);
    setShowWin(false);
    setRunning(true);
    // Place dots
    const pos = Array(LEVELS[lvl].dots).fill(0).map(() => getRandomPosition(containerSize.width, containerSize.height, LEVELS[lvl].shrink ? 80 : 60));
    setDotPos(pos);
    // Place obstacle
    if (LEVELS[lvl].obstacle) {
      setObstacle(getRandomPosition(containerSize.width, containerSize.height, 60));
    }
    // Blinking
    if (LEVELS[lvl].blink) setBlink(true);
  }

  // Move dots
  useEffect(() => {
    if (!running) return;
    const lvl = LEVELS[level];
    function moveDots() {
      setDotPos((prev) => prev.map(() => getRandomPosition(containerSize.width, containerSize.height, dotSize)));
      // Shrink dot
      if (lvl.shrink) setDotSize((s) => Math.max(30, s - 2));
      // Move obstacle
      if (lvl.obstacle) setObstacle(getRandomPosition(containerSize.width, containerSize.height, 60));
    }
    moveDots();
    moveIntervalRef.current = setInterval(moveDots, lvl.speed);
    return () => clearInterval(moveIntervalRef.current);
  }, [running, level, containerSize, dotSize]);

  // Blinking dot
  useEffect(() => {
    if (!running || !LEVELS[level].blink) return;
    blinkIntervalRef.current = setInterval(() => setBlink((b) => !b), 200);
    return () => clearInterval(blinkIntervalRef.current);
  }, [running, level]);

  // Timer
  useEffect(() => {
    if (!running) return;
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          setRunning(false);
          clearInterval(timerRef.current);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [running, level]);

  // Handle tap
  function handleTap(idx) {
    if (!running) return;
    // Obstacle collision
    if (LEVELS[level].obstacle) {
      const d = dotPos[idx];
      const ox = obstacle.x, oy = obstacle.y;
      if (Math.abs(d.x - ox) < 60 && Math.abs(d.y - oy) < 60) {
        setRunning(false);
        setShowWin(false);
        setShowStart(true);
        return;
      }
    }
    // Shrink dot
    if (LEVELS[level].shrink) setDotSize((s) => Math.max(30, s - 5));
    // Score
    setScore((s) => s + 1);
    setTaps((t) => {
      const arr = [...t];
      arr[idx] += 1;
      return arr;
    });
    // Move dot
    setDotPos((prev) => prev.map((p, i) => i === idx ? getRandomPosition(containerSize.width, containerSize.height, dotSize) : p));
  }

  // Win condition
  useEffect(() => {
    if (!running) return;
    if (taps.every((t) => t >= LEVELS[level].goal)) {
      setRunning(false);
      setShowWin(true);
      setUnlocked((u) => Math.max(u, level + 1));
      if (onGameOver) onGameOver(score);
    }
  }, [taps, running, level, onGameOver, score]);

  // Start first level on mount
  useEffect(() => {
    if (!showStart && !running) startLevel(level);
    // eslint-disable-next-line
  }, [showStart]);

  // UI
  const lvl = LEVELS[level];
  return (
    <div
      ref={containerRef}
      style={{
        position: "relative",
        width: "100%",
        maxWidth: 350,
        height: "60vw",
        minHeight: 340,
        maxHeight: 500,
        background: lvl.bg,
        borderRadius: 20,
        overflow: "hidden",
        touchAction: "none",
        userSelect: "none",
        margin: "0 auto",
        boxShadow: "0 2px 12px #0002",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {/* Level label */}
      <div style={{ position: "absolute", top: 8, left: 12, fontWeight: 700, fontSize: 16, color: lvl.color, textShadow: "0 1px 4px #0002" }}>
        Level {level + 1}: {lvl.label}
      </div>
      {/* Timer and Score */}
      <div style={{ position: "absolute", top: 8, right: 12, fontWeight: 700, fontSize: 16, color: "#222" }}>
        <span style={{ marginRight: 8 }}>⏱ {timeLeft}s</span>
        <span>⭐ {score}</span>
      </div>
      {/* Dots */}
      {dotPos.map((pos, i) => {
        // Fake dot (level 6, 10)
        if (lvl.fake && i === 0 && Math.random() < 0.3) {
          return (
            <div key={"fake"+i} style={{
              position: "absolute", left: pos.x, top: pos.y, width: dotSize, height: dotSize, borderRadius: "50%",
              background: "#aaa", opacity: 0.5, border: "2px dashed #888", zIndex: 2,
            }} />
          );
        }
        // Blinking dot
        if (lvl.blink && !blink) return null;
        // Rainbow for level 10
        const bg = lvl.color.startsWith("linear") ? lvl.color : lvl.color;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: pos.x,
              top: pos.y,
              width: dotSize,
              height: dotSize,
              borderRadius: "50%",
              background: bg,
              boxShadow: `0 0 16px ${typeof bg === "string" ? bg : "#000"}88` ,
              cursor: running ? "pointer" : "default",
              border: "3px solid #fff",
              transition: "left 0.1s, top 0.1s, width 0.2s, height 0.2s",
              zIndex: 3,
            }}
            onClick={() => handleTap(i)}
            onTouchStart={() => handleTap(i)}
          />
        );
      })}
      {/* Bonus dot (level 7, 10) */}
      {lvl.bonus && running && Math.random() < 0.15 && (
        <div
          style={{
            position: "absolute",
            left: Math.random() * (containerSize.width - 40),
            top: Math.random() * (containerSize.height - 40),
            width: 40,
            height: 40,
            borderRadius: "50%",
            background: "#facc15",
            border: "2px solid #fff",
            zIndex: 4,
            boxShadow: "0 0 12px #facc1588",
            cursor: "pointer",
          }}
          onClick={() => setScore((s) => s + 3)}
          onTouchStart={() => setScore((s) => s + 3)}
        >
          <span style={{ color: "#fff", fontWeight: 700, fontSize: 22, position: "absolute", left: 10, top: 6 }}>+3</span>
        </div>
      )}
      {/* Obstacle (level 8, 10) */}
      {lvl.obstacle && running && (
        <div
          style={{
            position: "absolute",
            left: obstacle.x,
            top: obstacle.y,
            width: 60,
            height: 60,
            borderRadius: 12,
            background: "#222",
            border: "2px solid #fff",
            zIndex: 2,
            boxShadow: "0 0 10px #0008",
          }}
        />
      )}
      {/* Start/Win overlays */}
      {showStart && (
        <div style={{
          position: "absolute", top: 0, left: 0, width: "100%", height: "100%", background: "#0007", zIndex: 10,
          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        }}>
          <div style={{ color: lvl.color, fontWeight: 800, fontSize: 28, marginBottom: 12 }}>Tap the Dot</div>
          <div style={{ color: "#fff", fontWeight: 600, fontSize: 18, marginBottom: 18 }}>Level {level + 1}: {lvl.label}</div>
          <button
            style={{ background: lvl.color, color: "#fff", fontWeight: 700, fontSize: 20, border: 0, borderRadius: 12, padding: "12px 32px", marginBottom: 10, boxShadow: "0 2px 8px #0003" }}
            onClick={() => { setShowStart(false); setRunning(true); startLevel(level); }}
          >Start</button>
          <button
            style={{ background: "#222", color: "#fff", fontWeight: 600, fontSize: 16, border: 0, borderRadius: 10, padding: "8px 18px", marginTop: 6, opacity: 0.85 }}
            onClick={() => setShowLevelSelect(true)}
          >Level Select</button>
          {showLevelSelect && (
            <div style={{ background: "#fff", borderRadius: 12, padding: 12, marginTop: 16, boxShadow: "0 2px 8px #0003", width: 220 }}>
              <div style={{ fontWeight: 700, color: "#222", marginBottom: 8 }}>Choose Level</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {LEVELS.map((l, idx) => (
                  <button
                    key={idx}
                    disabled={idx > unlocked}
                    style={{
                      background: idx === level ? lvl.color : l.color,
                      color: "#fff",
                      fontWeight: 700,
                      fontSize: 15,
                      border: 0,
                      borderRadius: 8,
                      padding: "7px 13px",
                      margin: 2,
                      opacity: idx > unlocked ? 0.4 : 1,
                      outline: idx === level ? "2px solid #222" : "none",
                      cursor: idx > unlocked ? "not-allowed" : "pointer",
                    }}
                    onClick={() => {
                      setLevel(idx);
                      setShowLevelSelect(false);
                      setShowStart(false);
                      setRunning(true);
                      startLevel(idx);
                    }}
                  >{idx + 1}</button>
                ))}
              </div>
              <button
                style={{ marginTop: 10, background: "#222", color: "#fff", border: 0, borderRadius: 8, padding: "6px 16px", fontWeight: 600 }}
                onClick={() => setShowLevelSelect(false)}
              >Close</button>
            </div>
          )}
        </div>
      )}
      {showWin && (
        <div style={{
          position: "absolute", top: 0, left: 0, width: "100%", height: "100%", background: "#0007", zIndex: 10,
          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        }}>
          <div style={{ color: lvl.color, fontWeight: 800, fontSize: 28, marginBottom: 12 }}>Level Complete!</div>
          <div style={{ color: "#fff", fontWeight: 600, fontSize: 18, marginBottom: 18 }}>Score: {score}</div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              style={{ background: lvl.color, color: "#fff", fontWeight: 700, fontSize: 18, border: 0, borderRadius: 10, padding: "10px 22px", boxShadow: "0 2px 8px #0003" }}
              onClick={() => {
                if (level < LEVELS.length - 1) {
                  setLevel(level + 1);
                  setShowWin(false);
                  setShowStart(false);
                  setRunning(true);
                  startLevel(level + 1);
                } else {
                  setShowStart(true);
                  setShowWin(false);
                }
              }}
            >{level < LEVELS.length - 1 ? "Next" : "Finish"}</button>
            <button
              style={{ background: "#222", color: "#fff", fontWeight: 600, fontSize: 16, border: 0, borderRadius: 10, padding: "10px 18px", opacity: 0.85 }}
              onClick={() => {
                setShowWin(false);
                setShowStart(true);
              }}
            >Level Select</button>
            <button
              style={{ background: "#222", color: "#fff", fontWeight: 600, fontSize: 16, border: 0, borderRadius: 10, padding: "10px 18px", opacity: 0.85 }}
              onClick={() => {
                setShowWin(false);
                setShowStart(false);
                setRunning(true);
                startLevel(level);
              }}
            >Replay</button>
            {level > 0 && (
              <button
                style={{ background: "#222", color: "#fff", fontWeight: 600, fontSize: 16, border: 0, borderRadius: 10, padding: "10px 18px", opacity: 0.85 }}
                onClick={() => {
                  setLevel(level - 1);
                  setShowWin(false);
                  setShowStart(false);
                  setRunning(true);
                  startLevel(level - 1);
                }}
              >Back</button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
