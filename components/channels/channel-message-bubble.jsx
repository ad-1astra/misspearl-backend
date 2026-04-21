"use client";

import { useState } from "react";
import { Heart, MessageCircle, Trash2, SmilePlus } from "lucide-react";

const REACTIONS = ["❤️", "😂", "😮", "😢", "🔥", "👏", "🎉", "✨"];

export default function ChannelMessageBubble({
  message,
  isOwn,
  onReact,
  onDelete,
  reactions,
  reactionPicker,
  setReactionPicker,
  messageId,
}) {
  const [showActions, setShowActions] = useState(false);

  if (message.deleted) {
    return (
      <div className="flex justify-center py-2">
        <p className="text-xs text-secondary italic">[Message deleted]</p>
      </div>
    );
  }

  return (
    <div
      className={`group flex ${isOwn ? "justify-end" : "justify-start"} items-start gap-2 mb-2`}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      {/* Message Bubble */}
      <div
        className={`max-w-[70%] rounded-2xl p-3 ${
          isOwn
            ? "bg-indigo-500 text-white rounded-br-none"
            : "bg-surface-container text-on-surface rounded-bl-none"
        }`}
      >
        {!isOwn && <p className="text-xs font-semibold mb-1 opacity-70">{message.from}</p>}

        {/* Text */}
        {message.text && <p className="text-sm break-words">{message.text}</p>}

        {/* Media */}
        {message.mediaUrls && message.mediaUrls.length > 0 && (
          <div className="grid gap-2 mt-2">
            {message.mediaUrls.map((mediaUrl, idx) => {
              const mediaType = message.mediaTypes?.[idx] || (mediaUrl.includes("video") ? "video" : "image");
              return mediaType?.includes("video") ? (
                <video
                  key={idx}
                  src={mediaUrl}
                  controls
                  className="max-w-full rounded-lg max-h-48"
                />
              ) : (
                <img key={idx} src={mediaUrl} alt="media" className="max-w-full rounded-lg max-h-48" />
              );
            })}
          </div>
        )}

        {/* Reactions Display */}
        {Object.keys(reactions || {}).length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {Object.entries(reactions).map(([reaction, userIds]) => (
              <button
                key={reaction}
                onClick={() => onReact(reaction)}
                className={`px-2 py-1 rounded-full text-xs flex items-center gap-1 transition-all ${
                  userIds?.includes(message.uid)
                    ? isOwn
                      ? "bg-white/20"
                      : "bg-indigo-500/20"
                    : "bg-white/10 opacity-60"
                }`}
              >
                <span>{reaction}</span>
                {userIds?.length > 0 && <span className="text-xs">{userIds.length}</span>}
              </button>
            ))}
          </div>
        )}

        {/* Timestamp */}
        <p className="text-xs opacity-60 mt-1">
          {message.timestamp?.toDate?.()?.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }) || "now"}
        </p>
      </div>

      {/* Actions */}
      {showActions && (
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-all">
          <button
            onClick={() => setReactionPicker(reactionPicker === messageId ? null : messageId)}
            className="p-1.5 hover:bg-surface-container rounded-lg text-secondary hover:text-on-surface transition-all"
            title="React"
          >
            <SmilePlus size={14} />
          </button>
          {isOwn && (
            <button
              onClick={() => onDelete?.()}
              className="p-1.5 hover:bg-red-500/10 rounded-lg text-red-400 hover:text-red-500 transition-all"
              title="Delete"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      )}

      {/* Reaction Picker */}
      {reactionPicker === messageId && (
        <div className="absolute top-0 bg-surface-container border border-outline-variant/30 rounded-lg p-2 flex gap-1 flex-wrap z-10 shadow-lg max-w-xs">
          {REACTIONS.map((reaction) => (
            <button
              key={reaction}
              onClick={() => onReact(reaction)}
              className="text-lg hover:scale-125 transition-transform hover:bg-surface-container-high rounded p-1"
            >
              {reaction}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
