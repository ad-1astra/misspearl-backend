import React, { useState, useRef, useEffect } from "react";

// Simple 2D game: Tap the moving dot (addictive reaction game)
import { GAMES } from "./games-list";

export default function GameCard({ onClose, gameId = "tap-dot", invitedUser }) {
  const [score, setScore] = useState(0);
  const [dot, setDot] = useState({ x: 50, y: 50 });
  const [playing, setPlaying] = useState(false);
  const [timer, setTimer] = useState(30);
  const intervalRef = useRef(null);
  const timerRef = useRef(null);
  const game = GAMES.find(g => g.id === gameId) || GAMES[0];

  // Human Runner game state (fix ReferenceError)
  const [runnerPos, setRunnerPos] = useState(0); // user progress (0-100)
  const [opponentPos, setOpponentPos] = useState(0); // opponent progress (0-100)
  const [raceStarted, setRaceStarted] = useState(false);
  const [raceFinished, setRaceFinished] = useState(false);
  const [winner, setWinner] = useState(null);
  const opponentInterval = useRef(null);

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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-2 sm:px-0">
      <div className="relative bg-slate-900 rounded-2xl shadow-xl p-3 sm:p-6 w-full max-w-xs sm:max-w-sm md:max-w-md h-[85vh] max-h-[480px] flex flex-col items-center">
        <button
          className="absolute top-3 right-3 text-slate-400 hover:text-white"
          onClick={onClose}
        >
          ✕
        </button>
        <h2 className="text-white text-xl font-bold mb-2">{game.name}</h2>
        <p className="text-slate-300 mb-2 text-sm">{game.description}</p>
        {invitedUser && (
          <div className="mb-2 text-lime-400 text-xs">Playing with: {invitedUser}</div>
        )}
        {/* Tap the Dot game */}
        {game.id === "tap-dot" && (
          <>
            <div className="relative bg-slate-800 rounded-lg w-full max-w-[260px] h-[38vw] min-h-[180px] max-h-[260px] mb-4 flex items-center justify-center" style={{aspectRatio:'1/1'}}>
              {playing && timer > 0 && (
                <div
                  className="absolute bg-lime-400 rounded-full w-8 h-8 sm:w-8 sm:h-8 shadow-lg cursor-pointer border-2 border-lime-700"
                  style={{ left: dot.x, top: dot.y, transition: "left 0.2s, top 0.2s" }}
                  onClick={handleDotClick}
                />
              )}
            </div>
            <div className="flex items-center gap-4 mb-2">
              <span className="text-white font-bold">Score: {score}</span>
              <span className="text-slate-300">Time: {timer}s</span>
            </div>
            {!playing ? (
              <button
                className="bg-lime-500 hover:bg-lime-600 text-white font-bold px-6 py-2 rounded-lg mt-2"
                onClick={startGame}
              >
                {timer === 0 ? "Play Again" : "Start"}
              </button>
            ) : (
              <button
                className="bg-slate-700 hover:bg-slate-600 text-white font-bold px-6 py-2 rounded-lg mt-2"
                onClick={stopGame}
              >
                Stop
              </button>
            )}
            {!playing && timer === 0 && (
              <div className="mt-3 text-lime-400 font-bold">Final Score: {score}</div>
            )}
          </>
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
        {/* Placeholder for other games */}
        {game.id !== "tap-dot" && game.id !== "runner" && (
          <div className="flex flex-col items-center justify-center h-full mt-10 text-slate-400">
            <div>Game coming soon!</div>
          </div>
        )}
      </div>
    </div>
  );
}
