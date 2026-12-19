import { caseStudies } from "../data/caseStudies.js"

export const worldBounds = { left: -134, right: 134, back: -134, shore: 130, front: 150 }

export function overlaps(x, z, radius, obstacle) {
  const dx = Math.max(Math.abs(x - obstacle.x) - obstacle.width, 0)
  const dz = Math.max(Math.abs(z - obstacle.z) - obstacle.depth, 0)
  return dx * dx + dz * dz < radius * radius
}

// Rendering and collision share the skyline footprints outside the playable city.
export const skyline = Array.from({ length: 58 }, (_, i) => {
  const random = Math.abs(Math.sin(i * 123.72) * 9234) % 1
  const x = i * 6 - 170
  return [
    { x, z: worldBounds.back - 14 - random * 55, width: 3.5, depth: 5 },
    ...[-1, 1].map((side) => ({ x: side * (worldBounds.right + 14 + random * 36), z: x * 0.58 - 39, width: 6.1, depth: 4.6 })),
  ]
}).flat()

export const drivers = [
  {
    name: "Rio",
    ride: "Sunset GT",
    outfit: "Racing suit",
    color: "#ff492a",
    accent: "#ffdc58",
    skin: "#b96742",
  },
  {
    name: "Nova",
    ride: "Mint Rover",
    outfit: "Trail jacket",
    color: "#16c2aa",
    accent: "#fff4cb",
    skin: "#79452f",
  },
  {
    name: "Zee",
    ride: "Violet Comet",
    outfit: "Street hoodie",
    color: "#9753ff",
    accent: "#ff83c2",
    skin: "#ffba86",
  },
  {
    name: "Kai",
    ride: "Coast Patrol",
    outfit: "Lifeguard uniform",
    color: "#ffb329",
    accent: "#b6262f",
    skin: "#ae6039",
  },
  {
    name: "Sky",
    ride: "Midnight RS",
    outfit: "Pilot jacket",
    color: "#4287c2",
    accent: "#f8df93",
    skin: "#e69c70",
  },
]
export const stops = [
  [
    "About",
    "Home",
    "#ff6446",
    "I study CS at NIE Mysore. Come meet me!",
    "Where do I study?",
    ["NIE Mysore", "NIT Trichy"],
    0,
  ],
  [
    "Projects",
    "Design lab",
    "#8651ed",
    "Welcome to my workshop! DeskGuard keeps library seats free.",
    "Which app handles seat bookings?",
    ["Auralis", "DeskGuard"],
    1,
  ],
  [
    "Journal",
    "Bookshop",
    "#ffb62f",
    "I turned my 404 page into a terminal game. Want the story?",
    "What does my 404 page look like?",
    ["A terminal", "A jukebox"],
    0,
  ],
  [
    "Journey",
    "Clock tower",
    "#e36d94",
    "My coding journey started in 2023. Let’s rewind!",
    "When did I start coding?",
    ["2025", "2023"],
    1,
  ],
  [
    "Skills",
    "Tech school",
    "#1994de",
    "I use FastAPI to build Python services. Ready to play?",
    "Which language powers FastAPI?",
    ["Python", "C++"],
    0,
  ],
  [
    "Awards",
    "City museum",
    "#efa51c",
    "LeadForge took third at NIT Trichy. Check out the trophy!",
    "Which project made the podium?",
    ["LeadForge", "RoadSoS"],
    0,
  ],
  [
    "Music",
    "Echo Lake",
    "#18baaf",
    "I bring my guitar here to practise. Play a chord with me!",
    "What do I play?",
    ["Drums", "Guitar"],
    1,
  ],
  [
    "Now",
    "Radio studio",
    "#ee4978",
    "I’m working on Beatzy. It recognises music by sound!",
    "What does Beatzy identify?",
    ["Flights", "Songs"],
    1,
  ],
  [
    "Contact",
    "Lighthouse",
    "#18baaf",
    "You found my beacon! Find me on GitHub as aayush2724.",
    "Which GitHub handle is mine?",
    ["aayush2724", "aayush404"],
    0,
  ],
].map(([name, place, color, line, question, answers, correct], i) => ({
  name,
  place,
  color,
  line,
  question,
  answers,
  correct,
  x: (i % 3) * 64 - 48,
  z: Math.floor(i / 3) * 64 - 80,
}))

export const stars = [
  [0, 32],
  [32, -32],
  [-64, 0],
  [64, 64],
  [-32, -64],
  [0, -96],
  [96, -32],
  [-80, 79],
  [128, 0],
  [-128, -32],
  [32, 112],
  [-32, -128],
]
export const pointsOfInterest = [
  { name: "North Lookout", x: 120, z: -112, color: "#ffd66b" },
  { name: "Palm Grove", x: -112, z: 112, color: "#6de2bd" },
  { name: "Harbor Pier", x: 112, z: 112, color: "#7ad7ff" },
]

