"use client";

import { useState, useRef, useEffect } from "react";

export default function MissPearlFullScreen({ onClose }) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [connected, setConnected] = useState(false);
  const messagesEndRef = useRef(null);
  const svgRef = useRef(null);
  const eyeStateRef = useRef("idle");
  const eyeTargetRef = useRef({ x: 0, y: 0 });
  const eyeCurrentRef = useRef({ x: 0, y: 0 });

  // Check API connection
  useEffect(() => {
    const checkConnection = async () => {
      try {
        const res = await fetch("http://localhost:8000/health", { mode: "cors" });
        setConnected(res.ok);
      } catch {
        setConnected(false);
      }
    };
    checkConnection();
  }, []);

  // Eye animation loop
  useEffect(() => {
    const animateEyes = () => {
      if (!svgRef.current) return;

      const pupilL = svgRef.current.querySelector("#pupilL");
      const pupilR = svgRef.current.querySelector("#pupilR");
      const shineL = svgRef.current.querySelector("#shineL");
      const shineR = svgRef.current.querySelector("#shineR");

      if (!pupilL) {
        requestAnimationFrame(animateEyes);
        return;
      }

      const PUPIL_L_CX = 82,
        PUPIL_L_CY = 100;
      const PUPIL_R_CX = 142,
        PUPIL_R_CY = 100;
      const PUPIL_RANGE_X = 8,
        PUPIL_RANGE_Y = 6;

      eyeCurrentRef.current.x +=
        (eyeTargetRef.current.x - eyeCurrentRef.current.x) * 0.15;
      eyeCurrentRef.current.y +=
        (eyeTargetRef.current.y - eyeCurrentRef.current.y) * 0.15;

      const px = Math.max(-1, Math.min(1, eyeCurrentRef.current.x));
      const py = Math.max(-1, Math.min(1, eyeCurrentRef.current.y));
      const lx = PUPIL_L_CX + px * PUPIL_RANGE_X;
      const ly = PUPIL_L_CY + py * PUPIL_RANGE_Y;
      const rx = PUPIL_R_CX + px * PUPIL_RANGE_X;
      const ry = PUPIL_R_CY + py * PUPIL_RANGE_Y;

      pupilL.setAttribute("cx", lx);
      pupilL.setAttribute("cy", ly);
      pupilR.setAttribute("cx", rx);
      pupilR.setAttribute("cy", ry);
      shineL.setAttribute("cx", lx + 4);
      shineL.setAttribute("cy", ly - 5);
      shineR.setAttribute("cx", rx + 4);
      shineR.setAttribute("cy", ry - 5);

      requestAnimationFrame(animateEyes);
    };

    const frame = requestAnimationFrame(animateEyes);
    return () => cancelAnimationFrame(frame);
  }, []);

  // Mouse tracking for eyes
  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!svgRef.current || eyeStateRef.current === "thinking") return;

      const rect = svgRef.current.getBoundingClientRect();
      const dx =
        (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
      const dy =
        (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);

      eyeTargetRef.current.x = Math.max(-1, Math.min(1, dx * 0.7));
      eyeTargetRef.current.y = Math.max(-1, Math.min(1, dy * 0.5));
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  // Auto-scroll messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendMessage(e) {
    e.preventDefault();
    if (!input.trim() || loading || !connected) return;

    const userMsg = input.trim();
    setInput("");
    setLoading(true);
    setMessages((msgs) => [...msgs, { role: "user", content: userMsg }]);

    eyeStateRef.current = "thinking";
    if (svgRef.current) {
      const eyeWhiteL = svgRef.current.querySelector("#eyeWhiteL");
      const eyeWhiteR = svgRef.current.querySelector("#eyeWhiteR");
      if (eyeWhiteL && eyeWhiteR) {
        eyeWhiteL.style.ry = "25";
        eyeWhiteR.style.ry = "25";
      }
      eyeTargetRef.current.x = -0.35;
      eyeTargetRef.current.y = -0.6;
    }

    try {
      const res = await fetch("http://localhost:8000/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        mode: "cors",
        body: JSON.stringify({ message: userMsg, history: messages }),
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      setMessages((msgs) => [...msgs, { role: "ai", content: data.reply }]);

      // Try to speak the response
      if ("speechSynthesis" in window) {
        const utterance = new SpeechSynthesisUtterance(data.reply);
        utterance.rate = 0.95;
        utterance.pitch = 1.1;
        utterance.onstart = () => {
          eyeStateRef.current = "speaking";
        };
        utterance.onend = () => {
          eyeStateRef.current = "idle";
        };
        speechSynthesis.cancel();
        speechSynthesis.speak(utterance);
      }

      eyeStateRef.current = "idle";
    } catch (err) {
      setMessages((msgs) => [
        ...msgs,
        {
          role: "ai",
          content:
            "Bless your heart! I'm having trouble connecting to my brain. Make sure the backend is running at http://localhost:8000",
        },
      ]);
      eyeStateRef.current = "idle";
    }

    setLoading(false);
  }

  return (
    <div className="fixed inset-0 z-50 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 overflow-hidden flex flex-col">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-gradient-to-r from-slate-800 to-slate-900/80 border-b border-slate-700/30 backdrop-blur-md px-4 sm:px-6 py-3 sm:py-4">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <h1 className="text-xl sm:text-2xl font-bold text-white">
            Miss Pearl — Pearl AI Labs
          </h1>
          <button
            onClick={onClose}
            className="w-8 h-8 sm:w-10 sm:h-10 rounded-full hover:bg-slate-700/50 flex items-center justify-center text-slate-400 hover:text-white transition-all"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto px-4 sm:px-6 py-6 sm:py-8 max-w-7xl mx-auto w-full">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 h-full">
          {/* Left: Miss Pearl Character */}
          <div className="flex flex-col items-center justify-center gap-4 sm:gap-6">
            <div className="text-center">
              <p className="text-xs sm:text-sm text-slate-400 uppercase tracking-wider mb-2">
                ✨ Pearl AI Labs · Kampala, Uganda
              </p>
            </div>

            {/* SVG Face - Responsive */}
            <div className="flex items-center justify-center">
              <svg
                ref={svgRef}
                id="miss-pearl-svg"
                viewBox="0 0 220 220"
                xmlns="http://www.w3.org/2000/svg"
                className="w-48 h-48 sm:w-64 sm:h-64 lg:w-80 lg:h-80 drop-shadow-2xl"
              >
                {/* Face base */}
                <circle
                  cx="110"
                  cy="110"
                  r="100"
                  fill="#F8F4EE"
                  stroke="#0A0A0A"
                  strokeWidth="3"
                />
                {/* Eyes */}
                <ellipse
                  id="eyeWhiteL"
                  cx="80"
                  cy="95"
                  rx="20"
                  ry="22"
                  fill="white"
                  stroke="#0A0A0A"
                  strokeWidth="2.5"
                />
                <ellipse
                  id="eyeWhiteR"
                  cx="140"
                  cy="95"
                  rx="20"
                  ry="22"
                  fill="white"
                  stroke="#0A0A0A"
                  strokeWidth="2.5"
                />
                <circle id="pupilL" cx="82" cy="100" r="10" fill="#0A0A0A" />
                <circle id="pupilR" cx="142" cy="100" r="10" fill="#0A0A0A" />
                <circle id="shineL" cx="86" cy="95" r="3.5" fill="white" />
                <circle id="shineR" cx="146" cy="95" r="3.5" fill="white" />
                {/* Cheeks */}
                <ellipse
                  cx="55"
                  cy="120"
                  rx="18"
                  ry="12"
                  fill="#F5A0A0"
                  opacity="0.3"
                />
                <ellipse
                  cx="165"
                  cy="120"
                  rx="18"
                  ry="12"
                  fill="#F5A0A0"
                  opacity="0.3"
                />
                {/* Mouth */}
                <g transform="translate(110,145)">
                  <path
                    id="upperLip"
                    d="M-20,0 Q0,10 20,0"
                    stroke="#0A0A0A"
                    strokeWidth="2.5"
                    fill="none"
                    strokeLinecap="round"
                  />
                </g>
              </svg>
            </div>

            {/* Status */}
            <div className="text-center">
              <p className="text-xs sm:text-sm font-semibold text-slate-300">
                {connected ? (
                  <>
                    <span className="inline-block w-2 h-2 bg-green-400 rounded-full mr-2"></span>
                    Connected
                  </>
                ) : (
                  <>
                    <span className="inline-block w-2 h-2 bg-red-400 rounded-full mr-2 animate-pulse"></span>
                    Waiting for backend...
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Right: Chat Interface */}
          <div className="flex flex-col bg-slate-800/40 backdrop-blur-md border border-slate-700/50 rounded-2xl overflow-hidden">
            {/* Chat Header */}
            <div className="bg-gradient-to-r from-violet-900/40 to-indigo-900/40 border-b border-slate-700/50 px-4 sm:px-6 py-3 sm:py-4">
              <h2 className="text-base sm:text-lg font-bold text-white">
                💬 Chat with Miss Pearl
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400 mt-1">
                Ask her anything!
              </p>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-3 sm:space-y-4 scrollbar-hide">
              {messages.length === 0 && (
                <div className="h-full flex items-center justify-center text-slate-500 text-center text-xs sm:text-sm">
                  <p>
                    👋 Start the conversation! Ask Miss Pearl a question or say
                    hello.
                  </p>
                </div>
              )}

              {messages.map((msg, i) => (
                <div
                  key={i}
                  className={`flex ${
                    msg.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-xs sm:max-w-sm px-4 py-3 rounded-lg text-xs sm:text-sm leading-relaxed ${
                      msg.role === "user"
                        ? "bg-violet-600/80 text-white rounded-br-none shadow-lg shadow-violet-600/20"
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

            {/* Input */}
            <div className="border-t border-slate-700/50 bg-slate-800/50 backdrop-blur-md px-4 sm:px-6 py-3 sm:py-4">
              <form onSubmit={sendMessage} className="flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Type your message..."
                  disabled={loading || !connected}
                  className="flex-1 bg-slate-700/50 border border-slate-600/50 rounded-lg px-4 py-2 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-500/80 focus:ring-1 focus:ring-violet-500/30 disabled:opacity-50 transition-all"
                />
                <button
                  type="submit"
                  disabled={loading || !connected || !input.trim()}
                  className="bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:from-slate-600 disabled:to-slate-600 text-white px-4 sm:px-6 py-2 rounded-lg font-semibold text-xs sm:text-sm flex-shrink-0 transition-all active:scale-95"
                >
                  Send
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
