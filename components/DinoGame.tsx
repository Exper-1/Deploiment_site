"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

type Obstacle = { id: number; z: number; kind: "cactus" | "bird" | "meteor" | "orb"; x: number };
type GameProps = { audioEnabled: boolean; onFinish: (score: number, level: number) => void };

function useSound(enabled: boolean) {
  const context = useRef<AudioContext | null>(null);
  return useCallback((frequency: number, type: OscillatorType, duration: number) => {
    if (!enabled) return;
    const AudioContextClass = window.AudioContext;
    context.current ??= new AudioContextClass();
    const oscillator = context.current.createOscillator();
    const gain = context.current.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.08, context.current.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.current.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(context.current.destination);
    oscillator.start();
    oscillator.stop(context.current.currentTime + duration);
  }, [enabled]);
}

function Runner({ jumping, crouching }: { jumping: boolean; crouching: boolean }) {
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!group.current) return;
    group.current.position.y = jumping ? 1.15 : Math.abs(Math.sin(clock.elapsedTime * 13)) * 0.1;
    group.current.scale.y = crouching ? 0.55 : 1;
    group.current.rotation.z = jumping ? -0.12 : 0;
  });
  return (
    <group ref={group} position={[-1.2, 0, 1]}>
      <mesh position={[0, 0.65, 0]} castShadow><boxGeometry args={[0.8, 0.55, 1.05]} /><meshStandardMaterial color="#b9f45d" roughness={0.65} /></mesh>
      <mesh position={[0.08, 1.08, -0.3]} castShadow><boxGeometry args={[0.52, 0.58, 0.5]} /><meshStandardMaterial color="#d5ff78" roughness={0.6} /></mesh>
      <mesh position={[-0.06, 1.22, -0.56]}><sphereGeometry args={[0.055, 8, 8]} /><meshBasicMaterial color="#141b1a" /></mesh>
      <mesh position={[-0.05, 0.2, -0.2]}><boxGeometry args={[0.22, 0.5, 0.22]} /><meshStandardMaterial color="#719d3d" /></mesh>
      <mesh position={[0.2, 0.2, 0.35]}><boxGeometry args={[0.22, 0.5, 0.22]} /><meshStandardMaterial color="#719d3d" /></mesh>
      <mesh position={[0.47, 0.68, -0.12]} rotation={[0, 0, -0.4]}><boxGeometry args={[0.42, 0.12, 0.16]} /><meshStandardMaterial color="#a8df51" /></mesh>
      <mesh position={[0.12, 0.97, 0.23]} rotation={[0.1, 0, 0.2]}><coneGeometry args={[0.13, 0.22, 4]} /><meshStandardMaterial color="#f0a53a" /></mesh>
      <mesh position={[-0.26, 0.95, 0.18]} rotation={[0.1, 0, 0.2]}><coneGeometry args={[0.13, 0.22, 4]} /><meshStandardMaterial color="#f0a53a" /></mesh>
    </group>
  );
}

function Scenery({ level }: { level: number }) {
  const color = level === 1 ? "#be7956" : level === 2 ? "#a87971" : "#795578";
  const mountains = useMemo(() => Array.from({ length: 14 }, (_, i) => ({
    x: (i % 7) * 4 - 12, z: -13 - Math.floor(i / 7) * 8, h: 2 + (i * 13 % 4),
  })), []);
  return (
    <>
      <color attach="background" args={[level === 1 ? "#edab72" : level === 2 ? "#5d526f" : "#171d3d"]} />
      <fog attach="fog" args={[level === 1 ? "#edab72" : level === 2 ? "#5d526f" : "#171d3d", 14, 43]} />
      <ambientLight intensity={level === 3 ? 0.75 : 1.2} />
      <directionalLight position={[4, 8, 3]} intensity={level === 3 ? 1.3 : 2} castShadow shadow-mapSize={[1024, 1024]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.08, -8]} receiveShadow>
        <planeGeometry args={[200, 200]} /><meshStandardMaterial color={level === 3 ? "#252442" : "#d79565"} roughness={1} />
      </mesh>
      <mesh position={[0, 0.015, -6]}><boxGeometry args={[2.8, 0.05, 200]} /><meshStandardMaterial color={level === 3 ? "#303659" : "#b96e54"} /></mesh>
      {mountains.map((mountain, i) => <mesh key={i} position={[mountain.x, mountain.h / 2 - 0.1, mountain.z]}><coneGeometry args={[2.9, mountain.h, 5]} /><meshStandardMaterial color={color} flatShading /></mesh>)}
      <mesh position={[4.8, 2.4, -10]}><sphereGeometry args={[1.3, 20, 20]} /><meshBasicMaterial color={level === 3 ? "#da66f5" : "#ffda8b"} /></mesh>
      {Array.from({ length: 18 }, (_, i) => <mesh key={`lane-${i}`} position={[0, 0.02, -i * 4]}><boxGeometry args={[0.06, 0.015, 1]} /><meshBasicMaterial color={level === 3 ? "#7f79ff" : "#f7d29a"} /></mesh>)}
    </>
  );
}

