export function TypingIndicator({ typingUsers, onlineUsers }) {
  if (!typingUsers || Object.keys(typingUsers).length === 0) return null;

  const typingNames = Object.values(typingUsers).join(", ");
  const count = Object.keys(typingUsers).length;

  return (
    <div className="px-4 py-2 text-xs text-secondary flex items-center gap-2">
      <span className="italic">{typingNames} {count === 1 ? "is" : "are"} typing...</span>
      <div className="flex gap-1">
        <div className="w-1.5 h-1.5 bg-secondary rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
        <div className="w-1.5 h-1.5 bg-secondary rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
        <div className="w-1.5 h-1.5 bg-secondary rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
      </div>
    </div>
  );
}

export function OnlineIndicator({ onlineUsers, currentUserId }) {
  const otherUsers = Object.values(onlineUsers).filter(u => u.userId !== currentUserId);
  if (otherUsers.length === 0) return null;

  return (
    <div className="px-4 py-1.5 text-xs text-secondary border-b border-outline-variant/10">
      {otherUsers.length} {otherUsers.length === 1 ? "user" : "users"} online
    </div>
  );
}
