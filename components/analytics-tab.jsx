'use client';

import { useState, useEffect } from 'react';
import { BarChart3, Users, CheckCircle, Clock, ListTodo, TrendingUp, ClipboardList, Shield, ShieldCheck } from 'lucide-react';
import { collection, query, onSnapshot, doc, setDoc } from 'firebase/firestore';

function StatCard({ label, value, icon, color }) {
  return (
    <div className="bg-surface rounded-2xl border border-outline-variant/10 p-4 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <div className={`w-9 h-9 rounded-xl ${color} flex items-center justify-center`}>
          {icon}
        </div>
      </div>
      <p className="font-headline text-xl sm:text-2xl font-bold text-on-surface">{value}</p>
      <p className="text-[11px] font-label text-secondary mt-0.5">{label}</p>
    </div>
  );
}

function ProgressBar({ label, value, total, color }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[12px] font-body font-semibold text-on-surface">{label}</span>
        <span className="text-[11px] font-label text-secondary">{value}/{total} ({pct}%)</span>
      </div>
      <div className="h-2 bg-surface-container-low rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color} transition-all duration-500`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function AnalyticsTab({ user, db }) {
  const [tasks, setTasks] = useState([]);
  const [standups, setStandups] = useState([]);
  const [groups, setGroups] = useState([]);
  const [allUsers, setAllUsers] = useState([]);

  useEffect(() => {
    if (!db) return;
    try {
      const unsubs = [];
      
      unsubs.push(
        onSnapshot(collection(db, 'tasks'), (s) => {
          try {
            setTasks(s.docs.map((d) => ({ id: d.id, ...d.data() })));
          } catch (e) {
            console.error("Error processing tasks snapshot:", e);
          }
        }, (error) => console.error("Tasks listener error:", error))
      );

      unsubs.push(
        onSnapshot(collection(db, 'standups'), (s) => {
          try {
            setStandups(s.docs.map((d) => ({ id: d.id, ...d.data() })));
          } catch (e) {
            console.error("Error processing standups snapshot:", e);
          }
        }, (error) => console.error("Standups listener error:", error))
      );

      unsubs.push(
        onSnapshot(collection(db, 'groups'), (s) => {
          try {
            setGroups(s.docs.map((d) => ({ id: d.id, ...d.data() })));
          } catch (e) {
            console.error("Error processing groups snapshot:", e);
          }
        }, (error) => console.error("Groups listener error:", error))
      );

      unsubs.push(
        onSnapshot(collection(db, 'users'), (s) => {
          try {
            setAllUsers(s.docs.map((d) => ({ id: d.id, ...d.data() })));
          } catch (e) {
            console.error("Error processing users snapshot:", e);
          }
        }, (error) => console.error("Users listener error:", error))
      );

      return () => {
        unsubs.forEach((u) => {
          try {
            u();
          } catch (e) {
            console.error("Error unsubscribing:", e);
          }
        });
      };
    } catch (err) {
      console.error("Analytics listeners failed:", err, { db });
      return () => {};
    }
  }, [db]);

  const toggleRole = async (uid, currentRole) => {
    const newRole = currentRole === 'admin' ? 'member' : 'admin';
    await setDoc(doc(db, 'users', uid), { role: newRole }, { merge: true });
  };

  const totalTasks = tasks.length;
  const pending = tasks.filter((t) => t.status === 'pending').length;
  const inProgress = tasks.filter((t) => t.status === 'in-progress').length;
  const completed = tasks.filter((t) => t.status === 'completed').length;

  // Unique contributors
  const contributors = new Set();
  tasks.forEach((t) => { if (t.creator) contributors.add(t.creator); (t.assignedUsers || []).forEach((u) => contributors.add(u)); });
  standups.forEach((s) => { if (s.userName) contributors.add(s.userName); });

  // Tasks by group
  const tasksByGroup = {};
  tasks.forEach((t) => {
    const g = t.assignedTo || 'Unassigned';
    tasksByGroup[g] = (tasksByGroup[g] || 0) + 1;
  });

  // Standups by group
  const standupsByGroup = {};
  standups.forEach((s) => {
    const g = s.group || 'General';
    standupsByGroup[g] = (standupsByGroup[g] || 0) + 1;
  });

  // Recent activity (last 7 days)
  const now = Date.now();
  const weekAgo = now - 7 * 86400000;
  const recentTasks = tasks.filter((t) => {
    const ts = t.createdAt?.toDate ? t.createdAt.toDate().getTime() : new Date(t.createdAt).getTime();
    return ts > weekAgo;
  }).length;
  const recentStandups = standups.filter((s) => {
    const ts = s.createdAt?.toDate ? s.createdAt.toDate().getTime() : 0;
    return ts > weekAgo;
  }).length;

  // Top contributors (by task count)
  const contribCount = {};
  tasks.forEach((t) => {
    if (t.creator) contribCount[t.creator] = (contribCount[t.creator] || 0) + 1;
  });
  standups.forEach((s) => {
    if (s.userName) contribCount[s.userName] = (contribCount[s.userName] || 0) + 1;
  });
  const topContribs = Object.entries(contribCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  return (
    <div className="h-full overflow-auto bg-background">
      <div className="px-4 py-5 max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h2 className="font-headline text-xl font-bold text-on-surface">Analytics</h2>
          <p className="text-[11px] font-label text-secondary mt-0.5">Overview of team activity</p>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard label="Total Tasks" value={totalTasks} icon={<ListTodo size={18} className="text-white" />} color="bg-brand-blue" />
          <StatCard label="Completed" value={completed} icon={<CheckCircle size={18} className="text-white" />} color="bg-green-500" />
          <StatCard label="In Progress" value={inProgress} icon={<Clock size={18} className="text-white" />} color="bg-brand-orange" />
          <StatCard label="Standups" value={standups.length} icon={<ClipboardList size={18} className="text-white" />} color="bg-purple-500" />
        </div>

        {/* This week */}
        <div className="bg-surface rounded-2xl border border-outline-variant/10 p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp size={16} className="text-brand-orange" />
            <h3 className="font-headline text-sm font-bold text-on-surface">This Week</h3>
          </div>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="font-headline text-xl font-bold text-on-surface">{recentTasks}</p>
              <p className="text-[10px] font-label text-secondary">New Tasks</p>
            </div>
            <div>
              <p className="font-headline text-xl font-bold text-on-surface">{recentStandups}</p>
              <p className="text-[10px] font-label text-secondary">Standups</p>
            </div>
            <div>
              <p className="font-headline text-xl font-bold text-on-surface">{contributors.size}</p>
              <p className="text-[10px] font-label text-secondary">Contributors</p>
            </div>
          </div>
        </div>

        {/* Task Progress */}
        <div className="bg-surface rounded-2xl border border-outline-variant/10 p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 size={16} className="text-brand-blue" />
            <h3 className="font-headline text-sm font-bold text-on-surface">Task Progress</h3>
          </div>
          <div className="space-y-4">
            <ProgressBar label="Completed" value={completed} total={totalTasks} color="bg-green-500" />
            <ProgressBar label="In Progress" value={inProgress} total={totalTasks} color="bg-brand-orange" />
            <ProgressBar label="Pending" value={pending} total={totalTasks} color="bg-blue-400" />
          </div>
        </div>

        {/* Two columns */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Tasks by Group */}
          <div className="bg-surface rounded-2xl border border-outline-variant/10 p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <Users size={16} className="text-green-500" />
              <h3 className="font-headline text-sm font-bold text-on-surface">Tasks by Assignment</h3>
            </div>
            {Object.keys(tasksByGroup).length === 0 ? (
              <p className="text-[11px] font-label text-secondary/60 text-center py-6">No tasks yet</p>
            ) : (
              <div className="space-y-2.5">
                {Object.entries(tasksByGroup).sort((a, b) => b[1] - a[1]).map(([group, count]) => (
                  <div key={group} className="flex items-center justify-between">
                    <span className="text-[12px] font-body text-on-surface truncate">{group}</span>
                    <div className="flex items-center gap-2">
                      <div className="w-20 h-1.5 bg-surface-container-low rounded-full overflow-hidden">
                        <div className="h-full bg-brand-blue rounded-full" style={{ width: `${(count / totalTasks) * 100}%` }} />
                      </div>
                      <span className="text-[11px] font-label font-bold text-secondary w-6 text-right">{count}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Top Contributors */}
          <div className="bg-surface rounded-2xl border border-outline-variant/10 p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp size={16} className="text-purple-500" />
              <h3 className="font-headline text-sm font-bold text-on-surface">Top Contributors</h3>
            </div>
            {topContribs.length === 0 ? (
              <p className="text-[11px] font-label text-secondary/60 text-center py-6">No activity yet</p>
            ) : (
              <div className="space-y-2.5">
                {topContribs.map(([name, count], i) => (
                  <div key={name} className="flex items-center gap-3">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-[10px] font-headline font-bold text-white ${
                      i === 0 ? 'bg-brand-orange' : i === 1 ? 'bg-brand-blue' : 'bg-secondary/40'
                    }`}>
                      {i + 1}
                    </div>
                    <span className="text-[12px] font-body text-on-surface truncate flex-1">{name}</span>
                    <span className="text-[11px] font-label font-bold text-secondary">{count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Standups by Group */}
        {Object.keys(standupsByGroup).length > 0 && (
          <div className="bg-surface rounded-2xl border border-outline-variant/10 p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <ClipboardList size={16} className="text-purple-500" />
              <h3 className="font-headline text-sm font-bold text-on-surface">Standups by Group</h3>
            </div>
            <div className="space-y-3">
              {Object.entries(standupsByGroup).sort((a, b) => b[1] - a[1]).map(([group, count]) => (
                <ProgressBar key={group} label={group} value={count} total={standups.length} color="bg-purple-400" />
              ))}
            </div>
          </div>
        )}

        {/* Admin: User Permissions */}
        <div className="bg-surface rounded-2xl border border-outline-variant/10 p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Shield size={16} className="text-brand-orange" />
            <h3 className="font-headline text-sm font-bold text-on-surface">User Permissions</h3>
          </div>
          <p className="text-[11px] font-label text-secondary mb-3">Toggle who can access analytics</p>
          {allUsers.length === 0 ? (
            <p className="text-[11px] font-label text-secondary/60 text-center py-6">No users yet</p>
          ) : (
            <div className="space-y-2">
              {allUsers.map((u) => {
                const isAdmin = u.role === 'admin';
                const isSelf = u.id === user?.id;
                return (
                  <div key={u.id} className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-surface-container-low/50">
                    <div className="w-8 h-8 rounded-full bg-surface-container-highest flex items-center justify-center shrink-0 overflow-hidden">
                      {u.avatar ? (
                        <img src={u.avatar} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-[10px] font-headline font-bold text-primary">
                          {(u.name || 'U').slice(0, 2).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[12px] font-body font-semibold text-on-surface truncate">
                        {u.name}{isSelf ? ' (you)' : ''}
                      </p>
                      <p className="text-[10px] font-label text-secondary truncate">{u.email}</p>
                    </div>
                    <button
                      onClick={() => toggleRole(u.id, u.role)}
                      disabled={isSelf}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-label font-bold transition-all active:scale-95 ${
                        isAdmin
                          ? 'bg-brand-orange/10 text-brand-orange'
                          : 'bg-surface-container-highest text-secondary'
                      } ${isSelf ? 'opacity-50 cursor-not-allowed' : 'hover:opacity-80'}`}
                    >
                      {isAdmin ? <ShieldCheck size={12} /> : <Shield size={12} />}
                      {isAdmin ? 'Admin' : 'Member'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
