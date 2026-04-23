"use client";

import { useEffect } from "react";

export default function MissPearlIframeFullScreen({ onClose }) {
  useEffect(() => {
    // Prevent body scroll when modal is open
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "auto";
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col max-h-screen max-w-full">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-gradient-to-r from-slate-800 to-slate-900/80 border-b border-slate-700/30 backdrop-blur-md px-2 sm:px-4 py-2 sm:py-3">
        <div className="flex items-center justify-between max-w-full">
          <h1 className="text-base sm:text-lg font-bold text-white truncate">
            Miss Pearl — Pearl AI Labs
          </h1>
          <button
            onClick={onClose}
            className="w-8 h-8 sm:w-10 sm:h-10 rounded-full hover:bg-slate-700/50 flex items-center justify-center text-slate-400 hover:text-white transition-all text-lg"
            aria-label="Close AI"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Iframe */}
      <div className="flex-1 w-full overflow-hidden">
        <iframe
          src="http://10.180.200.159:8000/"
          className="w-full h-full border-0 min-h-[320px] min-w-[200px] max-h-screen max-w-full"
          title="Miss Pearl AI"
          style={{ minHeight: '320px', minWidth: '200px', maxHeight: '100vh', maxWidth: '100vw' }}
          sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-modals allow-presentation"
        />
      </div>
      <style jsx global>{`
        @media (max-width: 400px) {
          .fixed.inset-0.z-50.bg-black.flex.flex-col.max-h-screen.max-w-full {
            font-size: 13px;
          }
          .sticky.top-0 {
            padding-left: 4px !important;
            padding-right: 4px !important;
            padding-top: 6px !important;
            padding-bottom: 6px !important;
          }
          h1 {
            font-size: 1rem !important;
          }
        }
      `}</style>
    </div>
  );
}
