import { MessageCircle, Flame } from "lucide-react";
import { FILTER_TABS } from "./constants";

export function ChatHeader({ streak, postedToday }) {
  return (
    <div className="px-3 sm:px-5 py-2.5 sm:py-3.5 border-b border-outline-variant/20 flex items-center gap-2 sm:gap-3 bg-surface/50 backdrop-blur-sm shrink-0">
      <div className="w-8 h-8 rounded-lg bg-brand-blue flex items-center justify-center shrink-0">
        <MessageCircle size={14} className="text-white" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-headline font-bold text-on-surface">
          Pearl Labs Chat
        </p>
        <p className="text-[11px] font-label text-secondary">Team chatroom</p>
      </div>
      <div
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border ${
          streak > 0
            ? "bg-orange-500/10 border-orange-500/20"
            : "bg-surface-container-low border-outline-variant/20"
        }`}
      >
        <Flame
          size={14}
          className={streak > 0 ? "text-orange-500" : "text-secondary"}
        />
        <span
          className={`text-xs font-headline font-bold ${streak > 0 ? "text-orange-500" : "text-secondary"}`}
        >
          {streak}
        </span>
        {postedToday && (
          <span
            className="w-1.5 h-1.5 rounded-full bg-green-500"
            title="Posted today"
          />
        )}
      </div>
    </div>
  );
}

export function FilterTabs({
  filter,
  setFilter,
  msgs,
  scope,
  setScope,
  isAdmin,
}) {
  return (
    <div className="px-4 py-2 border-b border-outline-variant/10 flex items-center gap-1.5 overflow-x-auto shrink-0 bg-surface/30 backdrop-blur-sm">
      {FILTER_TABS.map(({ key, label }) => (
        <button
          key={key}
          onClick={() => setFilter(key)}
          className={`px-3 py-1.5 rounded-full text-[11px] font-label font-semibold whitespace-nowrap transition-all ${
            filter === key
              ? "bg-brand-orange text-white shadow-sm"
              : "bg-surface-container-low text-secondary hover:bg-surface-container hover:text-on-surface"
          }`}
        >
          {label}
          {key !== "all" &&
            (() => {
              const count = msgs.filter((m) => m.postType === key).length;
              return count > 0 ? (
                <span
                  className={`ml-1 text-[10px] ${filter === key ? "text-white/90" : "text-secondary"}`}
                >
                  ({count})
                </span>
              ) : null;
            })()}
        </button>
      ))}
      {/* Scope toggle */}
      <div className="ml-auto flex items-center shrink-0">
        <div className="flex bg-surface-container-low rounded-full p-0.5 border border-outline-variant/10">
          <button
            onClick={() => setScope("mine")}
            className={`px-2.5 py-1 rounded-full text-[10px] font-label font-bold transition-all ${
              scope === "mine"
                ? "bg-brand-blue text-white shadow-sm"
                : "text-secondary hover:text-on-surface"
            }`}
          >
            Mine
          </button>
          {isAdmin && (
            <button
              onClick={() => setScope("all")}
              className={`px-2.5 py-1 rounded-full text-[10px] font-label font-bold transition-all ${
                scope === "all"
                  ? "bg-brand-blue text-white shadow-sm"
                  : "text-secondary hover:text-on-surface"
              }`}
            >
              All
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function ReplyPreview({ replyTo, onClear }) {
  const { getReplyPreviewText } = require("./utils");
  const { X } = require("lucide-react");
  return (
    <div className="px-4 py-2 border-t border-outline-variant/20 flex items-center gap-3 bg-brand-blue/5">
      <div className="w-1 h-10 rounded-full bg-brand-orange shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-[10px] font-label font-bold text-brand-orange">
          Replying to {replyTo.from}
        </p>
        <p className="text-[11px] font-body text-secondary truncate">
          {getReplyPreviewText(replyTo)}
        </p>
      </div>
      <button
        onClick={onClear}
        className="p-1.5 rounded-full hover:bg-surface-container transition-colors text-secondary shrink-0"
      >
        <X size={14} />
      </button>
    </div>
  );
}
