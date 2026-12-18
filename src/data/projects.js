import { applyOverlay, publishedAdditions } from "./published.js"
import { slugForProjectName } from "./projectSlugs.js"

const PROJECTS_SOURCE = [
  {
    name: "Auralis",
    desc: "AI sales intelligence platform: a LangGraph agent classifies a prospect's objection, persona and sentiment, then answers with RAG-grounded, cited replies.",
    tags: ["Python", "FastAPI", "LangGraph", "RAG", "FAISS", "PostgreSQL", "Redis", "Docker"],
    gh: "https://github.com/aayush2724/Auralis",
    demo: "https://auralis-client-five.vercel.app",
    badge: "Latest",
    highlight: "7 objection classes, 5 personas and 6 response strategies; JWT-secured FastAPI + WebSocket chat, Prometheus metrics and 220+ tests in CI.",
    updatedAt: "2026-10-03T00:00:00Z",
    updated: "Oct 3, 2026"
  },
  {
    name: "Translog",
    desc: "An AI-assisted air freight quotation desk built at HSH Technologies.",
    tags: ["Python", "Redis", "Gmail API", "Playwright", "Docker"],
    gh: "https://github.com/aayush2724/Translog",
    highlight: "Combines shipment details across email replies and checks live rates before human approval.",
    updatedAt: "2026-11-25T13:10:51Z",
  },
  {
    name: "Argus",
    desc: "An application security auditor that checks scanner alerts against source code.",
    tags: ["Python", "FastAPI", "PostgreSQL", "HTMX"],
    gh: "https://github.com/aayush2724/Argus",
    badge: "In progress",
    highlight: "Pairs read-only code review with a separate evidence check.",
    updatedAt: "2026-11-25T20:46:31Z",
  },
  {
    name: "DeskGuard",
    desc: "Library seat-booking app that kills 'ghost seats': a live desk map, QR check-ins and automatic release of no-show seats.",
    tags: ["Node.js", "Express", "PostgreSQL", "Redis", "Server-Sent Events", "Docker"],
    gh: "https://github.com/aayush2724/DeskGuard",
    demo: "https://deskguard-jade.vercel.app",
    badge: "New",
    highlight: "PostgreSQL transactions stop double-booking under concurrent requests; availability streams over SSE and Redis TTLs auto-release abandoned seats.",
    updatedAt: "2026-10-02T00:00:00Z",
    updated: "Oct 2, 2026"
  },
  {
    name: "AlgoVision",
    desc: "Algorithm learning engine with 474 live tracers: a FastAPI backend steps through the student's own input with scrubbing, operation counters and a compare mode.",
    tags: ["Python", "FastAPI", "JavaScript", "Three.js", "GSAP", "Pyodide", "Groq", "Docker"],
    gh: "https://github.com/aayush2724/AlgoVision",
    demo: "https://algo-vision-vert.vercel.app/",
    badge: null,
    highlight: "In-browser Python dry run on Pyodide, a Groq-backed narrator with template fallbacks, 23 offline emulators and 860+ pytest cases.",
    updatedAt: "2026-10-23T00:00:00Z",
    updated: "Oct 23, 2026"
  },
  {
    name: "CheckMate",
    desc: "Multiplayer chess platform featuring real-time move validation, timed matches, and integrated chat for competitive play.",
    tags: ["HTML", "JavaScript", "WebSockets", "CSS"],
    gh: null,
    demo: null,
    badge: null,
    highlight: "Low-latency multiplayer experience using WebSockets with complete FEN-based move validation logic.",
    updatedAt: "2026-06-03T10:33:09Z",
    updated: "Jun 3, 2026"
  },
  {
    name: "Disaster Relief System",
    desc: "Emergency response platform for coordinating resource allocation, victim tracking, and volunteer management during disasters.",
    tags: ["React", "Node.js", "Leaflet", "MongoDB"],
    gh: "https://github.com/aayush2724/Disaster-relief-system",
    demo: null,
    badge: null,
    highlight: "Geospatial mapping of incident zones with real-time resource tracking and authority coordination dashboard.",
    updatedAt: "2026-05-19T04:07:58Z",
    updated: "May 19, 2026"
  },
  {
    name: "LeadForge",
    desc: "AI-powered B2B lead generation pipeline that automates prospect discovery and qualification.",
    tags: ["Python", "FastAPI", "AI/ML", "LangChain"],
    gh: "https://github.com/aayush2724/LeadForge",
    demo: "https://leadforge-876cf6-11q5x.thinkroot.app/",
    badge: "3rd Place - ThinkRoot x Vortex'26",
    highlight: "Won 3rd place at NIT Trichy's hackathon with an intelligent lead scoring system.",
    updatedAt: "2026-04-28T19:22:26Z",
    updated: "Apr 28, 2026"
  },
  {
    name: "Beatzy",
    desc: "Music intelligence engine that identifies and fingerprints a track, then surfaces BPM, key, mood, chords and genre vectors as API-ready audio data.",
    tags: ["JavaScript", "React", "WebAudio API", "ACRCloud"],
    gh: "https://github.com/aayush2724/Beatzy",
    demo: "https://beatzy-zeta.vercel.app",
    badge: null,
    highlight: "Sub-second fingerprint matching with a confidence score, plus an AI audio map covering key detection, danceability and energy.",
    updatedAt: "2026-06-02T19:16:27Z",
    updated: "Jun 2, 2026"
  },
  {
    name: "Citizen Resolver System",
    desc: "Public complaint resolution platform connecting citizens with government authorities for civic issue tracking and resolution.",
    tags: ["React", "Node.js", "MongoDB", "Express"],
    gh: "https://github.com/aayush2724/Citizen-Resolver-System",
    demo: "https://civicresolve-jet.vercel.app",
    badge: null,
    highlight: "Real-time status tracking with automated authority routing and public transparency dashboard.",
    updatedAt: "2026-05-21T13:48:48Z",
    updated: "May 21, 2026"
  },
  {
    name: "MindFlow",
    desc: "Minimalist note-taking and knowledge management app with markdown support and smart linking.",
    tags: ["React", "TypeScript", "IndexedDB"],
    gh: "https://github.com/aayush2724/MindFlow",
    demo: null,
    badge: null,
    highlight: "Local-first architecture with bidirectional linking and graph visualization.",
    updatedAt: "2026-04-15T10:30:00Z",
    updated: "Apr 15, 2026"
  },
  {
    name: "Chord Detector",
    desc: "ML-powered music analysis tool that identifies guitar chords from audio input using signal processing.",
    tags: ["Python", "Machine Learning", "Audio Processing", "NumPy"],
    gh: "https://github.com/aayush2724/Chord-Detector",
    demo: null,
    badge: null,
    highlight: "Real-time chord recognition with 85%+ accuracy using custom-trained neural networks.",
    updatedAt: "2026-05-05T01:47:49Z",
    updated: "May 5, 2026"
  },
  {
    name: "Visitor Management System",
    desc: "Secure check-in system for tracking and managing building visitors with QR code generation.",
    tags: ["HTML", "PHP", "MySQL", "QR Codes"],
    gh: "https://github.com/aayush2724/CheckMate",
    demo: null,
    badge: null,
    highlight: "Automated visitor logs with SMS notifications and administrative dashboard.",
    updatedAt: "2026-06-02T07:36:34Z",
    updated: "Jun 2, 2026"
  },
  {
    name: "MedVerify",
    desc: "Healthcare verification platform for authenticating medical credentials and prescriptions.",
    tags: ["JavaScript", "React", "Node.js", "Blockchain"],
    gh: "https://github.com/aayush2724/MedVerify",
    demo: null,
    badge: null,
    highlight: "Immutable credential verification with QR-based authentication for medical documents.",
    updatedAt: "2026-06-01T17:06:42Z",
    updated: "Jun 1, 2026"
  },
  {
    name: "Job Portal",
    desc: "Full-stack job board with application tracking, resume parsing, and employer-candidate matching.",
    tags: ["TypeScript", "Next.js", "Prisma", "PostgreSQL"],
    gh: "https://github.com/aayush2724/Job-Portal",
    demo: null,
    badge: null,
    highlight: "Smart job recommendations using collaborative filtering and skill-based matching algorithms.",
    updatedAt: "2026-04-29T02:43:45Z",
    updated: "Apr 29, 2026"
  }
];

// Published overrides and owner-published additions (see src/data/published.js).
export const projects = [
  ...applyOverlay(PROJECTS_SOURCE, "projects", (p) => slugForProjectName(p.name)),
  ...publishedAdditions("projects"),
]
