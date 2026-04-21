"use client";

import { Users, Lock, MessageCircle } from "lucide-react";

export default function ChannelItem({ channel, onSelect, isSelected, isMember, onJoin }) {
  const isPrivate = channel.private;

  return (
    <div
      onClick={onSelect}
      className={`p-3 rounded-xl cursor-pointer transition-all border ${
        isSelected
          ? "bg-indigo-500/20 border-indigo-400"
          : "bg-surface-container/50 border-outline-variant/20 hover:bg-surface-container/80"
      }`}
    >
      <div className="flex gap-3 items-start">
        {/* Channel Avatar */}
        <div className="relative w-12 h-12 rounded-lg overflow-hidden shrink-0">
          {channel.avatarUrl && channel.avatarUrl.startsWith("data:") ? (
            <img src={channel.avatarUrl} alt={channel.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-indigo-400 to-purple-600 flex items-center justify-center text-white font-bold text-lg">
              {channel.name.charAt(0).toUpperCase()}
            </div>
          )}
          {isPrivate && (
            <div className="absolute bottom-0 right-0 bg-red-500 rounded-full p-1">
              <Lock size={10} className="text-white" />
            </div>
          )}
        </div>

        {/* Channel Info */}
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-on-surface truncate">{channel.name}</h3>
          <p className="text-xs text-secondary truncate">{channel.description}</p>
          
          <div className="flex items-center gap-3 mt-2 text-xs text-secondary">
            <div className="flex items-center gap-1">
              <Users size={12} />
              <span>{channel.memberCount || 0} members</span>
            </div>
            <div className="flex items-center gap-1">
              <MessageCircle size={12} />
              <span>{channel.messageCount || 0} messages</span>
            </div>
          </div>
        </div>

        {/* Join Button */}
        {!isMember && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onJoin?.();
            }}
            className="px-3 py-1.5 bg-indigo-500/20 text-indigo-400 rounded-lg text-xs font-semibold hover:bg-indigo-500/30 transition-all"
          >
            Join
          </button>
        )}
        {isMember && (
          <div className="px-2 py-1 bg-green-500/20 text-green-400 rounded-lg text-xs font-semibold">
            Member
          </div>
        )}
      </div>
    </div>
  );
}
