import { applyOverlay, publishedAdditions } from "./published.js"
import { slugForCaseStudyId } from "./projectSlugs.js"

const CASE_STUDIES_SOURCE = [
  {
    id: "auralis",
    name: "Auralis",
    tagline: "AI Sales Intelligence Platform",
    badge: "Latest",
    cover: "/auralis-800.jpg",

    problem: {
      title: "Sales Reps Answer Objections From Memory",
      description: "A prospect's message carries three signals at once: what they are objecting to, who they are, and how they feel about it. Reps read all three by instinct and answer from memory, and nobody can tell afterwards which playbook was used or whether the facts in the reply were real.",
      painPoints: [
        "Pricing, trust and timing objections each need a different playbook",
        "The same words from a CTO and a founder need different replies",
        "Generic LLM answers invent product facts with no source",
        "Angry or legal-blocked prospects must reach a human, not a bot"
      ]
    },

    approach: {
      description: "Built a stateful LangGraph pipeline (classify, retrieve, strategy, generate, handoff). Gemini labels each message across 7 objection classes, 5 buyer personas and sentiment; a router sends it to one of 6 response strategies; a RAG step grounds the reply in the knowledge base and injects source citations; a handoff node decides when a human should take over.",
      keyFeatures: [
        "7 objection classes, 5 personas and sentiment, classified zero-shot through the Gemini API",
        "6 response strategies: price, trust, timing, competitor, fit and buying-signal",
        "RAG over PDF, CSV and Markdown: Gemini embeddings, FAISS search and source citations under each grounded reply",
        "3-trigger human handoff: explicit request, low classifier confidence, negative sentiment",
        "JWT-secured REST and WebSocket chat endpoint, Prometheus metrics at /metrics",
        "Analytics dashboard: objection distribution, persona breakdown, sentiment trend"
      ]
    },

    stack: {
      frontend: ["React 18", "TypeScript", "Vite", "Tailwind CSS"],
      backend: ["Python", "FastAPI", "LangGraph", "LangChain", "WebSockets", "JWT (python-jose)"],
      database: ["PostgreSQL (Neon)", "Redis (Upstash)", "FAISS"],
      infrastructure: ["Docker", "Render", "Vercel"],
      tools: ["Gemini API", "Prometheus", "pytest"]
    },

    role: {
      title: "Backend & AI Engineer (pair build)",
      responsibilities: [
        "Co-built with Kaki Harshita as team Panic-At-The-Deadline; the split below is by commit history",
        "Owned most of my share in the FastAPI API layer: auth, chat, analytics and knowledge-base routes",
        "Built React client screens alongside the API work",
        "Paired on the LangGraph pipeline, classifier and RAG retrieval, which Harshita led",
        "Shared Docker, PostgreSQL/Redis wiring and the 220+ tests"
      ],
      teamSize: "Team of 2 — with Kaki Harshita",
      duration: "Jul – Oct 2026"
    },

    outcomes: {
      metrics: [
        { label: "Objection classes", value: "7", description: "Price, trust, timing, competitor, fit, buying signal, neutral" },
        { label: "Personas", value: "5", description: "CEO, CTO, developer, PM, founder" },
        { label: "Strategies", value: "6", description: "One routed per message" },
        { label: "Tests", value: "220+", description: "pytest with coverage, ruff, black" }
      ],
      impact: "Every reply arrives with its classification and confidence attached, so a rep can see why the system answered the way it did, and the three handoff triggers keep the hard conversations with a human."
    },

    challenges: [
      {
        challenge: "Knowing when the bot should stop answering",
        solution: "A dedicated handoff node checks three triggers in priority order: explicit request, low classifier confidence, negative sentiment above a threshold"
      }
    ],

    links: {
      github: "https://github.com/aayush2724/Auralis",
      demo: "https://auralis-client-five.vercel.app",
      demo_note: "The API runs on a free tier and may take a minute to wake on first login"
    },

    tags: ["Python", "FastAPI", "LangGraph", "RAG", "FAISS", "PostgreSQL", "Redis", "Docker"],
    updatedAt: "2026-10-03T00:00:00Z"
  },

  {
    id: "translog",
    name: "Translog",
    tagline: "AI-assisted air freight quotations",
    badge: "Freight automation",
    cover: "/blog/freight-pricing.webp",
    tags: ["Python", "Redis", "Gmail API", "Playwright", "Docker"],
    links: { github: "https://github.com/aayush2724/Translog" },
    approach: {
      description: "Translog combines shipment details across email replies, checks live WebCargo rates and sends a recommendation to a human for approval.",
    },
  },
  {
    id: "argus",
    name: "Argus",
    tagline: "Evidence-based application security reviews",
    badge: "In progress",
    cover: "/blog/argus-auditing.webp",
    tags: ["Python", "FastAPI", "Semgrep"],
    links: { github: "https://github.com/aayush2724/Argus" },
    writeup: "/blog/building-argus-python-first",
    approach: {
      description: "So far, Argus can take a sealed snapshot of a test repository and scan it with a pinned version of Semgrep in a sandbox. Reports come next, then a read-only verifier that examines the code around each finding and a separate check that the evidence supports the verdict.",
    },
  },
  {
    id: "deskguard",
    name: "DeskGuard",
    tagline: "Real-Time Library Seat Booking",
    badge: "New",
    cover: "/deskguard-800.jpg",

    problem: {
      title: "Ghost Seats Waste Library Desks",
      description: "In a busy university library a bag on a desk 'reserves' it for hours while its owner is at lunch or in class. Students walk floor to floor looking for a free desk that is only free on paper, and librarians cannot patrol every seat.",
      painPoints: [
        "Belongings hold seats that nobody is using",
        "No live view of which desks are actually free",
        "Two people grabbing the last seat at the same moment",
        "Manual enforcement is intrusive and does not scale"
      ]
    },

    approach: {
      description: "Built a booking backend with a live desk map, QR check-ins at the desk and an automated sweep that frees abandoned seats. Bookings run as PostgreSQL transactions so concurrent requests cannot double-book, every seat state change is written to an activity log, and availability is pushed to clients over Server-Sent Events instead of polling.",
      keyFeatures: [
        "Live interactive desk map that updates over Server-Sent Events",
        "QR check-in and check-out scanned at the physical desk",
        "Transactional booking: no double-booking under concurrent requests",
        "A cron sweep releases abandoned seats, using timestamps stored in PostgreSQL",
        "Librarian dashboard with an activity log of seat changes",
        "API hardened with helmet and an origin allow-list"
      ]
    },

    stack: {
      frontend: ["React", "React Router", "html5-qrcode"],
      backend: ["Node.js", "Express", "Server-Sent Events", "node-cron"],
      database: ["PostgreSQL", "Redis (ioredis)"],
      infrastructure: ["Docker Compose", "Render", "Vercel"],
      tools: ["qrcode", "helmet"]
    },

    role: {
      title: "Full-Stack Developer",
      responsibilities: [
        "Modelled desks and the state machine behind check-in, away and release",
        "Wrote the transactional booking path and the activity log",
        "Implemented the SSE availability stream and the live map client",
        "Built QR generation and the in-browser scanner flow",
        "Set up the cron sweep, Redis timer keys and Docker Compose for local runs"
      ],
      teamSize: "Solo build; UI polish by Kaki Harshita",
      duration: "Jun – Oct 2026"
    },

    outcomes: {
      metrics: [
        { label: "Booking safety", value: "ACID", description: "PostgreSQL transactions, no double-booking" },
        { label: "Live updates", value: "SSE", description: "Push, not polling" },
        { label: "No-show release", value: "Cron", description: "Every-minute sweep of expired desks" },
        { label: "Check-in", value: "QR", description: "Scanned at the desk" }
      ],
      impact: "A seat is either in use, held, or free, and the map says which in real time. Librarians get an activity log instead of a patrol route."
    },

    challenges: [
      {
        challenge: "Two students booking the last desk at the same instant",
        solution: "The booking path runs inside a PostgreSQL transaction, so the second request fails cleanly instead of creating a duplicate"
      },
      {
        challenge: "Freeing seats whose owner never came back",
        solution: "PostgreSQL stores when each hold began; a cron sweep releases expired seats and records the change in the activity log"
      },
      {
        challenge: "Keeping the map live without hammering the API",
        solution: "Clients subscribe to one Server-Sent Events stream and receive updates, replacing per-client polling"
      }
    ],

    links: {
      github: "https://github.com/aayush2724/DeskGuard",
      demo: "https://deskguard-jade.vercel.app",
      demo_note: "The booking server is offline for now, so the live map may not load"
    },

    tags: ["Node.js", "Express", "PostgreSQL", "Redis", "Server-Sent Events", "Docker"],
    updatedAt: "2026-10-02T00:00:00Z"
  },

  {
    id: "algovision",
    name: "AlgoVision",
    tagline: "Algorithm Learning Engine with 474 Live Tracers",
    badge: null,
    cover: "/algovision-800.jpg",

    problem: {
      title: "Canned Animations Teach the Animation, Not the Algorithm",
      description: "Most visualizers replay one hard-coded example. Students cannot run the algorithm on their own graph or array, cannot step backwards, and never see the real cost of what just happened. The result is intuition about a video, not about the algorithm.",
      painPoints: [
        "One sample input per algorithm, never the student's own",
        "No backward stepping and no real operation counts",
        "Complexity quoted as a formula, never measured on the run",
        "Syntax-first teaching before the idea has landed"
      ]
    },

    approach: {
      description: "Built a learning engine where a FastAPI backend traces 474 algorithms (graphs, sorting, searching, trees, heaps, strings, greedy, DP, number theory) on the student's own input, frame by frame. The buildless ES-module frontend renders each frame with Three.js, GSAP and SVG, adds a forward/backward scrubber, live operation counters and a compare mode, and wraps every algorithm in a real-world metaphor with an optional LLM narrator.",
      keyFeatures: [
        "474 server-side tracers; every frame is computed from the user's input",
        "Step scrubber: play, pause, speed, forward and backward, drag to any step",
        "Real counters (relaxations, heap pushes, comparisons, swaps) and a complexity card per algorithm",
        "Compare mode: race any two graph algorithms or comparison sorts on the same data",
        "Paste-any-code detection for Python, C, C++, Java and JavaScript",
        "In-browser Python dry run on Pyodide (WebAssembly) in a web worker",
        "Groq-backed narrator with beginner, intermediate and advanced tones, plus template fallbacks",
        "A2Z roadmap: the official 495-item sheet linked to live tracers, with progress export/import",
        "23 offline emulators so the app still traces your input with no backend"
      ]
    },

    stack: {
      frontend: ["Vanilla JavaScript (ES modules)", "Three.js", "GSAP", "SVG", "Pyodide / WebAssembly"],
      backend: ["Python", "FastAPI (trace engine, code detection, AI proxy)", "FastAPI ML microservice"],
      database: [],
      infrastructure: ["Docker Compose", "nginx", "Vercel", "Render"],
      tools: ["Groq API", "pytest", "node:test", "slowapi"]
    },

    role: {
      title: "Full-Stack Developer",
      responsibilities: [
        "Wrote the tracer engine and the 180+ tracer modules behind the 474 algorithms",
        "Built the frame renderer, scrubber, counters and compare mode in buildless ES modules",
        "Implemented language-neutral code detection and the Pyodide dry-run worker",
        "Wired the Groq narrator microservice with template fallbacks",
        "Defined one CSP and security-header set and tested it across Vercel, nginx and FastAPI"
      ],
      teamSize: "Solo project",
      duration: "Jun – Oct 2026"
    },

    outcomes: {
      metrics: [
        { label: "Algorithms", value: "474", description: "Live, input-driven tracers" },
        { label: "Offline emulators", value: "23", description: "Trace with no backend" },
        { label: "Languages detected", value: "5", description: "Python, C, C++, Java, JS" },
        { label: "Tests", value: "860+", description: "pytest across tracers, API, headers" }
      ],
      impact: "A student can bring their own graph, watch Dijkstra and BFS do measurably different work on it, scrub back to the step they missed, and keep their progress across the whole A2Z sheet in their own browser."
    },

    challenges: [
      {
        challenge: "The same headers had to hold on Vercel, nginx and the dev server",
        solution: "One CSP and header set lives in security.py; a test checks vercel.json and the nginx include against it, and inline-script hashes are regenerated by a script"
      },
      {
        challenge: "Pyodide takes seconds to boot",
        solution: "A single web worker is started once per session and reused for every dry run, keeping the main thread free"
      },
      {
        challenge: "Free-tier backends sleep",
        solution: "The status pill says so, Run waits out the wake-up for up to 45 s, and 23 emulators plus labelled sample traces keep the app usable meanwhile"
      }
    ],

    links: {
      github: "https://github.com/aayush2724/AlgoVision",
      demo: "https://algo-vision-vert.vercel.app/",
      demo_note: null
    },

    tags: ["Python", "FastAPI", "JavaScript", "Three.js", "GSAP", "Pyodide", "Groq", "Docker"],
    updatedAt: "2026-10-23T00:00:00Z"
  },

  {
    id: "leadforge",
    name: "LeadForge",
    tagline: "B2B Lead Scoring and Outreach Pipeline",
    badge: "3rd Place - ThinkRoot x Vortex'26",
    cover: "/leadforge-hackathon-proof.svg",
    
    // Problem Statement
    problem: {
      title: "Manual B2B Lead Generation is Inefficient",
      description: "Sales teams spend hours on lead research and qualification, manually searching LinkedIn, company websites, and databases. This repetitive process leads to missed opportunities and inconsistent lead quality.",
      painPoints: [
        "Time-consuming manual prospect research",
        "Inconsistent lead qualification criteria",
        "Difficulty prioritizing high-value prospects",
        "Lost opportunities due to slow response times"
      ]
    },

    // Solution Approach
    approach: {
      description: "LeadForge merges lead lists exported from Apollo, LinkedIn, BuiltWith, Crunchbase and GitHub, then adds company data from APIs. Plain Python rules score each lead out of 100 and list the reasons, and templates turn the best ones into LinkedIn message drafts.",
      keyFeatures: [
        "Merges exports from five sources into one 43-column format and removes duplicates",
        "Drops competitors, companies under 50 people and some countries and sectors",
        "Adds tech stack, funding, GitHub and hiring data from the Apollo, Crunchbase, GitHub and SerpAPI APIs",
        "Scores each lead from 0 to 100 with plain rules and lists the reasons",
        "Drafts LinkedIn messages from templates, based on each company's stack and hiring"
      ]
    },

    // Technical Stack
    stack: {
      frontend: ["React", "Vite"],
      backend: ["Python", "pandas"],
      database: [],
      infrastructure: ["Vercel"],
      tools: ["Apollo API", "Crunchbase API", "GitHub API", "SerpAPI"]
    },

    // Your Role
    role: {
      title: "Full-Stack Developer & AI Engineer",
      teamSize: "2-person team (with Kaki Harshita)",
      duration: "Hackathon, April 2026"
    },

    // Outcomes & Metrics
    outcomes: {
      metrics: [
        { label: "Hackathon Rank", value: "3rd Place", description: "At NIT Trichy (100+ teams)" }
      ]
    },

    // Links
    links: {
      github: "https://github.com/aayush2724/LeadForge",
      demo: "https://leadforge-876cf6-11q5x.thinkroot.app/",
      demo_note: null
    },

    tags: ["Python", "pandas", "React", "Apollo API", "GitHub API", "SerpAPI"],
    updatedAt: "2026-04-28T19:22:26Z"
  },

  {
    id: "beatzy",
    name: "Beatzy",
    tagline: "Music analysis and track identification",
    badge: null,
    cover: "/Beatzy-800.jpg",

    problem: {
      title: "One Place to Inspect a Track",
      description: "Identify a track and inspect its tempo, key, chords, mood and energy through one music analysis interface.",
      painPoints: []
    },

    approach: {
      description: "A React frontend talks to an Express API and a FastAPI audio-analysis service. The service extracts features with librosa and estimates mood with rules rather than a trained model. Progress is reported over an authenticated Socket.IO connection, and ACRCloud or AcoustID identifies tracks when configured.",
      keyFeatures: [
        "Audio feature analysis with librosa",
        "Rule-based mood estimation, labelled as a heuristic",
        "Waveform visualization",
        "Optional track identification through ACRCloud and AcoustID, with cover art and details from Spotify or iTunes",
        "Authenticated Socket.IO progress, with polling limited to the track's owner"
      ]
    },

    stack: {
      frontend: ["React", "Vite"],
      backend: ["Express", "FastAPI", "Socket.IO"],
      database: ["PostgreSQL", "Redis"],
      infrastructure: ["Vercel"],
      tools: ["librosa", "ACRCloud", "AcoustID"]
    },

    role: {
      title: "Full-Stack Developer",
      teamSize: "Solo project",
      duration: "3 weeks"
    },

    links: {
      github: "https://github.com/aayush2724/Beatzy",
      demo: "https://beatzy-zeta.vercel.app",
      demo_note: "The API is paused for now, so you can't analyse tracks"
    },

    tags: ["React", "Express", "FastAPI", "librosa", "Socket.IO", "ACRCloud"],
    updatedAt: "2026-06-02T19:16:27Z"
  },

  {
    id: "citizen-resolver",
    name: "Citizen Resolver",
    tagline: "Public Complaint Resolution Platform for Civic Issues",
    badge: null,
    cover: "/citizen-resolver-cover.svg",

    problem: {
      title: "Citizens Lack Direct Access to Government Authorities",
      description: "Public complaints about civic issues (potholes, sanitation, electricity) often go unresolved due to lack of transparency, poor tracking, and unclear jurisdiction. Citizens don't know which authority to contact or how to track their complaint status.",
      painPoints: [
        "No centralized platform for filing civic complaints",
        "Unclear which authority handles which issue",
        "Zero visibility into complaint status",
        "Lack of accountability for resolution times"
      ]
    },

    approach: {
      description: "Citizens report a problem with a photo and a location, and the form suggests a department and priority from keywords while they type. An admin assigns a department and a worker, and the citizen follows the issue through live notifications and a message thread.",
      keyFeatures: [
        "Reports with a photo and a location",
        "Department and priority suggestions from keywords in the report",
        "Admins assign a department and a worker, and move each issue from Pending to Completed",
        "Live notifications when an issue changes",
        "A message thread between the citizen and the admin on each issue",
        "Admin dashboard with totals by status, department, priority and area"
      ]
    },

    stack: {
      frontend: ["React", "Tailwind CSS", "Vite"],
      backend: ["Node.js", "Express", "Socket.IO", "JWT Auth"],
      database: ["MongoDB"],
      infrastructure: ["Render", "Vercel"],
      tools: []
    },

    role: {
      title: "Full-Stack Developer",
      teamSize: "Solo project",
      duration: "3 weeks"
    },

    links: {
      github: "https://github.com/aayush2724/Citizen-Resolver-System",
      demo: "https://civicresolve-jet.vercel.app",
      demo_note: "The API is paused for now, so login and reporting don't work"
    },

    tags: ["React", "Node.js", "MongoDB", "Express", "Real-time", "Civic Tech"],
    updatedAt: "2026-05-21T13:48:48Z"
  },

];

/**
 * Published overrides (approved via the admin dashboard, shipped as a PR to
 * src/data/published/) are applied here, and owner-published new projects
 * are appended, so every consumer — the deck modal, /work/:id, the shell —
 * sees one list.
 */
export const caseStudies = [
  ...applyOverlay(CASE_STUDIES_SOURCE, "caseStudy", (cs) => slugForCaseStudyId(cs.id)),
  ...publishedAdditions("caseStudy"),
]

// Helper to get case study by project ID
export function getCaseStudyById(id) {
  return caseStudies.find(cs => cs.id === id);
}

// Helper to get case study by project name
export function getCaseStudyByName(name) {
  return caseStudies.find(cs => cs.name === name);
}
