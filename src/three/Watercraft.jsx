import { useRef } from "react"
import { useFrame } from "@react-three/fiber"
import { usePrefersReducedMotion } from "../context/motion"
import { CatmullRomCurve3, Shape, Vector3 } from "three"

// Bow points toward -Z, matching the car and sea movement controls.
function outline(width, length) {
  const shape = new Shape()
  shape.moveTo(0, length / 2)
  shape.bezierCurveTo(-width * 0.3, length * 0.44, -width / 2, length * 0.1, -width / 2, -length * 0.3)
  shape.quadraticCurveTo(-width / 2, -length / 2, -width * 0.32, -length / 2)
  shape.lineTo(width * 0.32, -length / 2)
  shape.quadraticCurveTo(width / 2, -length / 2, width / 2, -length * 0.3)
  shape.bezierCurveTo(width / 2, length * 0.1, width * 0.3, length * 0.44, 0, length / 2)
  return shape
}
const boatHull = outline(2.5, 5.4)
const skiHull = outline(1.18, 3.1)
const rails = [-1, 1].map((side) => new CatmullRomCurve3([
  new Vector3(side * 1.06, 1.09, -0.35),
  new Vector3(side * 0.94, 1.15, -1.3),
  new Vector3(side * 0.58, 1.2, -2.1),
  new Vector3(0, 1.18, -2.5),
]))
function Box({ position, size, color, rotation }) {
  return <mesh position={position} rotation={rotation} castShadow receiveShadow>
    <boxGeometry args={size} />
    <meshStandardMaterial color={color} roughness={0.5} />
  </mesh>
}
function Hull({ shape, y, depth, color, scale = 1 }) {
  return <mesh position={[0, y, 0]} rotation-x={-Math.PI / 2} scale={[scale, scale, 1]} castShadow receiveShadow>
    <extrudeGeometry args={[shape, { depth, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: 0.1, bevelThickness: 0.12, curveSegments: 20 }]} />
    <meshStandardMaterial color={color} metalness={0.15} roughness={0.3} />
  </mesh>
}
export default function Watercraft({ kind, color, moving, children }) {
  const body = useRef(), wake = useRef()
  const reduced = usePrefersReducedMotion()
  const boat = kind === "boat"
  useFrame(({ clock }) => {
    const speed = Math.abs(moving?.current.speed || 0)
    const time = clock.elapsedTime
    body.current.position.y = reduced ? 0 : Math.sin(time * 1.8) * 0.045
    body.current.rotation.z = reduced ? 0 : Math.sin(time * 1.3) * 0.018
    body.current.rotation.x = reduced ? 0 : Math.min(speed / 250, 0.055)
    wake.current.visible = speed > 0.5
    wake.current.scale.set(boat ? 1.8 : 1, 1, Math.min(speed / 5, 4))
  })
  return <group>
    <group ref={body}>
      <Hull shape={boat ? boatHull : skiHull} y={0.02} depth={boat ? 0.37 : 0.13} color={boat ? "#173e5a" : "#152e3b"} />
      <Hull shape={boat ? boatHull : skiHull} y={boat ? 0.4 : 0.18} depth={boat ? 0.13 : 0.16} color={boat ? "#faf4e7" : color} scale={0.96} />
      {boat ? <>
        <Hull shape={boatHull} y={0.65} depth={0.025} color="#c8aa7b" scale={0.8} />
        <Box position={[0, 0.79, -1.65]} size={[1.15, 0.14, 0.9]} color="#fff9ec" />
        <Box position={[0, 0.73, 1.62]} size={[1.7, 0.13, 0.58]} color="#fff9ec" />
        <Box position={[0, 0.98, 1.9]} size={[1.8, 0.4, 0.15]} color="#eee3ce" />
        {[-1, 1].map((side) => <group key={side}>
          <Box position={[side * 1.02, 0.75, 0.55]} size={[0.15, 0.3, 2.3]} color="#faf4e7" />
          <Box position={[side * 0.52, 0.88, 0.45]} size={[0.6, 0.18, 0.66]} color="#f5e7c9" />
          <Box position={[side * 0.52, 1.09, 0.75]} size={[0.63, 0.54, 0.16]} color="#efe0c3" />
          <mesh><tubeGeometry args={[rails[side === -1 ? 0 : 1], 24, 0.025, 6, false]} /><meshStandardMaterial color="#dce4e7" metalness={0.8} roughness={0.2} /></mesh>
          {[-1.3, -0.35].map((z) => <Box key={z} position={[side * (z === -1.3 ? 0.94 : 1.06), 0.92, z]} size={[0.035, 0.4, 0.035]} color="#dce4e7" />)}
          <Box position={[side * 0.87, 0.86, 1.8]} size={[0.28, 0.06, 0.08]} color="#b9c8cf" />
        </group>)}
        <Box position={[0, 0.93, -0.55]} size={[1.9, 0.46, 0.38]} color="#faf4e7" />
        <mesh position={[0, 1.3, -0.75]} rotation-x={-0.3}>
          <boxGeometry args={[1.85, 0.58, 0.045]} />
          <meshStandardMaterial color="#73b7c6" transparent opacity={0.55} metalness={0.3} roughness={0.1} />
        </mesh>
        <mesh position={[0, 1.18, -0.29]} rotation-x={0.8}>
          <torusGeometry args={[0.17, 0.025, 8, 20]} />
          <meshStandardMaterial color="#263d47" />
        </mesh>
        <Box position={[0, 0.64, 2.77]} size={[0.56, 0.65, 0.58]} color="#303a40" />
        <Box position={[0, 0.08, 2.86]} size={[0.16, 0.74, 0.22]} color="#33444c" />
        <mesh position={[0, -0.16, 3]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.2, 0.2, 0.07, 3]} /><meshStandardMaterial color="#9caeb6" metalness={0.7} roughness={0.3} /></mesh>
      </> : <>
        <mesh position={[0, 0.47, -0.64]} scale={[0.5, 0.28, 0.8]} castShadow>
          <sphereGeometry args={[1, 20, 12]} /><meshStandardMaterial color={color} roughness={0.25} metalness={0.15} />
        </mesh>
        <mesh position={[0, 0.55, 0.36]} rotation-x={Math.PI / 2} castShadow>
          <capsuleGeometry args={[0.21, 0.95, 6, 12]} /><meshStandardMaterial color="#25333d" roughness={0.8} />
        </mesh>
        <Box position={[0, 0.78, -0.4]} size={[0.18, 0.4, 0.16]} color="#25333d" rotation={[-0.35, 0, 0]} />
        <mesh position={[0, 0.99, -0.35]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.035, 0.035, 0.83, 10]} /><meshStandardMaterial color="#273640" /></mesh>
        {[-1, 1].map((side) => <group key={side}>
          <Box position={[side * 0.42, 0.97, -0.35]} size={[0.19, 0.085, 0.1]} color="#121f29" />
          <Box position={[side * 0.4, 0.4, 0.52]} size={[0.18, 0.045, 1.05]} color="#26333b" />
        </group>)}
        <Box position={[0, 0.72, -0.62]} size={[0.22, 0.04, 0.19]} color="#70d9dc" rotation={[-0.4, 0, 0]} />
        <Box position={[0, 0.22, 1.48]} size={[0.28, 0.17, 0.15]} color="#26333b" />
      </>}
      {children}
    </group>
    <group ref={wake} visible={false} position={[0, -0.035, boat ? 2.5 : 1.4]}>
      {[-1, 1].map((side) => <mesh key={side} position={[side * 0.55, 0, 1.4]} rotation={[-Math.PI / 2, 0, side * 0.24]}>
        <planeGeometry args={[0.15, 3.5]} /><meshBasicMaterial color="#d6f5f1" transparent opacity={0.45} depthWrite={false} />
      </mesh>)}
    </group>
  </group>
}
