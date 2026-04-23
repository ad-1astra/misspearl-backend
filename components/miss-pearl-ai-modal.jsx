"use client";

import { useState, useRef, useEffect } from "react";

export default function MissPearlAIModal({ onClose }) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const [connected, setConnected] = useState(false);

  // Check if API is available
  useEffect(() => {
    const checkConnection = async () => {
      try {
        const res = await fetch("http://localhost:8000/health", { mode: "cors" });
        if (res.ok) setConnected(true);
      } catch (err) {
        setConnected(false);
      }
    };
    checkConnection();
  }, []);

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendMessage(e) {
    e.preventDefault();
    if (!input.trim() || loading) return;

    setLoading(true);
    const userMsg = { role: "user", content: input };
    setMessages((msgs) => [...msgs, userMsg]);
    setInput("");

    try {
      const res = await fetch("http://localhost:8000/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        mode: "cors",
        body: JSON.stringify({ message: input.trim(), history: messages }),
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setMessages((msgs) => [...msgs, { role: "ai", content: data.reply || "Well, that's odd!" }]);
    } catch (err) {
      setMessages((msgs) => [
        ...msgs,
        {
          role: "ai",
          content:
            "Well bless your heart! I'm having trouble connecting to my brain right now. Make sure the Miss Pearl backend is running on http://localhost:8000",
        },
      ]);
    }
    setLoading(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-2 sm:p-4 backdrop-blur-sm">
      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-hidden flex flex-col border border-slate-700/50">
        {/* Header with Close Button */}
        <div className="sticky top-0 bg-gradient-to-r from-violet-900/40 to-indigo-900/40 border-b border-slate-700/50 backdrop-blur-md px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-3 flex-1">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-violet-400 to-indigo-500 flex items-center justify-center text-white font-bold text-xs sm:text-sm flex-shrink-0">
              💎
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-white truncate">Miss Pearl AI</h2>
              <p className="text-[11px] sm:text-xs text-slate-400">
                {connected ? "✓ Connected" : "⚠ Not Connected"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex-shrink-0 w-7 h-7 sm:w-8 sm:h-8 rounded-full hover:bg-slate-700/50 flex items-center justify-center text-slate-400 hover:text-white transition-all ml-2"
          >
            ✕
          </button>
        </div>

        {/* AI Face SVG - Responsive */}
        <div className="hidden sm:flex justify-center py-3 px-4 border-b border-slate-700/30 bg-slate-800/30">
          <svg
            viewBox="0 0 220 220"
            xmlns="http://www.w3.org/2000/svg"
            className="w-16 h-16 sm:w-20 sm:h-20"
          >
            {/* Face base */}
            <circle cx="110" cy="110" r="100" fill="#F8F4EE" stroke="#0A0A0A" strokeWidth="3" />
            {/* Eyes */}
            <ellipse cx="80" cy="95" rx="20" ry="22" fill="white" stroke="#0A0A0A" strokeWidth="2.5" />
            <ellipse cx="140" cy="95" rx="20" ry="22" fill="white" stroke="#0A0A0A" strokeWidth="2.5" />
            <circle cx="82" cy="100" r="10" fill="#0A0A0A" />
            <circle cx="142" cy="100" r="10" fill="#0A0A0A" />
            <circle cx="86" cy="95" r="3.5" fill="white" />
            <circle cx="146" cy="95" r="3.5" fill="white" />
            {/* Cheeks */}
            <ellipse cx="55" cy="120" rx="18" ry="12" fill="#F5A0A0" opacity="0.3" />
            <ellipse cx="165" cy="120" rx="18" ry="12" fill="#F5A0A0" opacity="0.3" />
            {/* Mouth */}
            <g transform="translate(110,145)">
              <path d="M-18,0 Q0,8 18,0" stroke="#0A0A0A" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            </g>
          </svg>
        </div>

        {/* Messages Container - Responsive */}
        <div className="flex-1 overflow-y-auto px-3 sm:px-4 py-3 sm:py-4 space-y-2 sm:space-y-3 scrollbar-hide">
          {messages.length === 0 && (
            <div className="h-full flex items-center justify-center text-slate-500 text-center text-xs sm:text-sm px-4">
              <p>
                {connected
                  ? "💬 Say hello to Miss Pearl! Ask her anything..."
                  : "⚠️ Waiting for Miss Pearl... (Check if backend is running)"}
              </p>
            </div>
          )}

          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-xs sm:max-w-sm px-3 sm:px-4 py-2 sm:py-3 rounded-lg text-xs sm:text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-violet-600/80 text-white rounded-br-none"
                    : "bg-slate-700/60 text-slate-100 rounded-bl-none border border-slate-600/50"
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-slate-700/60 text-slate-300 px-4 py-3 rounded-lg rounded-bl-none border border-slate-600/50">
                <div className="flex gap-1">
                  <span className="animate-bounce" style={{ animationDelay: "0s" }}>
                    ●
                  </span>
                  <span className="animate-bounce" style={{ animationDelay: "0.2s" }}>
                    ●
                  </span>
                  <span className="animate-bounce" style={{ animationDelay: "0.4s" }}>
                    ●
                  </span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area - Responsive */}
        <div className="border-t border-slate-700/50 bg-slate-800/50 backdrop-blur-md px-3 sm:px-4 py-2 sm:py-3">
          <form onSubmit={sendMessage} className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Miss Pearl..."
              disabled={loading || !connected}
              className="flex-1 bg-slate-700/50 border border-slate-600/50 rounded-lg px-3 sm:px-4 py-2 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-500/80 focus:ring-1 focus:ring-violet-500/30 disabled:opacity-50 transition-all"
            />
            <button
              type="submit"
              disabled={loading || !connected || !input.trim()}
              className="bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:from-slate-600 disabled:to-slate-600 text-white px-3 sm:px-4 py-2 rounded-lg font-semibold text-xs sm:text-sm flex-shrink-0 transition-all active:scale-95"
            >
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
