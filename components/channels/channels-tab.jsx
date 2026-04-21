"use client";

import { useState, useEffect } from "react";
import { Plus, Search, Flame, TrendingUp } from "lucide-react";
import {
  getAllChannels,
  getUserChannels,
  joinChannel,
  createChannel,
} from "@/lib/channels-helpers.mjs";
import CreateChannelModal from "./create-channel-modal";
import ChannelItem from "./channel-item";
import ChannelDetail from "./channel-detail";
import ChannelsLeaderboard from "./channels-leaderboard";
import ChannelAchievements from "./channel-achievements";

export default function ChannelsTab({ user, db }) {
  const [allChannels, setAllChannels] = useState([]);
  const [userChannels, setUserChannels] = useState([]);
  const [selectedChannel, setSelectedChannel] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterTab, setFilterTab] = useState("all"); // all, joined, trending
  const [isLoading, setIsLoading] = useState(true);
  const [creatingChannel, setCreatingChannel] = useState(false);

  // Get user achievements (this would come from user profile)
  const [userAchievements, setUserAchievements] = useState([]);

  // Load all channels
  useEffect(() => {
    if (!db || !user?.id) return;

    const loadChannels = async () => {
      try {
        const all = await getAllChannels(db);
        const joined = await getUserChannels(db, user.id);
        setAllChannels(all);
        setUserChannels(joined);
        setIsLoading(false);
      } catch (error) {
        console.error("Error loading channels:", error);
        setIsLoading(false);
      }
    };

    loadChannels();
  }, [db, user?.id]);

  const handleCreateChannel = async (channelData) => {
    setCreatingChannel(true);
    try {
      const channelId = await createChannel(db, {
        ...channelData,
        createdBy: user.displayName || user.email,
        userId: user.id,
      });

      // Refresh channels
      const all = await getAllChannels(db);
      const joined = await getUserChannels(db, user.id);
      setAllChannels(all);
      setUserChannels(joined);
      setShowCreateModal(false);

      // Select the new channel
      const newChannel = all.find((ch) => ch.id === channelId);
      setSelectedChannel(newChannel);
    } catch (error) {
      console.error("Error creating channel:", error);
      alert("Failed to create channel");
    } finally {
      setCreatingChannel(false);
    }
  };

  const handleJoinChannel = async (channel) => {
    try {
      await joinChannel(db, channel.id, user.id, user.displayName || user.email);

      // Refresh user channels
      const joined = await getUserChannels(db, user.id);
      setUserChannels(joined);

      // Refresh all channels
      const all = await getAllChannels(db);
      setAllChannels(all);
    } catch (error) {
      console.error("Error joining channel:", error);
      alert("Failed to join channel");
    }
  };

  const handleLeaveChannel = () => {
    setSelectedChannel(null);

    // Refresh channels
    const refreshChannels = async () => {
      const all = await getAllChannels(db);
      const joined = await getUserChannels(db, user.id);
      setAllChannels(all);
      setUserChannels(joined);
    };
    refreshChannels();
  };

  // Filter channels
  let displayChannels = allChannels;
  if (filterTab === "joined") {
    displayChannels = userChannels;
  } else if (filterTab === "trending") {
    displayChannels = allChannels.sort((a, b) => (b.messageCount || 0) - (a.messageCount || 0)).slice(0, 10);
  }

  // Search
  displayChannels = displayChannels.filter(
    (ch) =>
      ch.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ch.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const userChannelIds = new Set(userChannels.map((ch) => ch.id));

  // Show channel detail if selected
  if (selectedChannel) {
    return (
      <ChannelDetail
        channel={selectedChannel}
        user={user}
        db={db}
        onBack={() => setSelectedChannel(null)}
        onLeave={handleLeaveChannel}
      />
    );
  }

  return (
    <div className="flex flex-col h-full bg-surface overflow-hidden">
      {/* Header */}
      <div className="px-4 py-4 border-b border-outline-variant/20 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-on-surface">Channels</h2>
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-3 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600 transition-all text-sm font-semibold"
          >
            <Plus size={16} />
            <span className="hidden sm:inline">Create</span>
          </button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search channels..."
            className="w-full pl-9 pr-3 py-2 bg-surface-container border border-outline-variant/30 rounded-lg text-sm text-on-surface placeholder:text-secondary/50 focus:outline-none focus:border-indigo-400 transition-all"
          />
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 overflow-x-auto">
          {[
            { id: "all", label: "All Channels", icon: null },
            { id: "joined", label: "Joined", icon: null },
            { id: "trending", label: "Trending", icon: Flame },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setFilterTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg whitespace-nowrap text-sm font-semibold transition-all ${
                  filterTab === tab.id
                    ? "bg-indigo-500/20 text-indigo-400"
                    : "text-secondary hover:text-on-surface hover:bg-surface-container"
                }`}
              >
                {Icon && <Icon size={14} />}
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>3

      {/* Channels List */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
        {isLoading ? (
          <div className="flex items-center justify-center h-full text-secondary">
            Loading channels...
          </div>
        ) : (
          <>
            {/* Leaderboard Section */}
            <ChannelsLeaderboard channels={allChannels} user={user} db={db} />

            {/* Achievements Section */}
            <ChannelAchievements userAchievements={userAchievements} />

            {/* Channels List */}
            <div className="pt-2">
              <p className="text-xs font-semibold text-secondary mb-2 uppercase tracking-wider">Available Channels</p>
              {displayChannels.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center text-secondary">
                  <div className="mb-4 opacity-30">
                    {filterTab === "joined" ? (
                      <p>You haven't joined any channels yet.</p>
                    ) : (
                      <p>No channels found.</p>
                    )}
                  </div>
                  {filterTab === "all" && (
                    <button
                      onClick={() => setShowCreateModal(true)}
                      className="px-4 py-2 bg-indigo-500 text-white rounded-lg text-sm font-semibold hover:bg-indigo-600 transition-all"
                    >
                      Create First Channel
                    </button>
                  )}
                </div>
              ) : (
                displayChannels.map((channel) => (
                  <ChannelItem
                    key={channel.id}
                    channel={channel}
                    onSelect={() => setSelectedChannel(channel)}
                    isSelected={false}
                    isMember={userChannelIds.has(channel.id)}
                    onJoin={() => handleJoinChannel(channel)}
                  />
                ))
              )}
            </div>
          </>
        )}
      </div>

      {/* Create Channel Modal */}
      {showCreateModal && (
        <CreateChannelModal
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateChannel}
          isLoading={creatingChannel}
        />
      )}
    </div>
  );
}
