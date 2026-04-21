# 🧪 TESTING GUIDE - Channels Feature

## Quick Start Testing

### Prerequisites
- ✅ Firebase configured
- ✅ Build passing (npm run build)
- ✅ Dev server running (npm run dev)

## Step-by-Step Testing Guide

### Test 1: Channel Creation
```
1. Click "Channels" in home tab
2. Click "Create" button
3. Enter channel name: "Test Channel"
4. Enter description: "Testing this awesome feature"
5. (Optional) Click "Generate Avatar" for random color
6. Click "Create Channel"
✅ Expected: New channel appears in list
```

### Test 2: Channel Discovery
```
1. Create another user account (or use different device)
2. Navigate to Channels
3. See first channel in "All Channels" list
4. Verify channel shows:
   - Name ✓
   - Description ✓
   - Member count (should be 1)
   - Message count (should be 0)
   - Join button
✅ Expected: Can see all created channels
```

### Test 3: Joining Channels
```
1. As second user, click "Join" on any channel
2. Verify button changes to "Member"
3. See member count increase by 1
4. Switch to "Joined" filter tab
✅ Expected: Channel appears in "Joined" tab
```

### Test 4: Real-Time Messaging
```
1. User 1: Click channel to enter
2. User 2: Click same channel
3. User 1: Type message "Hello from User 1"
4. User 1: Press Enter or click Send
5. User 2: See message appear instantly
6. User 2: Type reply "Hello from User 2"
7. User 1: See message update in real-time
✅ Expected: Messages appear instantly on both sides
```

### Test 5: Media Sharing
```
1. In channel, click image icon (📸)
2. Select a photo from device
3. See preview thumbnail appear
4. Click message input or just send
5. Other user sees:
   - Your message text
   - Photo preview below message
   - Can click photo to view full size
✅ Expected: Photo displays in message bubble
```

### Test 6: Video Sharing
```
1. In channel, click image icon (📸)
2. Select a video file (MP4, WebM, etc.)
3. See video preview thumbnail
4. Send message
5. Other user sees video player with controls
✅ Expected: Video player appears with play button
```

### Test 7: Emoji Reactions
```
1. Hover over any message
2. Click "😊" button that appears
3. See reaction picker with 8 emojis
4. Click "❤️"
5. See red heart appear on message
6. Message shows: ❤️ 1
7. Click heart again to toggle off
8. User who sent message sees all reactions live
✅ Expected: Reactions add/remove in real-time
```

### Test 8: Multiple Reactions
```
1. As User 1: React with ❤️
2. As User 2: React with 😂
3. As User 3: React with ❤️
4. See message shows: ❤️ 2  😂 1
✅ Expected: All reactions counted and displayed
```

### Test 9: Message Deletion
```
1. Hover over your own message
2. Click trash icon (🗑️)
3. Confirm deletion
4. Message changes to "[deleted]"
5. Other users see "[deleted]" too
✅ Expected: Message is deleted for everyone
```

### Test 10: Leaving Channel
```
1. While in channel, click X button (top right)
2. Go back to channels list
3. Verify member count decreased by 1
4. Switch to "Joined" tab
5. Channel no longer appears
✅ Expected: Left channel and member count updated
```

### Test 11: Search Channels
```
1. In channels list, use search box
2. Type part of channel name
3. See only matching channels
4. Try searching description text
✅ Expected: Search filters channels by name/description
```

### Test 12: Filter Tabs
```
1. Create channel A, B, C
2. Join A and B (skip C)
3. Click "All Channels" tab → See A, B, C
4. Click "Joined" tab → See only A, B
5. Click "Trending" tab → See most active channels
✅ Expected: Each tab shows correct channels
```

### Test 13: Achievements Display
```
1. In channels main view, scroll down
2. See "Achievements" section
3. Verify shows X/7 badges earned
4. See grayed-out locked achievements
✅ Expected: Achievement progress visible
```

