// User data for chat tab with profile pictures
// Generate avatar colors/images for users based on their initials

export const CHAT_USERS = [
  {
    name: "Winter Rhyl",
    email: "winterrhyl@gmail.com",
    initials: "WI",
    role: "Member",
  },
  {
    name: "R4MS3Y",
    email: "ramoly123@gmail.com",
    initials: "R4",
    role: "Member",
  },
  {
    name: "Paul",
    email: "paulpatel697@gmail.com",
    initials: "P",
    role: "Member",
  },
  {
    name: "BUSINGYE ADRA",
    email: "laprophec@gmail.com",
    initials: "BU",
    role: "Member",
  },
  {
    name: "burgains bilbo",
    email: "bilboburgains25@gmail.com",
    initials: "BU",
    role: "Member",
  },
  {
    name: "Kateeba David",
    email: "katsdavid72@gmail.com",
    initials: "KD",
    role: "Admin",
  },
  {
    name: "Pearl Labs Uganda",
    email: "pearllabsug@gmail.com",
    initials: "PL",
    role: "Member",
  },
  {
    name: "Kitara Promise",
    email: "kitarapromise34@gmail.com",
    initials: "KP",
    role: "Member",
  },
  {
    name: "Abdallah Ikoba",
    email: "abdallahikoba14@gmail.com",
    initials: "AI",
    role: "Member",
  },
  {
    name: "Kaihura Elly Morris",
    email: "kaihuraellymorris@gmail.com",
    initials: "KE",
    role: "Member",
  },
  {
    name: "Kaganzi Solomon",
    email: "kaganzisolomon44@gmail.com",
    initials: "KS",
    role: "Member",
  },
  {
    name: "Harrison Zoora",
    email: "zooraharrison3@gmail.com",
    initials: "HZ",
    role: "Member",
  },
  {
    name: "MUWANGUZI PETER",
    email: "muwanguzipeter4690@gmail.com",
    initials: "MU",
    role: "Member",
  },
  {
    name: "Tenywa Ibrahim",
    email: "ibrahimtenywa33@gmail.com",
    initials: "TI",
    role: "Member",
  },
  {
    name: "Pius_Begotten",
    email: "samuelpiuskbb1712@gmail.com",
    initials: "PB",
    role: "Member",
  },
  {
    name: "cedric99",
    email: "cedric99@gmail.com",
    initials: "CE",
    role: "Member",
  },
  {
    name: "Mukisa Sammy",
    email: "samuelemmanuelmukisa@gmail.com",
    initials: "MS",
    role: "Member",
  },
  {
    name: "musabiret",
    email: "musabiret@gmail.com",
    initials: "MU",
    role: "Member",
  },
  {
    name: "alex Jun",
    email: "aj2250133@gmail.com",
    initials: "AJ",
    role: "Member",
  },
  {
    name: "Peter",
    email: "peterpatel200@gmail.com",
    initials: "P",
    role: "Member",
  },
  {
    name: "Newton",
    email: "kibirangonewton34@gmail.com",
    initials: "N",
    role: "Member",
  },
  {
    name: "Hussein Ali",
    email: "quantumxshein@gmail.com",
    initials: "HA",
    role: "Member",
  },
  {
    name: "Patricia Nabikolo",
    email: "patricianabikolo34@gmail.com",
    initials: "PN",
    role: "Member",
  },
  {
    name: "KEEDI ISAAC",
    email: "keediisaac722@gmail.com",
    initials: "KI",
    role: "Member",
  },
  {
    name: "nabanoba isabella",
    email: "isabellanabanoba99@gmail.com",
    initials: "NI",
    role: "Member",
  },
  {
    name: "Mopi",
    email: "popi4mopi@gmail.com",
    initials: "M",
    role: "Member",
  },
  {
    name: "Horace",
    email: "horaceoke10@gmail.com",
    initials: "H",
    role: "Member",
  },
  {
    name: "Gnarl",
    email: "gnarlpatz16@gmail.com",
    initials: "G",
    role: "Member",
  },
  {
    name: "abigabajoram3",
    email: "abigabajoram3@gmail.com",
    initials: "AB",
    role: "Member",
  },
  {
    name: "tinobetty398",
    email: "tinobetty398@gmail.com",
    initials: "TI",
    role: "Member",
  },
  {
    name: "Kent Mitch",
    email: "kentmitch676@gmail.com",
    initials: "KM",
    role: "Member",
  },
  {
    name: "Ssemakula Stuart",
    email: "ssemakulastuart2@gmail.com",
    initials: "SS",
    role: "Member",
  },
  {
    name: "ellyjazmine",
    email: "ellyjazmine@gmail.com",
    initials: "EL",
    role: "Member",
  },
  {
    name: "Patel Paul",
    email: "paulpatel052@gmail.com",
    initials: "PP",
    role: "Member",
  },
];

// Color palette for avatars
const AVATAR_COLORS = [
  { bg: "#FF6B6B", text: "#fff" }, // Red
  { bg: "#4ECDC4", text: "#fff" }, // Teal
  { bg: "#45B7D1", text: "#fff" }, // Blue
  { bg: "#FFA07A", text: "#fff" }, // Salmon
  { bg: "#98D8C8", text: "#fff" }, // Mint
  { bg: "#F7DC6F", text: "#000" }, // Yellow
  { bg: "#BB8FCE", text: "#fff" }, // Purple
  { bg: "#85C1E2", text: "#fff" }, // Light Blue
  { bg: "#F8B739", text: "#fff" }, // Gold
  { bg: "#52B788", text: "#fff" }, // Green
  { bg: "#FF8FA3", text: "#fff" }, // Pink
  { bg: "#6C5CE7", text: "#fff" }, // Indigo
  { bg: "#00B894", text: "#fff" }, // Emerald
  { bg: "#FDCB6E", text: "#000" }, // Bright Yellow
  { bg: "#E17055", text: "#fff" }, // Dark Red
];

// Generate a consistent color based on name
export function getAvatarColor(name) {
  const hash = name
    .split("")
    .reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

// Create SVG avatar with initials
export function generateAvatarSVG(initials, name) {
  const color = getAvatarColor(name);
  const svg = `
    <svg width="200" height="200" xmlns="http://www.w3.org/2000/svg">
      <rect width="200" height="200" fill="${color.bg}"/>
      <text
        x="50%"
        y="50%"
        font-size="90"
        font-weight="bold"
        text-anchor="middle"
        dy="0.3em"
        fill="${color.text}"
        font-family="system-ui, -apple-system, sans-serif"
      >
        ${initials.toUpperCase()}
      </text>
    </svg>
  `;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}

// Seed users to Firebase
export async function seedChatUsers(db) {
  if (!db) throw new Error("No database connection");

  const { collection, getDocs, query, where, addDoc, serverTimestamp } =
    await import("firebase/firestore");

  for (const user of CHAT_USERS) {
    try {
      // Check if user already exists
      const existing = await getDocs(
        query(collection(db, "users"), where("email", "==", user.email)),
      );

      if (existing.empty) {
        // Create new user document
        await addDoc(collection(db, "users"), {
          name: user.name,
          email: user.email,
          role: user.role,
          status: "approved",
          avatar: generateAvatarSVG(user.initials, user.name),
          createdAt: serverTimestamp(),
          dayStreak: 0,
          taskCount: 0,
        });
        console.log(`✓ Seeded user: ${user.name}`);
      }
    } catch (err) {
      console.error(`✗ Failed to seed user ${user.name}:`, err);
    }
  }
}
