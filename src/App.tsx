import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, ContactShadows } from "@react-three/drei";
import { Activity, Bot, BookOpen, Box, BrainCircuit, GraduationCap, Undo2, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, CircleHelp, Cpu, Gauge, Monitor, Moon, Pause, Play, RotateCcw, Sparkles, Sun, Trophy, UserRound, Volume2, VolumeX, X } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { LEVELS } from "./game/levels";
import { SokobanEnvironment } from "./game/environment";
import { QLearningAgent } from "./rl/qLearning";
import { EpisodeLoopGuard } from "./rl/loopGuard";
import { SarsaAgent } from "./rl/sarsa";
import { DqnAgent } from "./rl/dqn/agent";
import { encodeDqnState } from "./rl/dqn/stateEncoder";
import type { AgentDecision } from "./rl/qLearning";
import { evaluateAgent, evaluateDqnAgent, type AgentEvaluation } from "./rl/evaluation";
import type { Action, Position } from "./game/types";
import { BufferGeometry, Color, Float32BufferAttribute, PerspectiveCamera, Vector3, type DirectionalLight, type Group } from "three";

declare const __APP_VERSION__: string;

type ThemePreference = "light" | "dark" | "system";
type GhostMood = "idle" | "move" | "error" | "success";
type SoundCue = "move" | "error" | "success";

function playSoundCue(contextRef: { current: AudioContext | null }, cue: SoundCue) {
  if (typeof window === "undefined" || !window.AudioContext) return;
  let context = contextRef.current;
  if (!context) {
    context = new window.AudioContext();
    contextRef.current = context;
  }
  if (context.state === "suspended") void context.resume();
  const notes: [number, number, number, OscillatorType][] = cue === "move"
    ? [[520, 0, 0.075, "sine"]]
    : cue === "error"
      ? [[250, 0, 0.11, "triangle"], [185, 0.09, 0.12, "triangle"]]
      : [[660, 0, 0.12, "sine"], [880, 0.11, 0.18, "sine"]];
  const startAt = context.currentTime;
  for (const [frequency, offset, duration, wave] of notes) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const start = startAt + offset;
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.045, start + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }
}

function Block({ position, color, height = 0.55, emissive = "#000000" }: { position: [number, number, number]; color: string; height?: number; emissive?: string }) {
  return <mesh position={position} castShadow receiveShadow>
    <boxGeometry args={[0.86, height, 0.86]} />
    <meshStandardMaterial color={color} roughness={0.72} emissive={emissive} />
  </mesh>;
}