// Each lot occupies the same footprint in the renderer and movement checks.
export const lots = Array.from({ length: 48 }, (_, i) => {
  const x = (i % 8) * 32 - 112,
    z = Math.floor(i / 8) * 32 - 112
  const stop = stops.find((s) => s.x === x && s.z === z)
  const pond = !stop && [0, 9, 13, 23, 26].includes(i)
  const kind = stop?.name || (pond ? "Pond" : ["Hotel", "Market", "Offices", "Apartments"][i % 4])
  const width = kind === "Contact" ? 4 : kind === "Music" ? 5 : kind === "About" ? 6 : 8
  return { x, z, kind, stop, width, i }
})
// Side streets showcase individual case studies. The ponds and reading rooms rotate through recent posts.
const sideLots = lots
  .filter((l) => !l.stop)
  .sort((a, b) => Number(a.kind === "Pond") - Number(b.kind === "Pond"))
export const extras = sideLots.map(({ x, z, kind }, i) => {
  const project = i < caseStudies.length
  const index = project ? i : i - caseStudies.length
  return {
    x,
    z,
    index,
    place: kind,
    // Stamp names are saved in localStorage by the original 13-studio map.
    name: i < 13 ? "Studio " + (i + 1) : "Reading spot " + (i - 12),
    project,
    color: project ? "#9565e9" : "#2bc6ba",
    line: project
      ? "Step inside for a closer look at one of my builds."
      : "Take a reading break. I’ve picked a post for you.",
  }
})
export const destinations = [...stops, ...extras]
export const maxXP = stops.length * 50 + (stars.length + extras.length) * 10
export const trees = lots.flatMap(({ x, z, i }) =>
  [
    [-10, -8],
    [10, 6],
    [-10, 8],
    [10, -6],
  ].map(([a, b], j) => ({ x: x + a, z: z + b, palm: z > 32, seed: i * 4 + j })),
)
for (let x = -128; x <= 128; x += 8) trees.push({ x, z: 136 + Math.sin(x) * 1.6, palm: true, seed: x + 130 })
export function blocked(x, z, margin = 0) {
  return skyline.some((building) => overlaps(x, z, Math.max(margin, 0.01), building)) || lots.some(
    (l) => l.kind !== "Pond" && Math.abs(x - l.x) < l.width + margin && Math.abs(z - l.z) < 5 + margin,
  )
}
export function arrival(stop) {
  return { x: stop.x + 1.7, z: stop.z + 10.5, angle: 0, speed: 0 }
}
export function score(tasks) {
  return (
    stops.filter((s) => tasks.includes(s.name)).length * 50 +
    extras.filter((s) => tasks.includes(s.name)).length * 10 +
    stars.filter((_, i) => tasks.includes(i)).length * 10
  )
}
export function nearby({ x, z }) {
  return destinations.find((s) => z > s.z + 5 && Math.hypot(x - s.x, z - s.z - 6.5) < 6.4)
}
export function drive(car, keys, dt, walking = false, obstacles = []) {
  const turn = Number(keys.has("a")) - Number(keys.has("d"))
  const gas = Number(keys.has("w")) - Number(keys.has("s"))
  car.angle += turn * dt * (walking ? 3.1 : 1.95)
  car.speed += (gas * (walking ? 6 : 18) - car.speed) * (1 - Math.exp(-6 * dt))
  const x = car.x - Math.sin(car.angle) * car.speed * dt
  const z = car.z - Math.cos(car.angle) * car.speed * dt
  const radius = walking ? 0.36 : 1.6
  if (canMove(x, car.z, radius) && !obstacles.some((o) => overlaps(x, car.z, radius, o))) car.x = x
  if (canMove(car.x, z, radius) && !obstacles.some((o) => overlaps(car.x, z, radius, o))) car.z = z
}
export function canMove(x, z, radius = 1) {
  const vehicle = radius > 1.5
  return (
    !destinations.some((s) => Math.abs(x - s.x) < radius + 0.65 && z > s.z + 5 && z < s.z + 7.6 + (vehicle ? 0.9 : radius)) &&
    x > worldBounds.left + Math.max(radius, 1.6) &&
    x < worldBounds.right - Math.max(radius, 1.6) &&
    z > worldBounds.back + Math.max(radius, 1.6) &&
    z < worldBounds.front - Math.max(radius, 1.6) &&
    !blocked(x, z, vehicle ? 0.7 : radius) &&
    !lots.some((l) => l.kind !== "Pond" && [-1, 1].some((side) =>
      overlaps(x, z, radius, { x: l.x + side * 5, z: l.z + 9.46, width: 1.7, depth: 0.5 }),
    )) &&
    !lots.some((l) => l.kind === "Pond" && Math.hypot((x - l.x) / 9, (z - l.z) / 7) < 1 + radius / 8) &&
    !trees.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < (radius + 0.26) ** 2)
  )
}
