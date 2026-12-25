/**
 * Every section of the text version is a place in the 3D city.
 *
 *   spot        where a car stops there, in metres (x east, z south), as in three/drive.js
 *   pin, tall   the place on the aerial pictures city/map and city/map-tall, in % of each
 *   way         the streets to it from the section before, for the radar
 */
export const SECTIONS = [
  { id: "hero", label: "Start" },
  { id: "hq", label: "City map" },
  { id: "projects", label: "Projects", place: "Design lab", color: "#8651ed", spot: [62.5, -184.5], pin: [51.5, 48], tall: [51, 40.6] },
  {
    id: "about", label: "About", place: "Home", color: "#ff6446", spot: [-62.5, -4.5], pin: [47.1, 59.3], tall: [41.5, 52.9],
    way: [[62.5, -184.5], [62.5, -180], [0, -180], [0, 0], [-62.5, 0], [-62.5, -4.5]],
  },
  {
    id: "skills", label: "Skills", place: "Tech school", color: "#1994de", spot: [180, -94.5], pin: [60.1, 50.3], tall: [60.1, 46.3],
    way: [[-62.5, -4.5], [-62.5, 0], [0, 0], [0, -90], [180, -90], [180, -94.5]],
  },
  {
    id: "approach", label: "Approach", place: "Container port", color: "#7ad7ff", spot: [596, -66], pin: [82, 46], tall: [92, 47.6],
    way: [[180, -94.5], [180, -90], [578, -90], [596, -66]],
  },
  {
    id: "stats", label: "Stats", place: "The lookout", color: "#ffd66b", spot: [78, -905], pin: [43.6, 25.3], tall: [50.9, 3.1],
    way: [
      [596, -66], [578, -90], [480, -90], [480, -540], [0, -540], [0, -548], [0, -611], [24, -666], [81, -692], [143, -697], [205, -709], [259, -740], [243, -792],
      [182, -808], [119, -806], [56, -807], [-7, -810], [-69, -818], [-130, -836], [-158, -886], [-105, -917], [-42, -919], [21, -917], [70, -914], [78, -905],
    ],
  },
  {
    id: "journey", label: "Journey", place: "Clock tower", color: "#e36d94", spot: [-62.5, -364.5], pin: [42.3, 42.6], tall: [42.3, 30.2],
    way: [
      [78, -905], [70, -914], [21, -917], [-42, -919], [-105, -917], [-158, -886], [-130, -836], [-69, -818], [-7, -810], [56, -807], [119, -806], [182, -808],
      [243, -792], [259, -740], [205, -709], [143, -697], [81, -692], [24, -666], [0, -611], [0, -548], [0, -540], [0, -360], [-62.5, -360], [-62.5, -364.5],
    ],
  },
  {
    id: "play", label: "Mini game", place: "Big wheel", color: "#6de2bd", spot: [-150, 282], pin: [46, 88.3], tall: [32.7, 77.5],
    way: [[-62.5, -364.5], [-62.5, -360], [-120, -360], [-120, 180], [-150, 180], [-150, 282]],
  },
  {
    id: "now", label: "Now", place: "Radio studio", color: "#ee4978", spot: [180, -184.5], pin: [57.8, 46.5], tall: [59.6, 40.4],
    way: [[-150, 282], [-150, 180], [0, 180], [0, -180], [180, -180], [180, -184.5]],
  },
  {
    id: "life", label: "Beyond code", place: "Echo Lake", color: "#18baaf", spot: [-180, -4.5], pin: [38.7, 61.7], tall: [32.2, 53],
    way: [[180, -184.5], [180, -180], [0, -180], [0, 0], [-180, 0], [-180, -4.5]],
  },
  {
    id: "achievements", label: "Achievements", place: "City museum", color: "#efa51c", spot: [-300, -184.5], pin: [29.3, 53.2], tall: [24.6, 41],
    way: [[-180, -4.5], [-180, 0], [-240, 0], [-240, -180], [-300, -180], [-300, -184.5]],
  },
  {
    id: "contact", label: "Contact", place: "Lighthouse", color: "#18baaf", spot: [420, 172.5], pin: [84.7, 61], tall: [82.5, 66.4],
    way: [[-300, -184.5], [-300, -180], [0, -180], [0, 180], [420, 180], [420, 172.5]],
  },
]

/** The posts have a page of their own, so the bookshop is a place but not a section. */
export const BLOG = { id: "blog", label: "Blog", place: "Bookshop", color: "#ffb62f", spot: [-300, -94.5], pin: [29.4, 58.3], tall: [23.7, 46.9] }

export const SECTION_ORDER = SECTIONS.map((s) => s.id)
export const PLACES = Object.fromEntries([...SECTIONS, BLOG].filter((s) => s.place).map((s) => [s.id, s]))

/** How the ground of the city (x east, z south) lies on the picture city/map: (a·x + b·z + c, d·x + e·z + f) / (g·x + h·z + i), as a share of its width and height. */
export const VIEW = [0.0008266444, -0.0002895486, 0.5146072, -0.000009297219, 0.00002982127, 0.5830751, 0.000311008, -0.000997573, 1]

/** The flat map behind the radar, city/chart: one pixel to a metre, from this corner. */
export const CHART = { x: -640, z: -980, width: 1360, height: 1560 }

export const wayLength = (way) => way.slice(1).reduce((sum, [x, z], i) => sum + Math.hypot(x - way[i][0], z - way[i][1]), 0)

/** Where a car is after some metres of a way. Its angle is the city's: 0 faces north and it grows to the left. */
export function along(way, metres) {
  for (let i = 1; ; i++) {
    const [ax, az] = way[i - 1], [bx, bz] = way[i], length = Math.hypot(bx - ax, bz - az)
    if (metres <= length || i === way.length - 1) {
      const t = Math.min(1, metres / length)
      return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, angle: Math.atan2(ax - bx, az - bz) }
    }
    metres -= length
  }
}
