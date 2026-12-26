import { Color, Group, Mesh } from "three"
import Build, { built, tiles } from "../gfx/build"
import Scatter from "../gfx/scatter"
import Walls, { facade } from "./facade"
import { blocks, buildings } from "./plan"
import { raise } from "./buildings"
import { groundGeometry, groundMaterial } from "./ground"
import { lights } from "./furnish"
import { things } from "./things"
import { lampLight, openSky } from "./maps"
import { palm, plants, tree } from "./plants"
import * as props from "./props"
import { floods, hillSign, landGeometry, landMaterial, sea, wild } from "./terrain"
import { deckGeometry, deckMaterial, structure } from "./highway"
import { harbour } from "./port"
import { masses } from "./places"
import { fittings, landmarks } from "./landmarks"
import { COUNT, pictured } from "./posters"

/** How far away each small thing is still drawn, in metres. */
const REACH = { lamp: 520, lampTwin: 900, globe: 260, signal: 420, hydrant: 90, bin: 110, bench: 120, meter: 100, post: 110, shelter: 260, bollard: 90, planter: 130, table: 140, kiosk: 180, cabinet: 120, cone: 120, barrier: 200, container: 900, pole: 380, parasol: 300, hut: 480 }
/** From here on the tall ones get their plainer shape. */
const PLAIN = { lamp: 95, lampTwin: 120, signal: 75 }

/** The standing city: ground, walls and everything fixed to them, one group of meshes per block. */
export default class City {
  constructor(engine) {
    this.engine = engine
    this.group = new Group()
    this.group.matrixWorldAutoUpdate = false
    engine.scene.add(this.group)
    this.scatter = new Scatter(engine)
    this.things = things
    this.materials = {
      walls: facade(engine.cityDetail),
      things: built(),
      copies: built(), // the same look, kept apart because three re-checks a shader each time it goes from single to repeated meshes
      ground: groundMaterial(engine.cityDetail),
      tinted: built({ vertHead: "attribute vec4 extra;", vertex: "vTone.rgb*=sqrt(extra.rgb);" }),
      cloth: built({ vertHead: "attribute vec4 extra;", vertex: "if(kind.w>.001) vTone.rgb*=sqrt(extra.rgb);" }),
      // Each lamp works out from the clock whether it is lit, by the same rule the traffic obeys.
      signals: pictured({
        vary: "flat varying float vOn;",
        vertex: "float id=floor(kind.w*255.+.5); float t=mod(uTime+extra.x*6.5+extra.y*4.+(extra.z>.5?0.:13.),26.); float lit=t<10.?3.:t<12.?2.:1.; vOn=id<.5||id>3.5?-1.:id==lit?1.:0.;",
        fragment: "if(vOn>-.5){ s.emit=vTone.rgb*vTone.rgb*(vOn>.5?mix(9.,16.,uNight):.02); s.alb*=.15; }",
      }),
    }
    this.materials.posters = pictured()
    this.plants = plants()
    this.shapes = {}
    this.placed = {}
    this.missing = []
  }

  /** The shape of a small thing, for a copy that has come loose. */
  shape(kind) {
    return (this.shapes[kind] ??= props[kind]())
  }

  /** Takes copy `index` of a kind off the street, or puts it back. */
  hide(kind, index, gone) {
    this.things[kind][index].out = gone
    this.scatter.hide(this.placed[kind], index, gone)
  }

  mend(solid) {
    this.missing.splice(this.missing.indexOf(solid), 1)
    solid.gone = false
    this.hide(solid.kind, solid.index, false)
  }

  mesh(geometry, material, { cast = true, layer = 1, order = 0 } = {}) {
    const mesh = new Mesh(geometry, material)
    mesh.matrixAutoUpdate = false
    mesh.renderOrder = order
    if (layer) mesh.layers.enable(layer)
    if (layer === 1) mesh.layers.enable(3) // big enough for the plainest reflections
    this.group.add(mesh)
    if (cast) this.engine.shadows.cast(mesh)
    return mesh
  }

