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
drivers.push(
  { name: "Mira", ride: "Coral Cruiser", outfit: "Girl · Adventure jacket", color: "#e66c72", accent: "#ffe6a7", skin: "#b96742", hair: "ponytail", hairColor: "#482e29" },
  { name: "Isha", ride: "Ocean Sprint", outfit: "Girl · Racing overalls", color: "#319eb7", accent: "#ffd66b", skin: "#79452f", hair: "braids", hairColor: "#241e29" },
  { name: "Luna", ride: "Lilac Wave", outfit: "Girl · Surf hoodie", color: "#a882df", accent: "#c5f4d7", skin: "#e69c70", hair: "bob", hairColor: "#743e2c" },
)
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
// Beach umbrellas with their two loungers; the renderer and movement checks share them.
export const umbrellas = Array.from({ length: 21 }, (_, i) => ({ x: i * 9 - 90, z: worldBounds.front - 7 + Math.sin(i * 2) }))
for (let x = -128; x <= 128; x += 8) trees.push({ x, z: 136 + Math.sin(x) * 1.6, palm: true, seed: x + 130 })
export function blocked(x, z, margin = 0) {
  return (Math.abs(x - 48) < 5 + margin && Math.abs(z - 112) < 4 + margin) || skyline.some((building) => overlaps(x, z, Math.max(margin, 0.01), building)) || lots.some(
    (l) => l.kind !== "Pond" && Math.abs(x - l.x) < l.width + margin && Math.abs(z - l.z) < 5 + margin,
  )
}
// Mid-block on a side street: the traffic lanes all run along the cross streets.
export const start = () => ({ x: 32, z: 11, speed: 0, angle: 0 })
export function arrival(stop) {
  if (stop === harbor) return { x: harbor.x, z: 128, angle: 0, speed: 0 }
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
  if (Math.hypot(x - harbor.x, z - (harbor.z + 6.5)) < 19) return harbor
  return [...destinations, cafe].find((s) => z > s.z + 5 && Math.hypot(x - s.x, z - s.z - 6.5) < 6.4)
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
    !umbrellas.some((u) => overlaps(x, z, radius, { x: u.x, z: u.z + 0.7, width: 1.6, depth: 1.6 })) &&
    !trees.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < (radius + 0.26) ** 2)
  )
}

export const cafe = { name: "Coffee shop", place: "Pixel Café", x: 48, z: 112, color: "#b87946", line: "Coffee, conversation and fresh ideas. Come on in!" }
export const harbor = { name: "Marina", place: "Boat & jet ski rental", x: 112, z: 136, color: "#39cbd3", line: "Take a boat or jet ski out to sea!" }
// Services do not award stamps or change existing completion requirements.
export const services = [cafe, harbor]
export function badges(tasks) {
  return [
    { name: "Star collector", earned: stars.every((_, i) => tasks.includes(i)), detail: "Collect every star" },
    { name: "City scholar", earned: stops.every((s) => tasks.includes(s.name)), detail: "Complete every challenge" },
    { name: "World champion", earned: score(tasks) === maxXP, detail: `Earn all ${maxXP} XP` },
  ]
}
export function wallet(tasks, coffees) {
  return Math.max(0, Math.floor(score(tasks) / 10) - coffees * 5)
}
export function sail(craft, keys, dt, kind) {
  // The canvas can render one stale sea frame after dismounting on land.
  if (craft.z < worldBounds.front) return
  craft.angle += (Number(keys.has("a")) - Number(keys.has("d"))) * dt * (kind === "jet ski" ? 2.6 : 1.3)
  const throttle = Number(keys.has("w")) - Number(keys.has("s"))
  craft.speed += (throttle * (kind === "jet ski" ? 29 : 17) - craft.speed) * (1 - Math.exp(-3 * dt))
  craft.x = Math.max(-130, Math.min(130, craft.x - Math.sin(craft.angle) * craft.speed * dt))
  craft.z = Math.max(155, Math.min(300, craft.z - Math.cos(craft.angle) * craft.speed * dt))
}
