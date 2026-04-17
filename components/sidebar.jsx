"use client";

import {
  User,
  Sun,
  Moon,
  ChevronLeft,
  ChevronRight,
  Lock,
  MessageCircle,
  FolderKanban,
} from "lucide-react";
import { useTheme } from "./theme-provider";

export default function Sidebar({
  tab,
  setTab,
  user,
  role,
  collapsed,
  setCollapsed,
}) {
  const { theme, toggleTheme } = useTheme();
  const isAdmin = role === "admin";
  const hasAdminAccess = ["admin", "facilitator", "support"].includes(role);

  const allNavItems = [
    { key: "tasks", label: "Projects", Icon: FolderKanban, adminOnly: false },
    { key: "chat", label: "Chat", Icon: MessageCircle, adminOnly: false },
    { key: "admin", label: "Admin", Icon: Lock, adminOnly: true },
    { key: "profile", label: "Profile", Icon: User, adminOnly: false },
  ];

  const navItems = allNavItems.filter(
    (item) => !item.adminOnly || hasAdminAccess,
  );

  return (
    <aside
      className={`hidden md:flex flex-col h-screen bg-surface border-r border-outline-variant/20 transition-all duration-300 shrink-0 ${
        collapsed ? "w-[68px]" : "w-[240px]"
      }`}
    >
      {/* Logo */}
      <div
        className={`flex items-center h-16 border-b border-outline-variant/20 px-4 ${collapsed ? "justify-center" : "gap-3"}`}
      >
        <img
          src="/pearl-logo.png"
          alt="Pearl Labs"
          className="w-9 h-9 object-contain shrink-0"
        />
        {!collapsed && (
          <div className="flex items-baseline gap-1 min-w-0">
            <span className="font-headline text-lg font-bold tracking-tight text-brand-blue dark:text-white">
              Pearl
            </span>
            <span className="font-headline text-lg font-bold tracking-tight text-brand-orange">
              Labs
            </span>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 px-3 space-y-1">
        {navItems.map(({ key, label, Icon }) => {
          const active = tab === key;
          return (
            <button
              key={key}
              onClick={() => setTab(key)}
              title={collapsed ? label : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all group relative ${
                active
                  ? "bg-brand-blue text-white shadow-md shadow-brand-blue/20"
                  : "text-secondary hover:bg-surface-container-low hover:text-on-surface"
              } ${collapsed ? "justify-center" : ""}`}
            >
              <Icon
                size={18}
                strokeWidth={active ? 2.2 : 1.5}
                className="shrink-0"
              />
              {!collapsed && (
                <span className="text-sm font-body font-semibold">{label}</span>
              )}
              {active && !collapsed && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-brand-orange" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Section */}
      <div className="border-t border-outline-variant/20 p-3 space-y-2">
        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          title={
            collapsed
              ? theme === "dark"
                ? "Light mode"
                : "Dark mode"
              : undefined
          }
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-secondary hover:bg-surface-container-low hover:text-on-surface transition-all ${
            collapsed ? "justify-center" : ""
          }`}
        >
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          {!collapsed && (
            <span className="text-sm font-body">
              {theme === "dark" ? "Light mode" : "Dark mode"}
            </span>
          )}
        </button>

        {/* User */}
        <div
          className={`flex items-center gap-3 px-3 py-2.5 rounded-xl bg-surface-container-low ${
            collapsed ? "justify-center" : ""
          }`}
        >
          <div className="w-8 h-8 rounded-full overflow-hidden bg-brand-blue flex items-center justify-center shrink-0">
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt=""
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-white text-xs font-headline font-bold">
                {user?.name?.slice(0, 2).toUpperCase() || "PL"}
              </span>
            )}
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="text-sm font-body font-semibold text-on-surface truncate">
                {user?.name}
              </p>
              <p className="text-[10px] font-label text-secondary truncate">
                {user?.email}
              </p>
            </div>
          )}
        </div>

        {/* Collapse Toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-secondary/60 hover:bg-surface-container-low hover:text-secondary transition-all ${
            collapsed ? "justify-center" : ""
          }`}
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          {!collapsed && <span className="text-xs font-label">Collapse</span>}
        </button>
      </div>
    </aside>
  );
}
