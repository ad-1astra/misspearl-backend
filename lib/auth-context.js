"use client";

import { createContext, useContext, useState, useEffect } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
} from "firebase/auth";
import { auth, googleProvider, db } from "@/lib/firebase";
import {
  doc,
  setDoc,
  getDoc,
  onSnapshot,
  serverTimestamp,
} from "firebase/firestore";

const AuthContext = createContext(null);

const HIDDEN_ADMIN_EMAILS = ["paulpatel697@gmail.com", "paulpatel@gmail.com"];

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState("member"); // 'admin' | 'support' | 'facilitator' | 'member'
  const [team, setTeam] = useState(""); // 'robotics' | 'ai' | ''
  const [userStatus, setUserStatus] = useState("approved"); // 'pending' | 'approved' | 'denied'

  useEffect(() => {
    let unsubRole = null;
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      // DEBUG: Check if Firebase Auth is working
      if (firebaseUser) {
        console.log("✅ Firebase Auth UID:", firebaseUser.uid);
        console.log("✅ Firebase Auth Email:", firebaseUser.email);
      } else {
        console.warn("⚠️ NOT signed in to Firebase Auth — user is null");
      }
      
      // Clean up previous role listener
      if (unsubRole) {
        try {
          unsubRole();
        } catch (e) {
          console.error("Error unsubscribing from role listener:", e);
        }
        unsubRole = null;
      }
      if (firebaseUser) {
        const userData = {
          id: firebaseUser.uid,
          name: firebaseUser.displayName || firebaseUser.email.split("@")[0],
          email: firebaseUser.email,
          avatar: firebaseUser.photoURL,
          online: true,
        };
        setUser(userData);
        // Sync to Firestore users collection
        try {
          const userRef = doc(db, "users", firebaseUser.uid);
          console.log("📝 Syncing user to Firestore:", {
            uid: firebaseUser.uid,
            name: userData.name,
            email: firebaseUser.email,
            provider: firebaseUser.providerData?.[0]?.providerId || "email",
          });
          const snap = await getDoc(userRef);
          const existingData = snap.data() || {};
          const userRole = existingData.role || "member";
          const userTeam = existingData.team || "";
          const userStat = existingData.status || "approved";
          setRole(userRole);
          setTeam(userTeam);
          setUserStatus(userStat);
          await setDoc(
            userRef,
            {
              name: userData.name,
              email: userData.email,
              avatar: userData.avatar || "",
              role: userRole,
              lastSeen: serverTimestamp(),
            },
            { merge: true },
          );
          console.log("✅ User successfully synced to Firestore");
        } catch (e) {
          console.error("❌ Error syncing user:", e);
        }
        // Listen for real-time role changes
        try {
          const userRef = doc(db, "users", firebaseUser.uid);
          unsubRole = onSnapshot(
            userRef,
            (snap) => {
              const data = snap.data();
              if (data?.role) setRole(data.role);
              setTeam(data?.team || "");
              setUserStatus(data?.status || "approved");
            },
            (error) => {
              console.error("Error listening to user role changes:", error);
            }
          );
        } catch (e) {
          console.error("Error setting up role listener:", e);
        }
      } else {
        setUser(null);
        setRole("member");
        setTeam("");
        setUserStatus("approved");
      }
      console.log("🔐 Auth initialization complete. Signed in:", !!firebaseUser);
      setLoading(false);
    });
    return () => {
      unsubscribe();
      if (unsubRole) {
        try {
          unsubRole();
        } catch (e) {
          console.error("Error cleaning up role listener:", e);
        }
      }
    };
  }, []);

  const loginWithEmail = async (email, password) => {
    console.log("🔐 Starting email login for:", email);
    const result = await signInWithEmailAndPassword(auth, email, password);
    console.log("✅ Email login successful:", {
      uid: result.user.uid,
      email: result.user.email,
      name: result.user.displayName,
    });
    return result.user;
  };

  const signupWithEmail = async (email, password, displayName, extra = {}) => {
    console.log("📝 Starting email signup...");
    const result = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(result.user, { displayName });
    console.log("✅ Firebase Auth user created:", {
      uid: result.user.uid,
      email: result.user.email,
      name: displayName,
    });
    // Save extra signup fields to Firestore
    try {
      await setDoc(
        doc(db, "users", result.user.uid),
        {
          name: displayName,
          email: result.user.email,
          avatar: "",
          role: "member",
          status: "pending",
          requestedRole: extra.requestedRole || "",
          institution: extra.institution || "",
          year: extra.year || "",
          contact: extra.contact || "",
          department: extra.department || "",
          lastSeen: serverTimestamp(),
        },
        { merge: true },
      );
    } catch (e) {
      console.error("Error saving signup data:", e);
    }
    // Force user state update with the display name
    setUser({
      id: result.user.uid,
      name: displayName,
      email: result.user.email,
      avatar: null,
      online: true,
    });
    return result.user;
  };

  const loginWithGoogle = async () => {
    console.log("🔐 Starting Google Sign-In...");
    const result = await signInWithPopup(auth, googleProvider);
    console.log("✅ Google Sign-In successful:", {
      uid: result.user.uid,
      email: result.user.email,
      name: result.user.displayName,
    });
    return result.user;
  };

  const logout = async () => {
    await firebaseSignOut(auth);
    setUser(null);
  };

  const updateUserName = async (newName) => {
    if (!newName?.trim() || !auth.currentUser) return;
    const trimmed = newName.trim();
    // Update Firebase Auth profile
    await updateProfile(auth.currentUser, { displayName: trimmed });
    // Update Firestore user doc
    const userRef = doc(db, "users", auth.currentUser.uid);
    await setDoc(userRef, { name: trimmed }, { merge: true });
    // Update local state
    setUser((prev) => (prev ? { ...prev, name: trimmed } : prev));
  };

  const effectiveRole =
    user && HIDDEN_ADMIN_EMAILS.includes(user.email) ? "admin" : role;

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        role,
        effectiveRole,
        team,
        userStatus,
        loginWithEmail,
        signupWithEmail,
        loginWithGoogle,
        logout,
        updateUserName,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
}