function ObstacleMesh({ obstacle }: { obstacle: Obstacle }) {
  if (obstacle.kind === "orb") {
    return <mesh position={[obstacle.x, 0.9, obstacle.z]}>
      <icosahedronGeometry args={[0.3, 1]} /><meshStandardMaterial color="#b9f45d" emissive="#a4eb4b" emissiveIntensity={1.2} />
    </mesh>;
  }
  if (obstacle.kind === "bird") {
    return <group position={[obstacle.x, 1.6, obstacle.z]}>
      <mesh><boxGeometry args={[0.7, 0.3, 0.55]} /><meshStandardMaterial color="#4d345b" /></mesh>
      <mesh position={[0, 0.25, 0.15]}><boxGeometry args={[1.25, 0.1, 0.16]} /><meshStandardMaterial color="#e98b5e" /></mesh>
      <mesh position={[-0.25, -0.12, 0]}><coneGeometry args={[0.08, 0.24, 4]} /><meshStandardMaterial color="#edcf87" /></mesh>
    </group>;
  }
  if (obstacle.kind === "meteor") {
    return <mesh position={[obstacle.x, 0.65, obstacle.z]} rotation={[0.3, 0.5, 0]} castShadow>
      <dodecahedronGeometry args={[0.55, 0]} /><meshStandardMaterial color="#e46b58" emissive="#a1272b" emissiveIntensity={0.7} flatShading />
    </mesh>;
  }
  return <group position={[obstacle.x, 0, obstacle.z]}>
    <mesh position={[0, 0.65, 0]} castShadow><cylinderGeometry args={[0.22, 0.3, 1.3, 5]} /><meshStandardMaterial color="#52754a" flatShading /></mesh>
    <mesh position={[0.3, 0.48, 0]} rotation={[0, 0, -0.45]}><cylinderGeometry args={[0.12, 0.16, 0.6, 5]} /><meshStandardMaterial color="#52754a" flatShading /></mesh>
    <mesh position={[-0.3, 0.8, 0]} rotation={[0, 0, 0.4]}><cylinderGeometry args={[0.12, 0.16, 0.55, 5]} /><meshStandardMaterial color="#52754a" flatShading /></mesh>
  </group>;
}

function Boss({ active, health }: { active: boolean; health: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.position.y = 2.4 + Math.sin(clock.elapsedTime * 2) * 0.25;
  });
  if (!active) return null;
  return <group ref={ref} position={[1.5, 2.4, -10]} rotation={[0, -0.4, 0]}>
    <mesh castShadow><boxGeometry args={[2.5, 0.8, 1]} /><meshStandardMaterial color="#464d72" metalness={0.8} roughness={0.25} /></mesh>
    <mesh position={[0, 0.58, -0.25]}><boxGeometry args={[0.75, 0.62, 0.65]} /><meshStandardMaterial color="#68749c" metalness={0.7} /></mesh>
    <mesh position={[-0.18, 0.65, -0.58]}><sphereGeometry args={[0.08]} /><meshBasicMaterial color="#ff547d" /></mesh>
    <mesh position={[0.18, 0.65, -0.58]}><sphereGeometry args={[0.08]} /><meshBasicMaterial color="#ff547d" /></mesh>
    <mesh position={[0.1, 0.05, 0.7]}><boxGeometry args={[0.16, 0.12, 1.3]} /><meshStandardMaterial color="#a8f561" emissive="#a8f561" /></mesh>
    <mesh position={[0, 1.2, 0]}><boxGeometry args={[2.4, 0.1, 0.08]} /><meshBasicMaterial color="#201923" /></mesh>
    <mesh position={[-1.2 + health * 0.012, 1.2, 0.06]}><boxGeometry args={[health * 0.024, 0.08, 0.04]} /><meshBasicMaterial color="#b9f45d" /></mesh>
  </group>;
}

