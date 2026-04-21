import {
	collection,
	addDoc,
	updateDoc,
	doc,
	getDocs,
	getDoc,
	query,
	where,
	serverTimestamp,
	arrayUnion,
	arrayRemove,
	onSnapshot,
	orderBy,
	limit,
} from "firebase/firestore";

// Create a new channel
async function createChannel(db, { name, description, avatarUrl, createdBy, userId }) {
	try {
		const channelsCol = collection(db, "channels_hub");
		const docRef = await addDoc(channelsCol, {
			name,
			description,
			avatarUrl,
			createdBy,
			createdByUserId: userId,
			members: [userId],
			memberCount: 1,
			createdAt: serverTimestamp(),
			updatedAt: serverTimestamp(),
			isActive: true,
			messageCount: 0,
		});
		return docRef.id;
	} catch (error) {
		console.error("Error creating channel:", error);
		throw error;
	}
}

// Get all channels
async function getAllChannels(db) {
	try {
		if (!db) return [];
		const channelsCol = collection(db, "channels_hub");
		const q = query(channelsCol, where("isActive", "==", true));
		const snapshot = await getDocs(q);
		return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
	} catch (error) {
		// Silently fail - likely a permission issue
		return [];
	}
}

// Get user's channels
async function getUserChannels(db, userId) {
	try {
		if (!userId) return [];
		const channelsCol = collection(db, "channels_hub");
		const q = query(channelsCol, where("members", "array-contains", userId));
		const snapshot = await getDocs(q);
		return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
	} catch (error) {
		// Silently fail - likely a permission issue
		// Return empty array to let app continue
		return [];
	}
}

// Subscribe to channel messages in real-time
function subscribeToChannelMessages(db, channelId, callback) {
	try {
		const messagesCol = collection(db, "channels_hub", channelId, "messages");
		const q = query(messagesCol, orderBy("timestamp", "asc"), limit(200));
    
		const unsubscribe = onSnapshot(q, (snapshot) => {
			const messages = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
			callback(messages);
		});
    
		return unsubscribe;
	} catch (error) {
		console.error("Error subscribing to channel messages:", error);
		return () => {};
	}
}

// Send a message to channel
async function sendChannelMessage(db, channelId, { uid, from, text, mediaUrls = [], mediaTypes = [], postType = "message" }) {
	try {
		const messagesCol = collection(db, "channels_hub", channelId, "messages");
		const docRef = await addDoc(messagesCol, {
			uid,
			from,
			text,
			mediaUrls,
			mediaTypes,
			postType,
			reactions: {},
			replyTo: null,
			timestamp: serverTimestamp(),
			edited: false,
		});

		// Update channel's messageCount and updatedAt
		const channelRef = doc(db, "channels_hub", channelId);
		await updateDoc(channelRef, {
			messageCount: arrayUnion(1),
			updatedAt: serverTimestamp(),
		});

		return docRef.id;
	} catch (error) {
		console.error("Error sending channel message:", error);
		throw error;
	}
}

// Join a channel
async function joinChannel(db, channelId, userId, userName) {
	try {
		const channelRef = doc(db, "channels_hub", channelId);
		await updateDoc(channelRef, {
			members: arrayUnion(userId),
			memberCount: arrayUnion(1),
			updatedAt: serverTimestamp(),
		});
	} catch (error) {
		console.error("Error joining channel:", error);
		throw error;
	}
}

// Leave a channel
async function leaveChannel(db, channelId, userId) {
	try {
		const channelRef = doc(db, "channels_hub", channelId);
		await updateDoc(channelRef, {
			members: arrayRemove(userId),
			memberCount: arrayRemove(1),
			updatedAt: serverTimestamp(),
		});
	} catch (error) {
		console.error("Error leaving channel:", error);
		throw error;
	}
}

// Add reaction to message
async function addReactionToMessage(db, channelId, messageId, reaction, userId) {
	try {
		const messageRef = doc(db, "channels_hub", channelId, "messages", messageId);
		const key = `reactions.${reaction}`;
		await updateDoc(messageRef, {
			[key]: arrayUnion(userId),
		});
	} catch (error) {
		console.error("Error adding reaction:", error);
		throw error;
	}
}

// Remove reaction from message
async function removeReactionFromMessage(db, channelId, messageId, reaction, userId) {
	try {
		const messageRef = doc(db, "channels_hub", channelId, "messages", messageId);
		const key = `reactions.${reaction}`;
		await updateDoc(messageRef, {
			[key]: arrayRemove(userId),
		});
	} catch (error) {
		console.error("Error removing reaction:", error);
		throw error;
	}
}

// Delete message
async function deleteChannelMessage(db, channelId, messageId) {
	try {
		const messageRef = doc(db, "channels_hub", channelId, "messages", messageId);
		await updateDoc(messageRef, {
			text: "[deleted]",
			mediaUrls: [],
			deleted: true,
		});
	} catch (error) {
		console.error("Error deleting message:", error);
		throw error;
	}
}

// Get channel details
async function getChannelDetails(db, channelId) {
	try {
		const channelRef = doc(db, "channels_hub", channelId);
		const docSnap = await getDoc(channelRef);
		if (docSnap.exists()) {
			return { id: docSnap.id, ...docSnap.data() };
		}
		return null;
	} catch (error) {
		console.error("Error fetching channel details:", error);
		return null;
	}
}

// Subscribe to channel details in real-time
function subscribeToChannel(db, channelId, callback) {
	try {
		const channelRef = doc(db, "channels_hub", channelId);
		const unsubscribe = onSnapshot(channelRef, (docSnap) => {
			if (docSnap.exists()) {
				callback({ id: docSnap.id, ...docSnap.data() });
			}
		});
		return unsubscribe;
	} catch (error) {
		console.error("Error subscribing to channel:", error);
		return () => {};
	}
}

// Export all functions as ES modules
export {
	createChannel,
	getAllChannels,
	getUserChannels,
	subscribeToChannelMessages,
	sendChannelMessage,
	joinChannel,
	leaveChannel,
	addReactionToMessage,
	removeReactionFromMessage,
	deleteChannelMessage,
	getChannelDetails,
	subscribeToChannel,
};
