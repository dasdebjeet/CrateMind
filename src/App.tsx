import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, ContactShadows, Float } from "@react-three/drei";
import { Activity, Bot, Box, BrainCircuit, Undo2, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, CircleHelp, Cpu, Gauge, Monitor, Moon, Pause, Play, RotateCcw, Sparkles, Sun, Trophy, UserRound } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { LEVELS } from "./game/levels";
import { SokobanEnvironment } from "./game/environment";
import { QLearningAgent } from "./rl/qLearning";
import { SarsaAgent } from "./rl/sarsa";
import { DqnAgent } from "./rl/dqn/agent";
import { encodeDqnState } from "./rl/dqn/stateEncoder";
import type { AgentDecision } from "./rl/qLearning";
import { evaluateAgent, evaluateDqnAgent, type AgentEvaluation } from "./rl/evaluation";
import type { Action, Position } from "./game/types";

type ThemePreference = "light" | "dark" | "system";

function Block({ position, color, height = 0.55, emissive = "#000000" }: { position: [number, number, number]; color: string; height?: number; emissive?: string }) {
  return <mesh position={position} castShadow receiveShadow>
    <boxGeometry args={[0.86, height, 0.86]} />
    <meshStandardMaterial color={color} roughness={0.72} emissive={emissive} />
  </mesh>;
}

