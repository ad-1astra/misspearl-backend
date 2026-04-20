"use client";

import { useState, useEffect, useRef } from "react";
import { X, Upload, Trash2, Heart, Share2, MessageCircle, ChevronUp, ChevronDown } from "lucide-react";
import { collection, addDoc, onSnapshot, deleteDoc, doc, serverTimestamp, updateDoc, increment } from "firebase/firestore";

export default function MomentsTab({ user, db, onClose }) {
  const [reels, setReels] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [liked, setLiked] = useState({});
  const videoInputRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const videoRefs = useRef({});

  // Listen to real-time moments
  useEffect(() => {
    if (!db) return;

    try {
      const unsubscribe = onSnapshot(
        collection(db, "moments"),
        (snapshot) => {
          try {
            const momentsData = [];
            snapshot.forEach((doc) => {
              momentsData.push({ id: doc.id, ...doc.data() });
            });
            // Sort by newest first
            momentsData.sort(
              (a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)
            );
            setReels(momentsData);
          } catch (error) {
            console.error("Error processing moments snapshot:", error);
          }
        },
        (error) => {
          console.error("Error listening to moments:", error);
        }
      );

      return () => {
        try {
          unsubscribe();
        } catch (e) {
          console.error("Error unsubscribing from moments:", e);
        }
      };
    } catch (error) {
      console.error("Error setting up moments listener:", error);
      return () => {};
    }
  }, [db]);

  // Handle video file selection
  const handleVideoSelect = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Check file type
    if (!file.type.startsWith("video/")) {
      alert("Please select a video file");
      return;
    }

    // Check file size (max 50MB)
    if (file.size > 50 * 1024 * 1024) {
      alert("Video must be less than 50MB");
      return;
    }

    setUploading(true);

    try {
      // Convert video to base64
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const videoData = e.target?.result;

          // Save to Firestore
          await addDoc(collection(db, "moments"), {
            userId: user.id || user.uid,
            userName: user.name || user.email?.split("@")[0],
            userAvatar: user.avatar || "",
            videoData: videoData, // Base64 encoded video
            caption: "", // Can be added later
            likes: 0,
            likedBy: [],
            comments: 0,
            shares: 0,
            createdAt: serverTimestamp(),
          });

          alert("Video posted successfully!");
          setShowUploadModal(false);
          videoInputRef.current.value = "";
        } catch (error) {
          console.error("Error saving moment:", error);
          alert("Failed to post video");
        } finally {
          setUploading(false);
        }
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error("Error processing video:", error);
      alert("Error processing video");
      setUploading(false);
    }
  };

  // Delete moment
  const handleDeleteMoment = async (momentId) => {
    if (!confirm("Delete this moment?")) return;

    try {
      await deleteDoc(doc(db, "moments", momentId));
    } catch (error) {
      console.error("Error deleting moment:", error);
      alert("Failed to delete moment");
    }
  };

  // Like/unlike moment
  const handleLikeMoment = async (momentId, currentLikes, likedBy) => {
    const userId = user.id || user.uid;
    const hasLiked = likedBy?.includes(userId);

    try {
      const momentRef = doc(db, "moments", momentId);
      await updateDoc(momentRef, {
        likes: hasLiked ? currentLikes - 1 : currentLikes + 1,
        likedBy: hasLiked
          ? likedBy.filter((id) => id !== userId)
          : [...(likedBy || []), userId],
      });

      setLiked((prev) => ({
        ...prev,
        [momentId]: !hasLiked,
      }));
    } catch (error) {
      console.error("Error updating like:", error);
    }
  };

  // Scroll to next reel
  const handleNextReel = () => {
    if (currentIndex < reels.length - 1) {
      const newIndex = currentIndex + 1;
      setCurrentIndex(newIndex);
      scrollToReel(newIndex);
    }
  };

  // Scroll to previous reel
  const handlePrevReel = () => {
    if (currentIndex > 0) {
      const newIndex = currentIndex - 1;
      setCurrentIndex(newIndex);
      scrollToReel(newIndex);
    }
  };

  // Scroll container to reel
  const scrollToReel = (index) => {
    if (scrollContainerRef.current) {
      const container = scrollContainerRef.current;
      const reel = container.children[index];
      reel?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };

  // Handle video playback on view
  useEffect(() => {
    if (reels.length > 0 && videoRefs.current[reels[currentIndex]?.id]) {
      const video = videoRefs.current[reels[currentIndex]?.id];
      if (video) {
        video.play().catch(() => {
          // Auto-play might be blocked
        });
      }
    }
  }, [currentIndex, reels]);

  if (reels.length === 0 && !showUploadModal) {
    return (
      <div className="fixed inset-0 bg-background z-50 flex flex-col items-center justify-center">
        <button
          onClick={onClose}
          className="absolute top-4 left-4 p-2 hover:bg-surface rounded-lg transition"
        >
          <X size={24} className="text-on-surface" />
        </button>

        <div className="text-center space-y-4">
          <div className="w-16 h-16 bg-brand-orange/10 rounded-full flex items-center justify-center mx-auto">
            <Upload size={32} className="text-brand-orange" />
          </div>
          <h2 className="font-headline text-xl font-bold text-on-surface">No Moments Yet</h2>
          <p className="text-sm text-secondary">Be the first to share a moment!</p>
          <button
            onClick={() => setShowUploadModal(true)}
            className="mt-6 px-6 py-3 bg-brand-orange text-white rounded-xl font-bold hover:bg-brand-orange/90 transition"
          >
            Post Your First Moment
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black z-50 overflow-hidden">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 z-10 bg-gradient-to-b from-black/50 to-transparent p-4 flex items-center justify-between">
        <button
          onClick={onClose}
          className="p-2 hover:bg-white/10 rounded-lg transition"
        >
          <X size={24} className="text-white" />
        </button>
        <h1 className="font-bold text-lg text-white">Moments</h1>
        <button
          onClick={() => setShowUploadModal(true)}
          className="p-2 hover:bg-white/10 rounded-lg transition"
        >
          <Upload size={24} className="text-white" />
        </button>
      </div>

      {/* Video Container */}
      <div
        ref={scrollContainerRef}
        className="h-screen overflow-y-scroll snap-y snap-mandatory scrollbar-hide"
        style={{ scrollBehavior: "smooth" }}
      >
        {reels.map((reel, index) => (
          <div
            key={reel.id}
            className="h-screen w-full snap-start flex items-center justify-center bg-black relative group"
          >
            {/* Video */}
            <video
              ref={(el) => {
                if (el) videoRefs.current[reel.id] = el;
              }}
              className="w-full h-full object-cover"
              controls={false}
              loop
              onClick={() => {
                const video = videoRefs.current[reel.id];
                if (video?.paused) {
                  video.play();
                } else {
                  video?.pause();
                }
              }}
            >
              <source src={reel.videoData} type="video/mp4" />
            </video>

            {/* User Info - Top Left */}
            <div className="absolute top-20 left-4 z-10 flex items-center gap-3">
              {reel.userAvatar && (
                <img
                  src={reel.userAvatar}
                  alt={reel.userName}
                  className="w-10 h-10 rounded-full object-cover border-2 border-white"
                />
              )}
              {!reel.userAvatar && (
                <div className="w-10 h-10 rounded-full bg-brand-orange flex items-center justify-center text-white text-sm font-bold border-2 border-white">
                  {reel.userName?.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div>
                <p className="text-white font-bold text-sm">{reel.userName}</p>
                <p className="text-white/70 text-xs">
                  {reel.createdAt
                    ? new Date(reel.createdAt.seconds * 1000).toLocaleDateString()
                    : "Now"}
                </p>
              </div>
            </div>

            {/* Interaction Buttons - Right Side */}
            <div className="absolute bottom-20 right-4 z-10 flex flex-col gap-6">
              {/* Like Button */}
              <button
                onClick={() =>
                  handleLikeMoment(reel.id, reel.likes || 0, reel.likedBy || [])
                }
                className="flex flex-col items-center gap-1 group/btn"
              >
                <div
                  className={`p-3 rounded-full transition ${
                    liked[reel.id] ||
                    reel.likedBy?.includes(user.id || user.uid)
                      ? "bg-red-500 text-white"
                      : "bg-white/30 text-white group-hover/btn:bg-white/50"
                  }`}
                >
                  <Heart
                    size={24}
                    fill={
                      liked[reel.id] ||
                      reel.likedBy?.includes(user.id || user.uid)
                        ? "currentColor"
                        : "none"
                    }
                  />
                </div>
                <span className="text-white text-xs font-semibold">
                  {reel.likes || 0}
                </span>
              </button>

              {/* Comment Button */}
              <button className="flex flex-col items-center gap-1 group/btn">
                <div className="p-3 rounded-full bg-white/30 text-white group-hover/btn:bg-white/50 transition">
                  <MessageCircle size={24} />
                </div>
                <span className="text-white text-xs font-semibold">
                  {reel.comments || 0}
                </span>
              </button>

              {/* Share Button */}
              <button className="flex flex-col items-center gap-1 group/btn">
                <div className="p-3 rounded-full bg-white/30 text-white group-hover/btn:bg-white/50 transition">
                  <Share2 size={24} />
                </div>
                <span className="text-white text-xs font-semibold">
                  {reel.shares || 0}
                </span>
              </button>

              {/* Delete Button (if owner) */}
              {(reel.userId === user.id || reel.userId === user.uid) && (
                <button
                  onClick={() => handleDeleteMoment(reel.id)}
                  className="flex flex-col items-center gap-1 group/btn"
                >
                  <div className="p-3 rounded-full bg-red-500/50 text-white group-hover/btn:bg-red-500 transition">
                    <Trash2 size={24} />
                  </div>
                </button>
              )}
            </div>

            {/* Navigation Arrows */}
            {index > 0 && (
              <button
                onClick={handlePrevReel}
                className="absolute top-1/2 left-4 z-10 p-2 rounded-full bg-white/30 hover:bg-white/50 text-white transition -translate-y-1/2"
              >
                <ChevronUp size={24} />
              </button>
            )}
            {index < reels.length - 1 && (
              <button
                onClick={handleNextReel}
                className="absolute top-1/2 right-4 z-10 p-2 rounded-full bg-white/30 hover:bg-white/50 text-white transition -translate-y-1/2"
              >
                <ChevronDown size={24} />
              </button>
            )}

            {/* Reel Counter */}
            <div className="absolute bottom-4 left-4 z-10 text-white text-sm font-semibold">
              {index + 1} / {reels.length}
            </div>
          </div>
        ))}
      </div>

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-surface rounded-2xl p-6 max-w-sm w-full space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-lg font-bold text-on-surface">
                Post a Moment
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
                ref={videoInputRef}
                type="file"
                accept="video/*"
                onChange={handleVideoSelect}
                disabled={uploading}
                className="hidden"
              />

              <button
                onClick={() => videoInputRef.current?.click()}
                disabled={uploading}
                className="flex flex-col items-center gap-3"
              >
                <div className="w-12 h-12 bg-brand-orange/10 rounded-full flex items-center justify-center">
                  <Upload size={24} className="text-brand-orange" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-on-surface">
                    {uploading ? "Uploading..." : "Tap to select video"}
                  </p>
                  <p className="text-xs text-secondary mt-1">
                    Max 50MB • MP4, MOV, WebM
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

      {/* Hidden video input */}
      <input
        ref={videoInputRef}
        type="file"
        accept="video/*"
        onChange={handleVideoSelect}
        disabled={uploading}
        className="hidden"
      />
    </div>
  );
}
