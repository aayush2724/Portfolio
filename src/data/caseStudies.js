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
      description: "Built a stateful LangGraph pipeline (classify, retrieve, strategy, generate, handoff). A zero-shot NLI classifier labels each message across 7 objection classes, 5 buyer personas and sentiment; a router sends it to one of 6 response strategies; a RAG step grounds the reply in the knowledge base and injects source citations; a handoff node decides when a human should take over.",
      keyFeatures: [
        "7 objection classes, 5 personas and sentiment from one zero-shot NLI pass (bart-large-mnli)",
        "6 response strategies: price, trust, timing, competitor, fit and buying-signal",
        "RAG over PDF, CSV and Markdown: recursive chunking, Gemini embeddings, FAISS search, citations in every reply",
        "3-trigger human handoff: explicit request, low classifier confidence, negative sentiment",
        "JWT-secured REST and WebSocket chat endpoint, Prometheus metrics at /metrics",
        "Analytics dashboard: objection distribution, persona breakdown, sentiment trend"
      ]
    },

    stack: {
      frontend: ["React 18", "TypeScript", "Vite", "Tailwind CSS"],
      backend: ["Python", "FastAPI", "LangGraph", "LangChain", "WebSockets", "JWT (python-jose)"],
      database: ["PostgreSQL (Neon)", "Redis (Upstash)", "FAISS"],
      infrastructure: ["Docker", "GitHub Actions CI", "Render", "Vercel"],
      tools: ["Hugging Face Transformers", "Gemini 2.5 Flash", "Prometheus", "pytest"]
    },

    role: {
      title: "Backend & AI Engineer (pair build)",
      responsibilities: [
        "Co-built with Kaki Harshita as team Panic-At-The-Deadline; the split below is by commit history",
        "Owned most of my share in the FastAPI API layer: auth, chat, analytics and knowledge-base routes",
        "Built React client screens alongside the API work",
        "Paired on the LangGraph pipeline, classifier and RAG retrieval, which Harshita led",
        "Shared Docker, PostgreSQL/Redis wiring and the CI pipeline running 220+ tests"
      ],
      teamSize: "Team of 2 — with Kaki Harshita",
      duration: "Jul – Oct 2026"
    },

    outcomes: {
      metrics: [
        { label: "Objection classes", value: "7", description: "Price, trust, timing, competitor, fit, buying signal, neutral" },
        { label: "Personas", value: "5", description: "CEO, CTO, developer, PM, founder" },
        { label: "Strategies", value: "6", description: "One routed per message" },
        { label: "Tests in CI", value: "220+", description: "pytest with coverage, ruff, black" }
      ],
      impact: "Every reply arrives with its classification, confidence and sources attached, so a rep can see why the system answered the way it did, and the three handoff triggers keep the hard conversations with a human."
    },

    challenges: [
      {
        challenge: "Grounding answers on short competitor docs without mixing topics",
        solution: "Dropped chunk size to 128 tokens with a 24-token overlap so each FAISS hit stays on one topic, and surfaced the chunk as a citation"
      },
      {
        challenge: "Knowing when the bot should stop answering",
        solution: "A dedicated handoff node checks three triggers in priority order: explicit request, low classifier confidence, negative sentiment above a threshold"
      },
      {
        challenge: "Not tying retrieval to one embeddings vendor",
        solution: "Embeddings are resolved from config: Gemini embedding-001 in production, Ollama locally, the same FAISS store either way"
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
    tags: ["Python", "FastAPI", "PostgreSQL", "HTMX"],
    links: { github: "https://github.com/aayush2724/Argus" },
    writeup: "/blog/building-argus-python-first",
    approach: {
      description: "Argus pairs static scanners with a read-only verifier that examines the surrounding code. A separate validation step checks whether the evidence supports the verdict.",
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
      description: "Built a booking backend with a live desk map, QR check-ins at the desk and an automated sweep that frees abandoned seats. Bookings run as PostgreSQL transactions so concurrent requests cannot double-book, every seat state change is written to an audit log, and availability is pushed to clients over Server-Sent Events instead of polling.",
      keyFeatures: [
        "Live interactive desk map that updates over Server-Sent Events",
        "QR check-in and check-out scanned at the physical desk",
        "Transactional booking: no double-booking under concurrent requests",
        "A cron sweep releases abandoned seats, using timestamps stored in PostgreSQL",
        "Librarian dashboard with an audit log of every seat state change",
        "Dockerised API with helmet hardening and an origin allow-list"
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
        "Modelled seats, bookings and the state machine behind check-in, hold and release",
        "Wrote the transactional booking path and the audit log",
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
      impact: "A seat is either in use, held, or free, and the map says which in real time. Librarians get an audit trail instead of a patrol route."
    },

    challenges: [
      {
        challenge: "Two students booking the last desk at the same instant",
        solution: "The booking path runs inside a PostgreSQL transaction, so the second request fails cleanly instead of creating a duplicate"
      },
      {
        challenge: "Freeing seats whose owner never came back",
        solution: "PostgreSQL stores when each hold began; a cron sweep releases expired seats and records the change in the audit log"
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
        "Wrote the tracer engine and the 186 tracer modules behind the 474 algorithms",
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
    tagline: "AI-Powered B2B Lead Generation Pipeline",
    badge: "3rd Place - ThinkRoot x Vortex'26",
    cover: "/leadforge-hackathon-proof.svg",
    
    // Problem Statement
    problem: {
      title: "Manual B2B Lead Generation is Inefficient",
      description: "Sales teams spend 40%+ of their time on lead research and qualification, manually searching LinkedIn, company websites, and databases. This repetitive process leads to missed opportunities and inconsistent lead quality.",
      painPoints: [
        "Time-consuming manual prospect research",
        "Inconsistent lead qualification criteria",
        "Difficulty prioritizing high-value prospects",
        "Lost opportunities due to slow response times"
      ]
    },

    // Solution Approach
    approach: {
      description: "Built an intelligent pipeline that automates prospect discovery, enrichment, and qualification using LLMs and web scraping. The system analyzes company data, scores leads based on customizable criteria, and generates personalized outreach templates.",
      keyFeatures: [
        "Automated prospect discovery from multiple sources (LinkedIn, company databases, web scraping)",
        "AI-powered lead scoring using GPT-4 with custom business criteria",
        "Real-time company data enrichment (funding, tech stack, employee count)",
        "Automated personalized email template generation",
        "Dashboard for lead management and pipeline tracking"
      ]
    },

    // Technical Stack
    stack: {
      frontend: [],
      backend: ["Python", "FastAPI", "LangChain", "OpenAI GPT-4"],
      database: ["MongoDB", "Redis"],
      infrastructure: ["Docker", "AWS Lambda"],
      tools: ["BeautifulSoup", "Selenium", "LinkedIn API"]
    },

    // Your Role
    role: {
      title: "Full-Stack Developer & AI Engineer",
      responsibilities: [
        "Architected the multi-stage pipeline (scraping → enrichment → scoring → outreach)",
        "Implemented LangChain-based LLM workflows for lead qualification",
        "Built FastAPI backend with async job processing using Celery",
        "Designed scoring algorithm using weighted criteria (company size, funding, tech match)",
        "Created data enrichment layer integrating 3+ external APIs",
        "Presented solution to judges and industry experts at NIT Trichy"
      ],
      teamSize: "2-person team (with Kaki Harshita)",
      duration: "48 hours (hackathon)"
    },

    // Outcomes & Metrics
    outcomes: {
      metrics: [
        { label: "Time Saved", value: "70%", description: "Reduction in lead research time" },
        { label: "Lead Quality", value: "85%", description: "Qualification accuracy" },
        { label: "Automation Rate", value: "90%+", description: "Of manual tasks eliminated" },
        { label: "Hackathon Rank", value: "3rd Place", description: "At NIT Trichy (100+ teams)" }
      ],
      impact: "The pipeline processes 100+ leads per hour with consistent quality, compared to 5-10 leads/hour manually. Judges praised the practical B2B application and production-ready architecture."
    },

    // Technical Challenges
    challenges: [
      {
        challenge: "Rate limiting and anti-scraping measures",
        solution: "Implemented rotating proxies, request throttling, and hybrid API + scraping approach"
      },
      {
        challenge: "Inconsistent data from multiple sources",
        solution: "Built data normalization layer with confidence scoring and source priority"
      },
      {
        challenge: "LLM hallucination in lead scoring",
        solution: "Added structured output validation and rule-based guardrails for critical decisions"
      }
    ],

    // Links
    links: {
      github: "https://github.com/aayush2724/LeadForge",
      demo: "https://leadforge-876cf6-11q5x.thinkroot.app/",
      demo_note: null
    },

    tags: ["Python", "FastAPI", "AI/ML", "LangChain", "OpenAI", "Web Scraping"],
    updatedAt: "2026-04-28T19:22:26Z"
  },

  {
    id: "beatzy",
    name: "Beatzy",
    tagline: "Real-Time Music Collaboration Platform for Producers",
    badge: null,
    cover: "/Beatzy-800.jpg",

    problem: {
      title: "Music Producers Lack Collaborative Tools",
      description: "Beatmakers and producers often work in isolation, sharing beats via email or Dropbox. There's no real-time platform for discovering collaborators, sharing work-in-progress, or getting instant feedback from the producer community.",
      painPoints: [
        "No dedicated social platform for beat producers",
        "Difficult to find collaborators with compatible styles",
        "Feedback loops are slow (email, SoundCloud comments)",
        "Hard to discover new producers and trending beats"
      ]
    },

    approach: {
      description: "Built a social platform combining SoundCloud-style beat sharing with real-time collaboration features. Producers can upload beats, create collaborative playlists, and get instant feedback through comments and reactions.",
      keyFeatures: [
        "Beat upload with waveform visualization and playback controls",
        "Social feed showing latest uploads from followed producers",
        "Collaborative playlists (multiple producers can add beats)",
        "Real-time comments and reaction system",
        "Producer profiles with genre tags and follower counts",
        "Search and discovery based on genre, tempo, and mood tags"
      ]
    },

    stack: {
      frontend: ["React", "Wavesurfer.js", "Framer Motion"],
      backend: ["Firebase (Auth, Firestore, Storage)"],
      database: ["Firestore (NoSQL)"],
      infrastructure: ["Firebase Hosting", "Firebase Cloud Functions"],
      tools: ["Web Audio API", "React Player"]
    },

    role: {
      title: "Full-Stack Developer",
      responsibilities: [
        "Designed and implemented Firebase backend architecture (Firestore schema, security rules)",
        "Built React frontend with waveform visualization using Wavesurfer.js",
        "Implemented real-time updates using Firestore listeners",
        "Created collaborative playlist system with conflict resolution",
        "Built audio player with custom controls and seek functionality",
        "Deployed on Firebase Hosting with custom domain"
      ],
      teamSize: "Solo project",
      duration: "3 weeks"
    },

    outcomes: {
      metrics: [
        { label: "Beta Users", value: "30+", description: "Producer community members" },
        { label: "Beats Uploaded", value: "150+", description: "During testing phase" },
        { label: "Avg Session Time", value: "12 min", description: "User engagement" },
        { label: "Playlist Collaborations", value: "20+", description: "Multi-producer playlists" }
      ],
      impact: "Successfully tested with local producer community. Users praised the clean UI and real-time features. Feedback loop reduced from hours (SoundCloud comments) to seconds."
    },

    challenges: [
      {
        challenge: "Large audio file uploads (50MB+ beats)",
        solution: "Implemented chunked upload with progress tracking and automatic format conversion"
      },
      {
        challenge: "Waveform generation performance for long tracks",
        solution: "Moved waveform generation to Cloud Functions and cached results in Storage"
      },
      {
        challenge: "Real-time collaboration conflicts (simultaneous edits)",
        solution: "Used Firestore transactions and optimistic UI updates with rollback"
      }
    ],

    links: {
      github: "https://github.com/aayush2724/Beatzy",
      demo: "https://beatzy-zeta.vercel.app",
      demo_note: "Firebase project currently in development mode"
    },

    tags: ["React", "Firebase", "Web Audio API", "Real-time", "Music Tech"],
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
      description: "Built a full-stack complaint management system that connects citizens with the right government authorities automatically. The platform includes real-time status tracking, automated routing based on issue type and location, and a public transparency dashboard.",
      keyFeatures: [
        "User-friendly complaint submission with photo uploads and geo-location",
        "Automated routing to correct authority based on issue category and jurisdiction",
        "Real-time status updates (Filed → Acknowledged → In Progress → Resolved)",
        "Public dashboard showing resolution rates by authority and issue type",
        "Authority admin panel for complaint management and response",
        "SMS/email notifications at each status change"
      ]
    },

    stack: {
      frontend: ["React", "Tailwind CSS", "React Query"],
      backend: ["Node.js", "Express", "JWT Auth"],
      database: ["MongoDB"],
      infrastructure: ["AWS S3 (image storage)", "Cloudinary"],
      tools: ["Leaflet.js (maps)", "Twilio (SMS)"]
    },

    role: {
      title: "Full-Stack Developer",
      responsibilities: [
        "Designed database schema for users, complaints, authorities, and jurisdictions",
        "Built RESTful API with authentication and role-based access control",
        "Implemented automated routing algorithm using issue type + GPS coordinates",
        "Created real-time notification system using WebSockets",
        "Built responsive React frontend with map-based complaint visualization",
        "Deployed on AWS with CI/CD pipeline"
      ],
      teamSize: "Solo project",
      duration: "3 weeks"
    },

    outcomes: {
      metrics: [
        { label: "User Registrations", value: "150+", description: "During college beta test" },
        { label: "Complaints Filed", value: "80+", description: "Across 5 categories" },
        { label: "Avg Resolution Time", value: "48h", description: "For acknowledged issues" },
        { label: "Authority Response Rate", value: "92%", description: "Within 24 hours" }
      ],
      impact: "Beta tested with college administration for campus issues. Successfully reduced complaint resolution time by 60% compared to traditional email-based system."
    },

    challenges: [
      {
        challenge: "Automated authority routing for overlapping jurisdictions",
        solution: "Implemented priority-based routing with manual escalation option for edge cases"
      },
      {
        challenge: "Preventing spam and duplicate complaints",
        solution: "Added duplicate detection using location clustering and complaint similarity matching"
      },
      {
        challenge: "Ensuring authority accountability without blame",
        solution: "Public dashboard shows aggregate stats only, individual authority performance is private"
      }
    ],

    links: {
      github: "https://github.com/aayush2724/Citizen-Resolver-System",
      demo: "https://civicresolve-jet.vercel.app",
      demo_note: "Video demo available on GitHub"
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
