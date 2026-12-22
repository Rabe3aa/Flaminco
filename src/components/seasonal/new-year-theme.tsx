"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { Bell, Volume2, VolumeX, X } from "lucide-react";
import { playBells, stopBells, unlockBells, type Melody } from "./bells";
import { Snowfall, SNOW_BURST_EVENT } from "./snowfall";

const MUTED_KEY = "newyear-muted";

/** The theme shows itself from 1 December to 10 January, then disappears. */
function isHolidaySeason() {
  const today = new Date();
  return today.getMonth() === 11 || (today.getMonth() === 0 && today.getDate() <= 10);
}

const noSubscription = () => () => {};

export function NewYearTheme() {
  const pathname = usePathname();
  // Evaluated in the visitor's browser only, so a statically built page never
  // bakes in the build date.
  const inSeason = useSyncExternalStore(noSubscription, isHolidaySeason, () => false);

  if (!inSeason || pathname.startsWith("/admin")) return null;
  return <Festivities />;
}

function Festivities() {
  const [muted, setMuted] = useState(() => localStorage.getItem(MUTED_KEY) === "1");
  const [showCard, setShowCard] = useState(true);
  const [heard, setHeard] = useState(false);
  const nextMelody = useRef<Melody>("jingle");
  const greeted = useRef(false);
  const pathname = usePathname();
  const lastPath = useRef(pathname);

  // Ring as soon as the page opens. Most browsers block sound until the visitor
  // interacts, so otherwise ring on their first click, tap or key press.
  useEffect(() => {
    if (muted || greeted.current) return;
    const events = ["pointerup", "touchend", "click", "keydown"];
    let active = true;

    const greet = async (event?: Event) => {
      // The bell and mute buttons handle their sound themselves.
      if ((event?.target as Element | undefined)?.closest?.("[data-sound-control]")) return;
      // Stays pending until sound is unlocked (a swipe, for one, does not).
      await unlockBells();
      if (!active || greeted.current) return;
      greeted.current = true;
      nextMelody.current = "bigben";
      setHeard(true);
      playBells("jingle");
      stopListening();
    };
    const stopListening = () =>
      events.forEach((name) => window.removeEventListener(name, greet, true));

    events.forEach((name) => window.addEventListener(name, greet, true));
    void greet();

    return () => {
      active = false;
      stopListening();
    };
  }, [muted]);

  // Once sound is unlocked, every page the visitor opens rings by itself.
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    if (!muted && greeted.current) playBells("jingle");
  }, [pathname, muted]);

  useEffect(() => stopBells, []);

  const saveMuted = (value: boolean) => {
    localStorage.setItem(MUTED_KEY, value ? "1" : "0");
    setMuted(value);
  };

  const ring = () => {
    saveMuted(false);
    greeted.current = true;
    setHeard(true);
    playBells(nextMelody.current);
    nextMelody.current = nextMelody.current === "jingle" ? "bigben" : "jingle";
    window.dispatchEvent(new Event(SNOW_BURST_EVENT));
  };

  const toggleMute = () => {
    if (!muted) stopBells();
    greeted.current = true;
    saveMuted(!muted);
  };

  return (
    <>
      <Snowfall />
      <Garland />

      <div className="fixed bottom-4 left-4 z-[70] flex items-end gap-3">
        <button
          type="button"
          data-sound-control
          onClick={ring}
          aria-label="Ring the New Year bells"
          title="Ring the bells"
          className="flex h-14 w-14 shrink-0 cursor-pointer items-center justify-center rounded-full bg-brand-primary text-white shadow-xl transition-transform hover:scale-110"
        >
          <Bell className="animate-bell" size={26} fill="currentColor" />
        </button>

        {showCard && (
          <div className="animate-fade-up flex items-center gap-3 rounded-2xl border border-brand-primary/10 bg-white/95 py-2 pl-4 pr-2 shadow-xl">
            <div>
              <Countdown muted={muted} />
              {!heard && !muted && (
                <p className="mt-1 text-xs text-brand-primary">Tap anywhere to hear the bells 🔔</p>
              )}
            </div>
            <div className="flex flex-col gap-1">
              <button
                type="button"
                onClick={() => setShowCard(false)}
                aria-label="Close greeting"
                className="cursor-pointer rounded-full p-1 text-brand-neutral hover:bg-brand-bg"
              >
                <X size={14} />
              </button>
              <button
                type="button"
                data-sound-control
                onClick={toggleMute}
                aria-label={muted ? "Turn bell sound on" : "Turn bell sound off"}
                className="cursor-pointer rounded-full p-1 text-brand-primary hover:bg-brand-bg"
              >
                {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function Countdown({ muted }: { muted: boolean }) {
  const [target] = useState(() => {
    const today = new Date();
    const year = today.getMonth() === 11 ? today.getFullYear() + 1 : today.getFullYear();
    return { year, time: new Date(year, 0, 1).getTime() };
  });
  const [now, setNow] = useState(() => Date.now());
  const left = Math.max(0, target.time - now);
  const wasWaiting = useRef(left > 0);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Anyone on the site at midnight hears the chimes.
  useEffect(() => {
    if (left > 0 || !wasWaiting.current) return;
    wasWaiting.current = false;
    if (!muted) playBells("midnight");
    window.dispatchEvent(new Event(SNOW_BURST_EVENT));
  }, [left, muted]);

  const seconds = Math.floor(left / 1000);
  const units = [
    { label: "days", value: Math.floor(seconds / 86400) },
    { label: "hrs", value: Math.floor(seconds / 3600) % 24 },
    { label: "min", value: Math.floor(seconds / 60) % 60 },
    { label: "sec", value: seconds % 60 },
  ];

  return (
    <div>
      <p className="text-sm font-bold text-brand-primary">Happy New Year {target.year}! 🎉</p>
      {left > 0 && (
        <div className="mt-1 flex gap-3 text-center">
          {units.map((unit) => (
            <div key={unit.label}>
              <div className="text-base font-bold tabular-nums text-brand-primary">
                {String(unit.value).padStart(2, "0")}
              </div>
              <div className="text-[10px] uppercase text-brand-neutral">{unit.label}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** A string of bells and lights along the top edge, above the header. */
function Garland() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-x-0 top-0 z-[55] flex h-6 justify-between overflow-hidden pointer-events-none"
    >
      {Array.from({ length: 24 }, (_, i) => (
        <svg
          key={i}
          viewBox="0 0 60 24"
          className={`h-6 w-[60px] shrink-0 ${i % 2 ? "hidden sm:block" : ""}`}
        >
          <path d="M0 1 Q30 13 60 1" fill="none" stroke="#949599" strokeWidth="1" />
          {i % 3 === 0 ? (
            <g className="animate-swing" style={{ animationDelay: `${-i * 0.3}s` }}>
              <path d="M30 7v3" stroke="#949599" />
              <path d="M24 19c2-2 1-9 6-9s4 7 6 9z" fill="#E8B23A" />
              <circle cx="30" cy="21" r="2" fill="#B9821B" />
            </g>
          ) : (
            <circle
              cx="30"
              cy="11"
              r="3.5"
              fill={i % 2 ? "#E5484D" : "#0072BB"}
              className="animate-pulse"
              style={{ animationDelay: `${i * 0.2}s` }}
            />
          )}
        </svg>
      ))}
    </div>
  );
}
