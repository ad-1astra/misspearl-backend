import React, { useState, useEffect } from "react";

/**
 * Split Mind Game Component
 * 1-2 Players: Control two characters. One mirrors the other's movement.
 * If either dies, both lose. Avoid obstacles and solve puzzles.
 */
const GRID_SIZE = 7;
const INIT_POS = { p1: { x: 1, y: 1 }, p2: { x: GRID_SIZE - 2, y: GRID_SIZE - 2 } };
const OBSTACLES = [
  { x: 3, y: 3 },
  { x: 2, y: 4 },
  { x: 4, y: 2 },
];

function isObstacle(x, y) {
  return OBSTACLES.some((o) => o.x === x && o.y === y);
}

function isOutOfBounds(x, y) {
  return x < 0 || y < 0 || x >= GRID_SIZE || y >= GRID_SIZE;
}


export default function SplitMindGame({ onGameOver }) {
  const [positions, setPositions] = useState(INIT_POS);
  const [gameOver, setGameOver] = useState(false);

  // Touch-friendly controls for mobile
  function move(dx, dy) {
    if (gameOver) return;
    const newP1 = { x: positions.p1.x + dx, y: positions.p1.y + dy };
    const newP2 = { x: positions.p2.x - dx, y: positions.p2.y - dy };
    if (
      isOutOfBounds(newP1.x, newP1.y) ||
      isOutOfBounds(newP2.x, newP2.y) ||
      isObstacle(newP1.x, newP1.y) ||
      isObstacle(newP2.x, newP2.y)
    ) {
      setGameOver(true);
      if (onGameOver) onGameOver();
      return;
    }
    setPositions({ p1: newP1, p2: newP2 });
  }

  function renderGrid() {
    const grid = [];
    for (let y = 0; y < GRID_SIZE; y++) {
      const row = [];
      for (let x = 0; x < GRID_SIZE; x++) {
        let cell = "";
        if (positions.p1.x === x && positions.p1.y === y) cell = "🟦";
        else if (positions.p2.x === x && positions.p2.y === y) cell = "🟥";
        else if (isObstacle(x, y)) cell = "⬛";
        else cell = "⬜";
        row.push(
          <span key={x} style={{ fontSize: '5vw', minWidth: 18, minHeight: 18, display: 'inline-block', textAlign: 'center' }}>{cell}</span>
        );
      }
      grid.push(<div key={y} style={{ lineHeight: 1 }}>{row}</div>);
    }
    return grid;
  }

  return (
    <div style={{ textAlign: "center", width: '100%', maxWidth: 320, margin: '0 auto' }}>
      <h2 style={{ fontSize: '1.1rem', marginBottom: 4 }}>Split Mind</h2>
      <p style={{ fontSize: 12, margin: 0 }}>Control two characters at once. One mirrors the other. Avoid obstacles. If one dies, both lose!</p>
      {gameOver ? (
        <div style={{ color: "red", marginTop: 8 }}>
          <b>Game Over!</b>
          <br />
          <button style={{ fontSize: 14, padding: '6px 16px', marginTop: 6 }} onClick={() => { setPositions(INIT_POS); setGameOver(false); }}>Restart</button>
        </div>
      ) : (
        <div style={{ fontFamily: "monospace", display: "inline-block", margin: 4 }}>{renderGrid()}</div>
      )}
      {/* On-screen controls for mobile */}
      <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
        <div style={{ display: 'flex', gap: 2 }}>
          <button style={btnStyle} onClick={() => move(0, -1)}>▲</button>
        </div>
        <div style={{ display: 'flex', gap: 2 }}>
          <button style={btnStyle} onClick={() => move(-1, 0)}>◀</button>
          <button style={btnStyle} onClick={() => move(1, 0)}>▶</button>
        </div>
        <div style={{ display: 'flex', gap: 2 }}>
          <button style={btnStyle} onClick={() => move(0, 1)}>▼</button>
        </div>
      </div>
    </div>
  );
}

const btnStyle = {
  fontSize: 18,
  width: 38,
  height: 38,
  borderRadius: 8,
  border: '1px solid #888',
  background: '#f1f5f9',
  margin: 1,
  touchAction: 'manipulation',
};
