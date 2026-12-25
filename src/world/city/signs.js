import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter } from "three"

// Shop names of an imaginary town where every business runs on computer science.
export const SHOPS = [
  "BYTE BURGER", "KERNEL COFFEE", "STACK DINER", "LOOP LAUNDRY", "ROOT RECORDS", "CACHE & CARRY", "THREAD TAILORS", "GIT GROCERY",
  "COMMIT CLOTHING", "MERGE MOTORS", "PATCH PHARMACY", "BINARY BOOKS", "ASYNC ARCADE", "LAMBDA LOUNGE", "REGEX REPAIRS", "SEGFAULT SODA",
  "DEBUG DELI", "SYNTAX SALON", "TERMINAL TAPAS", "VECTOR VINTAGE", "TENSOR TOYS", "PYTHON PETS", "BOOLEAN BAGELS", "KUBE KEBABS",
  "CRON CLOCKS", "BLOOM FLORIST", "SHADER SHADES", "FRAME FITNESS", "RASTER PRINTS", "POLYGON PIZZA", "VERTEX VIDEO", "NEURAL NOODLES",
  "GRADIENT GELATO", "EPOCH ANTIQUES", "OVERFLOW PLUMBING", "PACKET POST", "SOCKET ELECTRIC", "QUEUE BARBERS", "HEAP HARDWARE", "PIXEL OPTICS",
  "SEMAPHORE SHOES", "COMPILER CAMERAS", "DAEMON DONUTS", "FIREWALL GRILL", "ROUTER RAMEN", "TOKEN BANK", "SCHEMA STUDIO", "PRIMITIVE POTTERY",
]
const COLS = 2, ROWS = 25
/** What each shop puts in its window: 0 clothes, 1 food, 2 plants, 3 boxes and books, 4 screens. */
const KINDS = [/TAILOR|CLOTH|VINTAGE|SALON|SHOES|SHADES|FITNESS/, /BURGER|COFFEE|DINER|SODA|DELI|TAPAS|BAGEL|KEBAB|PIZZA|NOODLE|GELATO|DONUT|GRILL|RAMEN|LOUNGE|GROCERY/, /FLORIST|POTTERY|PETS/, /^$/, /ARCADE|CAMERA|VIDEO|ELECTRIC|OPTICS|STUDIO|PRINTS/]
const WARES = SHOPS.map((name) => { const k = KINDS.findIndex((kind) => kind.test(name)); return k < 0 ? 3 : k })

/** White lettering on black, one shop per strip. The facade shader colours and lights it. */
export function signSheet() {
  const c = document.createElement("canvas")
  c.width = 1024
  c.height = 1600
  const g = c.getContext("2d")
  g.fillStyle = "#000"
  g.fillRect(0, 0, c.width, c.height)
  g.fillStyle = "#fff"
  g.textAlign = "center"
  g.textBaseline = "middle"
  const faces = ["800 44px Inter, Arial, sans-serif", "400 50px 'Instrument Serif', Georgia, serif", "700 40px 'JetBrains Mono', monospace", "300 44px Inter, Arial, sans-serif", "italic 400 52px 'Instrument Serif', Georgia, serif", "900 46px 'Arial Black', Impact, sans-serif"]
  SHOPS.forEach((name, i) => {
    g.font = faces[(i * 5) % faces.length]
    g.fillText(i % 6 === 1 || i % 6 === 4 ? name[0] + name.slice(1).toLowerCase().replace(/( |& )\w/g, (m) => m.toUpperCase()) : name, 256 + (i % COLS) * 512, 34 + Math.floor(i / COLS) * 64, 480)
  })
  g.font = "700 60px Inter, Arial, sans-serif"
  g.fillText("OPEN", 256, 34 + 24 * 64)
  g.fillText("SALE", 768, 34 + 24 * 64)
  const t = new CanvasTexture(c)
  Object.assign(t, { minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, anisotropy: 8, flipY: false })
  return t
}
export const SIGN = `uniform sampler2D tSigns;
const float WARES[${SHOPS.length}]=float[${SHOPS.length}](${WARES.map((k) => `${k}.`)});
// q runs 0..1 over the lettering of sign n.
float sign_(vec2 q,float n){ if(any(lessThan(q,vec2(.01)))||any(greaterThan(q,vec2(.99)))) return 0.; vec2 c=vec2(mod(n,${COLS}.),floor(n/${COLS}.)); vec2 uv=(c+q)/vec2(${COLS}.,${ROWS}.); return textureGrad(tSigns,uv,dFdx(q)/vec2(${COLS}.,${ROWS}.),dFdy(q)/vec2(${COLS}.,${ROWS}.)).r; }
`
