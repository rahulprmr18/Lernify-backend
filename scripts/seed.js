// Seeds sample courses, demo accounts and demo progress. Safe to re-run (upserts by title/email).
// Usage: node scripts/seed.js
import "../lib/env.js";
import crypto from "crypto";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import { put } from "@vercel/blob";
import { Courses } from "../models/Courses.js";
import { Lecture } from "../models/Lecture.js";
import { User } from "../models/User.js";
import { Progress } from "../models/Progress.js";

const yt = (id) => `https://www.youtube.com/watch?v=${id}`;
const CREDIT =
  "\n\nLessons are free videos from the Fireship YouTube channel (youtube.com/@Fireship), embedded with credit.";

const courses = [
  {
    slug: "web-foundations",
    glyph: "&lt;/&gt;",
    colors: ["#4f46e5", "#9333ea"],
    title: "Modern Web Foundations",
    category: "Web Development",
    level: "Beginner",
    duration: 12,
    description:
      "A fast, visual tour of the building blocks of the web. Each lesson explains one core technology in about 100 seconds, so you leave with a clear mental model of how modern websites are put together.",
    whatYouLearn: [
      "How HTML gives every page its structure",
      "Styling and layout with modern CSS",
      "The JavaScript concepts that power the browser",
      "Why teams adopt TypeScript",
      "Building UIs quickly with Tailwind CSS",
    ],
    lectures: [
      ["HTML: the structure of the web", "What HTML is, how elements and attributes work, and how browsers turn markup into a page.", "ok-plXXHlWw"],
      ["CSS: styling and layout", "Selectors, the box model and modern layout tools like flexbox and grid.", "OEV8gMkCHXQ"],
      ["JavaScript in the browser", "The language of the web: dynamic typing, the event loop and how it runs in every browser.", "DHjqpvDnNGE"],
      ["TypeScript: JavaScript with types", "How static types catch bugs early and make large codebases easier to change.", "zQnBQ4tB3ZA"],
      ["Tailwind CSS: utility-first styling", "Why utility classes speed up UI work and how Tailwind keeps designs consistent.", "mr15Xzb1Ook"],
    ],
  },
  {
    slug: "frontend-frameworks",
    glyph: "{ }",
    colors: ["#0ea5e9", "#2563eb"],
    title: "Frontend Frameworks Compared",
    category: "Web Development",
    level: "Intermediate",
    duration: 20,
    description:
      "React, Vue, Svelte, Angular and Next.js side by side. Understand the ideas behind each framework so you can pick the right tool and talk about trade-offs with confidence.",
    whatYouLearn: [
      "Components, state and the virtual DOM in React",
      "How Vue and Svelte approach reactivity differently",
      "What Angular offers large teams",
      "Server rendering and routing with Next.js",
    ],
    lectures: [
      ["React: components and state", "Components, JSX, hooks and the virtual DOM.", "Tn6-PIqc4UM"],
      ["Vue.js: the progressive framework", "Templates, reactivity and single-file components.", "nhBVL41-_Cw"],
      ["Svelte: the compiler approach", "How Svelte moves work from the browser to the build step.", "rv3Yq-B8qp4"],
      ["Angular: batteries included", "Modules, dependency injection and TypeScript-first tooling.", "Ata9cSC2WpM"],
      ["Next.js: full-stack React", "File-based routing, server rendering and a quick hands-on tutorial.", "Sklc_fQBmcs"],
    ],
  },
  {
    slug: "backend-databases",
    glyph: "API",
    colors: ["#059669", "#0d9488"],
    title: "Backend & Databases Essentials",
    category: "Backend",
    level: "Intermediate",
    duration: 30,
    description:
      "Everything behind the API: Node.js servers, relational and document databases, caching and GraphQL. A compact map of the backend landscape for full-stack developers.",
    whatYouLearn: [
      "Building servers with Node.js",
      "Querying data with SQL and PostgreSQL",
      "When to choose a document database like MongoDB",
      "Caching with Redis and querying with GraphQL",
    ],
    lectures: [
      ["Node.js beginner's guide", "Run JavaScript on the server: modules, npm and a first web server in seven steps.", "ENrzD9HAZK4"],
      ["SQL explained", "Tables, joins and the query language every developer should know.", "zsjvFFKOm3c"],
      ["PostgreSQL", "Why Postgres is the default choice for relational data.", "n2Fluyr3lbc"],
      ["MongoDB", "Documents, collections and flexible schemas.", "-bt_y4Loofg"],
      ["Redis", "In-memory data structures for caching and real-time features.", "G1rOthIU-uo"],
      ["GraphQL", "Ask for exactly the data you need with a single typed endpoint.", "eIQh02xuVw4"],
    ],
  },
  {
    slug: "devops-cloud",
    glyph: "$_",
    colors: ["#f97316", "#e11d48"],
    title: "DevOps & Cloud Fundamentals",
    category: "DevOps & Cloud",
    level: "Beginner",
    duration: 15,
    description:
      "From the Linux command line to containers in the cloud. Learn the tools that take code from your laptop to production and keep it running.",
    whatYouLearn: [
      "Navigating Linux and writing Bash scripts",
      "Version control with Git",
      "Packaging apps with Docker",
      "Orchestration with Kubernetes and serving with NGINX",
      "A map of the AWS ecosystem",
    ],
    lectures: [
      ["Linux", "The operating system behind most servers, and why developers should know it.", "rrB13utjYV4"],
      ["Bash scripting", "Automate the command line with variables, loops and pipes.", "I4EWvMFj37g"],
      ["Git explained", "Commits, branches and merges: how version control actually works.", "hwP7WQkmECE"],
      ["Docker", "Containers, images and why 'it works on my machine' stops being a problem.", "Gjnup-PuquQ"],
      ["Kubernetes", "Running and scaling containers across a cluster.", "PziYflu8cB8"],
      ["NGINX", "Web server, reverse proxy and load balancer in one.", "JKxlsvZXG7c"],
      ["AWS", "A tour of the most important Amazon Web Services.", "ZzI9JE0i6Lc"],
    ],
  },
  {
    slug: "programming-languages",
    glyph: "fn()",
    colors: ["#c026d3", "#7c3aed"],
    title: "Programming Languages Crash Course",
    category: "Programming Languages",
    level: "Beginner",
    duration: 12,
    description:
      "Six influential languages in one sitting. See what makes Python, Go, Rust, C, C++ and Java different, and where each one shines.",
    whatYouLearn: [
      "Python's readability and ecosystem",
      "Go's simplicity and concurrency",
      "Rust's memory safety without a garbage collector",
      "The low-level foundations of C and C++",
      "Java and the JVM",
    ],
    lectures: [
      ["Python", "The most popular language for beginners, data and automation.", "x7X9w_GIm1s"],
      ["Go", "Google's language for simple, fast, concurrent services.", "446E-r0rXHI"],
      ["Rust", "Memory safety and performance through ownership and borrowing.", "5C_HPTJg5ek"],
      ["C", "The language underneath operating systems and embedded devices.", "U3aXWizDbQ4"],
      ["C++", "High-performance systems, games and engines.", "MNeX4EGtR5Y"],
      ["Java", "Write once, run anywhere on the JVM.", "l9AzO1FMgM8"],
    ],
  },
  {
    slug: "mobile-dev",
    glyph: "iOS",
    colors: ["#f59e0b", "#ea580c"],
    title: "Mobile App Development Primer",
    category: "Mobile Development",
    level: "Beginner",
    duration: 6,
    description:
      "Cross-platform or native? Compare Flutter with Kotlin for Android and Swift for iOS, and understand the trade-offs before you start your first app.",
    whatYouLearn: [
      "Cross-platform apps with Flutter",
      "Native Android development with Kotlin",
      "Native iOS development with Swift",
    ],
    lectures: [
      ["Flutter", "One codebase for iOS, Android, web and desktop.", "lHhRhPV--G0"],
      ["Kotlin", "The modern language for Android apps.", "xT8oP0wy-A0"],
      ["Swift", "Apple's fast, safe language for iOS and macOS.", "nAchMctX4YA"],
    ],
  },
  {
    slug: "algorithms-ml",
    glyph: "O(n)",
    colors: ["#1e293b", "#4338ca"],
    title: "Algorithms & Machine Learning Basics",
    category: "Data Science & AI",
    level: "Beginner",
    duration: 6,
    description:
      "Core computer-science ideas every developer meets in interviews and on the job, plus a plain-English introduction to machine learning.",
    whatYouLearn: [
      "Thinking recursively",
      "Searching sorted data in O(log n) with binary search",
      "How machine learning models learn from data",
    ],
    lectures: [
      ["Recursion", "Functions that call themselves, base cases and the call stack.", "rf60MejMz3E"],
      ["Binary search", "Halve the problem each step to search sorted data fast.", "MFhxShGxHWc"],
      ["Machine learning explained", "Training data, models and predictions without the math overload.", "PeMlggyqz0Y"],
    ],
  },
];

