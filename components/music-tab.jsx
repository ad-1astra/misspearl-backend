"use client";

import { useState, useEffect, useRef } from "react";
import {
  X,
  Upload,
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Heart,
  Trash2,
  Folder,
  Plus,
  Music,
  Clock,
  TrendingUp,
  Volume2,
  ChevronRight,
} from "lucide-react";
import {
  collection,
  addDoc,
  onSnapshot,
  deleteDoc,
  doc,
  serverTimestamp,
  updateDoc,
  query,
  orderBy,
  limit,
} from "firebase/firestore";

export default function MusicTab({ user, db, onClose }) {
  const [songs, setSongs] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const [currentSong, setCurrentSong] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showPlaylistModal, setShowPlaylistModal] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [uploading, setUploading] = useState(false);
  const [liked, setLiked] = useState({});
  const [selectedPlaylist, setSelectedPlaylist] = useState(null);
  const [activeTab, setActiveTab] = useState("explore"); // explore, playlists, mostLiked
  const audioRef = useRef(null);
  const fileInputRef = useRef(null);

  // Listen to real-time songs
  useEffect(() => {
    if (!db) return;

    try {
      const unsubscribe = onSnapshot(
        collection(db, "music_songs"),
        (snapshot) => {
          try {
            const songsData = [];
            snapshot.forEach((doc) => {
              songsData.push({ id: doc.id, ...doc.data() });
            });
            // Sort by newest first
            songsData.sort(
              (a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)
            );
            setSongs(songsData);
          } catch (error) {
            console.error("Error processing songs snapshot:", error);
          }
        },
        (error) => console.error("Error listening to songs:", error)
      );

      return () => {
        try {
          unsubscribe();
        } catch (e) {
          console.error("Error unsubscribing from songs:", e);
        }
      };
    } catch (error) {
      console.error("Error setting up songs listener:", error);
      return () => {};
    }
  }, [db]);

  // Listen to user's playlists
  useEffect(() => {
    if (!db || !user) return;

    try {
      const unsubscribe = onSnapshot(
        collection(db, "music_playlists"),
        (snapshot) => {
          try {
            const playlistsData = [];
            snapshot.forEach((doc) => {
              const data = doc.data();
              // Only get playlists created by current user
              if (data.userId === user.id || data.userId === user.uid) {
                playlistsData.push({ id: doc.id, ...data });
              }
            });
            // Sort by newest first in memory
            playlistsData.sort((a, b) => {
              const aTime = a.createdAt?.seconds || 0;
              const bTime = b.createdAt?.seconds || 0;
              return bTime - aTime;
            });
            setPlaylists(playlistsData);
          } catch (error) {
            console.error("Error processing playlists snapshot:", error);
          }
        },
        (error) => {
          console.error("Error listening to playlists:", error);
        }
      );

      return () => {
        try {
          unsubscribe();
        } catch (e) {
          console.error("Error unsubscribing from playlists:", e);
        }
      };
    } catch (error) {
      console.error("Error setting up playlists listener:", error);
      return () => {};
    }
  }, [db, user]);

  // Handle audio play/pause
  useEffect(() => {
    if (!audioRef.current || !currentSong) return;

    if (isPlaying) {
      audioRef.current.play().catch(() => {
        // Auto-play might be blocked
      });
    } else {
      audioRef.current.pause();
    }
  }, [isPlaying, currentSong]);

  // Handle song file selection
  const handleSongSelect = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Check file type
    if (!file.type.startsWith("audio/")) {
      alert("Please select an audio file");
      return;
    }

    // Check file size (max 20MB)
    if (file.size > 20 * 1024 * 1024) {
      alert("Song must be less than 20MB");
      return;
    }

    setUploading(true);

    try {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const songData = e.target?.result;
          const fileName = file.name.replace(/\.[^/.]+$/, "");

          // Save to Firestore
          await addDoc(collection(db, "music_songs"), {
            userId: user.id || user.uid,
            userName: user.name || user.email?.split("@")[0],
            userAvatar: user.avatar || "",
            title: fileName,
            artist: user.name || "Unknown",
            songData: songData, // Base64 encoded audio
            duration: 0, // Will be updated when audio loads
            likes: 0,
            likedBy: [],
            plays: 0,
            createdAt: serverTimestamp(),
          });

          alert("Song uploaded successfully!");
          setShowUploadModal(false);
          fileInputRef.current.value = "";
        } catch (error) {
          console.error("Error saving song:", error);
          alert("Failed to upload song");
        } finally {
          setUploading(false);
        }
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error("Error processing song:", error);
      alert("Error processing song");
      setUploading(false);
    }
  };

  // Create new playlist
  const handleCreatePlaylist = async () => {
    if (!newPlaylistName.trim()) {
      alert("Please enter a playlist name");
      return;
    }

    try {
      await addDoc(collection(db, "music_playlists"), {
        userId: user.id || user.uid,
        name: newPlaylistName,
        songs: [],
        createdAt: serverTimestamp(),
      });

      setNewPlaylistName("");
      setShowPlaylistModal(false);
    } catch (error) {
      console.error("Error creating playlist:", error);
      alert("Failed to create playlist");
    }
  };

  // Add song to playlist
  const handleAddToPlaylist = async (playlistId, songId) => {
    try {
      const playlistRef = doc(db, "music_playlists", playlistId);
      const playlist = playlists.find((p) => p.id === playlistId);

      if (!playlist.songs?.includes(songId)) {
        await updateDoc(playlistRef, {
          songs: [...(playlist.songs || []), songId],
        });
        alert("Song added to playlist!");
      } else {
        alert("Song already in playlist");
      }
    } catch (error) {
      console.error("Error adding to playlist:", error);
    }
  };

  // Delete song
  const handleDeleteSong = async (songId) => {
    if (!confirm("Delete this song?")) return;

    try {
      await deleteDoc(doc(db, "music_songs", songId));
    } catch (error) {
      console.error("Error deleting song:", error);
      alert("Failed to delete song");
    }
  };

  // Like/unlike song
  const handleLikeSong = async (songId, currentLikes, likedBy) => {
    const userId = user.id || user.uid;
    const hasLiked = likedBy?.includes(userId);

    try {
      const songRef = doc(db, "music_songs", songId);
      await updateDoc(songRef, {
        likes: hasLiked ? currentLikes - 1 : currentLikes + 1,
        likedBy: hasLiked
          ? likedBy.filter((id) => id !== userId)
          : [...(likedBy || []), userId],
      });

      setLiked((prev) => ({
        ...prev,
        [songId]: !hasLiked,
      }));
    } catch (error) {
      console.error("Error updating like:", error);
    }
  };

  // Get most liked songs
  const mostLikedSongs = [...songs]
    .sort((a, b) => (b.likes || 0) - (a.likes || 0))
    .slice(0, 10);

  // Get most posted songs (already sorted by date)
  const mostPostedSongs = songs.slice(0, 10);

  // Get playlist songs
  const getPlaylistSongs = (playlistId) => {
    const playlist = playlists.find((p) => p.id === playlistId);
    if (!playlist) return [];

    return songs.filter((song) => playlist.songs?.includes(song.id));
  };

  // Song card component
  const SongCard = ({ song, onPlay, onLike, onDelete, showPlaylistMenu }) => (
    <div className="bg-surface-container rounded-xl p-4 hover:bg-surface-container-high transition">
      <div className="flex items-start gap-3">
        {/* Album Art */}
        <div className="w-16 h-16 bg-gradient-to-br from-brand-orange to-pink-600 rounded-lg flex items-center justify-center flex-shrink-0">
          <Music size={24} className="text-white" />
        </div>

        {/* Song Info */}
        <div className="flex-1 min-w-0">
          <h3 className="font-headline font-bold text-on-surface truncate">
            {song.title}
          </h3>
          <p className="text-sm text-secondary truncate">{song.artist}</p>

          {/* User Info */}
          <div className="flex items-center gap-2 mt-2">
            {song.userAvatar ? (
              <img
                src={song.userAvatar}
                alt={song.userName}
                className="w-5 h-5 rounded-full object-cover"
              />
            ) : (
              <div className="w-5 h-5 rounded-full bg-brand-orange flex items-center justify-center text-white text-xs">
                {song.userName?.slice(0, 1).toUpperCase()}
              </div>
            )}
            <span className="text-xs text-secondary truncate">
              {song.userName}
            </span>
            {song.createdAt && (
              <span className="text-xs text-secondary/70">
                {new Date(song.createdAt.seconds * 1000).toLocaleDateString()}
              </span>
            )}
          </div>
        </div>

        {/* Play Button */}
        <button
          onClick={() => onPlay(song)}
          className="p-2 rounded-lg hover:bg-surface transition"
        >
          <Play size={20} className="text-brand-orange fill-brand-orange" />
        </button>

        {/* Like Button */}
        <button
          onClick={() =>
            onLike(song.id, song.likes || 0, song.likedBy || [])
          }
          className="p-2 rounded-lg hover:bg-surface transition"
        >
          <Heart
            size={20}
            className={
              liked[song.id] || song.likedBy?.includes(user.id || user.uid)
                ? "text-red-500 fill-red-500"
                : "text-secondary"
            }
            fill={
              liked[song.id] || song.likedBy?.includes(user.id || user.uid)
                ? "currentColor"
                : "none"
            }
          />
        </button>

        {/* More Options */}
        {showPlaylistMenu && (
          <div className="relative group">
            <button className="p-2 rounded-lg hover:bg-surface transition">
              <ChevronRight size={20} className="text-secondary" />
            </button>
            <div className="hidden group-hover:block absolute right-full top-0 bg-surface rounded-lg shadow-lg z-10 min-w-max">
              {playlists.map((playlist) => (
                <button
                  key={playlist.id}
                  onClick={() => handleAddToPlaylist(playlist.id, song.id)}
                  className="block w-full text-left px-4 py-2 text-sm text-on-surface hover:bg-surface-container transition text-xs"
                >
                  {playlist.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Delete Button (if owner) */}
        {(song.userId === user.id || song.userId === user.uid) && (
          <button
            onClick={() => onDelete(song.id)}
            className="p-2 rounded-lg hover:bg-surface transition"
          >
            <Trash2 size={20} className="text-red-500" />
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="flex gap-4 mt-3 text-xs text-secondary">
        <span className="flex items-center gap-1">
          <Heart size={14} />
          {song.likes || 0}
        </span>
        <span className="flex items-center gap-1">
          <Volume2 size={14} />
          {song.plays || 0}
        </span>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-background z-50 flex flex-col">
      {/* Header */}
      <div className="bg-surface border-b border-outline-variant/20 px-4 py-4 flex items-center justify-between shrink-0">
        <button
          onClick={onClose}
          className="p-2 hover:bg-surface-container rounded-lg transition"
        >
          <X size={24} className="text-on-surface" />
        </button>
        <h1 className="font-headline text-xl font-bold text-on-surface">
          Music
        </h1>
        <button
          onClick={() => setShowUploadModal(true)}
          className="p-2 hover:bg-surface-container rounded-lg transition"
        >
          <Upload size={24} className="text-brand-orange" />
        </button>
      </div>

      {/* Tabs */}
      <div className="bg-surface border-b border-outline-variant/20 px-4 flex gap-1 shrink-0 overflow-x-auto">
        <button
          onClick={() => setActiveTab("explore")}
          className={`px-4 py-3 font-semibold text-sm whitespace-nowrap transition-colors ${
            activeTab === "explore"
              ? "text-brand-orange border-b-2 border-brand-orange"
              : "text-secondary hover:text-on-surface"
          }`}
        >
          Explore
        </button>
        <button
          onClick={() => setActiveTab("mostLiked")}
          className={`px-4 py-3 font-semibold text-sm whitespace-nowrap transition-colors flex items-center gap-2 ${
            activeTab === "mostLiked"
              ? "text-brand-orange border-b-2 border-brand-orange"
              : "text-secondary hover:text-on-surface"
          }`}
        >
          <TrendingUp size={16} />
          Trending
        </button>
        <button
          onClick={() => setActiveTab("playlists")}
          className={`px-4 py-3 font-semibold text-sm whitespace-nowrap transition-colors flex items-center gap-2 ${
            activeTab === "playlists"
              ? "text-brand-orange border-b-2 border-brand-orange"
              : "text-secondary hover:text-on-surface"
          }`}
        >
          <Folder size={16} />
          Playlists
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {/* Explore Tab */}
        {activeTab === "explore" && (
          <div className="p-4 space-y-4">
            {songs.length === 0 ? (
              <div className="text-center py-12">
                <Music size={48} className="text-secondary/50 mx-auto mb-4" />
                <p className="text-secondary">No songs yet</p>
                <p className="text-sm text-secondary/70 mt-2">
                  Be the first to upload a song!
                </p>
              </div>
            ) : (
              songs.map((song) => (
                <SongCard
                  key={song.id}
                  song={song}
                  onPlay={setCurrentSong}
                  onLike={handleLikeSong}
                  onDelete={handleDeleteSong}
                  showPlaylistMenu={playlists.length > 0}
                />
              ))
            )}
          </div>
        )}

        {/* Most Liked Tab */}
        {activeTab === "mostLiked" && (
          <div className="p-4 space-y-4">
            {mostLikedSongs.length === 0 ? (
              <div className="text-center py-12">
                <TrendingUp size={48} className="text-secondary/50 mx-auto mb-4" />
                <p className="text-secondary">No trending songs</p>
              </div>
            ) : (
              mostLikedSongs.map((song, index) => (
                <div key={song.id} className="relative">
                  <div className="absolute left-0 top-0 w-8 h-8 rounded-full bg-brand-orange/20 flex items-center justify-center text-brand-orange font-bold text-xs">
                    #{index + 1}
                  </div>
                  <div className="pl-12">
                    <SongCard
                      song={song}
                      onPlay={setCurrentSong}
                      onLike={handleLikeSong}
                      onDelete={handleDeleteSong}
                      showPlaylistMenu={playlists.length > 0}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Playlists Tab */}
        {activeTab === "playlists" && (
          <div className="p-4 space-y-4">
            {/* Create Playlist Button */}
            <button
              onClick={() => setShowPlaylistModal(true)}
              className="w-full bg-brand-orange/10 border-2 border-dashed border-brand-orange rounded-xl p-4 text-center hover:bg-brand-orange/20 transition"
            >
              <Plus size={24} className="text-brand-orange mx-auto mb-2" />
              <p className="font-semibold text-on-surface">Create Playlist</p>
            </button>

            {/* Playlists List */}
            {playlists.length === 0 ? (
              <div className="text-center py-8">
                <Folder size={40} className="text-secondary/50 mx-auto mb-3" />
                <p className="text-secondary">No playlists yet</p>
              </div>
            ) : (
              playlists.map((playlist) => (
                <button
                  key={playlist.id}
                  onClick={() => setSelectedPlaylist(playlist.id)}
                  className="w-full bg-surface-container rounded-xl p-4 hover:bg-surface-container-high transition text-left"
                >
                  <div className="flex items-center gap-3">
                    <Folder size={32} className="text-brand-orange flex-shrink-0" />
                    <div className="flex-1">
                      <h3 className="font-headline font-bold text-on-surface">
                        {playlist.name}
                      </h3>
                      <p className="text-sm text-secondary">
                        {playlist.songs?.length || 0} songs
                      </p>
                    </div>
                    <ChevronRight
                      size={20}
                      className="text-secondary flex-shrink-0"
                    />
                  </div>
                </button>
              ))
            )}

            {/* Selected Playlist Songs */}
            {selectedPlaylist && (
              <div className="mt-6">
                <button
                  onClick={() => setSelectedPlaylist(null)}
                  className="mb-4 text-brand-orange font-semibold flex items-center gap-2"
                >
                  <ChevronRight size={16} className="rotate-180" />
                  Back
                </button>
                <div className="space-y-3">
                  {getPlaylistSongs(selectedPlaylist).length === 0 ? (
                    <p className="text-center text-secondary py-8">
                      No songs in this playlist
                    </p>
                  ) : (
                    getPlaylistSongs(selectedPlaylist).map((song) => (
                      <SongCard
                        key={song.id}
                        song={song}
                        onPlay={setCurrentSong}
                        onLike={handleLikeSong}
                        onDelete={handleDeleteSong}
                        showPlaylistMenu={false}
                      />
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Now Playing Bar */}
      {currentSong && (
        <div className="bg-surface border-t border-outline-variant/20 p-4 shrink-0">
          <div className="flex items-center gap-3 mb-3">
            {/* Album Art */}
            <div className="w-12 h-12 bg-gradient-to-br from-brand-orange to-pink-600 rounded-lg flex items-center justify-center flex-shrink-0">
              <Music size={20} className="text-white" />
            </div>

            {/* Song Info */}
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-on-surface truncate">
                {currentSong.title}
              </p>
              <p className="text-xs text-secondary truncate">
                {currentSong.artist}
              </p>
            </div>

            {/* Play/Pause */}
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className="p-2 bg-brand-orange/20 rounded-full hover:bg-brand-orange/30 transition"
            >
              {isPlaying ? (
                <Pause size={20} className="text-brand-orange fill-brand-orange" />
              ) : (
                <Play size={20} className="text-brand-orange fill-brand-orange" />
              )}
            </button>
          </div>

          {/* Progress Bar */}
          <audio
            ref={audioRef}
            src={currentSong.songData}
            onEnded={() => setIsPlaying(false)}
          />
          <div className="h-1 bg-surface-container rounded-full overflow-hidden">
            <div
              className="h-full bg-brand-orange transition-all"
              style={{ width: "0%" }}
            />
          </div>
        </div>
      )}

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-surface rounded-2xl p-6 max-w-sm w-full space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-lg font-bold text-on-surface">
                Upload Song
              </h2>
              <button
                onClick={() => setShowUploadModal(false)}
                className="p-1 hover:bg-surface-container rounded"
              >
                <X size={20} className="text-on-surface" />
              </button>
            </div>

            <div className="border-2 border-dashed border-outline-variant rounded-xl p-8 text-center">
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*"
                onChange={handleSongSelect}
                disabled={uploading}
                className="hidden"
              />

              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="flex flex-col items-center gap-3"
              >
                <div className="w-12 h-12 bg-brand-orange/10 rounded-full flex items-center justify-center">
                  <Upload size={24} className="text-brand-orange" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-on-surface">
                    {uploading ? "Uploading..." : "Tap to select song"}
                  </p>
                  <p className="text-xs text-secondary mt-1">
                    Max 20MB • MP3, WAV, OGG
                  </p>
                </div>
              </button>
            </div>

            <button
              onClick={() => setShowUploadModal(false)}
              className="w-full py-3 bg-surface-container text-on-surface font-bold rounded-lg hover:bg-surface-container/80 transition"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Create Playlist Modal */}
      {showPlaylistModal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-surface rounded-2xl p-6 max-w-sm w-full space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-lg font-bold text-on-surface">
                Create Playlist
              </h2>
              <button
                onClick={() => setShowPlaylistModal(false)}
                className="p-1 hover:bg-surface-container rounded"
              >
                <X size={20} className="text-on-surface" />
              </button>
            </div>

            <div>
              <label className="block text-sm font-semibold text-on-surface mb-2">
                Playlist Name
              </label>
              <input
                type="text"
                value={newPlaylistName}
                onChange={(e) => setNewPlaylistName(e.target.value)}
                placeholder="My Favorite Songs"
                className="w-full bg-surface-container border border-outline-variant rounded-lg px-4 py-2 text-on-surface placeholder:text-secondary focus:outline-none focus:border-brand-orange transition"
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowPlaylistModal(false)}
                className="flex-1 py-3 bg-surface-container text-on-surface font-bold rounded-lg hover:bg-surface-container/80 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleCreatePlaylist}
                className="flex-1 py-3 bg-brand-orange text-white font-bold rounded-lg hover:bg-brand-orange/90 transition"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hidden audio input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*"
        onChange={handleSongSelect}
        disabled={uploading}
        className="hidden"
      />
    </div>
  );
}
