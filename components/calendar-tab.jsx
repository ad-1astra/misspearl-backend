'use client';

import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Clock, ClipboardList, MapPin } from 'lucide-react';
import {
  collection,
  query,
  where,
  onSnapshot,
  addDoc,
  serverTimestamp,
} from 'firebase/firestore';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year, month) {
  return new Date(year, month, 1).getDay();
}

function dateKey(y, m, d) {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export default function CalendarTab({ user, db }) {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selected, setSelected] = useState(today.getDate());

  // Data from Firestore
  const [standupDays, setStandupDays] = useState({}); // { "2026-03-30": [{ time, group }] }
  const [labDays, setLabDays] = useState({}); // { "2026-03-30": { checkIn, checkOut } }
  const [checkingIn, setCheckingIn] = useState(false);

  // Load standups for this user
  useEffect(() => {
    if (!db || !user) return;
    try {
      const q = query(collection(db, 'standups'), where('uid', '==', user.id || user.uid || ''));
      const unsub = onSnapshot(
        q,
        (snap) => {
          try {
            const map = {};
            snap.docs.forEach((d) => {
              const data = d.data();
              if (data.createdAt?.toDate) {
                const dt = data.createdAt.toDate();
                const key = dateKey(dt.getFullYear(), dt.getMonth(), dt.getDate());
                if (!map[key]) map[key] = [];
                map[key].push({
                  time: dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                  group: data.group || 'General',
                });
              }
            });
            setStandupDays(map);
          } catch (e) {
            console.error('Error processing standups snapshot:', e);
          }
        },
        (error) => console.error('Standups listener error:', error)
      );
      return () => {
        try {
          unsub();
        } catch (e) {
          console.error('Error unsubscribing from standups:', e);
        }
      };
    } catch (e) {
      console.error('Error setting up standups listener:', e);
      return () => {};
    }
  }, [db, user]);

  // Load lab attendance
  useEffect(() => {
    if (!db || !user) return;
    try {
      const q = query(collection(db, 'lab_attendance'), where('uid', '==', user.id || user.uid || ''));
      const unsub = onSnapshot(
        q,
        (snap) => {
          try {
            const map = {};
            snap.docs.forEach((d) => {
              const data = d.data();
              if (data.date) {
                map[data.date] = {
                  checkIn: data.checkIn || '',
                  checkOut: data.checkOut || '',
                };
              }
            });
            setLabDays(map);
          } catch (e) {
            console.error('Error processing lab attendance snapshot:', e);
          }
        },
        (error) => console.error('Lab attendance listener error:', error)
      );
      return () => {
        try {
          unsub();
        } catch (e) {
          console.error('Error unsubscribing from lab attendance:', e);
        }
      };
    } catch (e) {
      console.error('Error setting up lab attendance listener:', e);
      return () => {};
    }
  }, [db, user]);

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);
  const isToday = (day) =>
    day === today.getDate() && month === today.getMonth() && year === today.getFullYear();

  const prevMonth = () => {
    if (month === 0) { setMonth(11); setYear(year - 1); }
    else setMonth(month - 1);
    setSelected(null);
  };

  const nextMonth = () => {
    if (month === 11) { setMonth(0); setYear(year + 1); }
    else setMonth(month + 1);
    setSelected(null);
  };

  const blanks = Array.from({ length: firstDay }, (_, i) => i);
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const selectedKey = selected ? dateKey(year, month, selected) : null;
  const selectedStandups = selectedKey ? (standupDays[selectedKey] || []) : [];
  const selectedLab = selectedKey ? labDays[selectedKey] : null;

  // Check in / out for today
  const todayKey = dateKey(today.getFullYear(), today.getMonth(), today.getDate());
  const todayLab = labDays[todayKey];

  const handleCheckIn = async () => {
    if (!db || checkingIn) return;
    setCheckingIn(true);
    const now = new Date();
    const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    await addDoc(collection(db, 'lab_attendance'), {
      uid: user.id || user.uid,
      userName: user.name,
      date: todayKey,
      checkIn: time,
      checkOut: '',
      ts: serverTimestamp(),
    });
    setCheckingIn(false);
  };

  return (
    <div className="h-full overflow-auto bg-background">
      <div className="px-4 sm:px-5 py-5 max-w-md mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="font-headline text-xl font-bold text-on-surface">Calendar</h2>
            <p className="text-[11px] font-label text-secondary mt-0.5">Lab days &amp; standups</p>
          </div>
          {/* Check In button */}
          {!todayLab ? (
            <button
              onClick={handleCheckIn}
              disabled={checkingIn}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-blue text-white text-sm font-label font-semibold hover:bg-brand-blue/90 active:scale-[0.98] transition-all disabled:opacity-50"
            >
              <MapPin size={14} /> {checkingIn ? 'Checking in…' : 'Check In'}
            </button>
          ) : (
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-green-500/10 text-green-600 text-[11px] font-label font-semibold">
              <MapPin size={12} /> In Lab
            </span>
          )}
        </div>

        {/* Calendar Card */}
        <div className="bg-surface rounded-2xl p-4 sm:p-5 shadow-sm border border-outline-variant/10">
          {/* Month Navigation */}
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={prevMonth}
              className="w-9 h-9 rounded-full hover:bg-surface-container-low flex items-center justify-center text-secondary hover:text-on-surface transition-all active:scale-95"
            >
              <ChevronLeft size={18} />
            </button>
            <h3 className="font-headline text-base font-bold text-on-surface">
              {MONTHS[month]} {year}
            </h3>
            <button
              onClick={nextMonth}
              className="w-9 h-9 rounded-full hover:bg-surface-container-low flex items-center justify-center text-secondary hover:text-on-surface transition-all active:scale-95"
            >
              <ChevronRight size={18} />
            </button>
          </div>

          {/* Day Names */}
          <div className="grid grid-cols-7 mb-2">
            {DAYS.map((d) => (
              <div key={d} className="text-center text-[10px] font-label font-semibold text-secondary uppercase tracking-wider py-1">
                {d}
              </div>
            ))}
          </div>

          {/* Day Grid */}
          <div className="grid grid-cols-7 gap-y-1">
            {blanks.map((b) => (
              <div key={`blank-${b}`} />
            ))}
            {days.map((day) => {
              const active = selected === day;
              const td = isToday(day);
              const dk = dateKey(year, month, day);
              const hasStandup = !!standupDays[dk];
              const hasLab = !!labDays[dk];
              return (
                <button
                  key={day}
                  onClick={() => setSelected(day)}
                  className={`relative w-full aspect-square flex items-center justify-center rounded-full text-[13px] font-body transition-all active:scale-90 ${
                    active
                      ? 'bg-brand-orange text-white font-bold shadow-md shadow-brand-orange/20'
                      : td
                      ? 'bg-brand-blue/10 text-brand-blue font-semibold'
                      : 'text-on-surface hover:bg-surface-container-low'
                  }`}
                >
                  {day}
                  {/* Dots for standup / lab */}
                  <div className="absolute bottom-0.5 flex gap-0.5 justify-center">
                    {hasLab && !active && <div className="w-1 h-1 rounded-full bg-green-500" />}
                    {hasStandup && !active && <div className="w-1 h-1 rounded-full bg-brand-orange" />}
                    {td && !active && !hasLab && !hasStandup && <div className="w-1 h-1 rounded-full bg-brand-blue" />}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Legend */}
          <div className="flex items-center gap-4 mt-4 pt-3 border-t border-outline-variant/10">
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-green-500" />
              <span className="text-[10px] font-label text-secondary">Lab day</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-brand-orange" />
              <span className="text-[10px] font-label text-secondary">Standup</span>
            </div>
          </div>
        </div>

        {/* Selected Date Details */}
        {selected && (
          <div className="mt-4 space-y-3">
            {/* Date header */}
            <p className="text-sm font-headline font-bold text-on-surface">
              {MONTHS[month]} {selected}, {year}
            </p>

            {/* Lab attendance card */}
            {selectedLab ? (
              <div className="bg-surface rounded-2xl p-4 border border-outline-variant/10 flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-green-500/10 flex items-center justify-center shrink-0">
                  <MapPin size={16} className="text-green-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-body font-semibold text-on-surface">Lab Attendance</p>
                  <div className="flex items-center gap-3 mt-0.5">
                    <span className="text-[11px] font-label text-secondary flex items-center gap-1">
                      <Clock size={10} /> In: {selectedLab.checkIn || '—'}
                    </span>
                    {selectedLab.checkOut && (
                      <span className="text-[11px] font-label text-secondary flex items-center gap-1">
                        <Clock size={10} /> Out: {selectedLab.checkOut}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-surface rounded-2xl p-4 border border-outline-variant/10">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-surface-container-low flex items-center justify-center shrink-0">
                    <MapPin size={16} className="text-secondary/40" />
                  </div>
                  <p className="text-[12px] font-label text-secondary/60">Not at lab this day</p>
                </div>
              </div>
            )}

            {/* Standup cards */}
            {selectedStandups.length > 0 ? (
              selectedStandups.map((s, i) => (
                <div key={i} className="bg-surface rounded-2xl p-4 border border-outline-variant/10 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-brand-orange/10 flex items-center justify-center shrink-0">
                    <ClipboardList size={16} className="text-brand-orange" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-body font-semibold text-on-surface">Daily Standup</p>
                    <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                      <span className="text-[11px] font-label text-secondary flex items-center gap-1">
                        <Clock size={10} /> {s.time}
                      </span>
                      <span className="text-[10px] font-label px-2 py-0.5 rounded-full bg-brand-blue/10 text-brand-blue">
                        {s.group}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="bg-surface rounded-2xl p-4 border border-outline-variant/10">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-surface-container-low flex items-center justify-center shrink-0">
                    <ClipboardList size={16} className="text-secondary/40" />
                  </div>
                  <p className="text-[12px] font-label text-secondary/60">No standup posted</p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
