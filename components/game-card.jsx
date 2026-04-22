// File removed
import React, { useState, useRef, useEffect } from "react";
import SplitMindGame from "./games/split-mind";
import EndlessTrapRun from "./games/endless-trap-run";

// On-screen arrow button style for Duel Arena
const arrowBtnStyle = {
  fontSize: 22,
  width: 44,
  height: 44,
  borderRadius: 10,
  border: '1px solid #888',
  background: '#f1f5f9',
  margin: 2,
  touchAction: 'manipulation',
  boxShadow: '0 1px 4px #0002',
};

// Simulate keyboard event for arena controls (Player 1)
function simulateArenaKey(key) {
  const event = new KeyboardEvent('keydown', { key });
  window.dispatchEvent(event);
}

 
// Simple 2D game: Tap the moving dot (addictive reaction game)


import { GAMES } from "./games-list";
import TapDotGame from "./games/tap-dot";
import { db } from "../lib/firebase";
import { doc, getDoc, updateDoc, arrayUnion, onSnapshot } from "firebase/firestore";

export default function GameCard({ onClose, gameId = "tap-dot", invitedUser, sessionId, user }) {
  const [score, setScore] = useState(0);
  const [dot, setDot] = useState({ x: 50, y: 50 });
  const [playing, setPlaying] = useState(false);
  const [timer, setTimer] = useState(30);
  const intervalRef = useRef(null);
  const timerRef = useRef(null);
  const game = GAMES.find(g => g.id === gameId) || GAMES[0];
  const [results, setResults] = useState([]);
  const [showResults, setShowResults] = useState(false);

  // Human Runner game state
  const [runnerPos, setRunnerPos] = useState(0);
  const [opponentPos, setOpponentPos] = useState(0);
  const [raceStarted, setRaceStarted] = useState(false);
  const [raceFinished, setRaceFinished] = useState(false);
  const [winner, setWinner] = useState(null);
  const opponentInterval = useRef(null);

  // Duel Arena state
  const [arenaPlayers, setArenaPlayers] = useState([
    { id: 1, x: 40, y: 120, hp: 3, alive: true, color: "#60a5fa" },
    { id: 2, x: 220, y: 120, hp: 3, alive: true, color: "#f472b6" },
    { id: 3, x: 40, y: 200, hp: 3, alive: true, color: "#34d399" },
    { id: 4, x: 220, y: 200, hp: 3, alive: true, color: "#fbbf24" },
  ]);
  const [arenaProjectiles, setArenaProjectiles] = useState([]);
  const [arenaStarted, setArenaStarted] = useState(false);
  const [arenaWinner, setArenaWinner] = useState(null);
  const [arenaPlayerCount, setArenaPlayerCount] = useState(2); // 2-4

  // Arena controls: WASD (P1), IJKL (P2), Arrow keys (P3), Numpad (P4)
  const arenaKeyMap = [
    { up: "w", down: "s", left: "a", right: "d", dash: "q", attack: "e" },
    { up: "i", down: "k", left: "j", right: "l", dash: "u", attack: "o" },
    { up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight", dash: "/", attack: "." },
    { up: "8", down: "5", left: "4", right: "6", dash: "7", attack: "9" },
  ];


  // Arena game loop and collision
  useEffect(() => {
    if (game.id !== "duel-arena" || !arenaStarted || arenaWinner) return;
    const handle = setInterval(() => {
      setArenaProjectiles((prevProjs) => {
        let changed = false;
        let newPlayers = [...arenaPlayers];
        const moved = prevProjs
          .map((proj) => ({ ...proj, x: proj.x + proj.vx, y: proj.y + proj.vy }))
          .filter((proj) => proj.x > 0 && proj.x < 260 && proj.y > 0 && proj.y < 260);
        const survivors = moved.filter((proj) => {
          for (let i = 0; i < arenaPlayerCount; ++i) {
            const p = newPlayers[i];
            if (!p.alive || proj.owner === p.id) continue;
            const dx = proj.x - p.x;
            const dy = proj.y - p.y;
            if (dx * dx + dy * dy < 400) {
              // Hit!
              newPlayers[i] = { ...p, hp: p.hp - 1 };
              changed = true;
              if (newPlayers[i].hp <= 0) newPlayers[i].alive = false;
              return false;
            }
          }
          return true;
        });
        if (changed) setArenaPlayers(newPlayers);
        // Check for winner
        const alive = newPlayers.filter((p, idx) => idx < arenaPlayerCount && p.alive);
        if (alive.length === 1) setArenaWinner(alive[0].id);
        return survivors;
      });
    }, 30);
    return () => clearInterval(handle);
  }, [game.id, arenaStarted, arenaWinner, arenaPlayers, arenaPlayerCount]);

  // Arena keyboard controls
  useEffect(() => {
    if (game.id !== "duel-arena" || !arenaStarted || arenaWinner) return;
    const handle = (e) => {
      setArenaPlayers((players) => {
        let arr = [...players];
        for (let i = 0; i < arenaPlayerCount; ++i) {
          const p = arr[i];
          if (!p.alive) continue;
          const map = arenaKeyMap[i];
          let dx = 0, dy = 0;
          if (e.key === map.up) dy = -10;
          if (e.key === map.down) dy = 10;
          if (e.key === map.left) dx = -10;
          if (e.key === map.right) dx = 10;
          if (dx !== 0 || dy !== 0) {
            arr[i] = { ...p, x: Math.max(10, Math.min(250, p.x + dx)), y: Math.max(10, Math.min(250, p.y + dy)) };
          }
          if (e.key === map.dash) {
            arr[i] = { ...p, x: Math.max(10, Math.min(250, p.x + dx * 2)), y: Math.max(10, Math.min(250, p.y + dy * 2)) };
          }
          if (e.key === map.attack) {
            // Fire projectile in last moved direction (for demo, random)
            setArenaProjectiles((projs) => [
              ...projs,
              { x: p.x, y: p.y, vx: Math.random() * 12 - 6, vy: Math.random() * 12 - 6, owner: p.id },
            ]);
          }
        }
        return arr;
      });
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [arenaPlayerCount, arenaStarted, arenaWinner, game.id]);

  useEffect(() => {
    if (playing && timer > 0) {
      timerRef.current = setTimeout(() => setTimer(timer - 1), 1000);
    } else if (timer === 0) {
      setPlaying(false);
    }
    return () => clearTimeout(timerRef.current);
  }, [playing, timer]);

  // Move dot randomly
  const moveDot = () => {
    setDot({
      x: Math.random() * 220 + 10,
      y: Math.random() * 220 + 10,
    });
  };

  // Start game
  const startGame = () => {
    setScore(0);
    setTimer(30);
    setPlaying(true);
    moveDot();
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(moveDot, 900);
  };

  // Stop game
  const stopGame = () => {
    setPlaying(false);
    clearInterval(intervalRef.current);
  };

  // Handle dot tap
  const handleDotClick = () => {
    if (!playing) return;
    setScore((s) => s + 1);
    moveDot();
  };

  useEffect(() => {
    if (!playing) clearInterval(intervalRef.current);
    return () => clearInterval(intervalRef.current);
  }, [playing]);

  // Opponent runner logic for Human Runner
  useEffect(() => {
    if (game.id !== "runner") return;
    if (raceStarted && !raceFinished) {
      opponentInterval.current = setInterval(() => {
        setOpponentPos(pos => {
          const speed = Math.random() * 4 + 2; // 2-6 per tick
          const next = Math.min(pos + speed, 100);
          if (next >= 100) {
            setRaceFinished(true);
            setWinner(invitedUser ? "Friend" : "Bot");
            setRaceStarted(false);
          }
          return next;
        });
      }, 300);
    } else {
      clearInterval(opponentInterval.current);
    }
    return () => clearInterval(opponentInterval.current);
  }, [raceStarted, raceFinished, game.id, invitedUser]);

  // Multiplayer: submit result to Firestore and listen for both players' results
  useEffect(() => {
    if (!sessionId || !user) return;
    const sessionRef = doc(db, "gameSessions", sessionId);
    // Listen for results
    const unsub = onSnapshot(sessionRef, (snap) => {
      const data = snap.data();
      if (data && data.results) {
        setResults(data.results);
        if (data.results.length >= 2) setShowResults(true);
      }
    });
    return () => unsub();
  }, [sessionId, user]);

  // Called by child game when finished
  const handleGameOver = async (score) => {
    if (!sessionId || !user) return;
    const sessionRef = doc(db, "gameSessions", sessionId);
    await updateDoc(sessionRef, {
      results: arrayUnion({ name: user.name, email: user.email, score })
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-1 sm:px-0">
      <div className="relative bg-slate-900 rounded-2xl shadow-xl p-2 sm:p-4 w-full max-w-xs sm:max-w-sm md:max-w-md h-[90vh] max-h-[520px] flex flex-col items-center overflow-y-auto">
        <button
          className="absolute top-3 left-3 text-slate-400 hover:text-white flex items-center gap-1"
          onClick={onClose}
        >
          <span className="material-icons" style={{fontSize:'20px'}}>&larr;</span> Back
        </button>
        <h2 className="text-white text-xl font-bold mb-2">{game.name}</h2>
        <p className="text-slate-300 mb-2 text-sm">{game.description}</p>
        {invitedUser && (
          <div className="mb-2 text-lime-400 text-xs">Playing with: {invitedUser}</div>
        )}
        {/* Tap the Dot game (new fast hand-tracing version) */}
        {game.id === "tap-dot" && (
          <div className="w-full flex flex-col items-center">
            <TapDotGame onGameOver={sessionId ? handleGameOver : undefined} />
          </div>
        )}
        {/* Results for multiplayer, mobile-optimized */}
        {showResults && results.length > 0 && (
          <div className="w-full mt-3 bg-slate-800 rounded-lg p-2 flex flex-col items-center">
            <div className="text-lime-400 font-bold text-base mb-1">Results</div>
            {results.map((r, i) => (
              <div key={r.email} className="flex w-full justify-between text-sm text-white py-1 border-b border-slate-700 last:border-b-0">
                <span className="truncate max-w-[90px]">{r.name}</span>
                <span className="font-bold">{r.score}</span>
              </div>
            ))}
          </div>
        )}
        {/* Human Runner game */}
        {game.id === "runner" && (
          <>
            <div className="relative bg-slate-800 rounded-lg w-full max-w-[260px] h-[28vw] min-h-[120px] max-h-[180px] mb-4 flex flex-col justify-between py-4">
              {/* User runner */}
              <div className="flex items-center mb-4">
                <span className="text-white text-xs w-16">You</span>
                <div className="relative flex-1 h-6 bg-slate-700 rounded-full mx-2">
                  <div
                    className="absolute left-0 top-0 h-6 bg-lime-400 rounded-full shadow"
                    style={{ width: `${runnerPos}%`, transition: 'width 0.1s' }}
                  />
                  <span
                    className="absolute left-0 top-0 h-6 flex items-center justify-center text-black font-bold"
                    style={{ left: `calc(${runnerPos}% - 18px)` }}
                  >🏃</span>
                </div>
                <span className="text-xs text-slate-400 w-16">{Math.round(runnerPos)}%</span>
              </div>
              {/* Opponent runner */}
              <div className="flex items-center">
                <span className="text-white text-xs w-16">{invitedUser ? 'Friend' : 'Bot'}</span>
                <div className="relative flex-1 h-6 bg-slate-700 rounded-full mx-2">
                  <div
                    className="absolute left-0 top-0 h-6 bg-cyan-400 rounded-full shadow"
                    style={{ width: `${opponentPos}%`, transition: 'width 0.1s' }}
                  />
                  <span
                    className="absolute left-0 top-0 h-6 flex items-center justify-center text-black font-bold"
                    style={{ left: `calc(${opponentPos}% - 18px)` }}
                  >🏃‍♂️</span>
                </div>
                <span className="text-xs text-slate-400 w-16">{Math.round(opponentPos)}%</span>
              </div>
            </div>
            {!raceStarted && !raceFinished && (
              <button
                className="bg-lime-500 hover:bg-lime-600 text-white font-bold px-6 py-2 rounded-lg mt-2"
                onClick={() => {
                  setRunnerPos(0);
                  setOpponentPos(0);
                  setWinner(null);
                  setRaceStarted(true);
                  setRaceFinished(false);
                }}
              >
                Start Race
              </button>
            )}
            {raceStarted && !raceFinished && (
              <button
                className="bg-blue-500 hover:bg-blue-600 text-white font-bold px-6 py-2 rounded-lg mt-2"
                onClick={() => {
                  if (raceFinished) return;
                  setRunnerPos(pos => {
                    const next = Math.min(pos + 5, 100);
                    if (next >= 100) {
                      setRaceFinished(true);
                      setWinner('You');
                      setRaceStarted(false);
                    }
                    return next;
                  });
                }}
              >
                Tap! (Go Faster)
              </button>
            )}
            {raceFinished && (
              <div className="mt-3 text-lime-400 font-bold text-lg">
                Winner: {winner}
              </div>
            )}
            {raceFinished && (
              <button
                className="bg-slate-700 hover:bg-slate-600 text-white font-bold px-6 py-2 rounded-lg mt-2"
                onClick={() => {
                  setRunnerPos(0);
                  setOpponentPos(0);
                  setWinner(null);
                  setRaceStarted(false);
                  setRaceFinished(false);
                }}
              >
                Race Again
              </button>
            )}
          </>
        )}
        {/* Duel Arena game */}
        {game.id === "duel-arena" && (
          <>
            <div className="flex flex-col items-center w-full">
              <div className="mb-2">
                <label className="text-white text-xs mr-2">Players:</label>
                <select
                  value={arenaPlayerCount}
                  disabled={arenaStarted}
                  onChange={e => setArenaPlayerCount(Number(e.target.value))}
                  className="rounded p-1 bg-slate-800 text-white border border-slate-700"
                >
                  {[2,3,4].map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
              <div className="relative bg-slate-800 rounded-lg w-full max-w-[260px] h-[260px] mb-4 flex items-center justify-center border border-slate-700">
                {/* Arena field */}
                {arenaPlayers.slice(0, arenaPlayerCount).map((p, idx) => p.alive && (
                  <div key={p.id} style={{ left: p.x, top: p.y, background: p.color, border: '2px solid #fff' }}
                    className="absolute w-7 h-7 rounded-full flex items-center justify-center font-bold text-black shadow-lg">
                    {p.id}
                    <span className="absolute -top-4 left-1/2 -translate-x-1/2 text-xs text-white">{p.hp}❤</span>
                  </div>
                ))}
                {arenaProjectiles.map((proj, i) => (
                  <div key={i} style={{ left: proj.x, top: proj.y }} className="absolute w-3 h-3 bg-white rounded-full shadow" />
                ))}
              </div>
              {/* On-screen arrow controls for Player 1 (mobile/touch) */}
              {arenaStarted && !arenaWinner && (
                <div className="flex flex-col items-center mt-2 mb-2 select-none" style={{ userSelect: 'none' }}>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: 8 }}>
                    <button style={arrowBtnStyle} onClick={() => simulateArenaKey('w')}>▲</button>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: 8 }}>
                    <button style={arrowBtnStyle} onClick={() => simulateArenaKey('a')}>◀</button>
                    <button style={arrowBtnStyle} onClick={() => simulateArenaKey('s')}>▼</button>
                    <button style={arrowBtnStyle} onClick={() => simulateArenaKey('d')}>▶</button>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 4 }}>
                    <button style={arrowBtnStyle} onClick={() => simulateArenaKey('q')}>Dash</button>
                    <button style={arrowBtnStyle} onClick={() => simulateArenaKey('e')}>Attack</button>
                  </div>
                </div>
              )}
              {!arenaStarted && !arenaWinner && (
                <button
                  className="bg-lime-500 hover:bg-lime-600 text-white font-bold px-6 py-2 rounded-lg mt-2"
                  onClick={() => {
                    setArenaPlayers([
                      { id: 1, x: 40, y: 120, hp: 3, alive: true, color: "#60a5fa" },
                      { id: 2, x: 220, y: 120, hp: 3, alive: true, color: "#f472b6" },
                      { id: 3, x: 40, y: 200, hp: 3, alive: true, color: "#34d399" },
                      { id: 4, x: 220, y: 200, hp: 3, alive: true, color: "#fbbf24" },
                    ]);
                    setArenaProjectiles([]);
                    setArenaWinner(null);
                    setArenaStarted(true);
                  }}
                >Start Duel</button>
              )}
              {arenaWinner && (
                <div className="mt-3 text-lime-400 font-bold text-lg">Winner: Player {arenaWinner}</div>
              )}
              {(arenaWinner || arenaStarted) && (
                <button
                  className="bg-slate-700 hover:bg-slate-600 text-white font-bold px-6 py-2 rounded-lg mt-2"
                  onClick={() => {
                    setArenaPlayers([
                      { id: 1, x: 40, y: 120, hp: 3, alive: true, color: "#60a5fa" },
                      { id: 2, x: 220, y: 120, hp: 3, alive: true, color: "#f472b6" },
                      { id: 3, x: 40, y: 200, hp: 3, alive: true, color: "#34d399" },
                      { id: 4, x: 220, y: 200, hp: 3, alive: true, color: "#fbbf24" },
                    ]);
                    setArenaProjectiles([]);
                    setArenaWinner(null);
                    setArenaStarted(false);
                  }}
                >Reset</button>
              )}
              <div className="mt-2 text-xs text-slate-400 text-center">
                Controls:<br/>
                <span className="text-blue-400">P1</span> WASD=move Q=dash E=attack<br/>
                <span className="text-pink-400">P2</span> IJKL=move U=dash O=attack<br/>
                <span className="text-green-400">P3</span> Arrows=move /=dash .=attack<br/>
                <span className="text-yellow-400">P4</span> 8456=move 7=dash 9=attack
              </div>
            </div>
          </>
        )}
        {/* Split Mind game */}
        {/* Split Mind game */}
        {game.id === "split-mind" && (
          <div className="w-full flex flex-col items-center justify-center mt-2">
            <SplitMindGame onGameOver={() => {}} />
          </div>
        )}
        {/* Endless Trap Run game */}
        {game.id === "endless-trap-run" && (
          <div className="w-full flex flex-col items-center justify-center mt-2">
            <EndlessTrapRun playerCount={Math.max(game.minPlayers, Math.min(game.maxPlayers, invitedUser ? 2 : 1))} onGameOver={() => {}} />
          </div>
        )}
        {/* Placeholder for other games */}
        {game.id !== "tap-dot" && game.id !== "runner" && game.id !== "duel-arena" && game.id !== "split-mind" && (
          <div className="flex flex-col items-center justify-center h-full mt-10 text-slate-400">
            <div>Game coming soon!</div>
          </div>
        )}
      </div>
    </div>
  );
}
