'use client';

import { useEffect } from 'react';

export default function SplashScreen({ onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2500);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <div
      className="fixed inset-0 z-[1000] flex flex-col items-center justify-center bg-background"
      style={{ animation: 'splashFade 0.5s ease 2s both' }}
    >
      <div className="flex items-center gap-3 mb-4">
        <img
          src="/pearl-logo.png"
          alt="Pearl Labs"
          className="h-[clamp(48px,12vw,88px)] w-auto"
          style={{ animation: 'letterReveal 0.6s ease 0.1s both' }}
        />
        <span
          className="font-headline text-[clamp(48px,12vw,88px)] font-bold tracking-tighter text-brand-blue dark:text-white"
          style={{ animation: 'letterReveal 0.6s ease 0.2s both' }}
        >
          Pearl
        </span>
        <span
          className="font-headline text-[clamp(48px,12vw,88px)] font-bold tracking-tighter text-brand-orange"
          style={{ animation: 'letterReveal 0.6s ease 0.4s both' }}
        >
          Labs
        </span>
      </div>
      <div
        className="w-12 h-0.5 bg-brand-orange rounded-full"
        style={{ animation: 'fadeIn 0.6s ease 0.8s both' }}
      />
    </div>
  );
}
