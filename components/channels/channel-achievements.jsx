"use client";

import { Sparkles, Gift, Zap, Trophy } from "lucide-react";
import { ACHIEVEMENTS } from "@/lib/channel-gamification";

export default function ChannelAchievements({ userAchievements = [] }) {
  const achievementList = Object.values(ACHIEVEMENTS);
  const earnedCount = userAchievements.length;

  return (
    <div className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 border border-purple-500/20 rounded-xl p-4">
      <div className="flex items-center gap-2 mb-4">
        <Trophy size={18} className="text-yellow-400" />
        <h3 className="font-semibold text-on-surface">Achievements</h3>
        <span className="ml-auto text-xs bg-purple-500/20 text-purple-400 px-2 py-1 rounded-full font-semibold">
          {earnedCount}/{achievementList.length}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {achievementList.map((achievement) => {
          const isEarned = userAchievements.includes(achievement.id);
          return (
            <div
              key={achievement.id}
              className={`p-3 rounded-lg border transition-all text-center ${
                isEarned
                  ? "bg-green-500/20 border-green-500/40"
                  : "bg-surface-container/50 border-outline-variant/20 opacity-50"
              }`}
              title={achievement.description}
            >
              <div className="text-2xl mb-1">{achievement.icon}</div>
              <p className="text-xs font-semibold text-on-surface line-clamp-2">{achievement.title}</p>
              <p className="text-xs text-secondary mt-1">{achievement.points}pts</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
