"use client";

import dynamic from "next/dynamic";
import { FormEvent, useCallback, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { fetchLeaderboard, saveScore, type ScoreEntry } from "@/lib/scores";
import { getSupabase } from "@/lib/supabase";

const DinoGame = dynamic(() => import("@/components/DinoGame"), {
  ssr: false,
  loading: () => <div className="game-loading">Préparation de la piste…</div>,
});

type Screen = "home" | "game" | "profile";
type AuthMode = "login" | "signup";

const localKey = "dino-rush-guest";

export default function Home() {
  const [screen, setScreen] = useState<Screen>("home");
  const [authMode, setAuthMode] = useState<AuthMode>("signup");
  const [user, setUser] = useState<User | null>(null);
  const [guestName, setGuestName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [best, setBest] = useState(0);
  const [leaderboard, setLeaderboard] = useState<ScoreEntry[]>([]);
  const [audioEnabled, setAudioEnabled] = useState(true);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const saved = window.localStorage.getItem(localKey);
      if (!saved) return;
      try {
        const parsed = JSON.parse(saved) as { name?: string; best?: number };
        setGuestName(parsed.name ?? "");
        setBest(parsed.best ?? 0);
      } catch {
        window.localStorage.removeItem(localKey);
      }
    });
    const supabase = getSupabase();
    if (!supabase) return () => { active = false; };
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const loadLeaderboard = useCallback(async () => {
    try {
      setLeaderboard(await fetchLeaderboard());
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Classement indisponible.");
    }
  }, []);

  const handleAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    const supabase = getSupabase();
    if (!supabase) {
      setMessage("Ajoutez vos clés Supabase dans .env.local pour activer les comptes.");
      return;
    }
    setBusy(true);
    try {
      if (authMode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { username: username.trim() } },
        });
        if (error) throw error;
        setMessage("Compte créé. Vérifiez votre boîte mail pour confirmer l’inscription.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        setMessage("Connexion réussie. Bonne course !");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Une erreur est survenue.");
    } finally {
      setBusy(false);
    }
  };

  const startGuest = () => {
    const name = guestName.trim() || "Coureur invité";
    setGuestName(name);
    window.localStorage.setItem(localKey, JSON.stringify({ name, best }));
    setMessage("");
    setScreen("game");
  };

  const finishRun = async (finalScore: number, finalLevel: number) => {
    setScore(finalScore);
    setLevel(finalLevel);
    setBest((current) => {
      const next = Math.max(current, finalScore);
      if (!user) {
        window.localStorage.setItem(
          localKey,
          JSON.stringify({ name: guestName || "Coureur invité", best: next }),
        );
      }
      return next;
    });
    if (user) {
      try {
        const name = String(user.user_metadata.username || user.email?.split("@")[0] || "Coureur");
        await saveScore(user.id, name, finalScore, finalLevel);
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Score non sauvegardé.");
      }
    }
  };

  const displayName = user
    ? String(user.user_metadata.username || user.email?.split("@")[0] || "Coureur")
    : guestName || "Invité";

  return (
    <main className="app-shell">
      <header className="topbar">
        <button className="wordmark" onClick={() => setScreen("home")} aria-label="Accueil">
          <span className="brand-mark">D</span> DINO<span className="brand-slash">{"//"}</span>RUSH
        </button>
        <div className="top-actions">
          <button className="sound-button" onClick={() => setAudioEnabled((value) => !value)}>
            {audioEnabled ? "♪ SON ACTIVÉ" : "♪ SON COUPÉ"}
          </button>
          {user ? (
            <button className="profile-link" onClick={() => { setScreen("profile"); void loadLeaderboard(); }}>
              {displayName} <span className="avatar">{displayName.slice(0, 1).toUpperCase()}</span>
            </button>
          ) : (
            <span className="guest-label">MODE ARCADE</span>
          )}
        </div>
      </header>

      {screen === "home" && (
        <section className="landing">
          <div className="hero-copy">
            <div className="eyebrow"><span className="pulse-dot" /> RUN INFINI · BOSS · 3D</div>
            <h1>Le désert<br />n’attend <span>personne.</span></h1>
            <p className="hero-intro">
              Saute, esquive et tiens bon. Jusqu’où iras-tu avant que le Mécha-Ptérodactyle ne te rattrape ?
            </p>
            <div className="feature-row">
              <span><b>03</b> MONDES</span><i />
              <span><b>∞</b> OBSTACLES</span><i />
              <span><b>01</b> BOSS</span>
            </div>
            <div className="auth-card">
              <div className="auth-tabs">
                <button className={authMode === "signup" ? "selected" : ""} onClick={() => setAuthMode("signup")}>CRÉER UN COMPTE</button>
                <button className={authMode === "login" ? "selected" : ""} onClick={() => setAuthMode("login")}>SE CONNECTER</button>
              </div>
              <form onSubmit={handleAuth} className="auth-form">
                {authMode === "signup" && (
                  <label>
                    PSEUDO
                    <input value={username} onChange={(event) => setUsername(event.target.value)} placeholder="RexRunner" maxLength={24} required />
                  </label>
                )}
                <label>
                  EMAIL
                  <input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="vous@exemple.com" required />
                </label>
                <label>
                  MOT DE PASSE
                  <input type="password" autoComplete={authMode === "signup" ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="8 caractères minimum" minLength={8} required />
                </label>
                <button className="primary-button" disabled={busy} type="submit">
                  {busy ? "UN INSTANT…" : authMode === "signup" ? "CRÉER MON COMPTE" : "SE CONNECTER"} <span>↗</span>
                </button>
              </form>
              <div className="guest-divider"><span /> OU JOUER SANS COMPTE <span /></div>
              <div className="guest-start">
                <input value={guestName} onChange={(event) => setGuestName(event.target.value)} placeholder="Ton pseudo (facultatif)" aria-label="Pseudo invité" maxLength={24} />
                <button onClick={startGuest} className="guest-button">JOUER EN INVITÉ →</button>
              </div>
              {message && <p className="status-message" role="status">{message}</p>}
              {!getSupabase() && <p className="setup-note">Le mode invité est prêt. Configurez Supabase pour les comptes et le classement en ligne.</p>}
            </div>
          </div>
          <div className="hero-visual">
            <div className="visual-glow" />
            <div className="visual-grid" />
            <div className="sun-disc" />
            <div className="dino-illustration" aria-hidden="true">
              <div className="dino-tail" /><div className="dino-body" /><div className="dino-neck" />
              <div className="dino-head"><span className="dino-eye" /><span className="dino-mouth" /></div>
              <div className="dino-arm" /><div className="dino-leg leg-one" /><div className="dino-leg leg-two" />
              <div className="dino-spikes"><i /><i /><i /><i /></div>
            </div>
            <div className="visual-caption"><span>FIG. 001</span><span>VELOCIRUSH / Mk.III</span></div>
            <div className="speed-lines"><i /><i /><i /></div>
          </div>
        </section>
      )}

      {screen === "game" && (
        <section className="game-screen">
          <div className="game-topline">
            <button className="back-button" onClick={() => setScreen("home")}>← QUITTER LA PARTIE</button>
            <span>COUREUR : <b>{displayName}</b></span>
            <span>RECORD <b>{best.toLocaleString("fr-FR")}</b></span>
          </div>
          <DinoGame
            audioEnabled={audioEnabled}
            onFinish={(finalScore, finalLevel) => void finishRun(finalScore, finalLevel)}
          />
          {score > 0 && <div className="run-result">DERNIÈRE COURSE <b>{score.toLocaleString("fr-FR")}</b> · NIVEAU {level}</div>}
        </section>
      )}

      {screen === "profile" && (
        <section className="profile-screen">
          <button className="back-button" onClick={() => setScreen("home")}>← RETOUR AU MENU</button>
          <div className="profile-heading"><span className="eyebrow">CENTRE DE PILOTAGE</span><h1>Salut, <span>{displayName}.</span></h1><p>Ton prochain record t’attend.</p></div>
          <div className="stat-grid">
            <div className="stat-card"><span>MEILLEUR SCORE</span><strong>{best.toLocaleString("fr-FR")}</strong><small>PERSONNEL</small></div>
            <div className="stat-card"><span>NIVEAU MAX.</span><strong>{level}</strong><small>CONTINUE À PROGRESSER</small></div>
            <div className="stat-card"><span>DERNIÈRE COURSE</span><strong>{score.toLocaleString("fr-FR")}</strong><small>POINTS GAGNÉS</small></div>
          </div>
          <div className="leaderboard">
            <div className="leaderboard-title"><div><span className="eyebrow">LA COMMUNAUTÉ</span><h2>Classement mondial</h2></div><span>TOP 10</span></div>
            {!getSupabase() ? <p className="empty-board">Ajoutez vos identifiants Supabase pour consulter les scores mondiaux.</p> :
              leaderboard.length === 0 ? <p className="empty-board">Pas encore de scores. À toi d’ouvrir le classement !</p> :
                <ol>{leaderboard.map((entry, index) => <li key={entry.id}><span className="rank">{String(index + 1).padStart(2, "0")}</span><span className="rank-name">{entry.username}</span><span className="rank-level">NIV. {entry.level}</span><b>{entry.score.toLocaleString("fr-FR")}</b></li>)}</ol>}
          </div>
          {user && <button className="logout-button" onClick={async () => { const supabase = getSupabase(); if (supabase) await supabase.auth.signOut(); setScreen("home"); }}>SE DÉCONNECTER</button>}
        </section>
      )}

      {screen !== "game" && <footer className="footer"><span>© 2025 DINO//RUSH ARCADE</span><span>UNE DERNIÈRE COURSE ? <b>TOUJOURS.</b></span><span>FAIT POUR LES COUREURS <span className="footer-star">✳</span></span></footer>}
    </main>
  );
}
