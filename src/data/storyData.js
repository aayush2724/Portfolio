import { LEETCODE_SOLVED } from "./stats"

// Story chapters and scenes data
export const storyChapters = [
  {
    id: 1,
    title: "The Beginning",
    subtitle: "Where it all started",
    description: "Discover the origin story - when curiosity met code",
    color: "from-amber-500 to-orange-600",
    scenes: [
      {
        id: 1,
        text: "It all began with a simple question: 'What if I could build things?'",
        challenge: null,
      },
      {
        id: 2,
        text: "First line of code written. First error encountered. First lesson learned.",
        challenge: "challengeHelloWorld",
      },
    ],
  },
  {
    id: 2,
    title: "The Grind",
    subtitle: "Deep dive into fundamentals",
    description: "Data Structures, Algorithms, and countless 'Eureka!' moments",
    color: "from-cyan-500 to-blue-600",
    scenes: [
      {
        id: 1,
        text: "DSA (Data Structures & Algorithms) became the playground for problem-solving",
        challenge: "challengeDSA",
      },
      {
        id: 2,
        text: "Hundreds of problems. Hundreds of solutions. One growing confidence.",
        challenge: null,
      },
    ],
  },
  {
    id: 3,
    title: "Full Stack Rising",
    subtitle: "Frontend meets Backend",
    description: "Building complete applications - from pixels to databases",
    color: "from-purple-500 to-pink-600",
    scenes: [
      {
        id: 1,
        text: "Frontend: Turning ideas into beautiful, interactive interfaces",
        challenge: "challengeFrontend",
      },
      {
        id: 2,
        text: "Backend: Making sure everything works reliably behind the scenes",
        challenge: "challengeBackend",
      },
    ],
  },
  {
    id: 4,
    title: "Beyond Code",
    subtitle: "The builder beyond code",
    description: "Because code isn't everything - creativity is everywhere",
    color: "from-green-500 to-emerald-600",
    scenes: [
      {
        id: 1,
        text: "By day, a developer. Beyond classes, always exploring new ideas and side builds",
        challenge: null,
      },
      {
        id: 2,
        text: "Life is about balance - logic and art, algorithms and emotions",
        challenge: null,
      },
    ],
  },
  {
    id: 5,
    title: "Projects Showcase",
    subtitle: "Ideas turned into reality",
    description: "A collection of projects that shaped the journey",
    color: "from-yellow-500 to-amber-600",
    scenes: [
      {
        id: 1,
        text: "Each project tells a story of learning, experimentation, and growth",
        challenge: null,
      },
    ],
  },
];

// Challenges data
export const challenges = {
  challengeHelloWorld: {
    id: "challengeHelloWorld",
    title: "Hello, World!",
    difficulty: "Easy",
    description:
      "Your first challenge. Complete the function to return 'Hello, World!'",
    prompt: "function greet() {\n  // Return 'Hello, World!'\n}",
    testCases: [{ input: "", expected: "Hello, World!" }],
    solution: 'function greet() {\n  return "Hello, World!";\n}',
    xp: 50,
  },
  challengeDSA: {
    id: "challengeDSA",
    title: "Two Sum",
    difficulty: "Medium",
    description:
      "Given an array of numbers, find two numbers that add up to a target sum",
    prompt: `function twoSum(nums, target) {
  // Return indices of two numbers that add up to target
  // Example: twoSum([2, 7, 11, 15], 9) => [0, 1]
}`,
    testCases: [
      { input: { nums: [2, 7, 11, 15], target: 9 }, expected: [0, 1] },
      { input: { nums: [3, 2, 4], target: 6 }, expected: [1, 2] },
    ],
    solution: `function twoSum(nums, target) {
  const map = new Map();
  for (let i = 0; i < nums.length; i++) {
    const complement = target - nums[i];
    if (map.has(complement)) {
      return [map.get(complement), i];
    }
    map.set(nums[i], i);
  }
  return [];
}`,
    xp: 100,
  },
  challengeFrontend: {
    id: "challengeFrontend",
    title: "React Component",
    difficulty: "Medium",
    description:
      "Create a React component that displays a button and counts clicks",
    prompt: `export default function Counter() {
  // Create a counter component that tracks button clicks
  // Display current count and increment on click
}`,
    testCases: [{ description: "Should render button and track clicks" }],
    solution: `export default function Counter() {
  const [count, setCount] = useState(0);
  return (
    <button onClick={() => setCount(count + 1)}>
      Clicks: {count}
    </button>
  );
}`,
    xp: 100,
  },
  challengeBackend: {
    id: "challengeBackend",
    title: "API Endpoint",
    difficulty: "Medium",
    description: "Create an Express endpoint that returns user data",
    prompt: `app.get('/api/user/:id', (req, res) => {
  // Return user data based on ID
  // User data: { id, name, email }
})`,
    testCases: [{ description: "Should return correct user data" }],
    solution: `app.get('/api/user/:id', (req, res) => {
  const users = {
    1: { id: 1, name: 'Aayush', email: 'aayush@example.com' },
  };
  res.json(users[req.params.id] || { error: 'Not found' });
})`,
    xp: 100,
  },
};

// Achievements
export const achievements = [
  {
    id: "hackathonPodium",
    title: "Hackathon Podium",
    description: "Secured 3rd place at ThinkRoot × Vortex'26 (NIT Trichy) with LeadForge (P95.AI Lead Engine), a B2B lead pipeline built with Kaki Harshita.",
    tag: "3rd · NIT Trichy",
  },
  {
    id: "hackathonFinalist",
    title: "Auralis",
    description: "Reached the Innovac hackathon grand finale with Auralis, an AI sales bot.",
    tag: "Top 200 of 8,700+",
  },
  {
    id: "factorySense",
    title: "FactorySense AI",
    description: "Built for HACKFINIX 2026.",
    tag: "HACKFINIX 2026",
  },
  {
    id: "roadSos",
    title: "RoadSoS",
    description: "Built for the National Road Safety Hackathon 2026.",
    tag: "Road safety",
  },
  {
    id: "phantomMemory",
    title: "Phantom Memory",
    description: "Built an adaptive memory pipeline for mobile AI agents at the Samsung ennovateX AX Hackathon.",
    tag: "Samsung ennovateX",
  },
  {
    id: "provenanceChain",
    title: "ProvenanceChain",
    description: "Built for a blockchain hackathon.",
    tag: "Blockchain",
  },
  {
    id: "dsuDevhack",
    title: "Government Scheme Discovery",
    description: "Worked on an agentic AI system for finding government schemes at DSU DEVHACK 3.0 in September 2026.",
    tag: "DSU DEVHACK 3.0",
  },
  {
    id: "dsa",
    title: "DSA Milestone",
    description: `Solved ${LEETCODE_SOLVED}+ data structures and algorithms problems on LeetCode, counted across two accounts.`,
    tag: `${LEETCODE_SOLVED}+ solved`,
  },
  {
    id: "openSource",
    title: "Open Source Contributor",
    description: "Active contributor to GitHub, maintaining production-grade full-stack and ML applications.",
    tag: "GitHub",
  },
  {
    id: "fullStack",
    title: "Full Stack Builder",
    description: "Built end-to-end products spanning frontend, backend, databases, and deployment workflows.",
    tag: "End to end",
  },
];
