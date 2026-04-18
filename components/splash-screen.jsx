'use client';

import { useEffect } from 'react';

export default function SplashScreen({ onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2500);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <div
      className="fixed inset-0 z-[1000] flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-black"
      style={{ animation: 'splashFade 0.5s ease 2s both' }}
    >
      <div className="flex items-center gap-3 mb-4">
        <span
          className="font-headline text-[clamp(48px,12vw,88px)] font-bold tracking-tighter text-white"
          style={{ animation: 'letterReveal 0.6s ease 0.1s both' }}
        >
          Wave
        </span>
      </div>
      <p
        className="text-sm font-body text-slate-400"
        style={{ animation: 'fadeIn 0.6s ease 0.6s both' }}
      >
        Stay Connected
      </p>
      <div
        className="w-12 h-0.5 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full mt-4"
        style={{ animation: 'fadeIn 0.6s ease 0.8s both' }}
      />
    </div>
  );
}