function Scene({ level, player, crates, theme }: { level: typeof LEVELS[number]; player: Position; crates: Position[]; theme: "light" | "dark" }) {
  const dark = theme === "dark";
  const offsetX = level.width / 2, offsetZ = level.height / 2;
  const pos = (p: Position): [number, number, number] => [p.x - offsetX + 0.5, 0, p.y - offsetZ + 0.5];
  return <>
    <color attach="background" args={[dark ? "#101112" : "#f7f7f8"]} />
    <fog attach="fog" args={[dark ? "#0d1210" : "#e8eee9", 12, 25]} />
    <ambientLight intensity={dark ? 0.8 : 1.15} />
    <directionalLight position={[5, 10, 6]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} />
    <pointLight position={[-5, 4, -4]} intensity={dark ? 24 : 12} color={dark ? "#935bfd" : "#7650e8"} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.16, 0]} receiveShadow>
      <planeGeometry args={[level.width + 2, level.height + 2]} />
      <meshStandardMaterial color={dark ? "#1a1b1e" : "#e9e9ed"} roughness={0.95} />
    </mesh>
    {Array.from({ length: level.height }, (_, y) => Array.from({ length: level.width }, (_, x) => {
      const wall = level.walls.some(w => w.x === x && w.y === y);
      const goal = level.goals.some(g => g.x === x && g.y === y);
      return <group key={`${x}-${y}`}>
        <Block position={[x - offsetX + 0.5, -0.04, y - offsetZ + 0.5]} color={goal ? (dark ? "#35234f" : "#eee5ff") : (dark ? "#25262b" : "#e1e1e7")} height={0.12} emissive={goal ? (dark ? "#935bfd" : "#7650e8") : "#000000"} />
        {wall && <Block position={[x - offsetX + 0.5, 0.48, y - offsetZ + 0.5]} color={dark ? "#3b344b" : "#b8add2"} height={1.1} />}
        {goal && <mesh position={[x - offsetX + 0.5, 0.035, y - offsetZ + 0.5]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.22, 0.34, 32]} /><meshBasicMaterial color={dark ? "#b78bff" : "#935bfd"} />
        </mesh>}
      </group>;
    }))}
    {crates.map((p, i) => <group key={i}><Block position={[...pos(p).slice(0,1), 0.45, pos(p)[2]] as [number,number,number]} color={dark ? "#ff8eaa" : "#f06c91"} height={0.76} /><mesh position={[p.x-offsetX+0.5,0.85,p.y-offsetZ+0.5]}><boxGeometry args={[0.34,0.025,0.34]} /><meshStandardMaterial color={dark ? "#ffd0e1" : "#fff0f4"} /></mesh></group>)}
    <Float speed={2} floatIntensity={0.08}>
      <group position={[player.x-offsetX+0.5,0.42,player.y-offsetZ+0.5]}>
        <mesh castShadow><capsuleGeometry args={[0.27,0.35,5,12]} /><meshStandardMaterial color={dark ? "#935bfd" : "#7650e8"} roughness={0.35} metalness={0.18} emissive={dark ? "#39205f" : "#d9caff"} emissiveIntensity={0.22} /></mesh>
        <mesh position={[0,0.16,0.235]}><sphereGeometry args={[0.055,12,12]} /><meshBasicMaterial color="#171018" /></mesh>
      </group>
    </Float>
    <ContactShadows position={[0,-0.12,0]} opacity={0.35} blur={2.5} scale={18} />
    <OrbitControls enablePan={false} minPolarAngle={0.55} maxPolarAngle={1.35} minDistance={7} maxDistance={15} />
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
  const [animationSpeed, setAnimationSpeed] = useState(260);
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
  const dqnDecisionCountRef = useRef(0);
  const episodeRewardRef = useRef(0);
  const trainingParamsRef = useRef({ alpha, gamma, epsilon });
  trainingParamsRef.current = { alpha, gamma, epsilon };
  const [theme, setTheme] = useState<ThemePreference>(() => {
    const saved = window.localStorage.getItem("cratemind.theme");
    return saved === "light" || saved === "dark" || saved === "system" ? saved : "system";
  });
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">("dark");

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

  useEffect(() => { window.localStorage.setItem("cratemind.unlocked-level", String(unlockedLevel)); }, [unlockedLevel]);

  const completeLevel = useCallback((index: number) => {
    setUnlockedLevel(current => Math.max(current, Math.min(index + 1, LEVELS.length - 1)));
  }, []);

  const sync = useCallback(() => setSnapshot({ player: { ...env.player }, crates: env.crates.map(p => ({ ...p })), steps: env.steps, solved: env.solved, deadlocked: env.deadlocked }), [env]);
  const move = useCallback((action: Action) => {
    if (mode !== "human" || snapshot.solved || snapshot.deadlocked) return;
    const result = env.step(action); setLastReward(result.reward); if (result.solved) completeLevel(levelIndex); sync();
  }, [env, mode, snapshot.solved, snapshot.deadlocked, sync, completeLevel, levelIndex]);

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
      const map: Record<string, Action> = { ArrowUp: "up", w: "up", ArrowDown: "down", s: "down", ArrowLeft: "left", a: "left", ArrowRight: "right", d: "right" };
      const action = map[event.key];
      if (action) { event.preventDefault(); move(action); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [move, undo]);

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
            if (result.solved) completeLevel(levelIndex);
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
            dqnDecisionCountRef.current = 0;
            episodeRewardRef.current = 0;
            setEnv(fresh);
            setSnapshot({ player: { ...fresh.player }, crates: fresh.crates.map(p => ({ ...p })), steps: 0, solved: false, deadlocked: fresh.deadlocked });
            setLastReward(0);
          }
          const trainingEnv = trainingEnvRef.current;
          if (!trainingEnv) { inFlight = false; return; }
          const state = encodeDqnState(trainingEnv.level, trainingEnv.player, trainingEnv.crates);
          const decision = dqnAgent.decideAction(state, true, trainingEnv.getLegalActions());
          const result = trainingEnv.step(decision.action);
          const nextState = encodeDqnState(trainingEnv.level, trainingEnv.player, trainingEnv.crates);
          dqnDecisionCountRef.current += 1;
          const done = result.solved || result.deadlocked || dqnDecisionCountRef.current >= 180;
          try {
            await dqnAgent.learn(state, decision.action, result.reward, nextState, done, trainingEnv.getLegalActions());
          } catch {
            inFlight = false;
            if (!cancelled) setTraining(false);
            return;
          }
          if (cancelled) { inFlight = false; return; }
          episodeRewardRef.current += result.reward;
          setSelectedDecision(decision);
          setLastReward(result.reward);
          setSnapshot({ player: { ...trainingEnv.player }, crates: trainingEnv.crates.map(p => ({ ...p })), steps: trainingEnv.steps, solved: trainingEnv.solved, deadlocked: trainingEnv.deadlocked });
          if (result.solved) completeLevel(levelIndex);
          if (done) {
            const completedReward = episodeRewardRef.current;
            setEpisodes(value => value + 1);
            setHistory(current => [...current.slice(-39), { episode: (current[current.length - 1]?.episode ?? 0) + 1, reward: completedReward }]);
            dqnAgent.epsilon = Math.max(0.03, dqnAgent.epsilon * 0.992);
            setEpsilon(dqnAgent.epsilon);
            trainingEnvRef.current = null;
            dqnDecisionCountRef.current = 0;
            inFlight = false;
            schedule(16);
          } else {
            inFlight = false;
            schedule(animationSpeed);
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
        if (result.solved) completeLevel(levelIndex);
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

    const timer = window.setInterval(() => {
      // One transition per tick keeps the learning environment visible on the board.
      if (!trainingEnvRef.current) {
        trainingEnvRef.current = new SokobanEnvironment(LEVELS[levelIndex]);
        episodeRewardRef.current = 0;
        const fresh = trainingEnvRef.current;
        setEnv(fresh);
        setSnapshot({ player: { ...fresh.player }, crates: fresh.crates.map(p => ({ ...p })), steps: 0, solved: false, deadlocked: fresh.deadlocked });
        setLastReward(0);
      }
      const trainingEnv = trainingEnvRef.current;
      if (!trainingEnv) return;
      const state = trainingEnv.getState();
      const decision = algorithm === "sarsa"
        ? (sarsaNextDecisionRef.current ?? agent.decideAction(state, true, trainingEnv.getLegalActions()))
        : agent.decideAction(state, true, trainingEnv.getLegalActions());
      sarsaNextDecisionRef.current = null;
      const action = decision.action;
      const result = trainingEnv.step(action);
      if (algorithm === "sarsa") {
        const done = result.solved || result.deadlocked || trainingEnv.steps >= 180;
        const nextDecision = done ? null : agent.decideAction(result.state, true, trainingEnv.getLegalActions());
        sarsaAgent.learnOnPolicy(state, action, result.reward, result.state, nextDecision?.action ?? null, done);
        sarsaNextDecisionRef.current = nextDecision;
      } else {
        agent.learn(state, action, result.reward, result.state, result.solved || result.deadlocked, trainingEnv.getLegalActions());
      }
      episodeRewardRef.current += result.reward;
      setSelectedDecision(decision);
      setLastReward(result.reward);
      setSnapshot({ player: { ...trainingEnv.player }, crates: trainingEnv.crates.map(p => ({ ...p })), steps: trainingEnv.steps, solved: trainingEnv.solved, deadlocked: trainingEnv.deadlocked });
      if (result.solved) completeLevel(levelIndex);
      if (result.solved || result.deadlocked || trainingEnv.steps >= 180) {
        const completedReward = episodeRewardRef.current;
        setEpisodes(v => v + 1);
        setHistory(h => [...h.slice(-39), { episode: (h[h.length - 1]?.episode ?? 0) + 1, reward: completedReward }]);
        agent.epsilon = Math.max(0.03, agent.epsilon * 0.992);
        setEpsilon(agent.epsilon);
        trainingEnvRef.current = null;
        sarsaNextDecisionRef.current = null;
      }
    }, animationSpeed);
    return () => window.clearInterval(timer);
  }, [training, trainingMode, animationSpeed, agent, algorithm, dqnAgent, levelIndex, completeLevel]);

  useEffect(() => {
    if (!aiPlaying || training) return;
    const timer = window.setInterval(() => {
      if (env.solved || env.deadlocked || env.steps >= 180) {
        setAiPlaying(false);
        return;
      }
      const action = algorithm === "dqn"
        ? dqnAgent.chooseAction(encodeDqnState(env.level, env.player, env.crates), false, env.getLegalActions())
        : agent.chooseAction(env.getState(), false, env.getLegalActions());
      const result = env.step(action);
      setLastReward(result.reward);
      sync();
      if (result.solved) completeLevel(levelIndex);
      if (result.solved || result.deadlocked || env.steps >= 180) setAiPlaying(false);
    }, 420);
    return () => window.clearInterval(timer);
  }, [aiPlaying, training, env, agent, algorithm, dqnAgent, sync, completeLevel, levelIndex]);

  const reset = () => { setTraining(false); setAiPlaying(false); trainingEnvRef.current = null; dqnDecisionCountRef.current = 0; episodeRewardRef.current = 0; sarsaNextDecisionRef.current = null; setSelectedDecision(null); const next = new SokobanEnvironment(LEVELS[levelIndex]); setEnv(next); setSnapshot({ player: next.player, crates: next.crates, steps: 0, solved: false, deadlocked: next.deadlocked }); setLastReward(0); };
  const changeLevel = (index: number) => { if (index < 0 || index > unlockedLevel) return; trainingEnvRef.current = null; dqnDecisionCountRef.current = 0; episodeRewardRef.current = 0; sarsaNextDecisionRef.current = null; setSelectedDecision(null); setLevelIndex(index); const next = new SokobanEnvironment(LEVELS[index]); setEnv(next); setSnapshot({ player: next.player, crates: next.crates, steps: 0, solved: false, deadlocked: next.deadlocked }); setTraining(false); setAiPlaying(false); };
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
      <div className="top-status"><span className="status-dot"/><span>Ready to play</span><span className="version">Preview</span></div>
      <div className="theme-switch" role="group" aria-label="Color theme">{([["light",Sun,"Light"],["dark",Moon,"Dark"],["system",Monitor,"System"]] as const).map(([value,Icon,label])=><button key={value} type="button" className={theme===value?"theme-option selected":"theme-option"} onClick={()=>setTheme(value)} aria-label={`${label} theme`} aria-pressed={theme===value} title={`${label} theme`}><Icon size={15}/><span>{label}</span></button>)}</div><button className="icon-button" title="About CrateMind" aria-label="About CrateMind"><CircleHelp size={18}/></button>
    </header>
    <section className="hero-row"><div><div className="eyebrow"><Sparkles size={13}/> A hands-on reinforcement learning lab</div><h1>Push. Learn. <span>Adapt. Conquer.</span></h1><p>Every move is a decision. Every crate is a lesson. Train an agent to master the board.</p></div><div className="hero-stats"><div><span>Episodes</span><strong>{episodes.toLocaleString()}</strong></div><div><span>{algorithm === "dqn" ? "Network parameters" : "Learned states"}</span><strong>{qCount.toLocaleString()}</strong></div><div><span>Last reward</span><strong className={lastReward >= 0 ? "positive" : ""}>{lastReward.toFixed(1)}</strong></div></div></section>
    <section className="workspace">
      <div className="game-column">
        <div className="panel game-panel">
          <div className="panel-head"><div><span className="panel-kicker">Game board</span><h2>{LEVELS[levelIndex].name}</h2></div><div className="level-select" aria-label={`Unlocked ${unlockedLevel + 1} of ${LEVELS.length} levels`}>{LEVELS.map((l,i)=><button key={l.id} className={i===levelIndex?"level active":"level"} onClick={()=>changeLevel(i)} disabled={i>unlockedLevel} aria-label={i>unlockedLevel?`Level ${i+1} locked`:`Play level ${i+1}: ${l.name}`} title={i>unlockedLevel?"Complete the previous level to unlock":l.name}>{i>unlockedLevel?"🔒":String(i+1).padStart(2,"0")}</button>)}</div></div>
          <div className="scene-wrap"><Canvas shadows camera={{position:[7,8,9],fov:42}}><Scene level={LEVELS[levelIndex]} player={snapshot.player} crates={snapshot.crates} theme={resolvedTheme}/></Canvas><div className="scene-tag"><span className="status-dot"/> {training?(trainingMode==="fast"?"Fast training · board paused":"Training · animated"):mode==="human"?"Your turn":aiPlaying?"Agent playing":"Agent ready"}</div>{snapshot.solved&&<div className="win-banner"><Trophy size={19}/> Puzzle solved{levelIndex<LEVELS.length-1&&<button className="next-level-button" onClick={()=>changeLevel(levelIndex+1)}>Next level <ChevronRight size={14}/></button>}</div>}{snapshot.deadlocked&&<div className="deadlock-banner"><Box size={19}/> Crate stuck · reset the board</div>}</div>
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
              {[{value:500,label:"0.5×"},{value:260,label:"1×"},{value:100,label:"2.5×"}].map(option=><button key={option.value} type="button" className={animationSpeed===option.value?"speed-button selected":"speed-button"} aria-pressed={animationSpeed===option.value} onClick={()=>setAnimationSpeed(option.value)}>{option.label}</button>)}
            </div>}
            {trainingMode==="fast"&&<small className="training-mode-note">Fast learning · yields between episodes · board playback paused</small>}
          </div>
          <div className="parameter"><div><label>Exploration <em>ε</em></label><strong>{epsilon.toFixed(2)}</strong></div><input type="range" min="0.03" max="1" step="0.01" value={epsilon} onChange={e=>{const value=Number(e.target.value);if(algorithm==="dqn")dqnAgent.epsilon=value;else agent.epsilon=value;setEpsilon(value)}}/><small>How often the agent tries a random action.</small></div>
          {algorithm!=="dqn"&&<div className="parameter"><div><label>Learning rate <em>α</em></label><strong>{alpha.toFixed(2)}</strong></div><input type="range" min="0.01" max="1" step="0.01" value={alpha} onChange={e=>{const value=Number(e.target.value);agent.alpha=value;setAlpha(value)}}/><small>How strongly new information updates its knowledge.</small></div>}{algorithm==="dqn"&&<div className="parameter"><div><label>Optimizer</label><strong>Adam · 0.001</strong></div><small>DQN v0.3 uses a fixed baseline learning rate; optimizer tuning is deferred until the replay/target-network milestone.</small></div>}
          <div className="parameter"><div><label>Discount factor <em>γ</em></label><strong>{gamma.toFixed(2)}</strong></div><input type="range" min="0" max="0.99" step="0.01" value={gamma} onChange={e=>{const value=Number(e.target.value);if(algorithm==="dqn")dqnAgent.gamma=value;else agent.gamma=value;setGamma(value)}}/><small>How much future rewards matter right now.</small></div>
        </div>
        <div className="panel chart-panel"><div className="panel-head"><div><span className="panel-kicker">Learning progress</span><h3><Activity size={16}/> Episode rewards</h3></div><span className="chart-unit">Reward</span></div><div className="chart-area">{history.length?<ResponsiveContainer width="100%" height="100%"><AreaChart data={history}><defs><linearGradient id="rewardFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#55d9a5" stopOpacity={0.3}/><stop offset="100%" stopColor="#55d9a5" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#23322b" strokeDasharray="3 5" vertical={false}/><XAxis dataKey="episode" tick={{fill:"#718078",fontSize:10}} axisLine={false} tickLine={false}/><YAxis tick={{fill:"#718078",fontSize:10}} axisLine={false} tickLine={false} width={30}/><Tooltip contentStyle={{background:"#111a16",border:"1px solid #2c4036",borderRadius:8,color:"#e6f1eb"}}/><Area type="monotone" dataKey="reward" stroke="#55d9a5" fill="url(#rewardFill)" strokeWidth={2} /></AreaChart></ResponsiveContainer>:<div className="empty-chart"><Activity size={22}/><span>Start training to see the agent learn</span></div>}</div><div className="evaluation-controls"><div className="evaluation-actions"><button className="subtle-button" onClick={runEvaluation} disabled={training || aiPlaying}><Activity size={14}/> Evaluate {algorithm==="sarsa"?"SARSA":algorithm==="dqn"?"DQN":"Q-learning"} · 30 runs on this level</button><button className="subtle-button" onClick={runComparison} disabled={training || aiPlaying}><Activity size={14}/> Compare agents on this level</button></div>{evaluation&&<div className="evaluation-results"><div><strong>{Math.round(evaluation.successRate*100)}%</strong><span>Success rate</span></div><div><strong>{evaluation.averageMovesWhenSolved.toFixed(1)}</strong><span>Avg. moves solved</span></div><div><strong>{Math.round(evaluation.deadlockRate*100)}%</strong><span>Deadlock rate</span></div><div><strong>{evaluation.timedOut}</strong><span>Timed out</span></div><small>{evaluation.episodes} greedy episodes · avg reward {evaluation.averageReward.toFixed(1)}</small></div>}{comparison&&<div className="comparison-results"><div className="comparison-heading"><strong>Algorithm comparison</strong><small>30 greedy episodes each · {LEVELS[levelIndex].name}</small></div><div className="comparison-grid"><div><b>Q-learning</b><strong>{Math.round(comparison.qLearning.successRate*100)}%</strong><small>{comparison.qLearning.solved}/{comparison.qLearning.episodes} solved</small></div><div><b>SARSA</b><strong>{Math.round(comparison.sarsa.successRate*100)}%</strong><small>{comparison.sarsa.solved}/{comparison.sarsa.episodes} solved</small></div><div><b>DQN</b><strong>{Math.round(comparison.dqn.successRate*100)}%</strong><small>{comparison.dqn.solved}/{comparison.dqn.episodes} solved</small></div></div><div className="comparison-foot"><span>Deadlock Q/SARSA/DQN: {Math.round(comparison.qLearning.deadlockRate*100)}% / {Math.round(comparison.sarsa.deadlockRate*100)}% / {Math.round(comparison.dqn.deadlockRate*100)}%</span><span>Avg. solved moves Q/SARSA/DQN: {comparison.qLearning.averageMovesWhenSolved.toFixed(1)} / {comparison.sarsa.averageMovesWhenSolved.toFixed(1)} / {comparison.dqn.averageMovesWhenSolved.toFixed(1)}</span></div></div>}</div></div>
        <div className="panel q-panel"><div className="panel-head"><div><span className="panel-kicker">Current position</span><h3><Cpu size={16}/> Action values · Q(s,a)</h3></div><span className="chart-unit">{algorithm === "dqn" ? "Neural network" : "Q-table"}</span></div><div className="q-bars">{(["UP","RIGHT","DOWN","LEFT"] as const).map((name,i)=><div className="q-row" key={name}><span>{name}</span><div className="q-track"><i style={{width:`${Math.max(3,Math.min(100,(qValues[[0,3,1,2][i]]+2)/5*100))}%`}}/></div><b>{qValues[[0,3,1,2][i]].toFixed(2)}</b></div>)}</div><p className="q-note">Higher Q-values mean the agent expects more long-term reward from that action.</p>{selectedDecision&&<div className="decision-summary"><div className="decision-head"><span>Latest decision</span><b className={selectedDecision.mode}>{selectedDecision.mode==="explore"?"Exploration":"Exploitation"}</b></div><div className="decision-action"><strong>{selectedDecision.action.toUpperCase()}</strong><span>Q-value {selectedDecision.qValue.toFixed(2)}</span></div><p>{selectedDecision.mode==="explore"?"The agent tried a random action to gather experience.":"The agent selected its highest-valued action based on current knowledge."}{selectedDecision.mode==="explore"?" Its current best-known action is "+selectedDecision.bestAction.toUpperCase()+" ("+selectedDecision.bestQValue.toFixed(2)+").":""}</p><div className="decision-alternatives"><span>Other options</span>{selectedDecision.alternatives.slice(0,2).map(item=><small key={item.action}>{item.action.toUpperCase()} · {item.value.toFixed(2)}</small>)}</div></div>}</div>
      </aside>
    </section>
    <footer className="footer"><span>CrateMind <b>·</b> Learn by playing</span><span><Gauge size={13}/> {algorithm==="sarsa"?"Tabular SARSA":algorithm==="dqn"?"Deep Q-Network":"Tabular Q-learning"} <b>·</b> Sokoban</span></footer>
  </main>;
}