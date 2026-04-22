
import React, { useState } from "react";
import { GAMES } from "./games-list";
import { CHAT_USERS } from "../lib/chat-users-data";
import { db } from "../lib/firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";

export default function InviteGameCard({ onClose, onStartGame }) {
  const [selectedGame, setSelectedGame] = useState(GAMES[0].id);
  const [selectedUser, setSelectedUser] = useState("");
  const [step, setStep] = useState(1);


  const handleInvite = async () => {
    if (selectedUser && selectedGame) {
      setStep(2);
      // Create a Firestore game session
      try {
        const docRef = await addDoc(collection(db, "gameSessions"), {
          gameId: selectedGame,
          players: [selectedUser],
          createdAt: serverTimestamp(),
          status: "pending",
        });
        setTimeout(() => {
          onStartGame(selectedGame, selectedUser, docRef.id);
        }, 1200);
      } catch (e) {
        alert("Failed to create game session");
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="relative bg-slate-900 rounded-2xl shadow-xl p-6 w-[340px] min-h-[420px] flex flex-col items-center">
        <button
          className="absolute top-3 right-3 text-slate-400 hover:text-white"
          onClick={onClose}
        >
          ✕
        </button>
        <h2 className="text-white text-xl font-bold mb-2">Play with a Friend</h2>
        {step === 1 && (
          <>
            <div className="w-full mb-4">
              <label className="block text-slate-300 mb-1 text-sm">Choose a Game</label>
              <select
                className="w-full rounded-lg p-2 bg-slate-800 text-white border border-slate-700 mb-2"
                value={selectedGame}
                onChange={e => setSelectedGame(e.target.value)}
              >
                {GAMES.map(game => (
                  <option key={game.id} value={game.id}>{game.name} - {game.description}</option>
                ))}
              </select>
            </div>
            <div className="w-full mb-4">
              <label className="block text-slate-300 mb-1 text-sm">Invite User</label>
              <select
                className="w-full rounded-lg p-2 bg-slate-800 text-white border border-slate-700"
                value={selectedUser}
                onChange={e => setSelectedUser(e.target.value)}
              >
                <option value="">Select user...</option>
                {CHAT_USERS.map(user => (
                  <option key={user.email} value={user.email}>{user.name}</option>
                ))}
              </select>
            </div>
            <button
              className="bg-lime-500 hover:bg-lime-600 text-white font-bold px-6 py-2 rounded-lg mt-2 w-full"
              onClick={handleInvite}
              disabled={!selectedUser}
            >
              Invite to Play
            </button>
          </>
        )}
        {step === 2 && (
          <div className="flex flex-col items-center justify-center h-full mt-10">
            <div className="text-lime-400 text-lg font-bold mb-2">Invitation Sent!</div>
            <div className="text-slate-300 text-sm">Waiting for your friend to join...</div>
          </div>
        )}
      </div>
    </div>
  );
}
