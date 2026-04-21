"use client";

import { useState, useEffect } from "react";
import ThemeProvider from "@/components/theme-provider";
import SplashScreen from "@/components/splash-screen";
import AuthScreen from "@/components/auth-screen";
import Sidebar from "@/components/sidebar";
import HomeTab from "@/components/home-tab";
import ChatTab from "@/components/chat-tab";
import PrivateChatTab from "@/components/chat/private-chat-tab";
import ProfileTab from "@/components/profile-tab";
import BottomNav from "@/components/bottom-nav";
import AdminPanel from "@/components/admin-panel";
import { AuthProvider, useAuth } from "@/lib/auth-context";
import { db as firestoreDb } from "@/lib/firebase";
import { requestPermission } from "@/lib/notifications";

function AppContent() {
  const { user, loading, logout, role, effectiveRole, userStatus } = useAuth();
  const [splash, setSplash] = useState(true);
  const [tab, setTab] = useState("home");

  // DEBUG: Log auth state
  useEffect(() => {
    console.log("📱 App State:", { user: user?.id, loading, userStatus });
  }, [user, loading, userStatus]);

  // Request browser notification permission once user is authenticated
  useEffect(() => {
    if (user && userStatus === "approved") {
      requestPermission();
    }
  }, [user, userStatus]);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const tabLabels = {
    home: "Home",
    chat: "Chat",
    "private-chat": "DMs",
    profile: "Profile",
    admin: "Admin",
  };

  return (
    <div className="bg-background min-h-screen font-body">
      {splash && <SplashScreen onDone={() => setSplash(false)} />}
      {loading ? null : !user ? (
        <AuthScreen />
      ) : userStatus === "pending" ? (
        <div className="min-h-screen bg-background flex items-center justify-center p-6">
          <div className="text-center max-w-sm">
            <div className="w-16 h-16 rounded-full bg-brand-orange/10 flex items-center justify-center mx-auto mb-5">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-brand-orange"
              >
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </div>
            <h2 className="font-headline text-xl font-bold text-on-surface mb-2">
              Access Pending
            </h2>
            <p className="text-sm font-body text-secondary leading-relaxed mb-6">
              Your request to join Pearl Labs has been submitted. An admin will
              review and approve your access shortly.
            </p>
            <button
              onClick={logout}
              className="px-6 py-2.5 bg-surface border border-outline-variant/30 rounded-xl text-sm font-headline font-bold text-secondary hover:text-on-surface transition-all"
            >
              Sign Out
            </button>
          </div>
        </div>
      ) : userStatus === "denied" ? (
        <div className="min-h-screen bg-background flex items-center justify-center p-6">
          <div className="text-center max-w-sm">
            <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-5">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-red-500"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="15" y1="9" x2="9" y2="15" />
                <line x1="9" y1="9" x2="15" y2="15" />
              </svg>
            </div>
            <h2 className="font-headline text-xl font-bold text-on-surface mb-2">
              Access Denied
            </h2>
            <p className="text-sm font-body text-secondary leading-relaxed mb-6">
              Your access request was not approved. Contact an admin if you
              believe this is a mistake.
            </p>
            <button
              onClick={logout}
              className="px-6 py-2.5 bg-surface border border-outline-variant/30 rounded-xl text-sm font-headline font-bold text-secondary hover:text-on-surface transition-all"
            >
              Sign Out
            </button>
          </div>
        </div>
      ) : (
        <div className="flex h-screen overflow-hidden">
          {/* Desktop Sidebar */}
          <Sidebar
            tab={tab}
            setTab={setTab}
            user={user}
            role={effectiveRole}
            collapsed={sidebarCollapsed}
            setCollapsed={setSidebarCollapsed}
          />

          {/* Main Content */}
          <main className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
            {/* Mobile Header */}
            <header className="md:hidden flex items-center justify-between h-12 sm:h-14 px-3 sm:px-4 border-b border-outline-variant/20 bg-surface/80 backdrop-blur-sm shrink-0">
              <div className="flex items-baseline gap-1">
                <span className="font-headline text-base font-bold tracking-tight text-brand-orange dark:text-white">
                  WAVES
                </span>
              </div>
              <span className="text-xs sm:text-sm font-headline font-semibold text-on-surface">
                {tabLabels[tab]}
              </span>
            </header>

            {/* Content Area */}
            <div className="flex-1 overflow-hidden pb-16 md:pb-0">
              {tab === "home" && (
                <HomeTab user={user} onNavigateToChat={() => setTab("chat")} db={firestoreDb} />
              )}
              {tab === "chat" && (
                <ChatTab user={user} db={firestoreDb} role={effectiveRole} />
              )}
              {tab === "private-chat" && (
                <PrivateChatTab 
                  user={user} 
                  db={firestoreDb}
                />
              )}
              {tab === "profile" && (
                <ProfileTab user={user} onSignOut={logout} db={firestoreDb} />
              )}
              {tab === "admin" &&
                ["admin", "facilitator", "support"].includes(effectiveRole) && (
                  <AdminPanel user={user} db={firestoreDb} />
                )}
            </div>
          </main>

          {/* Mobile Bottom Nav */}
          <BottomNav tab={tab} setTab={setTab} role={effectiveRole} />
        </div>
      )}
    </div>
  );
}

export default function PearlLabApp() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  );
}
