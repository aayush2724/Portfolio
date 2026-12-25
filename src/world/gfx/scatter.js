import { DynamicDrawUsage, Frustum, InstancedBufferAttribute, InstancedMesh, Matrix4, Sphere, Vector3 } from "three"

const CELL = 60
/** Copies further away than this cannot throw a shadow into the two inner rings. */
const SHADE = 200
const frustum = new Frustum(), view = new Matrix4(), sphere = new Sphere(), m = new Matrix4()

const place = (item) => {
  const s = item.scale ?? 1
  return m.makeRotationY(item.turn ?? 0).scale({ x: s, y: item.stretch ? s * item.stretch : s, z: s }).setPosition(item.x, item.y ?? 0, item.z)
}

/**
 * Many copies of a few objects. Copies are kept in squares of the map; only squares in view (or close enough
 * to throw a shadow into it) are handed to the graphics chip, and far ones use a simpler shape.
 */
export default class Scatter {
  constructor(engine) {
    this.engine = engine
    this.kinds = []
    this.at = new Vector3(1e9, 0, 0)
    this.turn = new Vector3()
  }

  /** `levels` is a list of { geometry, material, to, cast, shade } from near to far; `to` is how far each one reaches. */
  add(items, levels, { tall = 8, data } = {}) {
    if (!items.length) return null
    const cells = new Map()
    items.forEach((item, i) => {
      const key = `${Math.floor(item.x / CELL)},${Math.floor(item.z / CELL)}`
      if (!cells.has(key)) cells.set(key, [])
      cells.get(key).push(i)
    })
    const matrices = new Float32Array(items.length * 16), extra = data ? new Float32Array(items.length * 4) : null
    items.forEach((item, i) => {
      place(item).toArray(matrices, i * 16)
      if (extra) extra.set(data(item, i), i * 4)
    })
    const kind = {
      items, matrices, extra,
      cells: [...cells].map(([key, list]) => {
        const ys = list.map((i) => items[i].y ?? 0), low = Math.min(...ys), high = Math.max(...ys) + tall
        return { list, x: (+key.split(",")[0] + 0.5) * CELL, y: (low + high) / 2, z: (+key.split(",")[1] + 0.5) * CELL, r: CELL * 0.72 + (high - low) / 2 }
      }),
      levels: levels.map((level) => {
        const mesh = new InstancedMesh(level.geometry, level.material, items.length)
        mesh.instanceMatrix.setUsage(DynamicDrawUsage)
        if (extra) {
          mesh.geometry = level.geometry.clone()
          mesh.geometry.setAttribute("extra", new InstancedBufferAttribute(new Float32Array(items.length * 4), 4).setUsage(DynamicDrawUsage))
        }
        mesh.frustumCulled = false
        mesh.matrixAutoUpdate = false
        mesh.count = 0
        if (level.mirror) mesh.layers.enable(1)
        if (level.order) mesh.renderOrder = level.order
        this.engine.scene.add(mesh)
        if (level.cast) this.engine.shadows.cast(mesh, { material: level.shade, rings: level.cast })
        return { ...level, mesh }
      }),
    }
    this.kinds.push(kind)
    this.at.set(1e9, 0, 0)
    return kind
  }

  /** Leaves one copy out, or puts it back. */
  hide(kind, index, gone) {
    const at = index * 16, item = kind.items[index]
    if (gone) kind.matrices.fill(0, at, at + 15)
    else place(item).toArray(kind.matrices, at)
    this.at.set(1e9, 0, 0)
  }

  update(force) {
    const { camera } = this.engine, look = camera.matrixWorld.elements
    const turned = 1 - (this.turn.x * look[8] + this.turn.y * look[9] + this.turn.z * look[10])
    if (!force && this.at.distanceToSquared(camera.position) < 9 && turned < 0.0012) return
    this.at.copy(camera.position)
    this.turn.set(look[8], look[9], look[10])
    // A little wider than the lens, so nothing pops in while the picture is up to a few frames old.
    view.copy(camera.projectionMatrix)
    view.elements[0] *= 0.8
    view.elements[5] *= 0.8
    frustum.setFromProjectionMatrix(view.multiply(camera.matrixWorldInverse))
    for (const { cells, levels, matrices, extra } of this.kinds) {
      levels.forEach((l) => (l.mesh.count = 0))
      for (const cell of cells) cell.d = Math.hypot(cell.x - this.at.x, cell.z - this.at.z)
      // The close ones come first, so the inner shadow rings can stop there.
      for (const close of [true, false]) {
        for (const cell of cells) {
          const { d } = cell
          if (d < SHADE !== close) continue
          const level = levels.find((l) => d < l.to + CELL * 0.7)
          if (!level) continue
          sphere.center.set(cell.x, cell.y, cell.z)
          sphere.radius = cell.r
          if (d > 95 && !frustum.intersectsSphere(sphere)) continue
          const { mesh } = level, out = mesh.instanceMatrix.array, more = extra && mesh.geometry.attributes.extra.array
          for (const i of cell.list) {
            out.set(matrices.subarray(i * 16, i * 16 + 16), mesh.count * 16)
            if (more) more.set(extra.subarray(i * 4, i * 4 + 4), mesh.count * 4)
            mesh.count++
          }
        }
        if (close) levels.forEach(({ mesh }) => (mesh.userData.close = mesh.count))
      }
      for (const { mesh } of levels) {
        mesh.visible = mesh.count > 0
        if (!mesh.count) continue
        for (const a of [mesh.instanceMatrix, extra && mesh.geometry.attributes.extra]) {
          if (!a) continue
          a.clearUpdateRanges()
          a.addUpdateRange(0, mesh.count * a.itemSize)
          a.needsUpdate = true
        }
      }
    }
  }
}
