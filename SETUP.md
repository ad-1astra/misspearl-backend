# Pearl Lab — Setup Guide

## File Structure

```
PearlLabApp.jsx   ← Main entry point (import this in your app)
SplashScreen.jsx  ← Animated splash on first load
AuthScreen.jsx    ← Login / Sign-up
ChatTab.jsx       ← Lab Chat (public) + Private DMs (real-time)
TaskTab.jsx       ← Kanban board (To Do / In Progress / Completed)
ProfileTab.jsx    ← User profile & settings
BottomNav.jsx     ← Fixed bottom navigation
```

---

## Enable Real-Time Chat (Firebase)

The app uses **Firebase Realtime Database** for live messaging. It's free for small teams.

### Step 1 — Create a Firebase project
1. Go to [https://console.firebase.google.com](https://console.firebase.google.com)
2. Click **Add project** → name it (e.g. `pearl-lab`) → Continue
3. Disable Google Analytics if you don't need it → **Create project**

### Step 2 — Enable Realtime Database
1. In the left sidebar → **Build → Realtime Database**
2. Click **Create Database**
3. Choose a region → Start in **test mode** (allows open read/write for 30 days)
4. Click **Enable**

### Step 3 — Get your config
1. In Project Overview → click the **</>** (Web) icon to add a web app
2. Register the app (give it any nickname)
3. Copy the `firebaseConfig` object shown

### Step 4 — Add config to the app
Open `PearlLabApp.jsx` and replace the placeholder config:

```js
const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "pearl-lab.firebaseapp.com",
  databaseURL: "https://pearl-lab-default-rtdb.firebaseio.com",
  projectId: "pearl-lab",
  storageBucket: "pearl-lab.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abc123"
};
```

### Step 5 — Add Firebase CDN scripts to `index.html`
Add these two lines inside `<head>` (before your app's `<script>`):

```html
<script src="https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/9.23.0/firebase-database-compat.js"></script>
```

> If using **Vite / CRA with npm**, instead run:
> ```
> npm install firebase
> ```
> And import normally at the top of `PearlLabApp.jsx`:
> ```js
> import { initializeApp } from "firebase/app";
> import { getDatabase } from "firebase/database";
> ```

---

## Database Structure

```
/members/<userId>           — presence tracking (name, online status)
/lab_chat/<pushKey>         — public Lab Chat messages
/dm/<userA__userB>/<key>    — private DM messages
```

---

## Security (before going live)

Update Firebase Database Rules to require authentication:

```json
{
  "rules": {
    "members": { ".read": true, ".write": true },
    "lab_chat": { ".read": true, ".write": true },
    "dm": { ".read": true, ".write": true }
  }
}
```

For production, tighten these rules with `auth != null` checks.

---

## Running the app

```bash
# With Create React App
npx create-react-app pearl-lab
cd pearl-lab
cp *.jsx src/
# Set App.js to: import PearlLabApp from './PearlLabApp'; export default PearlLabApp;
npm start

# With Vite
npm create vite@latest pearl-lab -- --template react
cd pearl-lab
cp *.jsx src/
npm run dev
```
