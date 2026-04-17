import {
  collection,
  addDoc,
  serverTimestamp,
  getDocs,
  query,
  where,
} from "firebase/firestore";

const DEMO_PROJECT = {
  name: "Pearl Labs Website Redesign",
  description: "Redesign the Pearl Labs company website with modern UI/UX",
};

const DEMO_TASKS = [
  {
    title: "Design homepage mockup",
    description:
      "Create wireframes and high-fidelity mockups for the new homepage layout",
    status: "completed",
  },
  {
    title: "Set up Next.js project",
    description:
      "Initialize the project with Next.js 14, Tailwind CSS, and deploy config",
    status: "completed",
  },
  {
    title: "Build navigation component",
    description:
      "Responsive navbar with mobile hamburger menu and smooth scroll links",
    status: "in-progress",
  },
  {
    title: "Create about page",
    description:
      "Design and implement the About Us page with team member profiles",
    status: "in-progress",
  },
  {
    title: "Implement contact form",
    description:
      "Contact form with email validation and Firebase backend integration",
    status: "pending",
  },
  {
    title: "Add portfolio section",
    description:
      "Showcase past projects with image galleries and case study links",
    status: "pending",
  },
  {
    title: "SEO optimization",
    description:
      "Add meta tags, Open Graph images, sitemap, and structured data",
    status: "pending",
  },
  {
    title: "Performance audit",
    description:
      "Run Lighthouse audit and optimize images, fonts, and bundle size",
    status: "pending",
  },
];

export async function seedDemoProject(db, userName, userId) {
  if (!db) throw new Error("No database connection");

  // Check if demo project already exists
  const existing = await getDocs(
    query(collection(db, "projects"), where("name", "==", DEMO_PROJECT.name)),
  );
  if (!existing.empty) {
    return { alreadyExists: true, projectId: existing.docs[0].id };
  }

  // Create the project
  const projectRef = await addDoc(collection(db, "projects"), {
    name: DEMO_PROJECT.name,
    description: DEMO_PROJECT.description,
    createdBy: userName,
    uid: userId,
    createdAt: serverTimestamp(),
  });

  // Create tasks
  for (const task of DEMO_TASKS) {
    await addDoc(collection(db, "tasks"), {
      title: task.title,
      description: task.description,
      creator: userName,
      createdAt: serverTimestamp(),
      status: task.status,
      projectId: projectRef.id,
      projectName: DEMO_PROJECT.name,
      media: [],
      assignedUsers: task.status !== "pending" ? [userName] : [],
      assignedTo: "",
      assignType: task.status !== "pending" ? "user" : "none",
      progress: [],
      uid: userId,
      ...(task.status === "completed"
        ? { completedAt: new Date().toISOString() }
        : {}),
    });
  }

  return { alreadyExists: false, projectId: projectRef.id };
}
