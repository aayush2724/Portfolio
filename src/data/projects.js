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
    highlight: "7 objection classes, 5 personas and 6 response strategies; JWT-secured FastAPI + WebSocket chat, Prometheus metrics and 220+ tests.",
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
    desc: "An application security auditor I'm building to check scanner alerts against source code.",
    tags: ["Python", "FastAPI", "Semgrep"],
    gh: "https://github.com/aayush2724/Argus",
    badge: "In progress",
    highlight: "Scans sealed test repositories with a pinned version of Semgrep today. The step that checks each alert against the code comes later.",
    updatedAt: "2026-11-25T20:46:31Z",
  },
  {
    name: "DeskGuard",
    desc: "Library seat-booking app that kills 'ghost seats': a live desk map, QR check-ins and automatic release of no-show seats.",
    tags: ["Node.js", "Express", "PostgreSQL", "Redis", "Server-Sent Events", "Docker"],
    gh: "https://github.com/aayush2724/DeskGuard",
    demo: "https://deskguard-jade.vercel.app",
    badge: "New",
    highlight: "PostgreSQL transactions stop double-booking under concurrent requests; availability streams over SSE and a cron sweep releases abandoned seats.",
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
    name: "LeadForge",
    desc: "B2B lead pipeline that merges lead lists, adds company data, scores every lead out of 100 and drafts LinkedIn messages.",
    tags: ["Python", "pandas", "React", "Apollo API"],
    gh: "https://github.com/aayush2724/LeadForge",
    demo: "https://leadforge-876cf6-11q5x.thinkroot.app/",
    badge: "3rd Place - ThinkRoot x Vortex'26",
    highlight: "Won 3rd place at NIT Trichy's hackathon, built with Kaki Harshita. Every score comes with its reasons.",
    updatedAt: "2026-04-28T19:22:26Z",
    updated: "Apr 28, 2026"
  },
  {
    name: "Beatzy",
    desc: "Music analysis app that identifies a track and works out its tempo, key, chords, mood and energy.",
    tags: ["React", "Express", "FastAPI", "librosa", "ACRCloud"],
    gh: "https://github.com/aayush2724/Beatzy",
    demo: "https://beatzy-zeta.vercel.app",
    badge: null,
    highlight: "librosa extracts the features, a set of rules estimates the mood, and ACRCloud or AcoustID identifies the song.",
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
    highlight: "Live status updates, department suggestions from keywords in the report, and an admin dashboard.",
    updatedAt: "2026-05-21T13:48:48Z",
    updated: "May 21, 2026"
  },
  {
    name: "MindFlow",
    desc: "Student wellness dashboard that scores burnout risk from daily check-ins and alerts counselors.",
    tags: ["React", "Node.js", "Firebase"],
    gh: "https://github.com/aayush2724/MindFlow",
    demo: "https://mind-flow-psi.vercel.app",
    badge: null,
    highlight: "Combines stress, workload, mood and sleep from the last seven check-ins into one score. Counselors see critical alerts without student names.",
    updatedAt: "2026-05-17T18:24:27Z",
    updated: "May 17, 2026"
  },
  {
    name: "MedVerify",
    desc: "Medical safety app that flags possible tampering in uploaded certificates and checks medication lists for duplicate ingredients and high daily totals.",
    tags: ["Python", "Flask", "React", "PostgreSQL", "Celery", "OpenCV"],
    gh: "https://github.com/aayush2724/MedVerify",
    demo: null,
    badge: null,
    highlight: "Medication findings come from a rule engine that cites its RxNorm and openFDA sources. Document checks use OCR and image forensics.",
    updatedAt: "2026-06-01T17:06:42Z",
    updated: "Jun 1, 2026"
  },
];

// Published overrides and owner-published additions (see src/data/published.js).
export const projects = [
  ...applyOverlay(PROJECTS_SOURCE, "projects", (p) => slugForProjectName(p.name)),
  ...publishedAdditions("projects"),
]