function Scene({ level, player, crates, theme, mood }: { level: typeof LEVELS[number]; player: Position; crates: Position[]; theme: "light" | "dark"; mood: GhostMood }) {
  const dark = theme === "dark";
  // Build a genuinely volumetric, rounded ghost shell rather than extruding a flat 2D silhouette.
  // The radius follows an egg/dome profile; six soft vertical waves shape the lower hem.
  const ghostGeometry = useMemo(() => {
    const geometry = new BufferGeometry();
    const radialSegments = 96;
    const heightSegments = 56;
    const vertices: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];
    const topColor = new Color("#f7efff");
    const middleColor = new Color("#d9d8ff");
    const hemColor = new Color("#9b9eff");
    const vertexColor = new Color();
    const topY = 0.47;
    const bodyRadius = 0.44;
    const hemAngle = 2.48;
    // Start at a single sealed apex and sweep down to a softly scalloped hem.
    // A bottom fan closes the underside, so the ghost is a watertight shell
    // rather than an open tube with a pinhole at the crown.
    for (let iy = 0; iy <= heightSegments; iy += 1) {
      const t = iy / heightSegments;
      const theta = t * hemAngle;
      const radius = bodyRadius * Math.sin(theta);
      const baseY = topY - bodyRadius * (1 - Math.cos(theta));
      const hemFade = Math.pow(t, 9);
      for (let ix = 0; ix <= radialSegments; ix += 1) {
        const angle = (ix / radialSegments) * Math.PI * 2;
        const scallop = Math.cos(angle * 6) * 0.045 * hemFade;
        const subtleBulge = 1 + 0.025 * Math.sin(Math.PI * t);
        vertices.push(
          Math.cos(angle) * radius * subtleBulge,
          baseY + scallop,
          Math.sin(angle) * radius * subtleBulge
        );
        // A soft vertical lavender-to-periwinkle gradient gives the shell
        // the pearly, internally lit finish of the selected polished ghost.
        const gradient = Math.min(1, Math.max(0, t));
        if (gradient < 0.58) {
          vertexColor.copy(topColor).lerp(middleColor, gradient / 0.58);
        } else {
          vertexColor.copy(middleColor).lerp(hemColor, (gradient - 0.58) / 0.42);
        }
        colors.push(vertexColor.r, vertexColor.g, vertexColor.b);
      }
    }
    for (let iy = 0; iy < heightSegments; iy += 1) {
      for (let ix = 0; ix < radialSegments; ix += 1) {
        const a = iy * (radialSegments + 1) + ix;
        const b = (iy + 1) * (radialSegments + 1) + ix;
        const c = a + 1;
        const d = b + 1;
        // Outward-facing winding keeps the smooth shell lit correctly.
        indices.push(a, c, b, c, d, b);
      }
    }
    const bottomCenter = vertices.length / 3;
    vertices.push(0, topY - bodyRadius * (1 - Math.cos(hemAngle)), 0);
    colors.push(hemColor.r, hemColor.g, hemColor.b);
    const lastRing = heightSegments * (radialSegments + 1);
    for (let ix = 0; ix < radialSegments; ix += 1) {
      indices.push(lastRing + ix, lastRing + ix + 1, bottomCenter);
    }
    geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
    geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.userData.basePositions = new Float32Array(vertices);
    geometry.userData.radialSegments = radialSegments;
    geometry.userData.heightSegments = heightSegments;
    geometry.computeVertexNormals();
    return geometry;
  }, []);
  const ghostRef = useRef<Group>(null);
  const footGlowRef = useRef<Group>(null);
  const directionalLightRef = useRef<DirectionalLight>(null);
  const camera = useThree((state) => state.camera);
  const pointer = useThree((state) => state.pointer);
  const viewport = useThree((state) => state.size);
  const shadowRight = useMemo(() => new Vector3(), []);
  const shadowAzimuth = useMemo(() => new Vector3(), []);
  const shadowExtent = Math.max(level.width, level.height) * 0.75 + 2;
  const foundationMeshGeometry = useMemo(() => {
    const vertices: number[] = [];
    const colors: number[] = [];
    const halfWidth = (level.width + 2) / 2;
    const halfHeight = (level.height + 2) / 2;
    const spacing = 0.12;
    const palette = (dark
      ? ["#286d6b", "#36558b", "#604586", "#87466f"]
      : ["#16bfc4", "#4775ef", "#8751df", "#d94cae"]
    ).map((hex) => new Color(hex));
    const appendVertex = (x: number, z: number) => {
      vertices.push(x, 0, z);
      const t = Math.max(0, Math.min(0.999999, (x + halfWidth) / (2 * halfWidth)));
      const scaled = t * (palette.length - 1);
      const segment = Math.floor(scaled);
      const color = palette[segment].clone().lerp(palette[segment + 1], scaled - segment);
      colors.push(color.r, color.g, color.b);
    };
    for (let x = -halfWidth; x <= halfWidth + 0.001; x += spacing) {
      appendVertex(x, -halfHeight);
      appendVertex(x, halfHeight);
    }
    for (let z = -halfHeight; z <= halfHeight + 0.001; z += spacing) {
      appendVertex(-halfWidth, z);
      appendVertex(halfWidth, z);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
    geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
    return geometry;
  }, [level.width, level.height, dark]);
  const offsetX = level.width / 2, offsetZ = level.height / 2;
  useLayoutEffect(() => {
    ghostRef.current?.position.set(player.x - offsetX + 0.5, 0.42, player.y - offsetZ + 0.5);
  }, [level.id, offsetX, offsetZ]);
  useLayoutEffect(() => {
    // Fit the complete board to the available canvas width, especially on
    // portrait phones where a fixed desktop camera would crop the side walls.
    const aspect = Math.max(0.75, viewport.width / Math.max(1, viewport.height));
    const fov = 48;
    const horizontalFov = 2 * Math.atan(Math.tan((fov * Math.PI) / 360) * aspect);
    const projectedBoardWidth = level.width * 0.8 + level.height * 0.6;
    const distance = Math.max(12, Math.min(30, (projectedBoardWidth * 0.5) / Math.tan(horizontalFov * 0.5) * 1.12));
    const direction = new Vector3(7, 8, 9).normalize();
    camera.position.copy(direction).multiplyScalar(distance);
    if (camera instanceof PerspectiveCamera) camera.fov = fov;
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }, [camera, viewport.width, viewport.height, level.width, level.height]);
  useFrame(({ clock }, delta) => {
    // Keep the key light just above and to the camera's screen-left. OrbitControls
    // rotates the camera, so updating this vector keeps board shadows responsive
    // to every orbit angle instead of leaving them locked to world-space north.
    const light = directionalLightRef.current;
    if (light) {
      shadowRight.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
      shadowAzimuth.set(camera.position.x, 0, camera.position.z).normalize();
      light.position.copy(shadowAzimuth).multiplyScalar(6).addScaledVector(shadowRight, -3);
      light.position.y = 8;
      light.target.position.set(0, 0, 0);
      light.target.updateMatrixWorld();
      light.shadow.needsUpdate = true;
    }
    const ghost = ghostRef.current;
    if (!ghost) return;
    const blend = 1 - Math.exp(-delta * 16);
    ghost.position.x += (player.x - offsetX + 0.5 - ghost.position.x) * blend;
    ghost.position.z += (player.y - offsetZ + 0.5 - ghost.position.z) * blend;
    const time = clock.elapsedTime;
    // Cute uses a calm, consistent lavender-periwinkle body colour.
    // Keep the shell's shape and lighting animated, not its surface hue.
    // Continuous levitation: a slow primary rise/fall with a smaller lateral
    // drift. Mood reactions layer on top without replacing the idle float.
    const idleFloat = Math.sin(time * 1.65);
    const moodLift = mood === "success" ? Math.abs(Math.sin(time * 7.5)) * 0.13 : 0;
    const moodBounce = mood === "move" ? Math.sin(time * 10) * 0.025 : mood === "error" ? Math.sin(time * 22) * 0.012 : 0;
    const pulse = mood === "success" ? 1 + Math.sin(time * 8) * 0.045 : mood === "error" ? 1 + Math.sin(time * 22) * 0.018 : 1 + Math.sin(time * 1.65) * 0.012;
    ghost.scale.set(1, pulse, 1);
    ghost.position.y = 0.47 + idleFloat * 0.045 + moodLift + moodBounce;
    ghost.position.x = player.x - offsetX + 0.5 + Math.sin(time * 0.9) * 0.008;
    ghost.position.z = player.y - offsetZ + 0.5 + Math.cos(time * 0.82) * 0.008;
    // The whole ghost now follows the cursor as one character: the eyes
    // stay attached to the face while a damped pitch/yaw/roll gives Cute a
    // gentle, readable full-body lean without snapping or affecting movement.
    const targetPitch = -pointer.y * 0.12 + Math.sin(time * 0.82) * 0.018;
    const targetYaw = pointer.x * 0.18 + (mood === "success" ? Math.sin(time * 3.5) * 0.24 : Math.sin(time * 0.7) * 0.025);
    const targetRoll = pointer.x * 0.035 + (mood === "success" ? Math.sin(time * 5.5) * 0.055 : mood === "error" ? Math.sin(time * 28) * 0.075 : Math.sin(time * 1.1) * 0.018);
    ghost.rotation.x += (targetPitch - ghost.rotation.x) * blend;
    ghost.rotation.y += (targetYaw - ghost.rotation.y) * blend;
    ghost.rotation.z += (targetRoll - ghost.rotation.z) * blend;

    // Deform the lower shell as six travelling, overlapping waves. The upper
    // dome stays calm and spherical while all six soft hem lobes lag and
    // flow around the body, rather than moving as a rigid ring.
    const positionAttribute = ghostGeometry.getAttribute("position");
    const positions = positionAttribute.array as Float32Array;
    const basePositions = ghostGeometry.userData.basePositions as Float32Array;
    const radialSegments = ghostGeometry.userData.radialSegments as number;
    const heightSegments = ghostGeometry.userData.heightSegments as number;
    for (let iy = 0; iy <= heightSegments; iy += 1) {
      const t = iy / heightSegments;
      const hemWeight = Math.pow(t, 5.5);
      for (let ix = 0; ix <= radialSegments; ix += 1) {
        const vertex = iy * (radialSegments + 1) + ix;
        const offset = vertex * 3;
        const angle = (ix / radialSegments) * Math.PI * 2;
        // Six independently travelling hem lobes give Cute's little feet a
        // soft paddling motion, with a slower secondary wave between them.
        const footWave = Math.sin(angle * 6 - time * 1.65 + t * 1.35) * 0.044;
        const floatWave = Math.sin(angle * 3 + time * 1.05 - t * 2.4) * 0.018;
        const wave = (footWave + floatWave) * hemWeight;
        const radialFlow = Math.sin(angle * 6 - time * 1.65 + t * 1.35) * 0.016 * hemWeight;
        const baseX = basePositions[offset];
        const baseY = basePositions[offset + 1];
        const baseZ = basePositions[offset + 2];
        const radius = Math.hypot(baseX, baseZ) || 1;
        positions[offset] = baseX + (baseX / radius) * radialFlow;
        positions[offset + 1] = baseY + wave;
        positions[offset + 2] = baseZ + (baseZ / radius) * radialFlow;
      }
    }
    positionAttribute.needsUpdate = true;
    ghostGeometry.computeVertexNormals();

    // A broad, feathered underglow follows the ghost's hover. Tiny wisps
    // drift independently so the hem reads as floating rather than a rigid ring.
    const footGlow = footGlowRef.current;
    if (footGlow) {
      const glowPulse = 1 + Math.sin(time * 1.65 - 0.6) * 0.11;
      footGlow.scale.set(glowPulse, 1, glowPulse);
      footGlow.position.y = -0.43 - idleFloat * 0.025;
      footGlow.rotation.y = Math.sin(time * 0.45) * 0.12;
      footGlow.children.forEach((child, index) => {
        if (index < 2) return;
        const moteIndex = index - 2;
        const phase = time * (0.75 + moteIndex * 0.09) + moteIndex * 2.1;
        child.position.x = Math.cos(phase) * (0.16 + moteIndex * 0.025);
        child.position.z = Math.sin(phase) * (0.16 + moteIndex * 0.025);
        child.position.y = -0.015 + Math.sin(phase * 1.4) * 0.025;
        child.scale.setScalar(0.8 + (Math.sin(phase) + 1) * 0.16);
      });
    }
  });
  const pos = (p: Position): [number, number, number] => [p.x - offsetX + 0.5, 0, p.y - offsetZ + 0.5];
  return <>
    <color attach="background" args={[dark ? "#101112" : "#f7f7f8"]} />
    <fog attach="fog" args={[dark ? "#0d1210" : "#e8eee9", 12, 25]} />
    <ambientLight intensity={dark ? 0.42 : 0.58} />
    <directionalLight
      ref={directionalLightRef}
      position={[-3, 8, 5]}
      intensity={dark ? 2.15 : 2.5}
      castShadow
      shadow-mapSize={[2048, 2048]}
      shadow-camera-left={-shadowExtent}
      shadow-camera-right={shadowExtent}
      shadow-camera-top={shadowExtent}
      shadow-camera-bottom={-shadowExtent}
      shadow-camera-near={0.1}
      shadow-camera-far={30}
      shadow-bias={-0.00015}
      shadow-normalBias={0.025}
      shadow-radius={4}
    />
    <hemisphereLight args={[dark ? "#d9e6ff" : "#ffffff", dark ? "#313b5c" : "#b9c5dd", 0.28]} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.16, 0]}>
      <planeGeometry args={[level.width + 2, level.height + 2]} />
      <meshStandardMaterial
        color={dark ? "#8990a8" : "#d9d8e8"}
        transparent
        opacity={0.07}
        depthWrite={false}
        roughness={0.95}
      />
    </mesh>
    {/* Fine technical mesh belongs to the foundation beneath the raised floor tiles. */}
    <lineSegments position={[0, -0.145, 0]} geometry={foundationMeshGeometry}>
      <lineBasicMaterial vertexColors transparent opacity={dark ? 0.12 : 0.26} />
    </lineSegments>
    {Array.from({ length: level.height }, (_, y) => Array.from({ length: level.width }, (_, x) => {
      const wall = level.walls.some(w => w.x === x && w.y === y);
      const goal = level.goals.some(g => g.x === x && g.y === y);
      return <group key={`${x}-${y}`}>
        <Block position={[x - offsetX + 0.5, -0.04, y - offsetZ + 0.5]} color={goal ? (dark ? "#35234f" : "#eee5ff") : (dark ? "#25262b" : "#e1e1e7")} height={0.12} emissive={goal ? (dark ? "#935bfd" : "#7650e8") : "#000000"} />
        {wall && <Block position={[x - offsetX + 0.5, 0.568, y - offsetZ + 0.5]} color={dark ? "#3b344b" : "#b8add2"} height={1.1} />}
        {goal && <mesh position={[x - offsetX + 0.5, 0.035, y - offsetZ + 0.5]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.22, 0.34, 32]} /><meshBasicMaterial color={dark ? "#b78bff" : "#935bfd"} />
        </mesh>}
      </group>;
    }))}
    {crates.map((p, i) => <group key={i}><Block position={[...pos(p).slice(0,1), 0.45, pos(p)[2]] as [number,number,number]} color={dark ? "#ff8eaa" : "#f06c91"} height={0.76} /><mesh position={[p.x-offsetX+0.5,0.85,p.y-offsetZ+0.5]}><boxGeometry args={[0.34,0.025,0.34]} /><meshStandardMaterial color={dark ? "#ffd0e1" : "#fff0f4"} /></mesh></group>)}
    <group ref={ghostRef}>
        {/* One continuous, beveled silhouette: rounded dome above a four-wave ghost hem. */}
        <mesh castShadow receiveShadow>
          <primitive object={ghostGeometry} attach="geometry" />
          <meshPhysicalMaterial
            color="#a9a6ff"
            emissive="#000000"
            emissiveIntensity={0}
            roughness={0.32}
            metalness={0}
            clearcoat={0.38}
            clearcoatRoughness={0.2}
            sheen={0.12}
            sheenColor="#c9c5ff"
            sheenRoughness={0.4}
          />
        </mesh>
        {/* Two large, front-facing anime eyes. Their centres sit on the front
            surface of the orb (z ≈ 0.42), not buried inside its volume. */}
        <mesh position={[-0.12,0.105,0.414]} scale={[1,1,0.42]}>
          <sphereGeometry args={[0.078,40,32]} />
          <meshPhysicalMaterial color="#050711" roughness={0.1} metalness={0} clearcoat={1} clearcoatRoughness={0.035} />
        </mesh>
        <mesh position={[0.12,0.105,0.414]} scale={[1,1,0.42]}>
          <sphereGeometry args={[0.078,40,32]} />
          <meshPhysicalMaterial color="#050711" roughness={0.1} metalness={0} clearcoat={1} clearcoatRoughness={0.035} />
        </mesh>
        {/* Large white anime pupils/catchlights, mirrored so neither eye looks missing. */}
        <mesh position={[-0.14,0.13,0.447]} scale={[1,1,0.5]}>
          <sphereGeometry args={[0.029,28,24]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <mesh position={[0.10,0.13,0.447]} scale={[1,1,0.5]}>
          <sphereGeometry args={[0.029,28,24]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <mesh position={[-0.108,0.088,0.45]} scale={[1,1,0.5]}>
          <sphereGeometry args={[0.011,20,16]} />
          <meshBasicMaterial color="#d9f5ff" />
        </mesh>
        <mesh position={[0.132,0.088,0.45]} scale={[1,1,0.5]}>
          <sphereGeometry args={[0.011,20,16]} />
          <meshBasicMaterial color="#d9f5ff" />
        </mesh>
        <pointLight position={[0,-0.24,0]} color="#69ddff" intensity={dark ? 0.16 : 0.1} distance={1.25} decay={2} />
        <group ref={footGlowRef} position={[0,-0.43,0]}>
          <mesh scale={[1.0,0.035,0.72]}>
            <sphereGeometry args={[0.34,48,24]} />
            <meshBasicMaterial color="#72e8ff" transparent opacity={dark ? 0.15 : 0.1} depthWrite={false} />
          </mesh>
          <mesh scale={[0.72,0.025,0.52]}>
            <sphereGeometry args={[0.34,40,20]} />
            <meshBasicMaterial color="#c4f8ff" transparent opacity={dark ? 0.12 : 0.075} depthWrite={false} />
          </mesh>
          {Array.from({ length: 4 }, (_, index) => (
            <mesh key={index} position={[0,0,0]}>
              <sphereGeometry args={[0.018,16,12]} />
              <meshBasicMaterial color="#a2f4ff" transparent opacity={0.62} depthWrite={false} />
            </mesh>
          ))}
        </group>
    </group>
    <ContactShadows position={[0,-0.12,0]} opacity={0.28} blur={2.8} scale={Math.max(level.width, level.height) + 4} resolution={512} frames={Infinity} />
    <OrbitControls enablePan={false} minPolarAngle={0.55} maxPolarAngle={1.35} minDistance={7} maxDistance={32} />
  </>;
}

export default function App() {
  const [levelIndex, setLevelIndex] = useState(0);
  const [unlockedLevel, setUnlockedLevel] = useState(() => {
    const saved = Number(window.localStorage.getItem("cratemind.unlocked-level") ?? 0);
    return Number.isInteger(saved) ? Math.max(0, Math.min(saved, LEVELS.length - 1)) : 0;
  });
  const [env, setEnv] = useState(() => new SokobanEnvironment(LEVELS[0]));
  const [snapshot, setSnapshot] = useState({ player: env.player, crates: env.crates, steps: 0, solved: false, deadlocked: env.deadlocked });
  const [mode, setMode] = useState<"human" | "ai">("human");
  const [algorithm, setAlgorithm] = useState<"q-learning" | "sarsa" | "dqn">("q-learning");
  const [qAgent] = useState(() => new QLearningAgent());
  const [sarsaAgent] = useState(() => new SarsaAgent());
  const [dqnAgent, setDqnAgent] = useState(() => new DqnAgent());
  const agent = algorithm === "sarsa" ? sarsaAgent : qAgent;
  const [training, setTraining] = useState(false);
  const [trainingMode, setTrainingMode] = useState<"animated" | "fast">("animated");
  const [animationSpeed, setAnimationSpeed] = useState(1);
  const animationSpeedRef = useRef(animationSpeed);
  animationSpeedRef.current = animationSpeed;
  const [aiPlaying, setAiPlaying] = useState(false);
  const [episodes, setEpisodes] = useState(0);
  const [history, setHistory] = useState<{ episode: number; reward: number }[]>([]);
  const [epsilon, setEpsilon] = useState(0.25);
  const [alpha, setAlpha] = useState(0.2);
  const [gamma, setGamma] = useState(0.95);
  const [lastReward, setLastReward] = useState(0);
  const [selectedDecision, setSelectedDecision] = useState<AgentDecision | null>(null);
  const [evaluation, setEvaluation] = useState<AgentEvaluation | null>(null);
  const [comparison, setComparison] = useState<{ qLearning: AgentEvaluation; sarsa: AgentEvaluation; dqn: AgentEvaluation } | null>(null);
  const sarsaNextDecisionRef = useRef<AgentDecision | null>(null);
  const trainingEnvRef = useRef<SokobanEnvironment | null>(null);
  const trainingLoopGuardRef = useRef<EpisodeLoopGuard | null>(null);
  const dqnDecisionCountRef = useRef(0);
  const episodeRewardRef = useRef(0);
  const trainingParamsRef = useRef({ alpha, gamma, epsilon });
  trainingParamsRef.current = { alpha, gamma, epsilon };
  const [theme, setTheme] = useState<ThemePreference>(() => {
    const saved = window.localStorage.getItem("cratemind.theme");
    return saved === "light" || saved === "dark" || saved === "system" ? saved : "system";
  });
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">("dark");
  const [helpPanel, setHelpPanel] = useState<"about" | "how-to-play" | "rl-explained" | null>(null);
  const [ghostMood, setGhostMood] = useState<GhostMood>("idle");
  const [soundMuted, setSoundMuted] = useState(() => window.localStorage.getItem("cratemind.sound-muted") === "true");
  const audioContextRef = useRef<AudioContext | null>(null);
  const soundMutedRef = useRef(soundMuted);
  soundMutedRef.current = soundMuted;
  const ghostMoodTimerRef = useRef<number | undefined>(undefined);
  const lastMoveSoundAtRef = useRef(0);

  const reactGhost = useCallback((mood: GhostMood, cue?: SoundCue) => {
    setGhostMood(mood);
    if (ghostMoodTimerRef.current !== undefined) window.clearTimeout(ghostMoodTimerRef.current);
    if (mood !== "idle") {
      ghostMoodTimerRef.current = window.setTimeout(() => setGhostMood("idle"), mood === "success" ? 1900 : mood === "error" ? 900 : 380);
    }
    if (cue && !soundMutedRef.current) {
      const now = performance.now();
      if (cue !== "move" || now - lastMoveSoundAtRef.current > 170) {
        playSoundCue(audioContextRef, cue);
        if (cue === "move") lastMoveSoundAtRef.current = now;
      }
    }
  }, []);

  useEffect(() => {
    const unlockAudio = () => {
      if (soundMutedRef.current || !window.AudioContext) return;
      if (!audioContextRef.current) audioContextRef.current = new window.AudioContext();
      if (audioContextRef.current.state === "suspended") void audioContextRef.current.resume();
    };
    window.addEventListener("pointerdown", unlockAudio);
    window.addEventListener("keydown", unlockAudio);
    return () => {
      window.removeEventListener("pointerdown", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);
    };
  }, []);

  useEffect(() => {
    window.localStorage.setItem("cratemind.sound-muted", String(soundMuted));
  }, [soundMuted]);

  useEffect(() => () => {
    if (ghostMoodTimerRef.current !== undefined) window.clearTimeout(ghostMoodTimerRef.current);
    if (audioContextRef.current) void audioContextRef.current.close();
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const next = theme === "system" ? (media.matches ? "dark" : "light") : theme;
      setResolvedTheme(next);
      document.documentElement.dataset.theme = next;
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", next === "dark" ? "#101112" : "#f7f7f8");
    };
    apply();
    window.localStorage.setItem("cratemind.theme", theme);
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [theme]);

  useEffect(() => {
    if (!helpPanel) return;
    const previousBodyOverflow = document.body.style.overflow;
    const previousRootOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setHelpPanel(null); };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousRootOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [helpPanel]);

  useEffect(() => { window.localStorage.setItem("cratemind.unlocked-level", String(unlockedLevel)); }, [unlockedLevel]);

  const completeLevel = useCallback((index: number) => {
    setUnlockedLevel(current => Math.max(current, Math.min(index + 1, LEVELS.length - 1)));
  }, []);

  const sync = useCallback(() => setSnapshot({ player: { ...env.player }, crates: env.crates.map(p => ({ ...p })), steps: env.steps, solved: env.solved, deadlocked: env.deadlocked }), [env]);
  const move = useCallback((action: Action) => {
    if (mode !== "human" || snapshot.solved || snapshot.deadlocked) return;
    const result = env.step(action);
    setLastReward(result.reward);
    if (result.solved) { reactGhost("success", "success"); completeLevel(levelIndex); }
    else if (result.deadlocked || !result.moved) reactGhost("error", "error");
    else reactGhost("move", "move");
    sync();
  }, [env, mode, snapshot.solved, snapshot.deadlocked, sync, completeLevel, levelIndex, reactGhost]);

  const undo = useCallback(() => {
    if (mode !== "human" || !env.undo()) return;
    setLastReward(0);
    sync();
  }, [env, mode, sync]);

  const playAgent = () => {
    setTraining(false);
    setMode("ai");
    const next = new SokobanEnvironment(LEVELS[levelIndex]);
    setEnv(next);
    setSnapshot({ player: { ...next.player }, crates: next.crates.map(p => ({ ...p })), steps: 0, solved: false, deadlocked: next.deadlocked });
    setAiPlaying(true);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z" && mode === "human" && env.canUndo) {
        event.preventDefault(); undo(); return;
      }
      if (helpPanel) return;
      const map: Record<string, Action> = { ArrowUp: "up", w: "up", ArrowDown: "down", s: "down", ArrowLeft: "left", a: "left", ArrowRight: "right", d: "right" };
      const action = map[event.key];
      if (action) { event.preventDefault(); move(action); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [move, undo, helpPanel]);

  useEffect(() => {
    if (!training) return;
    if (algorithm === "dqn") {
      dqnAgent.epsilon = epsilon;
      dqnAgent.gamma = gamma;
      let cancelled = false;
      let timer: number | undefined;
      let inFlight = false;
      trainingEnvRef.current = null;
      dqnDecisionCountRef.current = 0;
      let schedule: (delay: number) => void;
      if (trainingMode === "fast") {
        const runEpisode = async () => {
          if (cancelled) return;
          try {
            const result = await dqnAgent.trainEpisode(new SokobanEnvironment(LEVELS[levelIndex]), 180);
            if (cancelled) return;
            dqnAgent.epsilon = Math.max(0.03, dqnAgent.epsilon * 0.992);
            if (result.solved) { completeLevel(levelIndex); reactGhost("success", "success"); }
            setEpisodes(value => value + 1);
            setHistory(current => [...current.slice(-39), { episode: (current[current.length - 1]?.episode ?? 0) + 1, reward: result.reward }]);
            setLastReward(result.reward);
            setEpsilon(dqnAgent.epsilon);
            timer = window.setTimeout(runEpisode, 16);
          } catch {
            if (!cancelled) setTraining(false);
          }
        };
        timer = window.setTimeout(runEpisode, 0);
      } else {
        const runStep = async () => {
          if (cancelled || inFlight) return;
          inFlight = true;
          if (!trainingEnvRef.current) {
            const fresh = new SokobanEnvironment(LEVELS[levelIndex]);
            trainingEnvRef.current = fresh;
            trainingLoopGuardRef.current = new EpisodeLoopGuard(fresh.getState());
            dqnDecisionCountRef.current = 0;
            episodeRewardRef.current = 0;
            setEnv(fresh);
            setSnapshot({ player: { ...fresh.player }, crates: fresh.crates.map(p => ({ ...p })), steps: 0, solved: false, deadlocked: fresh.deadlocked });
            setLastReward(0);
          }
          const trainingEnv = trainingEnvRef.current;
          if (!trainingEnv) { inFlight = false; return; }
          const legalActions = trainingEnv.getLegalActions();
          if (legalActions.length === 0) {
            setSnapshot({ player: { ...trainingEnv.player }, crates: trainingEnv.crates.map(p => ({ ...p })), steps: trainingEnv.steps, solved: false, deadlocked: true });
            reactGhost("error", "error");
            setEpisodes(value => value + 1);
            setHistory(current => [...current.slice(-39), { episode: (current[current.length - 1]?.episode ?? 0) + 1, reward: episodeRewardRef.current }]);
            dqnAgent.epsilon = Math.max(0.03, dqnAgent.epsilon * 0.992);
            setEpsilon(dqnAgent.epsilon);
            trainingEnvRef.current = null;
            trainingLoopGuardRef.current = null;
            dqnDecisionCountRef.current = 0;
            inFlight = false;
            schedule(16);
            return;
          }
          const stateKey = trainingEnv.getState();
          const state = encodeDqnState(trainingEnv.level, trainingEnv.player, trainingEnv.crates);
          const decision = dqnAgent.decideAction(state, true, legalActions);
          const result = trainingEnv.step(decision.action);
          const loop = trainingLoopGuardRef.current?.observe(stateKey, decision.action, result.state)
            ?? { loopDetected: false, penalty: 0 };
          const shapedReward = result.reward + loop.penalty;
          const nextLegalActions = trainingEnv.getLegalActions();
          const nextState = encodeDqnState(trainingEnv.level, trainingEnv.player, trainingEnv.crates);
          dqnDecisionCountRef.current += 1;
          const done = result.solved || result.deadlocked || loop.loopDetected ||
            nextLegalActions.length === 0 || dqnDecisionCountRef.current >= 180;
          try {
            await dqnAgent.learn(state, decision.action, shapedReward, nextState, done, nextLegalActions);
          } catch {
            inFlight = false;
            if (!cancelled) setTraining(false);
            return;
          }
          if (cancelled) { inFlight = false; return; }
          episodeRewardRef.current += shapedReward;
          setSelectedDecision(decision);
          setLastReward(shapedReward);
          setSnapshot({ player: { ...trainingEnv.player }, crates: trainingEnv.crates.map(p => ({ ...p })), steps: trainingEnv.steps, solved: trainingEnv.solved, deadlocked: trainingEnv.deadlocked || (!trainingEnv.solved && nextLegalActions.length === 0) });
          if (result.solved) { completeLevel(levelIndex); reactGhost("success", "success"); }
          else if (result.deadlocked || loop.loopDetected || nextLegalActions.length === 0 || !result.moved) reactGhost("error", "error");
          else reactGhost("move", "move");
          if (done) {
            const completedReward = episodeRewardRef.current;
            setEpisodes(value => value + 1);
            setHistory(current => [...current.slice(-39), { episode: (current[current.length - 1]?.episode ?? 0) + 1, reward: completedReward }]);
            dqnAgent.epsilon = Math.max(0.03, dqnAgent.epsilon * 0.992);
            setEpsilon(dqnAgent.epsilon);
            trainingEnvRef.current = null;
            trainingLoopGuardRef.current = null;
            dqnDecisionCountRef.current = 0;
            inFlight = false;
            schedule(16);
          } else {
            inFlight = false;
            schedule(260 / animationSpeedRef.current);
          }
        };
        schedule = (delay: number) => { timer = window.setTimeout(() => { void runStep(); }, delay); };
        schedule(0);
      }
      return () => { cancelled = true; if (timer !== undefined) window.clearTimeout(timer); };
    }
    agent.alpha = alpha;
    agent.gamma = gamma;
    agent.epsilon = epsilon;

    if (trainingMode === "fast") {
      // Run one independent episode per task so rendering and controls can
      // respond between episodes instead of blocking for eight full episodes.
      trainingEnvRef.current = null;
      episodeRewardRef.current = 0;
      let cancelled = false;
      let timer: number | undefined;
      const runEpisode = () => {
        if (cancelled) return;
        agent.alpha = trainingParamsRef.current.alpha;
        agent.gamma = trainingParamsRef.current.gamma;
        const result = agent.trainEpisode(new SokobanEnvironment(LEVELS[levelIndex]), 180);
        agent.epsilon = Math.max(0.03, agent.epsilon * 0.992);
        if (result.solved) { completeLevel(levelIndex); reactGhost("success", "success"); }
        setEpisodes(value => value + 1);
        setHistory(current => [
          ...current.slice(-39),
          { episode: (current[current.length - 1]?.episode ?? 0) + 1, reward: result.reward }
        ]);
        setLastReward(result.reward);
        setEpsilon(agent.epsilon);
        // Yield after every episode so the browser can render and process input.
        timer = window.setTimeout(runEpisode, 16);
      };
      timer = window.setTimeout(runEpisode, 0);
      return () => {
        cancelled = true;
        if (timer !== undefined) window.clearTimeout(timer);
      };
    }

    let timer: number | undefined;
    let cancelled = false;
    const schedule = () => {
      timer = window.setTimeout(tick, 260 / animationSpeedRef.current);
    };
    const tick = () => {
      if (cancelled) return;
      // One transition per tick keeps the learning environment visible on the board.
      if (!trainingEnvRef.current) {
        trainingEnvRef.current = new SokobanEnvironment(LEVELS[levelIndex]);
        episodeRewardRef.current = 0;
        const fresh = trainingEnvRef.current;
        trainingLoopGuardRef.current = new EpisodeLoopGuard(fresh.getState());
        setEnv(fresh);
        setSnapshot({ player: { ...fresh.player }, crates: fresh.crates.map(p => ({ ...p })), steps: 0, solved: false, deadlocked: fresh.deadlocked });
        setLastReward(0);
      }
      const trainingEnv = trainingEnvRef.current;
      if (!trainingEnv) return;
      const legalActions = trainingEnv.getLegalActions();
      if (legalActions.length === 0) {
        setSnapshot({ player: { ...trainingEnv.player }, crates: trainingEnv.crates.map(p => ({ ...p })), steps: trainingEnv.steps, solved: false, deadlocked: true });
        reactGhost("error", "error");
        setEpisodes(value => value + 1);
        setHistory(current => [...current.slice(-39), { episode: (current[current.length - 1]?.episode ?? 0) + 1, reward: episodeRewardRef.current }]);
        agent.epsilon = Math.max(0.03, agent.epsilon * 0.992);
        setEpsilon(agent.epsilon);
        trainingEnvRef.current = null;
        trainingLoopGuardRef.current = null;
        sarsaNextDecisionRef.current = null;
        schedule();
        return;
      }
      const state = trainingEnv.getState();
      const decision = algorithm === "sarsa"
        ? (sarsaNextDecisionRef.current ?? agent.decideAction(state, true, legalActions))
        : agent.decideAction(state, true, legalActions);
      sarsaNextDecisionRef.current = null;
      const action = decision.action;
      const result = trainingEnv.step(action);
      const loop = trainingLoopGuardRef.current?.observe(state, action, result.state)
        ?? { loopDetected: false, penalty: 0 };
      const shapedReward = result.reward + loop.penalty;
      const nextLegalActions = trainingEnv.getLegalActions();
      const done = result.solved || result.deadlocked || loop.loopDetected ||
        nextLegalActions.length === 0 || trainingEnv.steps >= 180;
      if (algorithm === "sarsa") {
        const nextDecision = done ? null : agent.decideAction(result.state, true, nextLegalActions);
        sarsaAgent.learnOnPolicy(state, action, shapedReward, result.state, nextDecision?.action ?? null, done);
        sarsaNextDecisionRef.current = nextDecision;
      } else {
        agent.learn(state, action, shapedReward, result.state, done, nextLegalActions);
      }
      episodeRewardRef.current += shapedReward;
      setSelectedDecision(decision);
      setLastReward(shapedReward);
      setSnapshot({ player: { ...trainingEnv.player }, crates: trainingEnv.crates.map(p => ({ ...p })), steps: trainingEnv.steps, solved: trainingEnv.solved, deadlocked: trainingEnv.deadlocked || (!trainingEnv.solved && nextLegalActions.length === 0) });
      if (result.solved) { completeLevel(levelIndex); reactGhost("success", "success"); }
      else if (result.deadlocked || loop.loopDetected || nextLegalActions.length === 0 || !result.moved) reactGhost("error", "error");
      else reactGhost("move", "move");
      if (done) {
        const completedReward = episodeRewardRef.current;
        setEpisodes(v => v + 1);
        setHistory(h => [...h.slice(-39), { episode: (h[h.length - 1]?.episode ?? 0) + 1, reward: completedReward }]);
        agent.epsilon = Math.max(0.03, agent.epsilon * 0.992);
        setEpsilon(agent.epsilon);
        trainingEnvRef.current = null;
        trainingLoopGuardRef.current = null;
        sarsaNextDecisionRef.current = null;
      }

      schedule();
    };
    schedule();
    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [training, trainingMode, agent, algorithm, dqnAgent, levelIndex, completeLevel, reactGhost]);

  useEffect(() => {
    if (!aiPlaying || training) return;
    const timer = window.setInterval(() => {
      if (env.solved || env.deadlocked || env.getLegalActions().length === 0 || env.steps >= 180) {
        setAiPlaying(false);
        return;
      }
      const action = algorithm === "dqn"
        ? dqnAgent.chooseAction(encodeDqnState(env.level, env.player, env.crates), false, env.getLegalActions())
        : agent.chooseAction(env.getState(), false, env.getLegalActions());
      const result = env.step(action);
      setLastReward(result.reward);
      sync();
      if (result.solved) { completeLevel(levelIndex); reactGhost("success", "success"); }
      else if (result.deadlocked || !result.moved) reactGhost("error", "error");
      else reactGhost("move", "move");
      if (result.solved || result.deadlocked || env.steps >= 180) setAiPlaying(false);
    }, 420 / animationSpeed);
    return () => window.clearInterval(timer);
  }, [aiPlaying, training, env, agent, algorithm, dqnAgent, sync, completeLevel, levelIndex, animationSpeed, reactGhost]);

  const reset = () => { setTraining(false); setAiPlaying(false); trainingEnvRef.current = null; trainingLoopGuardRef.current = null; dqnDecisionCountRef.current = 0; episodeRewardRef.current = 0; sarsaNextDecisionRef.current = null; setSelectedDecision(null); const next = new SokobanEnvironment(LEVELS[levelIndex]); setEnv(next); setSnapshot({ player: next.player, crates: next.crates, steps: 0, solved: false, deadlocked: next.deadlocked }); setLastReward(0); };
  const changeLevel = (index: number) => { if (index < 0 || index > unlockedLevel) return; trainingEnvRef.current = null; trainingLoopGuardRef.current = null; dqnDecisionCountRef.current = 0; episodeRewardRef.current = 0; sarsaNextDecisionRef.current = null; setSelectedDecision(null); setLevelIndex(index); const next = new SokobanEnvironment(LEVELS[index]); setEnv(next); setSnapshot({ player: next.player, crates: next.crates, steps: 0, solved: false, deadlocked: next.deadlocked }); setTraining(false); setAiPlaying(false); };
  const runEvaluation = async () => setEvaluation(algorithm === "dqn" ? await evaluateDqnAgent(dqnAgent, [LEVELS[levelIndex]], 30, 180) : evaluateAgent(agent, [LEVELS[levelIndex]], 30, 180));
  const runComparison = async () => setComparison({ qLearning: evaluateAgent(qAgent, [LEVELS[levelIndex]], 30, 180), sarsa: evaluateAgent(sarsaAgent, [LEVELS[levelIndex]], 30, 180), dqn: await evaluateDqnAgent(dqnAgent, [LEVELS[levelIndex]], 30, 180) });
  const qCount = algorithm === "dqn" ? dqnAgent.model.countParams() : agent.q.size;
  const qValues = useMemo(() => algorithm === "dqn"
    ? dqnAgent.predictQValues(encodeDqnState(env.level, env.player, env.crates))
    : agent.values(env.getState()), [algorithm, dqnAgent, agent, env, snapshot.steps]);
  const actionButtons: { action: Action; Icon: typeof ChevronUp }[] = [{ action: "up", Icon: ChevronUp }, { action: "left", Icon: ChevronLeft }, { action: "down", Icon: ChevronDown }, { action: "right", Icon: ChevronRight }];
  return <main className="app-shell">
    <header className="topbar">
      <a className="brand" href="#"><span className="brand-mark"><Box size={20}/></span><span>crate<span className="brand-accent">mind</span><small>REINFORCEMENT LEARNING LAB</small></span></a>
      <div className="top-status"><span className="status-dot"/><span>Ready to play</span><span className="version" title="Application version">v{__APP_VERSION__}</span></div>
      <div className="theme-switch" role="group" aria-label="Color theme">{([["light",Sun,"Light"],["dark",Moon,"Dark"],["system",Monitor,"System"]] as const).map(([value,Icon,label])=><button key={value} type="button" className={theme===value?"theme-option selected":"theme-option"} onClick={()=>setTheme(value)} aria-label={`${label} theme`} aria-pressed={theme===value} title={`${label} theme`}><Icon size={15}/><span>{label}</span></button>)}</div><button className="icon-button sound-toggle" type="button" title={soundMuted ? "Unmute sound" : "Mute sound"} aria-label={soundMuted ? "Unmute sound" : "Mute sound"} aria-pressed={soundMuted} onClick={() => setSoundMuted(value => !value)}>{soundMuted ? <VolumeX size={17}/> : <Volume2 size={17}/>}</button><button className="icon-button" type="button" title="Help & Learn" aria-label="Help & Learn" onClick={() => setHelpPanel("about")}><CircleHelp size={18}/></button>
    </header>
    <section className="hero-row"><div><div className="eyebrow"><Sparkles size={13}/> A hands-on reinforcement learning lab</div><h1>Push. Learn. <span>Adapt. Conquer.</span></h1><p>Every move is a decision. Every crate is a lesson. Train an agent to master the board.</p></div><div className="hero-stats"><div><span>Episodes</span><strong>{episodes.toLocaleString()}</strong></div><div><span>{algorithm === "dqn" ? "Network parameters" : "Learned states"}</span><strong>{qCount.toLocaleString()}</strong></div><div><span>Last reward</span><strong className={lastReward >= 0 ? "positive" : ""}>{lastReward.toFixed(1)}</strong></div></div></section>
    <section className="workspace">
      <div className="game-column">
        <div className="panel game-panel">
          <div className="panel-head"><div><span className="panel-kicker">Game board</span><h2>{LEVELS[levelIndex].name}</h2></div><div className="level-select" aria-label={`Unlocked ${unlockedLevel + 1} of ${LEVELS.length} levels`}>{LEVELS.map((l,i)=><button key={l.id} className={i===levelIndex?"level active":"level"} onClick={()=>changeLevel(i)} disabled={i>unlockedLevel} aria-label={i>unlockedLevel?`Level ${i+1} locked`:`Play level ${i+1}: ${l.name}`} title={i>unlockedLevel?"Complete the previous level to unlock":l.name}>{i>unlockedLevel?"🔒":String(i+1).padStart(2,"0")}</button>)}</div></div>
          <div className="scene-wrap"><Canvas shadows camera={{position:[7,8,9],fov:42}}><Scene level={LEVELS[levelIndex]} player={snapshot.player} crates={snapshot.crates} theme={resolvedTheme} mood={ghostMood}/></Canvas><div className="scene-tag"><span className="status-dot"/> {training?(trainingMode==="fast"?"Fast training · board paused":"Training · animated"):mode==="human"?"Your turn":aiPlaying?"Agent playing":"Agent ready"}</div>{snapshot.solved&&<div className="win-banner"><Trophy size={19}/> Puzzle solved{levelIndex<LEVELS.length-1&&<button className="next-level-button" onClick={()=>changeLevel(levelIndex+1)}>Next level <ChevronRight size={14}/></button>}</div>}{snapshot.deadlocked&&<div className="deadlock-banner"><Box size={19}/> Crate stuck · reset the board</div>}</div>
          <div className="game-footer"><div className="move-stats"><span><b>{snapshot.steps}</b> Moves</span><span><b>{LEVELS[levelIndex].goals.filter(g=>snapshot.crates.some(c=>c.x===g.x&&c.y===g.y)).length}/{LEVELS[levelIndex].goals.length}</b> Goals filled</span></div><button className="subtle-button" onClick={undo} disabled={mode !== "human" || !env.canUndo}><Undo2 size={14}/> Undo move</button><button className="subtle-button" onClick={reset}><RotateCcw size={14}/> Reset board</button></div>
        </div>
        <div className="controls-row">
          <div className="panel control-panel"><div className="panel-head compact"><div><span className="panel-kicker">Movement</span><h3>Make a move</h3></div><span className="key-hint">WASD or arrows</span></div><div className="dpad">{actionButtons.map(({action,Icon})=><button key={action} onClick={()=>move(action)} disabled={mode!=="human"||snapshot.solved||snapshot.deadlocked} className={"dpad-key "+action}><Icon size={18}/></button>)}</div></div>
          <div className="panel mode-panel"><span className="panel-kicker">Who plays?</span><button className={mode==="human"?"mode-choice selected":"mode-choice"} onClick={()=>{setMode("human");setTraining(false);setAiPlaying(false)}}><UserRound size={17}/><span>Human</span><small>You play</small></button><button className={mode==="ai"?"mode-choice selected":"mode-choice"} onClick={playAgent}><Bot size={17}/><span>AI Agent</span><small>Agent plays</small></button></div>
        </div>
      </div>
      <aside className="side-column">
        <div className="panel training-panel"><div className="panel-head"><div><span className="panel-kicker">Learning lab</span><h2><BrainCircuit size={19}/> Training lab</h2></div><span className={training?"training-pill active":"training-pill"}>{training?"Training":"Ready"}</span></div><p className="panel-description">Teach your agent through trial and error. It learns which actions lead to better outcomes.</p><div className="algorithm-switch" role="group" aria-label="Learning algorithm"><button type="button" className={algorithm==="q-learning"?"algorithm-button selected":"algorithm-button"} aria-pressed={algorithm==="q-learning"} onClick={()=>{setTraining(false);setAiPlaying(false);trainingEnvRef.current=null;sarsaNextDecisionRef.current=null;setAlgorithm("q-learning");setEpisodes(0);setHistory([]);setEpsilon(qAgent.epsilon);setSelectedDecision(null);setEvaluation(null);setComparison(null)}}><strong>Q-learning</strong><small>Off-policy · max next value</small></button><button type="button" className={algorithm==="sarsa"?"algorithm-button selected":"algorithm-button"} aria-pressed={algorithm==="sarsa"} onClick={()=>{setTraining(false);setAiPlaying(false);trainingEnvRef.current=null;sarsaNextDecisionRef.current=null;setAlgorithm("sarsa");setEpisodes(0);setHistory([]);setEpsilon(sarsaAgent.epsilon);setSelectedDecision(null);setEvaluation(null);setComparison(null)}}><strong>SARSA</strong><small>On-policy · selected next action</small></button><button type="button" className={algorithm==="dqn"?"algorithm-button selected":"algorithm-button"} aria-pressed={algorithm==="dqn"} onClick={()=>{setTraining(false);setAiPlaying(false);trainingEnvRef.current=null;dqnDecisionCountRef.current=0;setAlgorithm("dqn");setEpisodes(0);setHistory([]);setEpsilon(dqnAgent.epsilon);setGamma(dqnAgent.gamma);setSelectedDecision(null);setEvaluation(null);setComparison(null)}}><strong>DQN</strong><small>Neural · online TD baseline</small></button></div><div className="train-actions"><button className="primary-button" onClick={()=>{setAiPlaying(false);setMode("ai");if(!training){trainingEnvRef.current=null;episodeRewardRef.current=0;setSelectedDecision(null)}setTraining(v=>!v)}}>{training?<Pause size={16}/>:<Play size={16}/>} {training?"Pause learning":"Start learning"}</button><button className="subtle-button" onClick={playAgent} disabled={training || aiPlaying || (algorithm === "dqn" ? episodes === 0 : qCount === 0)}><Play size={14}/> Watch agent</button><button className="square-button" onClick={()=>{if(algorithm==="dqn"){dqnAgent.dispose();setDqnAgent(new DqnAgent())}else{agent.q.clear()}setEpisodes(0);setHistory([]);setEpsilon(0.25);setGamma(0.95);setEvaluation(null);setComparison(null);reset()}} title="Reset agent"><RotateCcw size={16}/></button></div>
          <div className="training-options" aria-label="Training playback options">
            <div className="training-mode-switch" role="group" aria-label="Training mode">
              <button type="button" className={trainingMode==="animated"?"training-mode-button selected":"training-mode-button"} aria-pressed={trainingMode==="animated"} onClick={()=>{trainingEnvRef.current=null;episodeRewardRef.current=0;setTrainingMode("animated")}}>Animated</button>
              <button type="button" className={trainingMode==="fast"?"training-mode-button selected":"training-mode-button"} aria-pressed={trainingMode==="fast"} onClick={()=>{trainingEnvRef.current=null;episodeRewardRef.current=0;setTrainingMode("fast")}}>Fast</button>
            </div>
            {trainingMode==="animated"&&<div className="speed-switch" role="group" aria-label="Animation speed">
              <span>Speed</span>
              {[{value:1,label:"1×"},{value:3,label:"3×"},{value:5,label:"5×"},{value:10,label:"10×"},{value:20,label:"20×"}].map(option=><button key={option.value} type="button" className={animationSpeed===option.value?"speed-button selected":"speed-button"} aria-pressed={animationSpeed===option.value} onClick={()=>setAnimationSpeed(option.value)}>{option.label}</button>)}
            </div>}
            {trainingMode==="fast"&&<small className="training-mode-note">Fast learning · yields between episodes · board playback paused</small>}
          </div>
          <div className="parameter"><div><label>Exploration <em>ε</em></label><strong>{epsilon.toFixed(2)}</strong></div><input type="range" min="0.03" max="1" step="0.01" value={epsilon} onChange={e=>{const value=Number(e.target.value);if(algorithm==="dqn")dqnAgent.epsilon=value;else agent.epsilon=value;setEpsilon(value)}}/><small>How often the agent tries a random action.</small></div>
          {algorithm!=="dqn"&&<div className="parameter"><div><label>Learning rate <em>α</em></label><strong>{alpha.toFixed(2)}</strong></div><input type="range" min="0.01" max="1" step="0.01" value={alpha} onChange={e=>{const value=Number(e.target.value);agent.alpha=value;setAlpha(value)}}/><small>How strongly new information updates its knowledge.</small></div>}{algorithm==="dqn"&&<div className="parameter"><div><label>Optimizer</label><strong>Adam · 0.001</strong></div><small>DQN v0.3 uses a fixed baseline learning rate; optimizer tuning is deferred until the replay/target-network milestone.</small></div>}
          <div className="parameter"><div><label>Discount factor <em>γ</em></label><strong>{gamma.toFixed(2)}</strong></div><input type="range" min="0" max="0.99" step="0.01" value={gamma} onChange={e=>{const value=Number(e.target.value);if(algorithm==="dqn")dqnAgent.gamma=value;else agent.gamma=value;setGamma(value)}}/><small>How much future rewards matter right now.</small></div>
        </div>
        <div className="panel chart-panel"><div className="panel-head"><div><span className="panel-kicker">Learning progress</span><h3><Activity size={16}/> Episode rewards</h3></div><span className="chart-unit">Reward</span></div><div className="chart-area">{history.length?<ResponsiveContainer width="100%" height="100%"><AreaChart data={history}><defs><linearGradient id="rewardFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#55d9a5" stopOpacity={0.3}/><stop offset="100%" stopColor="#55d9a5" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#23322b" strokeDasharray="3 5" vertical={false}/><XAxis dataKey="episode" tick={{fill:"#718078",fontSize:10}} axisLine={false} tickLine={false}/><YAxis tick={{fill:"#718078",fontSize:10}} axisLine={false} tickLine={false} width={30}/><Tooltip contentStyle={{background:"#111a16",border:"1px solid #2c4036",borderRadius:8,color:"#e6f1eb"}}/><Area type="monotone" dataKey="reward" stroke="#55d9a5" fill="url(#rewardFill)" strokeWidth={2} /></AreaChart></ResponsiveContainer>:<div className="empty-chart"><Activity size={22}/><span>Start training to see the agent learn</span></div>}</div><div className="evaluation-controls"><div className="evaluation-actions"><button className="subtle-button" onClick={runEvaluation} disabled={training || aiPlaying}><Activity size={14}/> Evaluate {algorithm==="sarsa"?"SARSA":algorithm==="dqn"?"DQN":"Q-learning"} · 30 runs on this level</button><button className="subtle-button" onClick={runComparison} disabled={training || aiPlaying}><Activity size={14}/> Compare agents on this level</button></div>{evaluation&&<div className="evaluation-results"><div><strong>{Math.round(evaluation.successRate*100)}%</strong><span>Success rate</span></div><div><strong>{evaluation.averageMovesWhenSolved.toFixed(1)}</strong><span>Avg. moves solved</span></div><div><strong>{Math.round(evaluation.deadlockRate*100)}%</strong><span>Deadlock rate</span></div><div><strong>{evaluation.looped}</strong><span>Loops</span></div><div><strong>{evaluation.timedOut}</strong><span>Timed out</span></div><small>{evaluation.episodes} greedy episodes · {evaluation.looped} loops detected · avg reward {evaluation.averageReward.toFixed(1)}</small></div>}{comparison&&<div className="comparison-results"><div className="comparison-heading"><strong>Algorithm comparison</strong><small>30 greedy episodes each · {LEVELS[levelIndex].name}</small></div><div className="comparison-grid"><div><b>Q-learning</b><strong>{Math.round(comparison.qLearning.successRate*100)}%</strong><small>{comparison.qLearning.solved}/{comparison.qLearning.episodes} solved</small></div><div><b>SARSA</b><strong>{Math.round(comparison.sarsa.successRate*100)}%</strong><small>{comparison.sarsa.solved}/{comparison.sarsa.episodes} solved</small></div><div><b>DQN</b><strong>{Math.round(comparison.dqn.successRate*100)}%</strong><small>{comparison.dqn.solved}/{comparison.dqn.episodes} solved</small></div></div><div className="comparison-foot"><span>Deadlock Q/SARSA/DQN: {Math.round(comparison.qLearning.deadlockRate*100)}% / {Math.round(comparison.sarsa.deadlockRate*100)}% / {Math.round(comparison.dqn.deadlockRate*100)}%</span><span>Loops Q/SARSA/DQN: {comparison.qLearning.looped} / {comparison.sarsa.looped} / {comparison.dqn.looped}</span><span>Avg. solved moves Q/SARSA/DQN: {comparison.qLearning.averageMovesWhenSolved.toFixed(1)} / {comparison.sarsa.averageMovesWhenSolved.toFixed(1)} / {comparison.dqn.averageMovesWhenSolved.toFixed(1)}</span></div></div>}</div></div>
        <div className="panel q-panel"><div className="panel-head"><div><span className="panel-kicker">Current position</span><h3><Cpu size={16}/> Action values · Q(s,a)</h3></div><span className="chart-unit">{algorithm === "dqn" ? "Neural network" : "Q-table"}</span></div><div className="q-bars">{(["UP","RIGHT","DOWN","LEFT"] as const).map((name,i)=><div className="q-row" key={name}><span>{name}</span><div className="q-track"><i style={{width:`${Math.max(3,Math.min(100,(qValues[[0,3,1,2][i]]+2)/5*100))}%`}}/></div><b>{qValues[[0,3,1,2][i]].toFixed(2)}</b></div>)}</div><p className="q-note">Higher Q-values mean the agent expects more long-term reward from that action.</p>{selectedDecision&&<div className="decision-summary"><div className="decision-head"><span>Latest decision</span><b className={selectedDecision.mode}>{selectedDecision.mode==="explore"?"Exploration":"Exploitation"}</b></div><div className="decision-action"><strong>{selectedDecision.action.toUpperCase()}</strong><span>Q-value {selectedDecision.qValue.toFixed(2)}</span></div><p>{selectedDecision.mode==="explore"?"The agent tried a random action to gather experience.":"The agent selected its highest-valued action based on current knowledge."}{selectedDecision.mode==="explore"?" Its current best-known action is "+selectedDecision.bestAction.toUpperCase()+" ("+selectedDecision.bestQValue.toFixed(2)+").":""}</p><div className="decision-alternatives"><span>Other options</span>{selectedDecision.alternatives.slice(0,2).map(item=><small key={item.action}>{item.action.toUpperCase()} · {item.value.toFixed(2)}</small>)}</div></div>}</div>
      </aside>
    </section>
    {helpPanel && <div className="help-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setHelpPanel(null); }}>
      <section className="help-dialog" role="dialog" aria-modal="true" aria-labelledby="help-dialog-title">
        <div className="help-dialog-head">
          <div><span className="panel-kicker">{helpPanel === "about" ? "HELP CENTRE" : helpPanel === "how-to-play" ? "PLAYER GUIDE" : "BEGINNER LEARNING GUIDE"}</span><h2 id="help-dialog-title">{helpPanel === "about" ? <><CircleHelp size={21}/> Help & Learn</> : helpPanel === "how-to-play" ? <><BookOpen size={21}/> How to play</> : <><GraduationCap size={21}/> How reinforcement learning works</>}</h2><p>{helpPanel === "about" ? "CrateMind is an interactive Sokoban environment for exploring reinforcement learning through play and experimentation." : helpPanel === "how-to-play" ? "Everything you need to move crates, solve puzzles, and use the learning lab." : "A plain-language tour of how the agents learn from the game, one experience at a time."}</p></div>
          <button className="help-close-button" type="button" onClick={() => setHelpPanel(null)} aria-label="Close guide"><X size={18}/></button>
        </div>
        <div className="help-dialog-content">
          {helpPanel === "about" ? <div className="about-guide-links"><button type="button" className="about-guide-card" onClick={() => setHelpPanel("how-to-play")}><span className="about-guide-icon"><BookOpen size={19}/></span><span><strong>How to play</strong><small>Controls, crate-pushing rules, levels, and how to use the Training Lab.</small></span><ChevronRight size={17}/></button><button type="button" className="about-guide-card" onClick={() => setHelpPanel("rl-explained")}><span className="about-guide-icon"><GraduationCap size={19}/></span><span><strong>How RL works</strong><small>States, actions, rewards, exploration, and how Q-learning, SARSA, and DQN learn.</small></span><ChevronRight size={17}/></button></div> : helpPanel === "how-to-play" ? <>
            <section className="guide-section"><h3>1. Your goal</h3><p>Move the player around the board and push <strong>every crate</strong> onto a glowing goal tile. The puzzle is complete when all goals are covered by crates.</p><div className="guide-callout"><Box size={17}/><span><strong>Remember:</strong> you can push a crate, but you cannot pull it back. Think one or two moves ahead before pushing a crate into a corner or narrow passage.</span></div></section>
            <section className="guide-section"><h3>2. Controls</h3><div className="guide-grid"><div><strong>Move</strong><span>Arrow keys or W / A / S / D. You can also use the on-screen directional pad.</span></div><div><strong>Undo</strong><span>Click Undo move or press Ctrl+Z (Cmd+Z on Mac) to reverse your last move.</span></div><div><strong>Reset</strong><span>Reset board returns the current puzzle to its starting position.</span></div><div><strong>Choose a level</strong><span>Select an unlocked numbered level above the board. Solve a level to unlock the next one.</span></div></div></section>
            <section className="guide-section"><h3>3. Play yourself or watch an agent</h3><p>In <strong>Human</strong> mode, you control the player. In <strong>AI Agent</strong> mode, the selected algorithm follows the knowledge it has learned so far. Choose <strong>Watch agent</strong> in the Training Lab to see its current policy play the selected level.</p><p>Train an agent before watching it. An untrained agent has little useful experience and is not expected to solve the puzzle.</p></section>
            <section className="guide-section"><h3>4. Train an agent</h3><ol><li>Choose Q-learning, SARSA, or DQN in the Training Lab.</li><li>Choose <strong>Animated</strong> to watch each move, or <strong>Fast</strong> to train through episodes without moving the visible board.</li><li>Press <strong>Start learning</strong>. Press the same button again to pause.</li><li>When it has trained, press <strong>Watch agent</strong> to see its current greedy policy.</li><li>Use <strong>Evaluate</strong> or <strong>Compare agents on this level</strong> to measure how often it solves the selected puzzle.</li></ol></section>
            <section className="guide-section"><h3>5. Read the board</h3><ul><li>Glowing rings show goal locations; crates must finish on these tiles.</li><li><strong>Moves</strong> counts successful player moves.</li><li><strong>Goals filled</strong> shows how many goals currently have a crate.</li><li>A crate-stuck message means the game detected a deadlock. Undo the last push if possible, or reset the board.</li></ul><p>Training progress lives in the current page session. Refreshing the page resets the agents' learned knowledge.</p></section>
          </> : <>
            <section className="guide-section"><h3>The big idea: learn by trying</h3><p>Reinforcement learning (RL) is a way to teach a computer through experience. We do not give the agent a list of moves that solves each puzzle. Instead, it tries moves, sees what happens, receives feedback, and gradually learns which choices tend to lead to better outcomes.</p><div className="guide-callout"><Sparkles size={17}/><span>Think of teaching someone a new board game: they try a move, notice whether it helped or caused trouble, remember the result, and use that experience next time.</span></div></section>
            <section className="guide-section"><h3>One learning cycle</h3><ol className="learning-steps">
              <li><span className="learning-step-number">01</span><div className="learning-step-copy"><strong>See the situation</strong><p>Where is the player? Where are the crates, walls, and goals? This is the <em>state</em>.</p></div></li>
              <li><span className="learning-step-number">02</span><div className="learning-step-copy"><strong>Choose a move</strong><p>Move up, down, left, or right. The move is the <em>action</em>. The game filters out moves that are not legal.</p></div></li>
              <li><span className="learning-step-number">03</span><div className="learning-step-copy"><strong>Get feedback</strong><p>The game changes the board and gives a <em>reward</em>: helpful progress is encouraged, bad outcomes are discouraged.</p></div></li>
              <li><span className="learning-step-number">04</span><div className="learning-step-copy"><strong>Learn from it</strong><p>The agent updates its estimate of how useful that action was in that situation.</p></div></li>
              <li><span className="learning-step-number">05</span><div className="learning-step-copy"><strong>Try again</strong><p>The next move starts another cycle. A sequence of moves until solved, stuck, a repeated loop is detected, or the step limit is an <em>episode</em>.</p></div></li>
            </ol></section>
            <section className="guide-section"><h3>What counts as a good or bad result?</h3><ul><li><strong>Solve the puzzle:</strong> a large positive reward.</li><li><strong>Push a crate closer to a goal:</strong> a positive progress reward.</li><li><strong>Push a crate farther from its nearest goal:</strong> a negative progress reward.</li><li><strong>Make an ordinary move:</strong> a small cost, so wandering forever is not attractive.</li><li><strong>Reach a detected deadlock:</strong> a strong penalty; that training episode ends.</li><li><strong>Repeat the same state-action transition:</strong> a loop penalty; the episode ends and evaluation records the loop.</li></ul><p>These rewards are guidance, not a complete plan. The distance-based crate reward is a simple hint and can be imperfect in puzzles where a crate must temporarily move away from a goal.</p></section>
            <section className="guide-section"><h3>Explore or use what you know?</h3><p>At first, the agent needs to <strong>explore</strong>: it sometimes tries a random legal move to gather experience. At other times it <strong>exploits</strong>: it chooses the move it currently believes is best. The Exploration (ε) setting controls how often it takes a random action. CrateMind gradually lowers this value during training, so the agent usually explores more early and uses what it has learned more later.</p><p>The action values shown in the dashboard are the agent's estimates of future reward for each move. They are <strong>not percentages or probabilities</strong>. A higher value means “this move currently looks more promising to me.”</p></section>
            <section className="guide-section"><h3>Three ways the agents learn</h3><div className="guide-grid algorithm-guide-grid"><div><strong>Q-learning · a score table</strong><span>Stores scores for situations it has seen. It learns toward the best estimated next move, even if it did not actually choose that move.</span></div><div><strong>SARSA · a score table</strong><span>Also stores scores, but learns from the next move it actually chose. That makes its learning follow its real behaviour more closely.</span></div><div><strong>DQN · a neural network</strong><span>Instead of remembering a separate table entry for every board arrangement, a small neural network looks at the board layout and estimates scores for the four moves.</span></div></div><p>Q-learning and SARSA are often easier to learn on small, discrete puzzles like these. DQN can generalize through a neural network, but it is more complicated to train and is not automatically better.</p></section>
            <section className="guide-section"><h3>Why is DQN currently weaker?</h3><p>The current DQN is an intentionally simple <strong>v0.3 baseline</strong>. It updates its neural network immediately after each move using that single recent experience. It does not yet have <strong>experience replay</strong> (a memory that lets it learn from a varied mix of past moves) or a <strong>target network</strong> (a steadier reference for learning targets). Without these stabilizers, consecutive moves are highly related and learning can become noisy or forgetful.</p><p>Those two stabilizers are planned for v0.4. So a weaker DQN result is useful evidence about this early implementation—not proof that neural networks are always worse at Sokoban.</p></section>
            <section className="guide-section"><h3>What do the settings mean?</h3><ul><li><strong>Exploration (ε):</strong> how often the agent tries a random legal move.</li><li><strong>Learning rate (α):</strong> how much Q-learning/SARSA change their stored scores after new feedback. DQN currently uses a fixed Adam learning rate.</li><li><strong>Discount factor (γ):</strong> how much the agent values future rewards compared with immediate rewards.</li></ul></section>
            <section className="guide-section"><h3>How do we know whether it learned?</h3><p>Evaluation runs the selected agent for <strong>30 attempts on the currently selected level</strong>, without exploration and without updating its knowledge. The success rate is the percentage of attempts it solves. Deadlock rate counts attempts that become stuck; timeouts reach the move limit. Comparing agents runs all three on the same level, so the results are fairer to compare.</p><p>Training reward can jump around because exploration sometimes produces bad episodes. A rising reward can be encouraging, but the success rate is the clearest measure of whether the agent can solve the puzzle.</p></section>
          </>}
        </div>
      </section>
    </div>}
    <footer className="footer"><span>CrateMind <b>·</b> Learn by playing <b>·</b> <span className="footer-version">v{__APP_VERSION__}</span></span><span><Gauge size={13}/> {algorithm==="sarsa"?"Tabular SARSA":algorithm==="dqn"?"Deep Q-Network":"Tabular Q-learning"} <b>·</b> Sokoban</span></footer>
  </main>;
}