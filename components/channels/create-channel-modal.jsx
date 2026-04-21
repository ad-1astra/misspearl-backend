"use client";

import { useState, useRef } from "react";
import { X, Upload, Sparkles } from "lucide-react";

export default function CreateChannelModal({ onClose, onCreate, isLoading }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState("");
  const [avatarPreview, setAvatarPreview] = useState("");
  const fileInputRef = useRef();

  const generateDefaultAvatar = () => {
    const colors = ["#6366f1", "#8b5cf6", "#06b6d4", "#ec4899", "#f59e0b"];
    const color = colors[Math.floor(Math.random() * colors.length)];
    const initial = name.charAt(0).toUpperCase() || "C";

    const svg = `<svg width="100" height="100" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:${color};stop-opacity:1" />
          <stop offset="100%" style="stop-color:${color}dd;stop-opacity:1" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" fill="url(#grad)"/>
      <text x="50" y="60" font-size="50" font-weight="bold" text-anchor="middle" fill="white" font-family="system-ui">${initial}</text>
    </svg>`;

    const dataUrl = `data:image/svg+xml;base64,${btoa(svg)}`;
    setAvatarPreview(dataUrl);
    setAvatarUrl(dataUrl);
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result;
      setAvatarPreview(dataUrl);
      setAvatarUrl(dataUrl);
    };
    reader.readAsDataURL(file);
  };

  const handleCreate = () => {
    if (!name.trim()) {
      alert("Please enter a channel name");
      return;
    }

    onCreate({
      name: name.trim(),
      description: description.trim(),
      isPrivate,
      avatarUrl: avatarUrl || avatarPreview,
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-surface rounded-2xl shadow-2xl max-w-md w-full p-6 border border-outline-variant/20">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-on-surface">Create New Channel</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-surface-container rounded-lg transition-all"
          >
            <X size={20} />
          </button>
        </div>

        {/* Avatar Preview */}
        <div className="flex justify-center mb-6">
          <div className="relative">
            <div className="w-24 h-24 rounded-2xl overflow-hidden bg-surface-container border-2 border-outline-variant/30 flex items-center justify-center">
              {avatarPreview ? (
                <img src={avatarPreview} alt="preview" className="w-full h-full object-cover" />
              ) : (
                <div className="text-secondary text-3xl">
                  {name.charAt(0).toUpperCase() || "C"}
                </div>
              )}
            </div>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="absolute bottom-0 right-0 bg-indigo-500 p-2 rounded-full text-white hover:bg-indigo-600 transition-all"
              title="Upload image"
            >
              <Upload size={16} />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
          </div>
        </div>

        {/* Quick Avatar Generator */}
        <button
          onClick={generateDefaultAvatar}
          disabled={!name.trim()}
          className="w-full mb-4 px-4 py-2 bg-indigo-500/20 text-indigo-400 rounded-lg text-sm font-semibold hover:bg-indigo-500/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
        >
          <Sparkles size={16} />
          Generate Avatar
        </button>

        {/* Name Input */}
        <div className="mb-4">
          <label className="text-xs font-semibold text-secondary mb-2 block">Channel Name *</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Design Team, Product Launch"
            className="w-full px-3 py-2.5 bg-surface-container border border-outline-variant/30 rounded-xl text-on-surface placeholder:text-secondary/50 focus:outline-none focus:border-indigo-400 transition-all"
          />
        </div>

        {/* Description Input */}
        <div className="mb-4">
          <label className="text-xs font-semibold text-secondary mb-2 block">Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What's this channel about?"
            rows={3}
            className="w-full px-3 py-2.5 bg-surface-container border border-outline-variant/30 rounded-xl text-on-surface placeholder:text-secondary/50 focus:outline-none focus:border-indigo-400 transition-all resize-none"
          />
        </div>

        {/* Private Toggle */}
        <div className="mb-6 flex items-center gap-3">
          <input
            type="checkbox"
            id="private"
            checked={isPrivate}
            onChange={(e) => setIsPrivate(e.target.checked)}
            className="w-4 h-4 rounded cursor-pointer"
          />
          <label htmlFor="private" className="text-sm text-on-surface cursor-pointer">
            Make this a private channel (invite-only)
          </label>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2.5 bg-surface-container border border-outline-variant/30 rounded-xl text-on-surface font-semibold hover:bg-surface-container/80 transition-all"
          >
            Cancel
          </button>
          <button
            onClick={handleCreate}
            disabled={isLoading || !name.trim()}
            className="flex-1 px-4 py-2.5 bg-indigo-500 text-white rounded-xl font-semibold hover:bg-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {isLoading ? "Creating..." : "Create Channel"}
          </button>
        </div>
      </div>
    </div>
  );
}
