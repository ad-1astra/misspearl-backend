"use client";

import { useState, useEffect } from "react";
import { Star, Zap, Trophy, TrendingUp } from "lucide-react";
import { query, collection, where, getDocs, limit } from "firebase/firestore";
import { getChannelAnalytics } from "@/lib/channel-gamification";

export default function ChannelsLeaderboard({ channels, user, db }) {
  const [topChannels, setTopChannels] = useState([]);
  const [userStats, setUserStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!channels || !db) return;

    const loadAnalytics = async () => {
      try {
        const analytics = await Promise.all(
          channels.slice(0, 5).map((ch) => getChannelAnalytics(db, ch.id))
        );
        setTopChannels(analytics.filter(Boolean).sort((a, b) => b.trendingScore - a.trendingScore));
        setLoading(false);
      } catch (error) {
        console.error("Error loading analytics:", error);
        setLoading(false);
      }
    };

    loadAnalytics();
  }, [channels, db]);

  return (
    <div className="bg-surface-container/50 rounded-xl p-4 border border-outline-variant/20">
      <div className="flex items-center gap-2 mb-4">
        <TrendingUp size={18} className="text-indigo-400" />
        <h3 className="font-semibold text-on-surface">Trending Channels</h3>
      </div>

      {loading ? (
        <p className="text-secondary text-sm">Loading...</p>
      ) : (
        <div className="space-y-2">
          {topChannels.map((channel, idx) => (
            <div key={idx} className="flex items-center gap-3 p-2 rounded-lg bg-surface/50 hover:bg-surface transition-all">
              <div className="text-sm font-bold text-indigo-400 w-6">{idx + 1}</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-on-surface truncate">{channel.name}</p>
                <p className="text-xs text-secondary">{channel.members} members</p>
              </div>
              <div className="flex items-center gap-1 text-xs text-yellow-400">
                <Zap size={12} />
                {channel.trendingScore}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
