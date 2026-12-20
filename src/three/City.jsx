import { useLayoutEffect, useRef } from "react"
import { useFrame } from "@react-three/fiber"
import {
  BoxGeometry,
  CylinderGeometry,
  SphereGeometry,
  IcosahedronGeometry,
  MeshStandardMaterial,
  InstancedMesh,
  Object3D,
  Color,
  DoubleSide,
  BackSide,
} from "three"
import { lots, trees, worldBounds, overlaps, skyline } from "./drive"

// Batch repeated scenery by geometry. A window or branch costs no extra draw call.
function buildCity(root) {
  const shapes = {
    box: new BoxGeometry(),
    pole: new CylinderGeometry(0.5, 0.5, 1, 12),
    canopy: new IcosahedronGeometry(0.5, 1),
    roof: new CylinderGeometry(0.02, 0.5, 1, 12),
    dome: new SphereGeometry(0.5, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    gable: new CylinderGeometry(0, 0.5, 1, 4),
  }
  const batches = {}
  function add(shape, x, y, z, w, h, d, color, rx = 0, ry = 0, rz = 0) {
    ;(batches[shape] ??= []).push({ x, y, z, w, h, d, color, rx, ry, rz })
  }
  const box = (...args) => add("box", ...args)
  const pole = (...args) => add("pole", ...args)
  const ball = (...args) => add("canopy", ...args)
  const pale = "#f5ead1",
    stone = "#ccb99f",
    steel = "#354255",
    glass = "#326079",
    wood = "#975637",
    gold = "#ffbc50"
  const random = (i) => Math.abs(Math.sin(i * 123.72) * 9234) % 1
  box(0, -0.68, -32, 360, 1.2, 300, "#8eac63")
  box(0, -0.24, (worldBounds.back + worldBounds.shore) / 2, worldBounds.right - worldBounds.left, 0.46, worldBounds.shore - worldBounds.back, "#515762")
  box(0, -0.123, (worldBounds.shore + worldBounds.front) / 2, 350, 0.22, worldBounds.front - worldBounds.shore, "#f2d197")
  for (let i = -4; i <= 4; i++) {
    const a = i * 32
    for (let j = -4; j <= 4; j++) {
      const b = j * 32
      for (let k = 0; k < 7; k++) {
        box(a - 2.7 + k * 0.9, 0.024, b + 5.2, 0.53, 0.02, 1.45, pale)
        box(a - 5.2, 0.024, b - 2.7 + k * 0.9, 1.45, 0.02, 0.53, pale)
      }
      if (j < 4) for (const dx of [-0.14, 0.14]) box(a + dx, 0.015, b + 16, 0.075, 0.025, 19, "#ffc572")
      if (i < 4) for (const dz of [-0.14, 0.14]) box(a + 16, 0.015, b + dz, 19, 0.025, 0.075, "#ffc572")
    }
  }
  for (const { x, z, i, kind, width: w, stop } of lots) {
    const c = stop?.color || ["#b0654d", "#ceb487", "#94b2bc", "#efceb1"][i % 4]
    box(x, 0.025, z, 24, 0.09, 24, "#ccc7b8")
    box(x, 0.076, z, 21.8, 0.025, 21.8, i % 3 ? "#84a55d" : "#99b365")
    for (const j of [-1, 1]) {
      box(x + j * 11.85, 0.095, z, 0.25, 0.08, 24, pale)
      box(x, 0.095, z + j * 11.85, 24, 0.08, 0.25, pale)
      const u = x + j * 10.8
      pole(u, 2.34, z + 10.8, 0.11, 4.6, 0.11, steel)
      box(u, 4.6, z + 11.44, 0.1, 0.12, 1.42, steel)
      box(u, 4.51, z + 12, 0.48, 0.14, 1.04, pale)
      for (let n = 0; n < 6; n++) ball(x + j * 9, 0.52, z - 4 + n * 1.4, 1.12, 1.12, 1.6, "#447541")
    }
    if (kind === "Pond") {
      pole(x, 0.09, z, 19, 0.12, 15, "#cfb888")
      pole(x, 0.153, z, 18, 0.055, 14, "#269ca0")
      for (let k = 0; k < 24; k++) {
        const a = (k * Math.PI) / 12
        ball(x + 9.3 * Math.cos(a), 0.12, z + 7.3 * Math.sin(a), 1.4, 0.44 + random(k), 1, "#99917f")
        box(
          x + 13 * (random(k) - 0.5),
          0.19,
          z + 8 * (random(k + 5) - 0.5),
          random(k + 1) * 1.3,
          0.01,
          0.05,
          "#99ddcb",
        )
      }
      for (let j = 0; j < 9; j++) box(x, 0.28, z + 5 + j * 0.56, 3, 0.16, 0.54, wood)
      continue
    }
    box(x, 0.09, z + 8.3, 5, 0.07, 7.6, "#e2d6c0")
    const museum = kind === "Awards",
      school = kind === "Skills",
      tower = kind === "Contact",
      cottage = kind === "Music" || kind === "About"
    const floors = stop ? (cottage ? 1 : 2) : [5, 1, 7, 4][i % 4]
    const h = floors * 3.4 + 0.5
    const facade = museum ? pale : school ? "#b95e46" : cottage ? "#edd6ae" : stop ? "#e2dad2" : c
    box(x, h / 2, z, w * 2, h, 10, facade)
    box(x, 0.25, z, w * 2 + 0.19, 0.45, 10.25, stone)
    if (kind === "Apartments" || kind === "Hotel") {
      for (let floor = 1; floor < floors; floor++) {
        const y = floor * 3.4 + 0.51
        box(x, y, z + 5.75, w * 2, 0.18, 1.65, pale)
        box(x, y + 1, z + 6.48, w * 2, 0.08, 0.08, steel)
        for (let k = -w; k <= w; k += 0.6) box(x + k, y + 0.55, z + 6.48, 0.045, 0.93, 0.05, steel)
      }
    }
    if (kind === "Projects" || kind === "Offices") {
      for (const j of [-1, 1])
        for (let n = 0; n < 4; n++) box(x + j * (w - 0.4 * n), h * 0.5, z + 5.36, 0.16, h + 0.54, 0.78, steel)
    }
    if (kind === "Music") {
      for (let j = 0; j < 6; j++) {
        const y = 1.35 + Math.sin(j * 0.8) * 0.92
        box(x - 2 + j * 0.8, h + 0.6, z + 5.22, 0.32, y, 0.25, gold)
      }
    }
    if (kind === "Market" || kind === "Journal") {
      for (const j of [-1, 1]) {
        box(x + j * 5, 1.67, z + 5.2, 4.6, 2.75, 0.2, glass)
        for (let n = 0; n < 5; n++) box(x + j * 5 - 2 + n, 1.65, z + 5.33, 0.07, 2.75, 0.1, pale)
      }
    }
    for (let f = 0; f < floors; f++) {
      const y = 1.95 + f * 3.4
      box(x, y + 1.54, z, w * 2 + 0.35, 0.21, 10.35, pale)
      for (let k = -w + 1.5; k < w; k += 2.5) {
        for (const side of [-1, 1]) {
          if (side === 1 && Math.abs(k) < 2) continue
          const front = z + side * 5.04
          box(x + k, y, front, 1.85, 2, 0.09, steel)
          box(x + k, y, front + side * 0.055, 1.65, 1.8, 0.04, random(i + k + f) > 0.89 ? "#ffd395" : glass)
          box(x + k, y - 0.99, front, 2.07, 0.15, 0.4, pale)
          box(x + k, y + 0.38, front + side * 0.09, 1.76, 0.08, 0.06, pale)
          box(x + k, y, front + side * 0.1, 0.065, 1.84, 0.06, steel)
          box(x + k, y + 0.76, front + side * 0.084, 1.66, 0.22, 0.02, "#73929f")
        }
      }
      for (const side of [-1, 1])
        for (const dz of [-3, 0, 3]) {
          box(x + side * (w + 0.02), y, z + dz, 0.08, 2, 2, glass)
          box(x + side * (w + 0.06), y - 0.98, z + dz, 0.34, 0.12, 2.2, pale)
        }
    }
    box(x, 1.55, z + 5.09, 2.75, 3.1, 0.22, steel)
    box(x, 1.48, z + 5.22, 2.39, 2.81, 0.06, "#507888")
    box(x, 1.48, z + 5.27, 0.09, 2.82, 0.1, pale)
    for (const j of [-1, 1]) box(x + j * 0.2, 1.47, z + 5.35, 0.065, 0.66, 0.12, gold)
    if (museum) {
      box(x, 6.8, z + 5.7, 17, 0.7, 3.4, pale)
      for (let j = -7; j <= 7; j += 2.8) {
        pole(x + j, 3.35, z + 6.45, 0.75, 6.4, 0.75, pale)
        for (const y of [0.36, 6.26]) box(x + j, y, z + 6.45, 1.12, 0.52, 1.1, stone)
      }
      add("dome", x, h, z, 11, 10, 10, "#44857c")
      pole(x, h + 5.4, z, 0.24, 1.6, 0.24, gold)
    } else if (tower) {
      for (let k = 0; k < 5; k++)
        pole(x, 9 + k * 3, z, 6 - k * 0.55, 3, 6 - k * 0.55, k % 2 ? "#d54734" : pale)
      pole(x, 22.65, z, 5, 0.4, 5, steel)
      pole(x, 23.85, z, 3.15, 2, 3.15, "#ffdc72")
      add("roof", x, 25.75, z, 5, 2.2, 5, "#ce5232")
    } else if (kind === "Journey" || school) {
      box(x, h + 1, z, 4, 5, 4, facade)
      add("gable", x, h + 5, z, 7, 4, 7, "#465369", 0, Math.PI / 4)
      pole(x, h + 1.51, z + 2.08, 2.65, 0.18, 2.65, pale, Math.PI / 2)
      box(x, h + 1.94, z + 2.2, 0.1, 0.88, 0.08, steel)
      box(x + 0.33, h + 1.51, z + 2.2, 0.74, 0.11, 0.08, steel)
    } else if (cottage || kind === "Journal" || kind === "Market") {
      for (const j of [-1, 1]) box(x, h + 1, z + j * 2.7, 2 * w + 1, 0.35, 6.25, "#a44731", j * 0.44)
      box(x + w * 0.62, h + 2, z - 2, 1.05, 3.5, 1, "#8b5647")
    } else {
      box(x, h + 0.1, z, w * 2 + 0.6, 0.43, 10.6, steel)
      box(x - 2, h + 0.9, z, 4, 1.8, 3, "#c3bbab")
      if (kind === "Now") {
        pole(x, h + 4, z, 0.15, 8, 0.15, steel)
        for (let j = 1; j < 5; j++) ball(x, h + 2 * j, z, 0.42, 0.42, 0.42, "#f34d30")
      }
    }
    if (!museum) {
      for (let k = 0; k < 12; k++)
        box(x - 3.85 + 0.7 * k, 3.44, z + 5.82, 0.71, 0.19, 1.85, k % 2 && floors === 1 ? pale : c, 0.19)
    }
    for (const side of [-1, 1]) {
      for (let j = 0; j < 3; j++)
        box(x + side * 5, 0.6 + j * 0.29, z + 9.25 + j * 0.21, 3.4, 0.13, 0.34, wood)
      for (const k of [-1, 1]) box(x + side * 5 + k * 1.3, 0.43, z + 9.37, 0.14, 0.75, 0.55, steel)
    }
  }
  for (const { x, z, seed, palm } of trees) {
    const h = 3.8 + random(seed) * 2.6
    pole(x, h * 0.5, z, 0.48, h, 0.48, "#825638")
    if (palm) {
      for (let j = 0; j < 10; j++) {
        const a = (j * Math.PI) / 5
        ball(
          x + 1.24 * Math.sin(a),
          h + 0.2 + (j % 2) * 0.49,
          z + 1.24 * Math.cos(a),
          0.93,
          0.29,
          3.7,
          j % 2 ? "#397442" : "#688d3b",
          0.24,
          a,
        )
      }
    } else
      for (let k = 0; k < 6; k++) {
        const a = k * 2.4
        ball(
          x + Math.sin(a),
          h - 0.9 + k * 0.49,
          z + Math.cos(a),
          3.15,
          3.5,
          3.2,
          ["#457a44", "#53853e", "#6b9840", "#80a844"][(k + seed) % 4],
        )
      }
  }
  for (let i = 0; i < 21; i++) {
    const x = i * 9 - 90,
      z = 78 + 2 * Math.sin(i * 2)
    pole(x, 1.31, z, 0.08, 2.6, 0.08, wood)
    add("roof", x, 2.6, z, 4, 1.2, 4, ["#e76849", "#fbb338", "#4ca0ad", pale][i % 4])
    for (const j of [-1, 1]) box(x + 1.12 * j, 0.33, z + 1, 1, 0.21, 2.65, pale, -0.12, 0.23)
  }
  for (let i = 0; i < 58; i++) {
    const x = i * 6 - 170,
      h = 9 + random(i) * 40
    box(x, h / 2, skyline[i * 3].z, 7, h, 10, "#7693a6")
    for (const side of [-1, 1]) {
      const building = skyline[i * 3 + (side === -1 ? 1 : 2)],
        u = building.x,
        v = building.z
      box(u, h * 0.4, v, 12, h * 0.8, 9, "#8c9fb0")
      for (let y = 2; y < h * 0.8; y += 3) box(u, y, v, 12.2, 1.5, 9.2, "#35536a")
    }
  }
  for (let i = 0; i < 18; i++) {
    ball(i * 31 - 270, -17, -200, 125, 95 + random(i) * 100, 110, "#64877a")
    ball(173, -14, i * 20 - 170, 100, 60 + random(i) * 65, 110, "#789380")
    ball(i * 17 - 160, 37 + random(i) * 18, -115, 34, 4 + random(i) * 8, 20, "#fffaf0")
  }
  // Seafront café, terrace and working marina use the existing scenery batches.
  box(48, 1.8, 112, 10, 3.6, 8, "#eed4ac")
  box(48, 3.7, 112, 11, 0.4, 9, "#87533e")
  box(48, 1.9, 116.05, 7.5, 2, 0.08, glass)
  for (let i = 0; i < 10; i++) box(43.5 + i, 3.1, 117, 1, 0.22, 2, i % 2 ? pale : "#478f78", 0.12)
  for (const x of [39, 57]) {
    pole(x, 0.9, 118, 1.8, 0.15, 1.8, wood)
    pole(x, 0.45, 118, 0.16, 0.9, 0.16, steel)
    pole(x, 1.06, 118, 0.22, 0.25, 0.22, pale)
    for (const z of [116.6, 119.4]) box(x, 0.45, z, 1, 0.2, 0.9, "#478f78")
  }
  for (let z = 148; z < 171; z++) box(112, 0.12, z, 5, 0.24, 0.9, wood)
  for (const x of [109, 115]) for (const z of [151, 159, 167]) {
    pole(x, 0.5, z, 0.28, 2, 0.28, wood)
    pole(x, 1.6, z, 0.5, 0.3, 0.5, pale)
  }
  for (let i = 0; i < 14; i++) {
    const x = -125 + i * 19
    pole(x, 0.2, 225, 0.8, 0.7, 0.8, i % 2 ? "#f56c42" : pale)
    ball(x, 0.9, 225, 0.65, 0.65, 0.65, "#ffd36f")
    box(x, 0.035, 142, 2.5, 0.04, 0.7, "#d7bb88")
  }
  const matrix = new Object3D(),
    color = new Color()
  const mat = new MeshStandardMaterial({ roughness: 0.86 })
  // Anchor grain and masonry joints to the town so they stay still as the camera moves.
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 townPos;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `
 townPos=(instanceMatrix*vec4(transformed,1.)).xyz;
 #include <project_vertex>`,
      )
    shader.fragmentShader =
      "varying vec3 townPos;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
 #include <color_fragment>
 vec2 ground=townPos.xz;
 float grain=fract(52.982*fract(dot(floor((ground+townPos.y)*48.),vec2(.06711,.005837))));
 float fade=1.-smoothstep(12.,55.,length(vViewPosition));
 diffuseColor.rgb*=1.+(grain-.5)*fade*(townPos.y<.2?.28:.1);
 if(townPos.y>.45 && diffuseColor.r>diffuseColor.g*2. && diffuseColor.r<.8){
 vec2 brick=vec2(townPos.x+townPos.z,townPos.y)*vec2(1.75,4.5);
 brick.x+=floor(brick.y)*.5;
 float joint=step(.958,fract(brick.y))+step(.978,fract(brick.x));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.47,.39,.32),.36*min(1.,joint)*fade);
 }
 `,
      )
  }
  for (const [type, items] of Object.entries(batches)) {
    const mesh = new InstancedMesh(shapes[type], mat, items.length)
    items.forEach(({ x, y, z, w, h, d, color: tint, rx, ry, rz }, i) => {
      matrix.position.set(x, y, z)
      matrix.scale.set(w, h, d)
      matrix.rotation.set(rx, ry, rz, "YXZ")
      matrix.updateMatrix()
      mesh.setMatrixAt(i, matrix.matrix)
      mesh.setColorAt(i, color.set(tint))
    })
    mesh.castShadow = mesh.receiveShadow = true
    root.add(mesh)
  }
  return () => {
    root.children.forEach((m) => m.dispose())
    root.clear()
    Object.values(shapes).forEach((g) => g.dispose())
    mat.dispose()
  }
}
function Sea() {
  const water = useRef()
  useFrame(({ clock }) => {
    water.current.uniforms.time.value = clock.elapsedTime
  })
  return (
    <mesh position={[0, -0.055, worldBounds.front + 210]} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[800, 420]} />
      <shaderMaterial
        ref={water}
        side={DoubleSide}
        uniforms={{ time: { value: 0 } }}
        vertexShader={`varying vec2 p;
 void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
        fragmentShader={`varying vec2 p;uniform float time;
 void main(){
 float depth=210.-p.y;
 float wave=sin(p.x*.54+p.y*2.+time)*.22+sin(p.x*.23-p.y*1.5-time*.7)*.34;
 vec3 c=mix(vec3(.045,.67,.69),vec3(.02,.26,.51),smoothstep(0.,55.,depth+wave*5.));
 float crest=sin(depth*2.3+wave*3.+time*1.6);
 c+=vec3(.66)*smoothstep(.86,1.,crest)*(1.-smoothstep(0.,12.,depth));
 c+=.22*smoothstep(.94,1.,sin(p.y*7.+wave*9.+time))*sin(p.x*4.+wave);
 gl_FragColor=vec4(mix(c,vec3(.79,.88,.92),smoothstep(48.,240.,depth)),1.);
 }`}
      />
    </mesh>
  )
}
export default function City({ car, parked, obstacles, paused }) {
  const town = useRef(),
    boats = useRef(),
    traffic = useRef(),
    people = useRef()
  useLayoutEffect(() => buildCity(town.current), [])
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    boats.current.children.forEach((b, i) => {
      b.position.x = 155 - ((t * (1.4 + i * 0.32) + i * 54) % 310)
      b.position.y = 0.24 + Math.sin(t + i) * 0.22
      b.rotation.z = Math.sin(t * 0.85 + i) * 0.07
    })
    const solids = []
    const clear = (shape) => !overlaps(car.current.x, car.current.z, parked ? 0.36 : 1.6, shape) &&
      (!parked || !overlaps(parked.x, parked.z, 1.6, shape))
    people.current.children.forEach((ped, i) => {
      const phase = t * 0.18 + i * 4
      const shape = { x: Math.floor(i / 3) * 32 - 80 + 9 * Math.sin(phase), z: ped.position.z, width: 0.35, depth: 0.35 }
      if (!paused && clear(shape)) ped.position.x = shape.x
      solids.push({ ...shape, x: ped.position.x })
      ped.rotation.y = Math.cos(phase) > 0 ? Math.PI / 2 : -Math.PI / 2
      ped.children[2].rotation.x = Math.sin(phase * 29) * 0.48
      ped.children[3].rotation.x = -ped.children[2].rotation.x
    })
    traffic.current.children.forEach((v, i) => {
      let next = v.position.x + Math.min(dt, 0.08) * (6 + (i % 4)) * (i % 2 ? 1 : -1)
      if (Math.abs(next) > 128) next = -Math.sign(next) * 128
      const shape = { x: next, z: v.position.z, width: 1.71, depth: 0.85 }
      if (!paused && clear(shape)) v.position.x = shape.x
      solids.push({ ...shape, x: v.position.x })
    })
    obstacles.current = solids
  })
  return (
    <>
      <mesh>
        <sphereGeometry args={[320, 32, 16]} />
        <shaderMaterial
          side={BackSide}
          depthWrite={false}
          vertexShader={`varying vec3 dir;
 void main(){dir=position; gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);}`}
          fragmentShader={`varying vec3 dir;
 void main(){vec3 d=normalize(dir);
 float sun=pow(max(0.,dot(d,normalize(vec3(-.65,.5,.74)))),28.);
 gl_FragColor=vec4(mix(vec3(.9,.94,.97),vec3(.19,.56,.88),smoothstep(-.08,.66,d.y))+sun*vec3(.61,.46,.28),1.);}`}
        />
      </mesh>
      <group ref={people}>
        {Array.from({ length: 18 }, (_, i) => (
          <group key={i} position={[0, 0.14, 11 + ((i % 3) - 1) * 64 - 16]}>
            <mesh position={[0, 1.03, 0]} castShadow>
              <capsuleGeometry args={[0.22, 0.42, 4, 7]} />
              <meshStandardMaterial color={["#b54135", "#219983", "#3e527d", "#e79b44"][i % 4]} />
            </mesh>
            <mesh position={[0, 1.63, 0]}>
              <sphereGeometry args={[0.21, 9, 6]} />
              <meshStandardMaterial color={i % 2 ? "#915637" : "#d9976a"} />
            </mesh>
            {[-1, 1].map((j) => (
              <group key={j} position={[j * 0.115, 0.78, 0]}>
                <mesh position={[0, -0.36, 0]}>
                  <capsuleGeometry args={[0.093, 0.58, 3, 6]} />
                  <meshStandardMaterial color="#344157" />
                </mesh>
              </group>
            ))}
          </group>
        ))}
      </group>
      <fog attach="fog" args={["#cee1e8", 36, 198]} />
      <group ref={town} />
      <Sea />
      <group ref={boats}>
        {Array.from({ length: 6 }, (_, i) => (
          <group key={i} position={[0, 0, worldBounds.front + 65 + (i % 3) * 24]}>
            <mesh>
              <boxGeometry args={[6, 0.82, 1.7]} />
              <meshStandardMaterial color="#e9d8c2" />
            </mesh>
            <mesh position={[0, 3, 0]}>
              <cylinderGeometry args={[0.07, 0.07, 6]} />
              <meshStandardMaterial color="#594940" />
            </mesh>
            <mesh position={[0.82, 3, 0]}>
              <coneGeometry args={[1.77, 5.2, 3]} />
              <meshStandardMaterial color={i % 2 ? "#ffeccc" : "#ff784f"} />
            </mesh>
          </group>
        ))}
      </group>
      <group ref={traffic}>
        {Array.from({ length: 12 }, (_, i) => (
          <group key={i} position={[0, 0, 32 * (Math.floor(i / 2) - 3) + (i % 2 ? 2 : -2)]}>
            <mesh castShadow position={[0, 0.57, 0]}>
              <boxGeometry args={[3.42, 0.82, 1.62]} />
              <meshStandardMaterial color={["#f2b139", "#2c6378", "#b94c36", "#f5efe1"][i % 4]} />
            </mesh>
            <mesh position={[0, 1.14, 0]}>
              <boxGeometry args={[1.97, 0.65, 1.46]} />
              <meshStandardMaterial color="#354354" />
            </mesh>
            {[-1, 1].map((j) => (
              <mesh key={j} position={[j * 1.08, 0.36, 0]} rotation-x={Math.PI / 2}>
                <cylinderGeometry args={[0.37, 0.37, 1.7, 12]} />
                <meshStandardMaterial color="#20202a" />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    </>
  )
}