const cover = ({ glyph, colors: [c1, c2] }) => {
  const size = glyph.replace(/&[a-z]+;/g, "x").length > 3 ? 190 : 230;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>
    <radialGradient id="r" cx="0.85" cy="0.1" r="0.75"><stop offset="0" stop-color="#fff" stop-opacity="0.3"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <pattern id="p" width="36" height="36" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.8" fill="#fff" fill-opacity="0.14"/></pattern>
  </defs>
  <rect width="1280" height="720" fill="url(#g)"/>
  <rect width="1280" height="720" fill="url(#p)"/>
  <rect width="1280" height="720" fill="url(#r)"/>
  <circle cx="1180" cy="660" r="220" fill="#fff" fill-opacity="0.06"/>
  <g transform="translate(720 150)">
    <rect width="440" height="400" rx="28" fill="#fff" fill-opacity="0.12" stroke="#fff" stroke-opacity="0.28" stroke-width="2"/>
    <circle cx="38" cy="38" r="8" fill="#fff" fill-opacity="0.55"/><circle cx="64" cy="38" r="8" fill="#fff" fill-opacity="0.4"/><circle cx="90" cy="38" r="8" fill="#fff" fill-opacity="0.25"/>
    <rect x="38" y="96" width="240" height="18" rx="9" fill="#fff" fill-opacity="0.6"/>
    <rect x="38" y="136" width="350" height="18" rx="9" fill="#fff" fill-opacity="0.32"/>
    <rect x="70" y="176" width="280" height="18" rx="9" fill="#fff" fill-opacity="0.32"/>
    <rect x="70" y="216" width="200" height="18" rx="9" fill="#fff" fill-opacity="0.45"/>
    <rect x="38" y="256" width="310" height="18" rx="9" fill="#fff" fill-opacity="0.32"/>
    <rect x="38" y="316" width="130" height="44" rx="22" fill="#fff" fill-opacity="0.85"/>
  </g>
  <text x="90" y="455" font-family="ui-monospace, 'Cascadia Code', 'SF Mono', Menlo, Consolas, monospace" font-size="${size}" font-weight="700" fill="#fff" letter-spacing="-6">${glyph}</text>
</svg>`;
};

const uploadCover = async (course) => {
  const { url } = await put(`covers/${course.slug}.svg`, cover(course), {
    access: "public",
    contentType: "image/svg+xml",
    addRandomSuffix: false,
    allowOverwrite: true,
  });
  return url;
};

const upsertDemoUser = async (email, fields) => {
  const password = await bcrypt.hash(crypto.randomBytes(24).toString("hex"), 10);
  return User.findOneAndUpdate(
    { email },
    { $set: { ...fields, isDemo: true }, $setOnInsert: { email, password } },
    { new: true, upsert: true }
  );
};

const main = async () => {
  await mongoose.connect(process.env.DB);
  console.log("Connected to", mongoose.connection.name);

  const created = {};
  for (const c of courses) {
    const image = await uploadCover(c);
    const course = await Courses.findOneAndUpdate(
      { title: c.title },
      {
        $set: {
          description: c.description + CREDIT,
          image,
          price: 0,
          duration: c.duration,
          category: c.category,
          level: c.level,
          whatYouLearn: c.whatYouLearn,
          createdBy: "Fireship",
        },
      },
      { new: true, upsert: true }
    );

    const lectures = [];
    for (const [order, [title, description, id]] of c.lectures.entries()) {
      lectures.push(
        await Lecture.findOneAndUpdate(
          { course: course._id, order },
          { $set: { title, description, video: yt(id), isPreview: order === 0 } },
          { new: true, upsert: true }
        )
      );
    }
    await Lecture.deleteMany({ course: course._id, order: { $gte: c.lectures.length } });
    created[c.slug] = { course, lectures };
    console.log(`  ${c.title}: ${lectures.length} lectures`);
  }

  const student = await upsertDemoUser("demo.student@learnify.dev", { name: "Demo Student", role: "user", mainrole: "user" });
  await upsertDemoUser("demo.admin@learnify.dev", { name: "Demo Admin", role: "admin", mainrole: "superadmin" });

  // Demo student: one finished course (certificate), two in progress
  const plan = [
    ["mobile-dev", 3],
    ["web-foundations", 3],
    ["devops-cloud", 2],
  ];
  student.subscription = plan.map(([slug]) => created[slug].course._id);
  await student.save();
  for (const [slug, done] of plan) {
    const { course, lectures } = created[slug];
    const completed = lectures.slice(0, done).map((l) => l._id);
    await Progress.findOneAndUpdate(
      { user: student._id, course: course._id },
      {
        $set: {
          completedLectures: completed,
          lastLecture: lectures[Math.min(done, lectures.length - 1)]._id,
          completedAt: done >= lectures.length ? new Date() : null,
        },
      },
      { upsert: true }
    );
  }
  console.log("Demo accounts ready");

  await mongoose.disconnect();
};

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
