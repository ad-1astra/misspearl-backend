import React, { useState, useEffect, useRef } from "react";

/**
 * Endless Trap Run Game Component
 * 1-4 Players: Endless runner with traps and multiplayer chaos.
 * Players run automatically, can jump/slide, dodge traps, push others, and trigger traps.
 */
const TRACK_LENGTH = 20;
const PLAYER_COLORS = ["#60a5fa", "#f472b6", "#34d399", "#fbbf24"];
const TRAP_TYPES = ["spike", "pit", "block"];

function randomTrap() {
  const type = TRAP_TYPES[Math.floor(Math.random() * TRAP_TYPES.length)];
  return { type, active: true };
}

function createTrack() {
  // Start with empty, then random traps
  return Array.from({ length: TRACK_LENGTH }, (_, i) => (i < 3 ? null : Math.random() < 0.3 ? randomTrap() : null));
}

export default function EndlessTrapRun({ playerCount = 2, onGameOver }) {
  const [positions, setPositions] = useState(Array(playerCount).fill(0));
  const [track, setTrack] = useState(createTrack());
  const [alive, setAlive] = useState(Array(playerCount).fill(true));
  const [actions, setActions] = useState(Array(playerCount).fill(null)); // "jump", "slide", null
  const [gameOver, setGameOver] = useState(false);
  const [speed, setSpeed] = useState(800);
  const intervalRef = useRef(null);

  // Touch-friendly controls for mobile
  function doAction(idx, action) {
    setActions((acts) => {
      const newActs = [...acts];
      newActs[idx] = action;
      return newActs;
    });
  }
  function pushPlayer(idx) {
    setPositions((pos) => {
      const newPos = [...pos];
      if (idx < playerCount - 1 && alive[idx + 1] && newPos[idx + 1] > newPos[idx]) {
        newPos[idx + 1] = Math.max(0, newPos[idx + 1] - 1);
      }
      return newPos;
    });
  }
  function triggerTrap(idx) {
    setTrack((trk) => {
      const newTrk = [...trk];
      const ahead = positions[idx] + 1;
      if (ahead < TRACK_LENGTH && newTrk[ahead] && newTrk[ahead].active) {
        newTrk[ahead].active = false;
      }
      return newTrk;
    });
  }

  // Game loop: auto-run, check traps
  useEffect(() => {
    if (gameOver) return;
    intervalRef.current = setInterval(() => {
      setPositions((pos) => {
        const newPos = pos.map((p, idx) => (alive[idx] ? p + 1 : p));
        // Check for finish
        if (newPos.some((p) => p >= TRACK_LENGTH - 1)) {
          setGameOver(true);
          if (onGameOver) onGameOver();
        }
        return newPos;
      });
      setActions(Array(playerCount).fill(null));
      setSpeed((s) => Math.max(300, s - 10)); // Increase speed
    }, speed);
    return () => clearInterval(intervalRef.current);
  }, [gameOver, playerCount, alive, speed, onGameOver]);

  // Trap collision
  useEffect(() => {
    setAlive((al) => {
      const newAlive = [...al];
      positions.forEach((p, idx) => {
        if (!al[idx]) return;
        const trap = track[p];
        if (trap && trap.active) {
          if (
            (trap.type === "spike" && actions[idx] !== "jump") ||
            (trap.type === "pit" && actions[idx] !== "slide") ||
            (trap.type === "block" && actions[idx] !== "jump")
          ) {
            newAlive[idx] = false;
          }
        }
      });
      // End game if all dead
      if (newAlive.every((a) => !a)) setGameOver(true);
      return newAlive;
    });
  }, [positions, actions, track]);

  function renderTrack() {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 2, width: '100%', maxWidth: 320 }}>
        {Array.from({ length: playerCount }).map((_, idx) => (
          <div key={idx} style={{ display: "flex", alignItems: "center", marginBottom: 1 }}>
            <span style={{ width: 18, color: PLAYER_COLORS[idx], fontSize: 18 }}>{alive[idx] ? "🏃" : "💀"}</span>
            {track.map((cell, i) => (
              <span key={i} style={{ width: 18, height: 18, display: "inline-block", background: i === positions[idx] ? PLAYER_COLORS[idx] : "#222", border: "1px solid #444", borderRadius: 3, marginRight: 1, position: "relative", fontSize: 13 }}>
                {cell && cell.active && (
                  <span style={{ position: "absolute", left: 1, top: 1, fontSize: 12 }}>
                    {cell.type === "spike" && "^"}
                    {cell.type === "pit" && "⬚"}
                    {cell.type === "block" && "■"}
                  </span>
                )}
              </span>
            ))}
            {/* On-screen controls for each player */}
            {alive[idx] && (
              <span style={{ display: 'flex', flexDirection: 'column', gap: 1, marginLeft: 2 }}>
                <button style={btnStyle} onClick={() => doAction(idx, 'jump')}>⤒</button>
                <button style={btnStyle} onClick={() => doAction(idx, 'slide')}>⤓</button>
                <button style={btnStyle} onClick={() => pushPlayer(idx)}>⇆</button>
                <button style={btnStyle} onClick={() => triggerTrap(idx)}>💣</button>
              </span>
            )}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div style={{ textAlign: "center", width: '100%', maxWidth: 320, margin: '0 auto' }}>
      <h2 style={{ fontSize: '1.1rem', marginBottom: 4 }}>Endless Trap Run</h2>
      <p style={{ fontSize: 12, margin: 0 }}>Run automatically. Jump, slide, dodge traps. Push others, trigger traps. Last alive wins!</p>
      {gameOver && (
        <div style={{ color: "red", marginTop: 8 }}>
          <b>Game Over!</b>
          <br />
          <button style={{ fontSize: 14, padding: '6px 16px', marginTop: 6 }} onClick={() => {
            setPositions(Array(playerCount).fill(0));
            setTrack(createTrack());
            setAlive(Array(playerCount).fill(true));
            setActions(Array(playerCount).fill(null));
            setGameOver(false);
            setSpeed(800);
          }}>Restart</button>
        </div>
      )}
      <div style={{ fontFamily: "monospace", display: "inline-block", margin: 4 }}>{renderTrack()}</div>
    </div>
  );
}

const btnStyle = {
  fontSize: 13,
  width: 28,
  height: 28,
  borderRadius: 7,
  border: '1px solid #888',
  background: '#f1f5f9',
  margin: 1,
  touchAction: 'manipulation',
};
