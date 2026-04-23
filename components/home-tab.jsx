"use client";

import { useState, useEffect } from "react";
// Removed game components
import {
  MessageCircle,
  Users,
  Share2,
  Music,
  Radio,
  Zap,
  Gamepad2,
  Newspaper,
  Sparkles,
  Settings,
  Disc3,
  Search,
  FileText,
  Wallet,
  QrCode,
} from "lucide-react";
import { collection, getDocs, onSnapshot } from "firebase/firestore";
import CreateGroupModal from "./groups/create-group-modal";
import GroupChatTab from "./groups/group-chat-tab";
import MomentsTab from "@/components/moments-tab";
import MusicTab from "@/components/music-tab";
import ChannelsTab from "@/components/channels/channels-tab";


import GameCard from "./game-card";
import InviteGameCard from "./invite-game-card";
import MissPearlIframeFullScreen from "./miss-pearl-iframe-fullscreen";

export default function HomeTab({ user, onNavigateToChat, db }) {
  const [userCount, setUserCount] = useState(1250);
  const [showMoments, setShowMoments] = useState(false);
  const [showMusic, setShowMusic] = useState(false);
  const [showChannels, setShowChannels] = useState(false);
  // Game overlay state
  const [showGame, setShowGame] = useState(false);
  const [gameId, setGameId] = useState(null);
  const [showGameList, setShowGameList] = useState(false);
  // Miss Pearl AI modal state
  const [showMissPearlAI, setShowMissPearlAI] = useState(false);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteGameId, setInviteGameId] = useState(null);

  // Group creation and chat state
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [allUsers, setAllUsers] = useState([]);
  const [activeGroupId, setActiveGroupId] = useState(null);
  const [activeGroupData, setActiveGroupData] = useState(null);
  // Fetch all users for group creation
  useEffect(() => {
    if (!db) return;
    const unsub = onSnapshot(collection(db, "users"), (snap) => {
      setAllUsers(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, [db]);

  // Listen for group data if a group is active
  useEffect(() => {
    if (!db || !activeGroupId) return;
    const unsub = onSnapshot(
      collection(db, "groups"),
      (snap) => {
        const group = snap.docs.find((d) => d.id === activeGroupId);
        if (group) setActiveGroupData({ id: group.id, ...group.data() });
      }
    );
    return () => unsub();
  }, [db, activeGroupId]);

  useEffect(() => {
    if (!db) return;
    try {
      const fetchUserCount = async () => {
        const usersCol = collection(db, "users");
        const snapshot = await getDocs(usersCol);
        setUserCount(snapshot.size);
      };
      fetchUserCount();
    } catch (error) {
      console.log("Using default user count");
    }
  }, [db]);

  // Network feature items (smaller cards)
  const networkItems = [
    {
      id: "moments",
      title: "Moments",
      icon: Sparkles,
      bgColor: "bg-yellow-500/20",
      textColor: "text-yellow-400",
    },
    {
      id: "music",
      title: "Music",
      icon: Music,
      bgColor: "bg-pink-500/20",
      textColor: "text-pink-400",
    },
    {
      id: "openchat",
      title: "OpenChat",
      icon: MessageCircle,
      bgColor: "bg-cyan-500/20",
      textColor: "text-cyan-400",
    },
    {
      id: "channels",
      title: "Channels",
      icon: Radio,
      bgColor: "bg-indigo-500/20",
      textColor: "text-indigo-400",
    },
    {
      id: "shake",
      title: "Shake",
      icon: Zap,
      bgColor: "bg-cyan-500/20",
      textColor: "text-cyan-400",
    },
    {
      id: "games",
      title: "Games",
      icon: Gamepad2,
      bgColor: "bg-lime-500/20",
      textColor: "text-lime-400",
    },
    {
      id: "news",
      title: "News",
      icon: Newspaper,
      bgColor: "bg-slate-600/20",
      textColor: "text-slate-300",
    },
    {
      id: "ai",
      title: "AI",
      icon: Sparkles,
      bgColor: "bg-violet-500/20",
      textColor: "text-violet-400",
    },
    {
      id: "settings",
      title: "Settings",
      icon: Settings,
      bgColor: "bg-gray-600/20",
      textColor: "text-gray-300",
    },
    {
      id: "albums",
      title: "Albums",
      icon: Disc3,
      bgColor: "bg-fuchsia-500/20",
      textColor: "text-fuchsia-400",
    },
    {
      id: "search",
      title: "Search",
      icon: Search,
      bgColor: "bg-orange-500/20",
      textColor: "text-orange-400",
    },
    {
      id: "articles",
      title: "Articles",
      icon: FileText,
      bgColor: "bg-teal-500/20",
      textColor: "text-teal-400",
    },
    {
      id: "wallet",
      title: "Wallet",
      icon: Wallet,
      bgColor: "bg-amber-500/20",
      textColor: "text-amber-400",
    },
  ];

  return (
    <div className="flex-1 overflow-auto pb-20 md:pb-0 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800">
      {/* Header with WAVE and Profile */}
      <div className="sticky top-0 z-30 bg-gradient-to-b from-slate-800 to-slate-900/80 backdrop-blur-md border-b border-slate-700/30">
        <div className="w-full px-3 sm:px-4 lg:px-6 py-4 sm:py-5">
          <div className="flex items-center justify-between">
            <h1 className="font-bold text-xl sm:text-2xl text-white">WAVE</h1>
            <div className="w-9 sm:w-10 h-9 sm:h-10 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center text-white font-bold text-xs sm:text-sm shadow-lg shadow-cyan-500/30">
              {user?.photoURL ? (
                <img src={user.photoURL} alt={user?.name} className="w-full h-full rounded-full object-cover" />
              ) : (
                user?.name?.slice(0, 1).toUpperCase() || "W"
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content - LINE ChatApp Style */}
      <div className="w-full px-3 sm:px-4 lg:px-6 py-4 sm:py-6 space-y-3 sm:space-y-4">
        
        {/* Large Start Chat Card */}
        <button
          onClick={onNavigateToChat}
          className="w-full bg-gradient-to-br from-blue-600/40 to-cyan-600/40 border border-blue-500/50 rounded-xl sm:rounded-2xl p-4 sm:p-6 hover:from-blue-600/60 hover:to-cyan-600/60 transition-all active:scale-95 group"
        >
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="flex-1">
              <p className="font-bold text-lg sm:text-2xl text-white mb-1">Start Chat</p>
              <p className="text-xs sm:text-sm text-blue-200 flex items-center gap-1">
                <span className="inline-block w-2 h-2 bg-green-400 rounded-full"></span>
                {userCount} users online
              </p>
            </div>
            <MessageCircle size={36} className="sm:size-12 text-blue-300 group-hover:scale-110 transition-transform flex-shrink-0" />
          </div>
        </button>

        {/* Create Group Card */}
        <button
          className="w-full bg-gradient-to-br from-purple-600/40 to-pink-600/40 border border-purple-500/50 rounded-xl sm:rounded-2xl p-4 sm:p-5 hover:from-purple-600/60 hover:to-pink-600/60 transition-all active:scale-95 group"
          onClick={() => setShowCreateGroup(true)}
        >
          <div className="flex items-center gap-3 sm:gap-4">
            <Users size={32} className="sm:size-10 text-purple-300 group-hover:scale-110 transition-transform flex-shrink-0" />
            <div className="flex-1">
              <p className="font-bold text-base sm:text-lg text-white">Create Group</p>
              <p className="text-xs text-purple-200">Chat with friends</p>
            </div>
          </div>
        </button>
      {/* Create Group Modal */}
      {showCreateGroup && (
        <CreateGroupModal
          db={db}
          user={user}
          allUsers={allUsers}
          onClose={() => setShowCreateGroup(false)}
          onGroupCreated={(groupId) => {
            setShowCreateGroup(false);
            setActiveGroupId(groupId);
          }}
        />
      )}

      {/* Group Chat Tab */}
      {activeGroupId && activeGroupData && (
        <div className="fixed inset-0 z-50 flex flex-col md:rounded-2xl md:m-4 md:max-w-2xl md:mx-auto bg-surface">
          <div className="flex-1 overflow-auto">
            <GroupChatTab
              db={db}
              user={user}
              groupId={activeGroupId}
              groupData={activeGroupData}
              allUsers={allUsers}
            />
          </div>
          <button
            onClick={() => setActiveGroupId(null)}
            className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full bg-surface-container hover:bg-surface-container-high transition-all"
          >
            ✕
          </button>
        </div>
      )}

        {/* Network Section Header */}
        <div className="pt-1 sm:pt-2">
          <p className="text-xs sm:text-sm font-bold text-slate-400 uppercase tracking-wider">Network</p>
        </div>

        {/* Horizontal Scrollable Feature Cards */}
        <div className="flex gap-1.5 sm:gap-2 overflow-x-auto pb-2 scrollbar-hide">
          {networkItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => {
                  if (item.id === "moments") setShowMoments(true);
                  if (item.id === "music") setShowMusic(true);
                  if (item.id === "openchat") onNavigateToChat();
                  if (item.id === "channels") setShowChannels(true);
                  if (item.id === "games") setShowGameList(true);
                  if (item.id === "ai") setShowMissPearlAI(true);
                }}
                className={`${item.bgColor} border border-slate-600 rounded-lg p-1.5 sm:p-2 hover:border-slate-500 transition-all active:scale-95 group text-center flex-shrink-0 w-18 sm:w-20`}
              >
                <div className="flex flex-col items-center gap-0.5 sm:gap-1">
                  <Icon size={18} className={`sm:size-5 ${item.textColor} group-hover:scale-110 transition-transform`} />
                  <p className="font-semibold text-white text-[9px] sm:text-[10px] leading-tight">{item.title}</p>
                </div>
              </button>
            );
          })}
              {/* Miss Pearl AI Full Screen */}
              {showMissPearlAI && (
                <MissPearlIframeFullScreen onClose={() => setShowMissPearlAI(false)} />
              )}
        </div>
      </div>

      {/* Moments Tab */}
      {showMoments && (
        <MomentsTab user={user} db={db} onClose={() => setShowMoments(false)} />
      )}

      {/* Music Tab */}
      {showMusic && (
        <MusicTab user={user} db={db} onClose={() => setShowMusic(false)} />
      )}



      {/* Game List Overlay */}
      {showGameList && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-2 sm:px-0">
          <div className="relative bg-slate-900 rounded-2xl shadow-xl p-3 sm:p-6 w-full max-w-xs sm:max-w-sm md:max-w-md max-h-[90vh] overflow-y-auto flex flex-col items-center">
            <button
              className="absolute top-3 right-3 text-slate-400 hover:text-white"
              onClick={() => setShowGameList(false)}
            >
              ✕
            </button>
            <h2 className="text-white text-xl font-bold mb-4">Select a Game</h2>
            {require("./games-list").GAMES.map((game) => (
              <div key={game.id} className="w-full mb-3 flex gap-2 items-center">
                <div
                  className="flex-1 cursor-pointer bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl p-4 flex flex-col gap-1"
                  onClick={() => {
                    setGameId(game.id);
                    setShowGame(true);
                    setShowGameList(false);
                  }}
                >
                  <div className="font-bold text-white text-lg">{game.name}</div>
                  <div className="text-slate-300 text-sm">{game.description}</div>
                  <div className="text-xs text-slate-400 mt-1">Players: {game.minPlayers}{game.maxPlayers > game.minPlayers ? `-{game.maxPlayers}` : ''}</div>
                </div>
                <button
                  className="bg-lime-500 hover:bg-lime-600 text-white font-bold px-3 py-2 rounded-lg"
                  onClick={() => {
                    setInviteGameId(game.id);
                    setShowInvite(true);
                    setShowGameList(false);
                  }}
                >Invite</button>
              </div>
            ))}
          </div>
        </div>
      )}


      {/* Game Overlay */}
      {showGame && gameId && (
        <GameCard gameId={gameId} onClose={() => setShowGame(false)} />
      )}

      {/* Invite Game Overlay */}
      {showInvite && inviteGameId && (
        <InviteGameCard
          onClose={() => setShowInvite(false)}
          onStartGame={(gameId, userEmail, sessionId) => {
            setGameId(gameId);
            setShowGame(true);
            setShowInvite(false);
            // Optionally store sessionId for multiplayer sync
          }}
        />
      )}

      {/* Channels Tab */}
      {showChannels && (
        <div className="fixed inset-0 bg-surface z-50 flex flex-col md:rounded-2xl md:m-4 md:max-w-2xl md:mx-auto">
          <div className="flex-1 overflow-auto">
            <ChannelsTab user={user} db={db} />
          </div>
          <button
            onClick={() => setShowChannels(false)}
            className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full bg-surface-container hover:bg-surface-container-high transition-all"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
