import { Canvas } from "@react-three/fiber"
import { tokenColor } from "./tokens"

const COLORS = {
  music: "#4eb8a4",
  mail: "#60a7c9",
  freight: "#d58c5a",
  archive: "#b994ca",
  workstation: "#70aaa5",
  jobs: "#a7aaee",
  network: "#6ca1d9",
}

const PROPS = {
  music: ["record", "screen", "signal"],
  mail: ["letter", "letter", "letter"],
  freight: ["cargo", "cargo", "screen"],
  archive: ["folder", "screen", "folder"],
  workstation: ["screen", "folder", "phone"],
  jobs: ["cargo", "tower", "screen"],
  network: ["screen", "tower", "signal"],
}

function Box({ size, at = [0, 0, 0], color, rotation }) {
  return (
    <mesh position={at} rotation={rotation}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.72} />
    </mesh>
  )
}

function Prop({ kind, color }) {
  const dark = "#23272f"
  const paper = "#f0e9c6"

  if (kind === "cargo") return (
    <>
      <Box size={[0.95, 0.63, 0.64]} at={[0, 0.32, 0]} color={color} />
      {[-0.36, -0.18, 0, 0.18, 0.36].map((x) => (
        <Box key={x} size={[0.045, 0.64, 0.67]} at={[x, 0.32, 0]} color={dark} />
      ))}
    </>
  )

  if (kind === "letter") return (
    <>
      <Box size={[0.94, 0.64, 0.09]} at={[0, 0.43, 0]} color={paper} />
      <Box size={[0.56, 0.04, 0.03]} at={[-0.23, 0.52, 0.06]} rotation={[0, 0, -0.45]} color={color} />
      <Box size={[0.56, 0.04, 0.03]} at={[0.23, 0.52, 0.06]} rotation={[0, 0, 0.45]} color={color} />
    </>
  )

  if (kind === "folder") return (
    <>
      <Box size={[0.92, 0.57, 0.19]} at={[0, 0.31, 0]} color={color} />
      <Box size={[0.34, 0.15, 0.19]} at={[-0.26, 0.65, 0]} color={color} />
      <Box size={[0.68, 0.39, 0.035]} at={[0, 0.36, 0.11]} color={paper} />
      <Box size={[0.94, 0.33, 0.14]} at={[0, 0.2, 0.17]} color={color} />
    </>
  )

  if (kind === "record") return (
    <>
      <Box size={[0.91, 0.2, 0.83]} at={[0, 0.12, 0]} color={color} />
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.34, 0.34, 0.055, 40]} />
        <meshStandardMaterial color={dark} />
      </mesh>
      <mesh position={[0, 0.285, 0]}>
        <cylinderGeometry args={[0.11, 0.11, 0.025, 24]} />
        <meshStandardMaterial color={paper} />
      </mesh>
    </>
  )

  if (kind === "signal") return (
    <>
      <Box size={[0.92, 0.12, 0.44]} at={[0, 0.07, 0]} color={dark} />
      {[0.25, 0.47, 0.69].map((height, index) => (
        <Box key={height} size={[0.15, height, 0.26]} at={[(index - 1) * 0.24, height / 2 + 0.12, 0]} color={color} />
      ))}
    </>
  )

  if (kind === "tower") return (
    <>
      <Box size={[0.64, 0.8, 0.58]} at={[0, 0.41, 0]} color={dark} />
      {[0.25, 0.45, 0.65].map((y) => (
        <Box key={y} size={[0.43, 0.065, 0.035]} at={[0, y, 0.3]} color={color} />
      ))}
    </>
  )

  const phone = kind === "phone"
  return (
    <>
      <Box size={[phone ? 0.43 : 0.93, 0.61, 0.13]} at={[0, 0.48, 0]} color={dark} />
      <Box size={[phone ? 0.34 : 0.81, 0.48, 0.018]} at={[0, 0.49, 0.074]} color={color} />
      <Box size={[phone ? 0.21 : 0.51, 0.035, 0.022]} at={[-0.02, 0.54, 0.085]} color={dark} />
      <Box size={[phone ? 0.18 : 0.37, 0.035, 0.022]} at={[-0.07, 0.42, 0.085]} color={dark} />
      <Box size={[0.2, 0.17, 0.15]} at={[0, 0.1, 0]} color={dark} />
      <Box size={[phone ? 0.42 : 0.63, 0.06, 0.43]} at={[0, 0.035, 0]} color={dark} />
    </>
  )
}

export default function BlogScenarioModel({ model, selected, angle, fallback }) {
  const accent = tokenColor("--accent-rgb", "#ffb43a")
  return (
    <Canvas
      fallback={fallback}
      frameloop="demand"
      orthographic
      camera={{ position: [4, 4.8, 8], zoom: 47 }}
      dpr={[1, 1.5]}
    >
      <ambientLight intensity={1.1} />
      <directionalLight position={[3, 5, 4]} intensity={2.1} color="#fff5d8" />
      <directionalLight position={[-3, 0, -4]} intensity={1.2} color="#5fd0ff" />
      <group rotation={[0, angle, 0]}>
        <Box size={[4.85, 0.14, 1.58]} at={[0, -0.29, 0]} color="#262a33" />
        <Box size={[4.55, 0.02, 0.045]} at={[0, -0.21, 0.62]} color="#d9a441" />
        {PROPS[model].map((kind, index) => {
          const active = index === selected
          const x = (index - 1) * 1.49
          return (
            <group key={index} position={[x, active ? 0.13 : -0.08, 0]}>
              <Box size={[1.28, 0.24, 1.28]} at={[0, -0.12, 0]} color={active ? accent : "#454b57"} />
              <Box size={[1.15, 0.035, 1.15]} at={[0, 0.012, 0]} color={active ? "#5a4a2c" : "#2d313b"} />
              <Prop kind={kind} color={active ? accent : COLORS[model]} />
            </group>
          )
        })}
      </group>
    </Canvas>
  )
}
