"use client";

import { User, MessageCircle, FolderKanban, ShieldCheck } from "lucide-react";

export default function BottomNav({ tab, setTab, role }) {
  const isAdmin = ["admin", "facilitator", "support"].includes(role);

  const tabs = [
    { key: "tasks", label: "Projects", Icon: FolderKanban },
    { key: "chat", label: "Chat", Icon: MessageCircle },
    ...(isAdmin ? [{ key: "admin", label: "Admin", Icon: ShieldCheck }] : []),
    { key: "profile", label: "Profile", Icon: User },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 h-14 sm:h-16 bg-surface/80 backdrop-blur-xl border-t border-outline-variant/20 flex items-center justify-around z-50 md:hidden safe-bottom">
      {tabs.map(({ key, label, Icon }) => {
        const active = tab === key;
        return (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex flex-col items-center gap-0.5 px-2 py-2 transition-all min-w-0 ${
              active
                ? "text-brand-orange"
                : "text-secondary hover:text-on-surface"
            }`}
          >
            <Icon size={20} strokeWidth={active ? 2.5 : 1.5} />
            <span className="text-[9px] font-label font-semibold truncate">
              {label}
            </span>
            {active && <div className="w-1 h-1 rounded-full bg-brand-orange" />}
          </button>
        );
      })}
    </div>
  );
}
