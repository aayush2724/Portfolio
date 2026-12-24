import { useRef, useState } from "react"
import { useFrame } from "@react-three/fiber"
import { Html } from "@react-three/drei"
import { usePrefersReducedMotion } from "../context/motion"
import { Shape, MathUtils } from "three"
import City from "./City"
import Watercraft from "./Watercraft"
import { drive, nearby, stars, destinations, blocked, services, sail, harbor } from "./drive"

const ink = "#392745",
  cream = "#fff2cd"
function Block({ p, size, color, angle = 0, type = "boxGeometry", tilt = 0 }) {
  const Geometry = type
  return (
    <mesh position={p} rotation={[tilt, angle, 0]} castShadow receiveShadow>
      <Geometry args={size} />
      <meshPhongMaterial color={color} shininess={0} flatShading />
    </mesh>
  )
}
function Disc(props) {
  return <Block {...props} type="cylinderGeometry" />
}
const host = { name: "Aayush", color: "#273064", accent: "#ffb535", skin: "#c77b4f" }
function Figure({ person = host, wave = false, moving, seated = false }) {
  const arm = useRef(),
    legs = useRef()
  const { color, accent, skin, hair, hairColor = ink } = person
  const name = person.character || person.name
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    arm.current.rotation.z = wave ? 2.45 + Math.sin(t * 8) * 0.42 : 0.14
    arm.current.rotation.x = seated ? -0.8 : 0
    legs.current.children.forEach(
      (leg, i) =>
        (leg.rotation.x =
          seated ? -1.3 : moving && Math.abs(moving.current.speed) > 0.1 ? Math.sin(t * 11 + i * Math.PI) * 0.56 : 0),
    )
  })
  return (
    <group>
      <group ref={legs}>
        {[-1, 1].map((j) => (
          <group key={j} position={[j * 0.16, 0.56, 0]}>
            <Block p={[0, -0.23, 0]} size={[0.24, 0.48, 0.27]} color={name === "Rio" ? color : ink} />
            <Block p={[0, -0.49, 0.045]} size={[0.28, 0.16, 0.39]} color={cream} />
          </group>
        ))}
      </group>
      <Block p={[0, 0.84, 0]} size={[0.64, 0.67, 0.44]} color={color} />
      <Block p={[0, 0.92, 0.23]} size={[name === "Nova" ? 0.08 : 0.48, 0.1, 0.035]} color={accent} />
      <Block p={[0, 1.51, 0]} size={[0.82, 0.75, 0.72]} color={skin} />
      <Block p={[0, 1.87, -0.03]} size={[0.9, 0.25, 0.8]} color={hairColor} />
      <Block p={[0, 1.62, -0.32]} size={[0.88, 0.52, 0.22]} color={hairColor} />
      {hair === "ponytail" && <>
        <Block p={[0, 1.68, -0.55]} size={[0.4, 0.35, 0.4]} color={accent} />
        <Block p={[0, 1.3, -0.65]} size={[0.42, 0.85, 0.36]} color={hairColor} tilt={-0.2} />
      </>}
      {hair === "braids" && [-1, 1].map((side) => <group key={side}>
        {[0, 1, 2, 3].map((i) => <Disc key={i} p={[side * 0.44, 1.6 - i * 0.2, -0.13]} size={[0.14, 0.13, 0.24, 6]} color={hairColor} />)}
        <Block p={[side * 0.44, 0.86, -0.13]} size={[0.25, 0.1, 0.24]} color={accent} />
      </group>)}
      {hair === "bob" && [-1, 1].map((side) => <Block key={side} p={[side * 0.43, 1.47, -0.07]} size={[0.2, 0.65, 0.6]} color={hairColor} />)}
      {[-1, 1].map((j) => (
        <group key={j}>
          <Block p={[0.17 * j, 1.55, 0.37]} size={[0.08, 0.12, 0.04]} color={ink} />
          <Block p={[0.425 * j, 1.44, 0]} size={[0.1, 0.17, 0.15]} color={skin} />
          <group ref={j === 1 ? arm : null} position={[j * 0.41, 1.08, 0]} rotation-z={j * 0.14}>
            <Block p={[0, -0.17, 0]} size={[0.21, 0.43, 0.28]} color={color} />
            <Block p={[0, -0.45, 0]} size={[0.2, 0.2, 0.22]} color={skin} />
          </group>
        </group>
      ))}
      <Block p={[0, 1.33, 0.37]} size={[0.19, 0.045, 0.04]} color={cream} />
      {name === "Aayush" && (
        <>
          <Block p={[-0.18, 1.98, 0]} angle={0.2} size={[0.63, 0.2, 0.68]} color={ink} />
          <Block p={[0, 1.65, 0.4]} size={[0.8, 0.04, 0.04]} color={ink} />
        </>
      )}
      {name === "Kai" && (
        <>
          <Block p={[0, 1.55, 0.4]} size={[0.77, 0.18, 0.08]} color={ink} />
          <Disc p={[0, 2, 0]} size={[0.4, 0.56, 0.3, 12]} color={accent} />
        </>
      )}
      {name === "Sky" && (
        <>
          <Block p={[0, 1.99, 0]} size={[0.95, 0.22, 0.85]} color={color} />
          <Block p={[0, 1.85, 0.43]} size={[0.94, 0.08, 0.26]} color={ink} />
          <Block p={[0, 1.16, 0.16]} size={[0.78, 0.16, 0.4]} color={accent} />
        </>
      )}
      {name === "Rio" && (
        <>
          <Block p={[0, 1.98, 0]} size={[0.91, 0.22, 0.84]} color={color} />
          <Block p={[0, 1.9, 0.49]} size={[0.87, 0.08, 0.38]} color={accent} />
        </>
      )}
      {name === "Nova" && (
        <>
          <Disc p={[0, 2, 0]} size={[0.43, 0.68, 0.4, 10]} color={color} />
          <Disc p={[0, 1.9, 0]} size={[0.72, 0.72, 0.06, 12]} color={accent} />
        </>
      )}
      {name === "Zee" && (
        <>
          {[-1, 1].map((j) => (
            <Block key={j} p={[j * 0.48, 1.52, 0]} size={[0.19, 0.41, 0.39]} color={accent} />
          ))}
          <Block p={[0, 2, 0]} size={[1, 0.11, 0.22]} color={color} />
          <Block p={[0, 1.35, -0.39]} size={[0.94, 0.95, 0.35]} color={color} />
        </>
      )}
    </group>
  )
}
function Welcome({ stop, driver, open, paused }) {
  const person = useRef(),
    elapsed = useRef(0)
  useFrame((_, dt) => {
    elapsed.current += dt
    person.current.position.z = 1.9 * (1 - Math.exp(-4 * elapsed.current))
  })
  return (
    <group
      position={[stop.x, stop.place === "Pond" ? 0.38 : 0.16, stop.z + (stop.place === "Pond" ? 6.4 : 5.38)]}
    >
      <group ref={person}>
        <Figure wave />
        {!paused && (
          <Html center position={[0, 2.57, 0]} zIndexRange={[4, 4]}>
            <button className="speech" onClick={() => open(stop)}>
              Hey {driver.name}! {stop.line}
            </button>
          </Html>
        )}
      </group>
    </group>
  )
}
function StreetSigns({ car, open }) {
  const [block, setBlock] = useState("")
  useFrame(() => {
    const { x, z } = car.current
    const next = Math.round(x / 8) + "," + Math.round(z / 8)
    if (block !== next) setBlock(next)
  })
  if (!block) return null
  const [x, z] = block.split(",").map((v) => Number(v) * 8)
  return [...destinations, ...services]
    .filter((s) => z >= s.z + 5 && Math.hypot(x - s.x, z - s.z - 5) < 28)
    .map((s) => (
      <Html
        key={s.name}
        center
        position={[s.x, s.place === "Pond" ? 1.8 : 4.6, s.z + 5.65]}
        zIndexRange={[2, 1]}
      >
        <button className="pin" onClick={() => open(s)}>
          {s.name}
        </button>
      </Html>
    ))
}
const star = new Shape()
for (let i = 0; i < 10; i++) {
  const a = (i * Math.PI) / 5,
    r = i % 2 ? 0.28 : 0.56
  star[i ? "lineTo" : "moveTo"](r * Math.sin(a), r * Math.cos(a))
}
star.closePath()
function Car({ driver, seated }) {
  const { color, accent } = driver
  const name = driver.character || driver.name
  return (
    <>
      <Block p={[0, 0.35, 0]} size={[1.51, 0.19, 2.55]} color="#252d38" />
      <Block p={[0, 0.57, 1.24]} size={[0.45, 0.18, 0.035]} color={cream} />
      <Block p={[0, 0.9, 0.47]} size={[0.86, 0.64, 0.18]} color={ink} />
      <Block p={[0, 0.5, -1.23]} size={[0.5, 0.21, 0.055]} color="#141823" />
      {[-1, 1].map((j) => (
        <Block key={j} p={[j * 0.77, 1, -0.48]} size={[0.24, 0.14, 0.21]} color={color} />
      ))}
      <Block p={[0, 0.55, 0]} size={[1.48, 0.64, 2.42]} color={color} />
      <Block p={[0, 0.9, -0.88]} size={[0.42, 0.08, 0.68]} color={accent} />
      <Block p={[0, 1, -0.55]} tilt={-0.26} size={[1.36, 0.4, 0.09]} color="#346689" />
      {seated && (
        <group position={[0, 0.54, 0.08]} rotation-y={Math.PI} scale={0.68}>
          <Figure person={driver} />
        </group>
      )}
      {name === "Kai" ? (
        <>
          <Block p={[0, 1.08, 0.89]} size={[1.4, 0.41, 0.35]} color={accent} />
          <Block p={[0, 1.36, 0.89]} size={[0.72, 0.16, 0.25]} color="#5bb8ff" />
        </>
      ) : name === "Sky" ? (
        <>
          <Block p={[0, 1.03, 0.84]} size={[1.36, 0.24, 0.53]} color={ink} />
          <Block p={[0, 0.38, -1.23]} size={[1.67, 0.11, 0.22]} color={accent} />
        </>
      ) : name === "Rio" ? (
        <Block p={[0, 1, 1.03]} size={[1.78, 0.14, 0.34]} color={ink} />
      ) : name === "Nova" ? (
        <>
          <Block p={[0, 0.97, 0.86]} size={[1.43, 0.38, 0.74]} color={accent} />
          <Block p={[0, 0.66, 1.32]} size={[0.83, 0.84, 0.24]} color={ink} />
        </>
      ) : (
        <>
          {[-1, 1].map((j) => (
            <Block key={j} p={[j * 0.66, 1, 0.85]} tilt={0.44} size={[0.13, 0.52, 0.85]} color={accent} />
          ))}
        </>
      )}
      {[-1, 1].map((j) => (
        <group key={j}>
          <Block p={[j * 0.46, 0.6, -1.22]} size={[0.34, 0.24, 0.1]} color={cream} />
          <Block p={[j * 0.46, 0.6, 1.22]} size={[0.34, 0.24, 0.1]} color="#ff2820" />
          {[-1, 1].map((k) => (
            <group key={k} position={[0.71 * j, 0.39, k * 0.78]} rotation-z={Math.PI / 2}>
              <Disc size={[0.38, 0.38, 0.32, 12]} color="#241e39" />
              <Disc size={[0.19, 0.19, 0.35, 12]} color={cream} />
            </group>
          ))}
        </group>
      ))}
    </>
  )
}
export default function DriveWorld({
  playing,
  vessel,
  shoreCar,
  board,
  garage,
  driver,
  parked,
  paused,
  car,
  keys,
  found,
  collect,
  open,
  near,
  setNear,
  pointer,
  turntable,
}) {
  const display = useRef()
  const obstacles = useRef([])
  const reduced = usePrefersReducedMotion()
  const heading = useRef(0)
  const sun = useRef()
  const vehicle = useRef(),
    avatar = useRef(),
    coins = useRef()
  useFrame(({ camera, size, clock }, dt) => {
    const c = car.current,
      t = clock.elapsedTime
    if (garage) {
      display.current.rotation.y = reduced
        ? turntable.current
        : MathUtils.damp(display.current.rotation.y, turntable.current, 10, dt)
      sun.current.position.set(-6, 12, 8)
      sun.current.target.position.set(0, 0, 0)
      sun.current.target.updateMatrixWorld()
      camera.zoom = Math.min(1.77, (1.37 * size.width) / size.height)
      camera.updateProjectionMatrix()
      camera.position.set(3, 3.4, 8)
      camera.lookAt(0, 1.1, 0)
      return
    }
    if (playing && !paused) {
      const solids = [...obstacles.current]
      if (parked) solids.push({ ...parked, width: 1, depth: 1.4 })
      if (near) solids.push({ x: near.x, z: near.z + 7.3, width: 0.5, depth: 0.5 })
      if (vessel) sail(c, keys.current, Math.min(dt, 0.08), vessel)
      else drive(c, keys.current, Math.min(dt, 0.08), !!parked, solids)
      const closest = vessel ? undefined : nearby(c)
      if (near !== closest) setNear(closest)
      stars.forEach(([x, z], i) => {
        if (!found.includes(i) && Math.hypot(x - c.x, z - c.z) < 1.35) collect(i)
      })
    }
    if (pointer.current)
      pointer.current.setAttribute(
        "transform",
        `translate(${c.x} ${c.z}) rotate(${(-c.angle * 180) / Math.PI})`,
      )
    const ride = parked || c
    vehicle.current.position.set(ride.x, 0.08, ride.z)
    if (avatar.current) {
      avatar.current.position.set(c.x, 0.08, c.z)
      avatar.current.rotation.y = c.angle + Math.PI
    }
    vehicle.current.rotation.y = ride.angle
    coins.current.children.forEach((o, i) => {
      o.rotation.y = t * 2 + i
      o.position.y = 1.15 + Math.sin(t * 3 + i) * 0.15
    })
    if (camera.zoom !== 1) {
      camera.zoom = 1
      camera.updateProjectionMatrix()
    }
    if (!playing) {
      camera.position.set(38 + (reduced ? 0 : Math.sin(t * 0.09) * 6), 13, 88)
      camera.lookAt(70, 9, 44)
    } else if (near && near !== harbor) {
      camera.position.set(near.x + 3.4, 4.1, near.z + 18.3)
      camera.lookAt(near.x + 0.55, 1.8, near.z + 7)
      heading.current = c.angle
    } else {
      const diff = c.angle - heading.current
      heading.current += Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-9 * dt))
      const dx = Math.sin(heading.current),
        dz = Math.cos(heading.current)
      let dist = parked ? 5 : 8
      for (let step = 0.4; step < dist; step += 0.4) {
        if (blocked(c.x + dx * step, c.z + dz * step, parked ? 0.4 : 1.45)) {
          dist = step - 0.32
          break
        }
      }
      camera.position.set(c.x + dx * dist, parked ? 3.3 : 4.1, c.z + dz * dist)
      camera.lookAt(c.x - 3 * dx, 1.1, c.z - 3 * dz)
    }
    const sx = playing ? c.x : 67,
      sz = playing ? c.z : 58
    sun.current.position.set(sx - 34, 55, sz + 25)
    sun.current.target.position.set(sx, 0, sz)
    sun.current.target.updateMatrixWorld()
  })
  return (
    <>
      <hemisphereLight intensity={1.82} args={["#e1f2ff", "#e8c29a"]} />
      <directionalLight
        ref={sun}
        color="#fff0d6"
        position={[-9, 16, 7]}
        intensity={2.15}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-40}
        shadow-camera-right={40}
        shadow-camera-top={40}
        shadow-camera-bottom={-40}
        shadow-normalBias={0.045}
        shadow-bias={-0.00025}
        shadow-camera-far={150}
      />
      {garage ? (
        <group ref={display}>
          <Disc p={[0, -0.24, 0]} size={[2.84, 2.69, 0.42, 48]} color={driver.color} />
          <Disc p={[0, -0.03, 0]} size={[2.8, 2.8, 0.09, 48]} color={cream} />
          <group position={[-1.24, 0, 0.6]} rotation-y={0.56} scale={1.24}>
            <Figure person={driver} wave />
          </group>
          <group position={[0.85, 0, -0.3]} rotation-y={-2.12} scale={1.13}>
            <Car driver={driver} />
          </group>
        </group>
      ) : (
        <>
          <City car={car} parked={parked} obstacles={obstacles} paused={paused || !playing} />
          {["boat", "jet ski"].filter((kind) => kind !== vessel).map((kind) => (
            <group key={kind} position={[kind === "boat" ? 108 : 116, 0.08, 154]} rotation-y={Math.PI}>
              <Watercraft kind={kind} color={driver.color} />
              {playing && !paused && !vessel && !parked && <Html center position={[0, 2.5, 0]} zIndexRange={[3, 2]}>
                <button className="pin" onClick={() => board(kind)}>Board {kind} →</button>
              </Html>}
            </group>
          ))}
          {shoreCar && <group position={[shoreCar.x, 0.08, shoreCar.z]} rotation-y={shoreCar.angle}><Car driver={driver} /></group>}
          {parked && (
            <group ref={avatar}>
              <Figure person={driver} moving={car} />
            </group>
          )}
          <group ref={vehicle}>
            {vessel ? <Watercraft kind={vessel} color={driver.color} moving={car}>
              <group position={[0, vessel === "boat" ? 0.7 : 0.53, vessel === "boat" ? 0.4 : 0.2]} rotation-y={Math.PI} scale={0.65}><Figure person={driver} seated /></group>
            </Watercraft> : <Car driver={driver} seated={!parked} />}
          </group>
          <group ref={coins}>
            {stars.map(([x, z], i) => (
              <mesh key={i} visible={!found.includes(i)} position={[x, 1, z]}>
                <extrudeGeometry
                  args={[star, { depth: 0.12, bevelThickness: 0.05, bevelSize: 0.045, bevelSegments: 2 }]}
                />
                <meshStandardMaterial color="#ffca05" emissive="#ff8700" emissiveIntensity={0.48} />
              </mesh>
            ))}
          </group>
          {playing && near && !(parked && near === harbor) && <Welcome key={near.name} {...{ driver, open, paused }} stop={near} />}
          {playing && !near && !paused && <StreetSigns car={car} open={open} />}
        </>
      )}
    </>
  )
}