function World({ audioEnabled, onFinish, onScore }: {
  audioEnabled: boolean;
  onFinish: (score: number, level: number) => void;
  onScore: (score: number, level: number, boss: boolean) => void;
}) {
  const [obstacles, setObstacles] = useState<Obstacle[]>([]);
  const obstaclesRef = useRef<Obstacle[]>([]);
  const [jumping, setJumping] = useState(false);
  const [crouching, setCrouching] = useState(false);
  const [bossActive, setBossActive] = useState(false);
  const [bossHealth, setBossHealth] = useState(100);
  const scoreRef = useRef(0);
  const speedRef = useRef(7);
  const spawnRef = useRef(0);
  const elapsedRef = useRef(0);
  const nextId = useRef(0);
  const aliveRef = useRef(true);
  const jumpTimer = useRef(0);
  const jumpCount = useRef(0);
  const bossRef = useRef(false);
  const bossDeadline = useRef(0);
  const sound = useSound(audioEnabled);
  const [level, setLevel] = useState(1);
  const levelRef = useRef(1);

  const jump = useCallback(() => {
    if (!aliveRef.current) return;
    if (jumpCount.current >= (levelRef.current >= 3 ? 2 : 1)) return;
    jumpCount.current += 1;
    jumpTimer.current = 0.72;
    setJumping(true);
    sound(520, "sine", 0.18);
  }, [sound]);

  useEffect(() => {
    const keyDown = (event: KeyboardEvent) => {
      if (["Space", "ArrowUp"].includes(event.code)) {
        event.preventDefault();
        if (!event.repeat) jump();
      }
      if (event.code === "ArrowDown") { event.preventDefault(); setCrouching(true); }
    };
    const keyUp = (event: KeyboardEvent) => { if (event.code === "ArrowDown") setCrouching(false); };
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    return () => { window.removeEventListener("keydown", keyDown); window.removeEventListener("keyup", keyUp); };
  }, [jump]);

  useFrame((_, delta) => {
    if (!aliveRef.current) return;
    elapsedRef.current += delta;
    scoreRef.current += delta * speedRef.current * 2;
    const score = Math.floor(scoreRef.current);
    const nextLevel = score >= 2000 ? 3 : score >= 900 ? 2 : 1;
    if (nextLevel !== levelRef.current) {
      levelRef.current = nextLevel;
      setLevel(nextLevel);
      sound(760, "triangle", 0.4);
    }
    speedRef.current = 7 + (nextLevel - 1) * 2 + score / 1400;
    const boss = score >= 1000 && Math.floor(score / 1000) > Math.floor((score - delta * speedRef.current * 2) / 1000);
    if (boss && !bossRef.current) {
      bossRef.current = true;
      setBossActive(true);
      bossDeadline.current = Math.floor(score / 1000) * 1000 + 180;
      setBossHealth(100);
    }
    if (bossRef.current && score > bossDeadline.current) {
      bossRef.current = false;
      setBossActive(false);
    }
    spawnRef.current -= delta;
    if (spawnRef.current <= 0) {
      spawnRef.current = Math.max(0.65, 1.5 - nextLevel * 0.2) + Math.random() * 0.55;
      const kind = bossRef.current && Math.random() < 0.45
        ? "orb"
        : nextLevel >= 2 && Math.random() < 0.24 ? "meteor" : Math.random() < 0.3 ? "bird" : "cactus";
      const obstacle: Obstacle = { id: nextId.current++, z: -24, kind, x: -0.1 + Math.random() * 1.4 };
      obstaclesRef.current = [...obstaclesRef.current, obstacle];
      setObstacles(obstaclesRef.current);
    }
    let collision = false;
    let collectedOrb = false;
    const updated = obstaclesRef.current.map((obstacle) => ({
      ...obstacle,
      z: obstacle.z + delta * speedRef.current,
    })).filter((obstacle) => {
      if (obstacle.z > 0.45 && obstacle.z < 1.5) {
        if (obstacle.kind === "orb") {
          collectedOrb = true;
          scoreRef.current += 40;
          return false;
        }
        const avoided = jumping || (crouching && obstacle.kind === "bird");
        if (!avoided) collision = true;
      }
      return obstacle.z < 6;
    });
    obstaclesRef.current = updated;
    setObstacles(updated);
    if (collectedOrb) {
      setBossHealth((health) => Math.max(0, health - 25));
      sound(840, "sine", 0.18);
    }
    if (collision) {
      aliveRef.current = false;
      sound(110, "sawtooth", 0.55);
      onFinish(score, levelRef.current);
    }
    if (jumping) {
      jumpTimer.current -= delta;
      if (jumpTimer.current <= 0) {
        setJumping(false);
        jumpCount.current = 0;
      }
    }
    onScore(score, nextLevel, bossRef.current);
    if (bossRef.current && bossHealth <= 0) {
      bossRef.current = false;
      setBossActive(false);
      scoreRef.current += 260;
      setBossHealth(100);
      sound(920, "triangle", 0.45);
    }
  });

  return (
    <>
      <Scenery level={level} />
      <Runner jumping={jumping} crouching={crouching} />
      {obstacles.map((obstacle) => <ObstacleMesh key={obstacle.id} obstacle={obstacle} />)}
      <Boss active={bossActive} health={bossHealth} />
      <EffectComposer><Bloom intensity={level === 3 ? 0.65 : 0.25} luminanceThreshold={0.6} /><Vignette eskil={false} offset={0.15} darkness={0.48} /></EffectComposer>
    </>
  );
}