  /** Builds block by block, so loading can show progress. */
  *build() {
    const { engine, things, materials, scatter, plants: leafy } = this
    const walls = new Walls(), extra = new Build(), marks = landmarks(walls, extra, engine.cityDetail)
    yield 0.05
    this.mesh(walls.geometry(), materials.walls)
    for (const g of tiles(extra.geometry(), 260)) this.mesh(g, materials.things)
    this.mesh(marks.boards.geometry(), marks.boards.material(), { cast: false })
    Object.assign(this, fittings(this, marks))
    this.maps = [openSky(engine.renderer, [...buildings, ...masses].flatMap((b) => b.solids)), lampLight(engine.renderer, [...lights({ ...things, lampTwin: things.lampTwin.filter((l) => l.y < 1) }, buildings), ...floods])]
    yield 0.1
    this.mesh(groundGeometry(), materials.ground, { cast: false, layer: 2, order: 5 })
    const slope = landMaterial()
    for (const g of tiles(landGeometry(), 700)) this.mesh(g, slope, { order: 6 })
    this.sea = this.group.add(sea()).children.at(-1)
    this.sea.layers.enable(2)
    this.sea.renderOrder = 7
    yield 0.2
    this.mesh(deckGeometry(), deckMaterial(engine.cityDetail), { cast: false, order: 4 })
    for (const g of structure(engine.cityDetail)) this.mesh(g, materials.things)
    this.mesh(hillSign(), materials.things)
    yield 0.25
    this.mesh(harbour(), materials.things)
    yield 0.3
    for (const block of blocks) {
      const walls = new Walls(), extra = new Build()
      for (const b of buildings) if (b.block === block.id) raise(b, walls, extra)
      if (walls.index.length) this.mesh(walls.geometry(), materials.walls)
      if (extra.index.length) this.mesh(extra.geometry(), materials.things)
      yield 0.3 + (0.45 * (block.id + 1)) / blocks.length
    }
    const tint = new Color()
    for (const [kind, to] of Object.entries(REACH)) {
      const adverts = kind === "kiosk" || kind === "shelter"
      const special = kind === "signal" ? materials.signals : adverts ? materials.posters : kind === "container" ? materials.tinted : kind === "parasol" ? materials.cloth : materials.copies
      const data = kind === "signal" ? (s) => [s.i, s.j, s.ns ? 1 : 0, 0] : adverts ? (_, i) => [(i * 3 + 1) % COUNT, (i * 5 + 2) % COUNT, 0, 0] : kind === "container" || kind === "parasol" ? (c) => [...tint.set(c.tint).toArray(), 1] : undefined
      const look = { material: special, cast: to > 200 ? 2 : 1, mirror: to > 200 }, near = { ...look, geometry: this.shape(kind), to: PLAIN[kind] || to }
      this.placed[kind] = scatter.add(things[kind], PLAIN[kind] ? [near, { ...look, geometry: props[kind](true), to }] : [near], { data })
    }
    yield 0.8
    const slopes = wild()
    for (let k = 0; k < 3; k++) {
      yield 0.85 + k * 0.05
      const leaf = { material: leafy.look, shade: leafy.shade, mirror: true, order: 2 }
      scatter.add(things.tree.filter((t) => t.kind === k), [
        { ...leaf, geometry: tree(k + 3, { height: 7.4 + k * 0.7, crown: 2.7 + k * 0.25 }), to: 90, cast: 3 },
        { ...leaf, geometry: tree(k + 3, { height: 7.4 + k * 0.7, crown: 2.7 + k * 0.25, sprays: 20, simple: true }), to: 700, cast: 3 },
      ], { tall: 10 })
      scatter.add(things.palm.filter((t) => t.kind === k), [
        { ...leaf, geometry: palm(k + 9, { height: 9.5 + k * 1.3 }), to: 110, cast: 3 },
        { ...leaf, geometry: palm(k + 9, { height: 9.5 + k * 1.3, fronds: 11, simple: true }), to: 900, cast: 3 },
      ], { tall: 15 })
      scatter.add(slopes.trees.filter((t) => t.kind === k), [{ ...leaf, mirror: false, geometry: tree(k + 21, { height: 6.5, crown: 3.1, sprays: 22, simple: true }), to: 1700, cast: 3 }], { tall: 9 })
      scatter.add(slopes.scrub.filter((t) => t.kind === k), [{ ...leaf, mirror: false, geometry: tree(k + 31, { height: 1.5, crown: 1.5, sprays: 9, simple: true }), to: 620, cast: 2 }], { tall: 3 })
    }
  }

  update() {
    this.scatter.update()
  }
}
