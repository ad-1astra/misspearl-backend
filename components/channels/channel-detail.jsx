"use client";

import { useState, useEffect, useRef } from "react";
import {
  Send,
  Heart,
  MessageCircle,
  Trash2,
  Image as ImageIcon,
  Video,
  Smile,
  ChevronDown,
  Copy,
  Users,
  Settings,
} from "lucide-react";
import {
  sendChannelMessage,
  addReactionToMessage,
  removeReactionFromMessage,
  deleteChannelMessage,
  subscribeToChannelMessages,
  leaveChannel,
} from "@/lib/channels-helpers.mjs";
import ChannelMessageBubble from "./channel-message-bubble";

const REACTIONS = ["❤️", "😂", "😮", "😢", "🔥", "👏", "🎉", "✨"];

export default function ChannelDetail({ channel, user, db, onBack, onLeave }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [mediaUrls, setMediaUrls] = useState([]);
  const [reactionPicker, setReactionPicker] = useState(null);
  const [showMembersList, setShowMembersList] = useState(false);
  const [showReplyTo, setShowReplyTo] = useState(null);
  const bottomRef = useRef();
  const mediaInputRef = useRef();

  // Subscribe to messages
  useEffect(() => {
    if (!db || !channel?.id) return;

    const unsubscribe = subscribeToChannelMessages(db, channel.id, (msgs) => {
      setMessages(msgs);
    });

    return () => unsubscribe();
  }, [db, channel?.id]);

  // Auto-scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async () => {
    if (!input.trim() && mediaUrls.length === 0) return;

    setSending(true);
    try {
      await sendChannelMessage(db, channel.id, {
        uid: user.id,
        from: user.displayName || user.email,
        text: input.trim(),
        mediaUrls,
        mediaTypes: mediaUrls.map((url) => url.type),
      });

      setInput("");
      setMediaUrls([]);
      setShowReplyTo(null);
    } catch (error) {
      console.error("Error sending message:", error);
      alert("Failed to send message");
    } finally {
      setSending(false);
    }
  };

  const handleAddMedia = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result;
      const type = file.type.startsWith("video") ? "video" : "image";
      setMediaUrls([...mediaUrls, { url: dataUrl, type }]);
    };
    reader.readAsDataURL(file);
  };

  const handleReact = async (messageId, reaction) => {
    try {
      const message = messages.find((m) => m.id === messageId);
      const hasReacted = message?.reactions?.[reaction]?.includes(user.id);

      if (hasReacted) {
        await removeReactionFromMessage(db, channel.id, messageId, reaction, user.id);
      } else {
        await addReactionToMessage(db, channel.id, messageId, reaction, user.id);
      }
      setReactionPicker(null);
    } catch (error) {
      console.error("Error reacting:", error);
    }
  };

  const handleDelete = async (messageId) => {
    if (!confirm("Delete this message?")) return;

    try {
      await deleteChannelMessage(db, channel.id, messageId);
    } catch (error) {
      console.error("Error deleting message:", error);
    }
  };

  const handleLeaveChannel = async () => {
    if (!confirm("Leave this channel?")) return;

    try {
      await leaveChannel(db, channel.id, user.id);
      onLeave?.();
    } catch (error) {
      console.error("Error leaving channel:", error);
    }
  };

  return (
    <div className="flex flex-col h-full bg-surface overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-outline-variant/20">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <button onClick={onBack} className="text-secondary hover:text-on-surface transition">
            ← Back
          </button>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-on-surface truncate">{channel.name}</h3>
            <p className="text-xs text-secondary">{channel.memberCount || 0} members</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowMembersList(!showMembersList)}
            className="p-2 hover:bg-surface-container rounded-lg transition-all"
            title="Members"
          >
            <Users size={18} />
          </button>
          <button
            onClick={handleLeaveChannel}
            className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg transition-all"
            title="Leave Channel"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-secondary text-center">
            <div>
              <MessageCircle size={32} className="mx-auto mb-2 opacity-30" />
              <p>No messages yet. Start the conversation!</p>
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <ChannelMessageBubble
              key={msg.id}
              message={msg}
              isOwn={msg.uid === user.id}
              onReact={(reaction) => handleReact(msg.id, reaction)}
              onDelete={() => handleDelete(msg.id)}
              reactions={msg.reactions || {}}
              reactionPicker={reactionPicker}
              setReactionPicker={setReactionPicker}
              messageId={msg.id}
            />
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {/* Media Preview */}
      {mediaUrls.length > 0 && (
        <div className="px-4 py-2 border-t border-outline-variant/20 bg-surface-container/30 flex gap-2 overflow-x-auto">
          {mediaUrls.map((media, idx) => (
            <div key={idx} className="relative">
              {media.type === "image" ? (
                <img
                  src={media.url}
                  alt="preview"
                  className="h-16 w-16 rounded-lg object-cover"
                />
              ) : (
                <video
                  src={media.url}
                  className="h-16 w-16 rounded-lg object-cover"
                />
              )}
              <button
                onClick={() => setMediaUrls(mediaUrls.filter((_, i) => i !== idx))}
                className="absolute -top-2 -right-2 bg-red-500 rounded-full p-1 text-white"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Input Bar */}
      <div className="px-4 py-3 border-t border-outline-variant/20 flex gap-2 items-end">
        <button
          onClick={() => mediaInputRef.current?.click()}
          className="p-2 hover:bg-surface-container rounded-lg text-secondary hover:text-on-surface transition-all"
          title="Add media"
        >
          <ImageIcon size={18} />
        </button>
        <input
          ref={mediaInputRef}
          type="file"
          accept="image/*,video/*"
          onChange={handleAddMedia}
          className="hidden"
        />

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === "Enter" && !e.shiftKey && handleSendMessage()}
          placeholder="Message..."
          className="flex-1 px-3 py-2.5 bg-surface-container border border-outline-variant/30 rounded-xl text-on-surface placeholder:text-secondary/50 focus:outline-none focus:border-indigo-400 transition-all"
        />

        <button
          onClick={handleSendMessage}
          disabled={sending || (!input.trim() && mediaUrls.length === 0)}
          className="p-2.5 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          title="Send"
        >
          <Send size={18} />
        </button>
      </div>
    </div>
  );
}