### Test 14: Trending Leaderboard
```
1. With multiple channels active
2. Scroll down in channels main view
3. See "Trending Channels" section
4. Check top channel has highest message count
✅ Expected: Trending shows most active channels
```

### Test 15: Multiple Media Per Message
```
1. Click image icon twice to add 2 images
2. See both thumbnails
3. Can remove individual media by clicking X
4. Send message with 2 images
5. Both appear in message bubble
✅ Expected: All media displays in message
```

### Test 16: Channel Avatar Display
```
1. Create channels with different names
2. Each gets unique auto-generated avatar
3. Avatars show initial + different colors
4. Upload custom image for avatar
5. Verify image appears as channel avatar
✅ Expected: Channels show distinct avatars
```

### Test 17: User Presence (Optional)
```
1. Multiple users join same channel
2. See member count reflects all users
3. User leaves channel
4. Member count updates
✅ Expected: Member count always accurate
```

### Test 18: Performance Test
```
1. Send 50+ messages in channel
2. Verify still scrolls smoothly
3. Try scrolling up (load history)
4. Performance remains acceptable
✅ Expected: No lag with many messages
```

### Test 19: Mobile Responsive
```
1. Open on mobile device (or resize browser)
2. Verify layout adapts:
   - Single column layout
   - Touch-friendly buttons
   - Readable text sizes
   - Reactions picker accessible
✅ Expected: Mobile experience is smooth
```

### Test 20: Cross-Tab Sync (Advanced)
```
1. Open channels in 2 browser tabs
2. Send message in tab 1
3. See it appear in tab 2 instantly
4. React in tab 2
5. See reaction appear in tab 1
✅ Expected: Real-time sync across tabs
```

## 🐛 Debugging Checklist

### Messages not appearing?
- [ ] Check Firebase is connected
- [ ] Check user is channel member
- [ ] Check Firestore has `channels_hub` collection
- [ ] Look for console errors
- [ ] Check network tab for failed requests

### Reactions not working?
- [ ] Verify user ID is correct
- [ ] Check emoji picker displays
- [ ] Look for Firebase permission errors
- [ ] Verify message ID is correct

### Media not uploading?
- [ ] Check file size < 100MB
- [ ] Verify browser allows file input
- [ ] Check FileReader API is supported
- [ ] Look for base64 encoding errors

### Channels not saving?
- [ ] Verify Firestore write rules
- [ ] Check user has permission to create
- [ ] Verify database path correct
- [ ] Check for validation errors

## 📊 Testing Scenarios

### Scenario 1: Team Collaboration
```
4 users, 2 channels:
- #design-team (10 messages, 8 reactions)
- #product (15 messages, 12 reactions)

Test: Trending shows #product at top
```

### Scenario 2: Heavy Traffic
```
1 channel, 100+ messages sent rapidly
- 20 concurrent users
- Mixed text/media
- Heavy emoji usage

Test: System handles load without lag
```

### Scenario 3: Network Interruption
```
1. Start sending message
2. Disconnect internet
3. Reconnect
4. See message completes or error shows

Test: Graceful degradation
```

## ✅ Sign-Off Checklist

- [ ] All 20 tests pass
- [ ] No console errors
- [ ] Mobile responsive works
- [ ] Firebase Firestore updates show in database
- [ ] Real-time updates work (<1s latency)
- [ ] No memory leaks on extended use
- [ ] Build completes without warnings
- [ ] All images load correctly
- [ ] Reactions display properly
- [ ] Search/filter work as expected

## 🚀 Ready for Production When:

✅ All tests pass
✅ No critical console errors
✅ Build passes without errors
✅ Firebase rules are configured
✅ Users can complete full workflows
✅ Mobile experience is smooth
✅ Real-time sync works reliably

---

**Test Date:** _______________
**Tested By:** _______________
**Status:** [ ] Ready [ ] Needs Fix
**Notes:** _____________________________________________________
