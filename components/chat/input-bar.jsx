import { Send, ChevronDown } from "lucide-react";

export function InputBar({
  postType,
  setPostType,
  showTypeMenu,
  setShowTypeMenu,
  availablePostTypes,
  currentType,
  input,
  setInput,
  send,
  sending,
  typeMenuRef,
  onType,
}) {
  const handleInputChange = (e) => {
    setInput(e.target.value);
    if (onType) onType(true);
  };

  return (
    <>
      {/* Input bar */}
      <div className="px-2 sm:px-4 py-2 sm:py-3 border-t border-outline-variant/20 flex gap-1.5 sm:gap-2 items-center bg-surface shrink-0">
        <div className="relative shrink-0" ref={typeMenuRef}>
          <button
            onClick={() => setShowTypeMenu(!showTypeMenu)}
            className={`flex items-center gap-1 px-2 sm:px-2.5 py-2 rounded-xl text-xs font-label font-semibold transition-all border ${
              postType === "message"
                ? "border-outline-variant/20 text-secondary hover:bg-surface-container-low"
                : postType === "standup"
                  ? "border-green-500/30 bg-green-500/10 text-green-600 dark:text-green-400"
                  : postType === "request"
                    ? "border-purple-500/30 bg-purple-500/10 text-purple-600 dark:text-purple-400"
                    : postType === "task"
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                      : "border-brand-orange/30 bg-brand-orange/10 text-brand-orange"
            }`}
          >
            <currentType.Icon size={14} />
            <span className="hidden sm:inline">{currentType.label}</span>
            <ChevronDown size={12} />
          </button>
          {showTypeMenu && (
            <div className="absolute bottom-full left-0 mb-2 bg-surface border border-outline-variant/20 rounded-xl shadow-xl overflow-hidden z-20 min-w-[160px]">
              {availablePostTypes.map(({ key, label, Icon, color }) => (
                <button
                  key={key}
                  onClick={() => {
                    setPostType(key);
                    setShowTypeMenu(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-left text-sm font-body hover:bg-surface-container-low transition-colors ${postType === key ? "bg-surface-container-low font-semibold" : ""}`}
                >
                  <Icon size={15} className={color} />
                  <span className="text-on-surface">{label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {postType === "message" && (
          <input
            value={input}
            onChange={handleInputChange}
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && send()}
            placeholder="Type a message..."
            className="flex-1 px-4 py-2.5 bg-surface-container-low border border-outline-variant/20 rounded-full text-sm font-body text-on-surface placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-brand-orange/30 transition-all"
          />
        )}

        {postType !== "message" && <div className="flex-1" />}

        <button
          onClick={send}
          disabled={sending}
          className="min-w-[36px] w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-brand-orange text-white flex items-center justify-center hover:bg-brand-orange/90 active:scale-95 transition-all shrink-0 disabled:opacity-50"
        >
          <Send size={15} />
        </button>
      </div>
    </>
  );
}
