import { caseStudies } from "../data/caseStudies.js"
import { LOOKOUT, SEA } from "../world/city/land.js"
import { CAFE_SPOT, LAKE, LIGHT, MARINA, MARINA_SPOT, PIER, addresses, stopSpot } from "../world/city/places.js"
import { free, groundAt } from "../world/play/solids.js"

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
].map(([name, place, color, line, question, answers, correct]) => ({
  ...stopSpot(name), // where a car parks, and `door`, where someone waits
  name,
  place,
  color,
  line,
  question,
  answers,
  correct,
}))

/** Collected stars are saved by their place in this list, so keep the order. */
export const stars = [
  [0, -578], // under the freeway, where the hill road begins
  [PIER.x, PIER.to - 9],
  [6, 393.5], // the crown of the bridge, on the side the ramps lead to
  [LOOKOUT.x + 8, LOOKOUT.z + 3],
  [LIGHT.x + 9, LIGHT.z + 7],
  [LAKE.x + 40, LAKE.z + 6],
  [-470, 214],
  [612, -240], // between the cranes
  [-523, -120], // the western freeway
  [122, -225],
  [-240, -360],
  [150, 520], // open water: only a boat gets there
].map(([x, z]) => ({ x, z, y: z > 450 ? SEA : groundAt(x, z, 60).y }))

export const pointsOfInterest = [
  { name: "The lookout", x: LOOKOUT.x, z: LOOKOUT.z, color: "#ffd66b" },
  { name: "Big wheel", x: PIER.x, z: PIER.wheel, color: "#6de2bd" },
  { name: "Container port", x: 600, z: -200, color: "#7ad7ff" },
]

// The first addresses show case studies, the rest are reading spots for the posts.
export const extras = addresses(39).map((spot, i) => {
  const project = i < caseStudies.length
  return {
    ...spot,
    index: project ? i : i - caseStudies.length,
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
/** On the boulevard, looking north to downtown and the hills. */
export const start = () => ({ x: 7.65, z: 128, angle: 0, speed: 0 })
export const arrival = ({ x, z, angle }) => ({ x, z, angle, speed: 0 })
/** On the middle jetty, where you step off a boat. */
export const ashore = () => ({ x: MARINA.x, z: MARINA.z + 26, angle: 0, speed: 0 })
/** Room to stand next to a car: the driver's door first, then the other sides. */
export function beside({ x, y, z, angle }) {
  const s = Math.sin(angle), c = Math.cos(angle)
  const [dx, dz] = [[-c, s], [c, -s], [s * 1.7, c * 1.7], [-s * 1.7, -c * 1.7]].map(([a, b]) => [a * 1.7, b * 1.7]).find(([a, b]) => canMove(x + a, z + b, 0.4, y)) || [0, 0]
  return { x: x + dx, y, z: z + dz, angle, speed: 0 }
}
export function score(tasks) {
  return (
    stops.filter((s) => tasks.includes(s.name)).length * 50 +
    extras.filter((s) => tasks.includes(s.name)).length * 10 +
    stars.filter((_, i) => tasks.includes(i)).length * 10
  )
}
/** The stop a car or a walker is at: beside its marker or its door. The whole marina counts, docks included. */
export function nearby({ x, z }) {
  if (Math.hypot(x - harbor.x, z - harbor.z) < 24 || (Math.abs(x - harbor.x) < 46 && z > harbor.z && z < MARINA.to)) return harbor
  return [...destinations, cafe].find((s) => Math.hypot(x - s.x, z - s.z) < 5.5 || Math.hypot(x - s.door.x, z - s.door.z) < 3.5)
}
/** Whether something `radius` metres wide can stand here. */
export const canMove = (x, z, radius = 1, y) => free(x, z, radius, y)

export const cafe = { ...CAFE_SPOT, name: "Coffee shop", place: "Pixel Café", color: "#b87946", line: "Coffee, conversation and fresh ideas. Come on in!" }
export const harbor = { ...MARINA_SPOT, name: "Marina", place: "Boat & jet ski rental", color: "#39cbd3", line: "Take a boat or jet ski out to sea!" }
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
