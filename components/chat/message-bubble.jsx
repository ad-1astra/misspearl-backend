import { Reply, Trash2, SmilePlus, MessageSquareText } from "lucide-react";
import { QUICK_REACTIONS } from "./constants";
import {
  getAvatarColor,
  getInitials,
  getReplyPreviewText,
  linkifyText,
} from "./utils";
import {
  StandupBubble,
  AnnouncementBubble,
  RequestBubble,
  TaskBubble,
} from "./bubbles";

export default function MessageBubble({
  m,
  user,
  avatarMap = {},
  onReply,
  onDelete,
  onReact,
  onOpenThread,
  onUpdateTaskStage,
  showReactionPicker,
  setShowReactionPicker,
  reactionRef,
  role,
}) {
  const own = m.uid === user.id;
  const isSpecial =
    m.postType === "standup" ||
    m.postType === "announcement" ||
    m.postType === "request" ||
    m.postType === "task";
  const avatarColor = getAvatarColor(m.from);
  const initials = getInitials(m.from);
  const avatarUrl = avatarMap[m.uid];

  return (
    <div
      className={`group flex ${own ? "justify-end" : "justify-start"} items-end gap-1.5`}
    >
      {/* Avatar (other's messages) */}
      {!own &&
        (avatarUrl ? (
          <img
            src={avatarUrl}
            alt={m.from}
            className="w-7 h-7 rounded-full object-cover shrink-0 mb-0.5"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div
            className={`w-7 h-7 rounded-full ${avatarColor} flex items-center justify-center shrink-0 mb-0.5`}
          >
            <span className="text-[10px] font-bold text-white">{initials}</span>
          </div>
        ))}

      {/* Left-side actions (own messages) — desktop only */}
      {own && (
        <div className="hidden md:flex opacity-0 group-hover:opacity-100 self-center items-center gap-0.5 transition-all">
          <button
            onClick={() => onOpenThread(m)}
            className="p-1.5 rounded-full hover:bg-surface-container text-secondary hover:text-on-surface transition-all"
            title="Thread"
          >
            <MessageSquareText size={13} />
          </button>
          <button
            onClick={() =>
              setShowReactionPicker(showReactionPicker === m.id ? null : m.id)
            }
            className="p-1.5 rounded-full hover:bg-surface-container text-secondary hover:text-on-surface transition-all"
            title="React"
          >
            <SmilePlus size={13} />
          </button>
          <button
            onClick={() => onReply(m)}
            className="p-1.5 rounded-full hover:bg-brand-blue/10 text-secondary hover:text-brand-blue transition-all"
            title="Reply"
          >
            <Reply size={13} />
          </button>
          <button
            onClick={() => onDelete(m)}
            className="p-1.5 rounded-full hover:bg-red-500/10 text-red-400 hover:text-red-500 transition-all"
            title="Delete"
          >
            <Trash2 size={13} />
          </button>
        </div>
      )}

      {/* Message content */}
      <div className="relative max-w-[80%] sm:max-w-[65%] min-w-0">
        <div
          className={
            isSpecial
              ? ""
              : own
                ? "bg-brand-blue text-white rounded-2xl rounded-br-md px-4 py-2.5"
                : "bg-surface-container rounded-2xl rounded-bl-md text-on-surface px-4 py-2.5"
          }
        >
          {!own && !isSpecial && (
            <p className="text-[10px] font-label font-bold text-brand-orange mb-0.5">
              {m.from}
            </p>
          )}
          {!own && isSpecial && (
            <p className="text-[10px] font-label font-bold text-brand-orange mb-1">
              {m.from}
            </p>
          )}

          {/* Quoted reply */}
          {m.replyTo && (
            <div
              className={`mb-2 pl-2.5 border-l-2 rounded-r-lg py-1.5 px-2 ${
                isSpecial
                  ? "border-white/30 bg-white/10"
                  : own
                    ? "border-white/40 bg-white/10"
                    : "border-brand-orange/40 bg-brand-orange/5"
              }`}
            >
              <p
                className={`text-[10px] font-label font-bold ${own || isSpecial ? "text-white/90" : "text-brand-orange"}`}
              >
                {m.replyTo.from}
              </p>
              <p
                className={`text-[11px] font-body line-clamp-2 ${own || isSpecial ? "text-white/80" : "text-secondary"}`}
              >
                {getReplyPreviewText(m.replyTo)}
              </p>
            </div>
          )}

          {m.postType === "standup" ? (
            <StandupBubble msg={m} own={own} />
          ) : m.postType === "announcement" ? (
            <AnnouncementBubble msg={m} own={own} />
          ) : m.postType === "request" ? (
            <RequestBubble msg={m} own={own} />
          ) : m.postType === "task" ? (
            <TaskBubble
              msg={m}
              own={own}
              avatarMap={avatarMap}
              role={role}
              onUpdateTaskStage={onUpdateTaskStage}
            />
          ) : (
            <>
              {m.text && (
                <p className="text-[13px] font-body leading-relaxed">
                  {(() => {
                    const parts = linkifyText(m.text);
                    if (!parts || typeof parts === "string") return m.text;
                    return parts.map((p) =>
                      p.type === "link" ? (
                        <a
                          key={p.key}
                          href={p.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`underline break-all ${own ? "text-white/90 hover:text-white" : "text-sky-400 hover:text-sky-300"}`}
                        >
                          {p.url}
                        </a>
                      ) : (
                        <span key={p.key}>{p.value}</span>
                      ),
                    );
                  })()}
                </p>
              )}
            </>
          )}

          {/* Timestamp + thread count */}
          <div
            className={`flex items-center gap-2 mt-1 ${own ? "justify-end" : ""}`}
          >
            <p
              className={`text-[10px] font-label ${isSpecial ? "text-secondary" : own ? "text-white/70" : "text-secondary"}`}
            >
              {m.time}
            </p>
            {(m.threadCount || 0) > 0 && (
              <button
                onClick={() => onOpenThread(m)}
                className={`text-[10px] font-label font-semibold flex items-center gap-0.5 ${own ? "text-white/80 hover:text-white" : "text-sky-400 hover:text-sky-300"}`}
              >
                <MessageSquareText size={10} />
                {m.threadCount} {m.threadCount === 1 ? "reply" : "replies"}
              </button>
            )}
          </div>
        </div>

        {/* Reactions display */}
        {m.reactions && Object.keys(m.reactions).length > 0 && (
          <div
            className={`flex flex-wrap gap-1 mt-1 ${own ? "justify-end" : ""}`}
          >
            {Object.entries(m.reactions).map(([emoji, users]) => (
              <button
                key={emoji}
                onClick={() => onReact(m.id, emoji)}
                className={`flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[11px] border transition-all ${
                  users.includes(user.id)
                    ? "bg-brand-blue/10 border-brand-blue/30"
                    : "bg-surface-container-low border-outline-variant/15 hover:bg-surface-container"
                }`}
              >
                <span>{emoji}</span>
                <span className="text-[10px] text-on-surface/80">
                  {users.length}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Reaction picker */}
        {showReactionPicker === m.id && (
          <div
            ref={reactionRef}
            className={`absolute ${own ? "right-0" : "left-0"} bottom-full mb-1 bg-surface border border-outline-variant/20 rounded-xl shadow-xl px-2 py-1.5 flex gap-1 z-30`}
          >
            {QUICK_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                onClick={() => onReact(m.id, emoji)}
                className="hover:scale-125 transition-transform text-lg p-0.5"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}

        {/* Mobile action buttons — below the message */}
        <div
          className={`flex md:hidden items-center gap-1 mt-1 ${own ? "justify-end" : "justify-start"}`}
        >
          <button
            onClick={() =>
              setShowReactionPicker(showReactionPicker === m.id ? null : m.id)
            }
            className="p-1 rounded-full text-secondary active:bg-surface-container transition-all"
            title="React"
          >
            <SmilePlus size={14} />
          </button>
          <button
            onClick={() => onReply(m)}
            className="p-1 rounded-full text-secondary active:bg-brand-blue/10 active:text-brand-blue transition-all"
            title="Reply"
          >
            <Reply size={14} />
          </button>
          <button
            onClick={() => onOpenThread(m)}
            className="p-1 rounded-full text-secondary active:bg-surface-container transition-all"
            title="Thread"
          >
            <MessageSquareText size={14} />
          </button>
          {own && (
            <button
              onClick={() => onDelete(m)}
              className="p-1 rounded-full text-red-400 active:bg-red-500/10 active:text-red-500 transition-all"
              title="Delete"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Right-side actions (other's messages) — desktop only */}
      {!own && (
        <div className="hidden md:flex opacity-0 group-hover:opacity-100 self-center items-center gap-0.5 transition-all">
          <button
            onClick={() =>
              setShowReactionPicker(showReactionPicker === m.id ? null : m.id)
            }
            className="p-1.5 rounded-full hover:bg-surface-container text-secondary hover:text-on-surface transition-all"
            title="React"
          >
            <SmilePlus size={13} />
          </button>
          <button
            onClick={() => onReply(m)}
            className="p-1.5 rounded-full hover:bg-brand-blue/10 text-secondary hover:text-brand-blue transition-all"
            title="Reply"
          >
            <Reply size={13} />
          </button>
          <button
            onClick={() => onOpenThread(m)}
            className="p-1.5 rounded-full hover:bg-surface-container text-secondary hover:text-on-surface transition-all"
            title="Thread"
          >
            <MessageSquareText size={13} />
          </button>
        </div>
      )}

      {/* Avatar (own messages) */}
      {own && (
        <div
          className={`w-7 h-7 rounded-full ${avatarColor} flex items-center justify-center shrink-0 mb-0.5`}
        >
          <span className="text-[10px] font-bold text-white">{initials}</span>
        </div>
      )}
    </div>
  );
}