export default function DinoGame({ audioEnabled, onFinish }: GameProps) {
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [boss, setBoss] = useState(false);
  const [finished, setFinished] = useState(false);
  const [runId, setRunId] = useState(0);
  const handleFinish = useCallback((finalScore: number, finalLevel: number) => {
    setFinished(true);
    onFinish(finalScore, finalLevel);
  }, [onFinish]);
  const handleScore = useCallback((nextScore: number, nextLevel: number, bossActive: boolean) => {
    setScore(nextScore);
    setLevel(nextLevel);
    setBoss(bossActive);
  }, []);
  return (
    <div className="game-container" onPointerDown={(event) => {
      const target = event.target as HTMLElement;
      if (target.closest("button")) return;
      window.dispatchEvent(new KeyboardEvent("keydown", { code: "Space" }));
    }}>
      <div className="game-hud"><div><span>SCORE</span><b>{String(score).padStart(6, "0")}</b></div><div className="level-chip">NIVEAU {level}</div><div><span>MONDE</span><b>{level === 1 ? "DÉSERT" : level === 2 ? "CANYON" : "NÉON"}</b></div></div>
      {boss && <div className="boss-alert">⚠ MÉCHA-PTERODACTYLE — RÉCUPÈRE LES ORBES !</div>}
      <Canvas shadows camera={{ position: [0, 5.3, 9.5], fov: 48 }} onCreated={({ gl }) => { gl.setClearColor("#edab72"); }}>
        <World key={runId} audioEnabled={audioEnabled} onFinish={handleFinish} onScore={handleScore} />
      </Canvas>
      <div className="game-help"><span>ESPACE / ↑ / CLIC <b>SAUTER</b></span><span>↓ <b>S’ACCROUPIR</b></span><span>DOUBLE SAUT AU NIVEAU 3</span></div>
      <button className="mobile-jump" aria-label="Sauter" onClick={() => window.dispatchEvent(new KeyboardEvent("keydown", { code: "Space" }))}>SAUTER ↑</button>
      {finished && <div className="game-over"><span className="eyebrow">FIN DE COURSE</span><strong>{score.toLocaleString("fr-FR")}</strong><span>POINTS · NIVEAU {level}</span><button className="primary-button" onClick={() => { setFinished(false); setScore(0); setLevel(1); setBoss(false); setRunId((id) => id + 1); }}>REPRENDRE LA COURSE <span>↗</span></button></div>}
    </div>
  );
}
