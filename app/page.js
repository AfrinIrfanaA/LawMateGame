'use client'

import { useEffect, useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  GraduationCap, Shield, Scale, Newspaper, Laptop, User, Gavel, Sparkles,
  Brain, Trophy, BookOpen, ChevronRight, Loader2, ArrowLeft, Clock, Layers,
  CheckCircle2, AlertTriangle, XCircle, ScrollText, Award, Quote, Play, X,
  Image as ImageIcon, Swords, Flame, HeartCrack,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'

const ICONS = { GraduationCap, Shield, Scale, Newspaper, Laptop, User }
const U = (id) => `https://images.unsplash.com/${id}?crop=entropy&cs=srgb&fm=jpg&w=1920&q=80&auto=format&fit=crop`
const HERO_IMG = U('photo-1645570990200-2701a49d45ca')
const LOCATION_IMG = {
  college: U('photo-1526731530795-375e081e6154'), police_station: U('photo-1637016887843-c6d136c06d74'),
  court: U('photo-1568092806323-8ec13dfa9b92'), street: U('photo-1580895456895-cfdf02e4c23f'),
  office: U('photo-1562034475-0292da13283a'), home: U('photo-1588312744377-2adfb7b8578a'),
  cyber_cell: U('photo-1562034475-0292da13283a'), hospital: U('photo-1741993348688-544565cfcfe3'),
  village: U('photo-1559281544-603a2acb521b'),
}
const LOCATION_TINT = {
  college: 'from-sky-950/70', police_station: 'from-amber-950/70', court: 'from-emerald-950/70',
  street: 'from-indigo-950/70', office: 'from-slate-950/70', home: 'from-rose-950/70',
  cyber_cell: 'from-cyan-950/70', hospital: 'from-teal-950/70', village: 'from-lime-950/70',
}
const VERDICT = {
  good: { icon: CheckCircle2, color: 'text-emerald-400', ring: 'border-emerald-500/40 bg-emerald-500/10', glow: 'shadow-emerald-500/20', label: 'Good call' },
  warning: { icon: AlertTriangle, color: 'text-amber-400', ring: 'border-amber-500/40 bg-amber-500/10', glow: 'shadow-amber-500/20', label: 'Risky move' },
  bad: { icon: XCircle, color: 'text-rose-400', ring: 'border-rose-500/40 bg-rose-500/10', glow: 'shadow-rose-500/20', label: 'Legal misstep' },
}
const REACTION = { calm: '😐', defensive: '😒', rattled: '😰', cornered: '😱' }

function App() {
  const [screen, setScreen] = useState('welcome')
  const [name, setName] = useState('')
  const [catalog, setCatalog] = useState([])
  const [role, setRole] = useState(null)
  const [session, setSession] = useState(null)
  const [turn, setTurn] = useState(null)
  const [stats, setStats] = useState({ xp: 0, insight: 0 })
  const [lawCards, setLawCards] = useState([])
  const [loading, setLoading] = useState(false)
  const [showCards, setShowCards] = useState(false)
  const [debrief, setDebrief] = useState(null)
  const [error, setError] = useState(null)
  const [sceneImg, setSceneImg] = useState(null)
  const [imgLoading, setImgLoading] = useState(false)

  // trial state
  const [trials, setTrials] = useState([])
  const [tCase, setTCase] = useState(null)
  const [tSession, setTSession] = useState(null)
  const [tSetup, setTSetup] = useState(null)
  const [tTurn, setTTurn] = useState(null)
  const [cred, setCred] = useState(100)
  const [attempts, setAttempts] = useState(6)
  const [tXp, setTXp] = useState(0)
  const [tResult, setTResult] = useState(null)
  const [tLoading, setTLoading] = useState(false)
  const [objectionFlash, setObjectionFlash] = useState(null)

  useEffect(() => {
    const saved = localStorage.getItem('lawmate_name')
    if (saved) setName(saved)
    fetch('/api/catalog').then((r) => r.json()).then((d) => setCatalog(d.roles || [])).catch(() => {})
    fetch('/api/trials').then((r) => r.json()).then((d) => setTrials(d.trials || [])).catch(() => {})
  }, [])

  // Progressive scene art
  useEffect(() => {
    const sc = turn?.scene
    if (!sc || !session?.sessionId) return
    let cancelled = false
    setSceneImg(null); setImgLoading(true)
    const prompt = sc.artPrompt || `${sc.location} scene in India. ${sc.narrative?.slice(0, 300)}`
    fetch('/api/scene/image', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId: session.sessionId, sceneKey: sc.title, prompt }) })
      .then((r) => r.json()).then((d) => { if (!cancelled && d.imageUrl) setSceneImg(d.imageUrl) })
      .catch(() => {}).finally(() => { if (!cancelled) setImgLoading(false) })
    return () => { cancelled = true }
  }, [turn?.scene?.title, session?.sessionId])

  const startGame = () => { if (!name.trim()) return; localStorage.setItem('lawmate_name', name.trim()); setScreen('roles') }

  const startEpisode = async (episode) => {
    setLoading(true); setError(null); setScreen('play')
    setTurn(null); setDebrief(null); setStats({ xp: 0, insight: 0 }); setLawCards([]); setSceneImg(null)
    try {
      const r = await fetch('/api/game/start', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name.trim(), roleId: role.id, episodeId: episode.id }) })
      const d = await r.json(); if (!r.ok) throw new Error(d.error || 'Failed to start')
      setSession({ sessionId: d.sessionId, episode, role }); setTurn(d.turn); setStats(d.stats); setLawCards(d.lawCards || [])
    } catch (e) { setError(e.message) } finally { setLoading(false) }
  }

  const makeChoice = async (choice) => {
    setLoading(true); setError(null)
    try {
      const r = await fetch('/api/game/choice', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId: session.sessionId, choiceText: choice.text }) })
      const d = await r.json(); if (!r.ok) throw new Error(d.error || 'Failed')
      setStats(d.stats); setLawCards(d.lawCards || []); setTurn(d.turn)
      if (d.completed && d.turn.debrief) { setDebrief(d.turn.debrief); setTimeout(() => setScreen('debrief'), 400) }
    } catch (e) { setError(e.message) } finally { setLoading(false) }
  }

  const resetToRoles = () => { setScreen('roles'); setSession(null); setTurn(null); setDebrief(null); setSceneImg(null) }

  // ---- Trials ----
  const startTrial = async (c) => {
    setTLoading(true); setError(null); setScreen('trial'); setTCase(c)
    setTTurn(null); setTSetup(null); setTResult(null); setCred(100); setAttempts(6); setTXp(0)
    try {
      const r = await fetch('/api/trial/start', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name.trim(), caseId: c.id }) })
      const d = await r.json(); if (!r.ok) throw new Error(d.error || 'Failed')
      setTSession({ sessionId: d.sessionId })
      setTSetup({ caseBrief: d.turn.caseBrief, yourSide: d.turn.yourSide, witness: d.turn.witness, testimony: d.turn.testimony, objective: d.turn.objective })
      setTTurn(d.turn); setCred(d.credibility); setAttempts(d.attemptsLeft)
    } catch (e) { setError(e.message) } finally { setTLoading(false) }
  }

  const askQuestion = async (q) => {
    setTLoading(true); setError(null)
    try {
      const r = await fetch('/api/trial/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId: tSession.sessionId, questionText: q.text }) })
      const d = await r.json(); if (!r.ok) throw new Error(d.error || 'Failed')
      setTTurn(d.turn); setCred(d.credibility); setAttempts(d.attemptsLeft); setTXp(d.xp)
      if (d.turn.objection) { setObjectionFlash(d.turn.objection); setTimeout(() => setObjectionFlash(null), 1800) }
      if (d.completed && d.turn.verdict) { setTResult(d.turn.verdict); setTimeout(() => setScreen('trialEnd'), 500) }
    } catch (e) { setError(e.message) } finally { setTLoading(false) }
  }

  // ======================= WELCOME =======================
  if (screen === 'welcome') {
    return (
      <div className="relative min-h-screen overflow-hidden">
        <div className="absolute inset-0"><img src={HERO_IMG} alt="" className="h-full w-full object-cover opacity-30" /><div className="absolute inset-0 bg-gradient-to-b from-neutral-950/70 via-neutral-950/85 to-neutral-950" /><Vignette /></div>
        <div className="relative z-10 mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center px-6 text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-1.5 text-sm text-amber-300"><Gavel className="h-4 w-4" /> A story-driven law adventure</div>
            <h1 className="bg-gradient-to-br from-white via-amber-100 to-amber-400 bg-clip-text text-6xl font-black tracking-tight text-transparent sm:text-7xl">Lawmate</h1>
            <p className="mx-auto mt-5 max-w-xl text-lg text-neutral-300">Don't study the law — <span className="text-amber-300">live it</span>. Investigate, choose, and face the consequences. Every scene is a playable story where real Indian law decides your fate.</p>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.6 }} className="mt-10 w-full max-w-md rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-xl">
            <label className="mb-2 block text-left text-sm font-medium text-neutral-300">Enter your name, player</label>
            <div className="flex gap-2">
              <Input value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && startGame()} placeholder="e.g. Aarav" className="h-12 border-white/10 bg-neutral-900/80 text-base" />
              <Button onClick={startGame} disabled={!name.trim()} className="h-12 bg-amber-500 px-6 font-semibold text-neutral-950 hover:bg-amber-400">Play <Play className="ml-1 h-4 w-4" /></Button>
            </div>
            <div className="mt-4 flex items-center justify-center gap-4 text-xs text-neutral-500"><span className="flex items-center gap-1"><ImageIcon className="h-3 w-3" /> AI scene art</span><span className="flex items-center gap-1"><Swords className="h-3 w-3" /> Courtroom trials</span><span className="flex items-center gap-1"><BookOpen className="h-3 w-3" /> Real law cards</span></div>
          </motion.div>
        </div>
      </div>
    )
  }

  // ======================= ROLES =======================
  if (screen === 'roles') {
    return (
      <ScreenBg image={HERO_IMG}>
        <div className="mx-auto max-w-6xl px-6 py-12">
          <div className="mb-2 text-sm text-amber-400">Welcome, {name} 👋</div>
          <h2 className="text-4xl font-black tracking-tight">Choose your character</h2>
          <p className="mt-2 text-neutral-400">Each role lives a different side of the law. Your story — and its consequences — depend on who you are.</p>

          <motion.button initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} onClick={() => setScreen('trials')}
            className="group relative mt-8 flex w-full items-center gap-4 overflow-hidden rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/15 via-amber-500/5 to-transparent p-5 text-left transition hover:border-amber-400/60">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-neutral-950 shadow-lg"><Swords className="h-7 w-7" /></div>
            <div className="flex-1">
              <div className="flex items-center gap-2"><h3 className="text-lg font-bold">Courtroom Trials</h3><Badge className="bg-amber-500/20 text-amber-300 hover:bg-amber-500/20">New</Badge></div>
              <p className="mt-1 text-sm text-neutral-300">Cross-examine a witness. Pick your questions to break their testimony under the Bharatiya Sakshya Adhiniyam.</p>
            </div>
            <ChevronRight className="h-5 w-5 text-amber-400 transition group-hover:translate-x-1" />
          </motion.button>

          <div className="mb-3 mt-10 text-xs font-medium uppercase tracking-widest text-neutral-500">Story campaigns</div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {catalog.map((r, i) => { const Icon = ICONS[r.icon] || User; return (
              <motion.button key={r.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} onClick={() => { setRole(r); setScreen('episodes') }}
                className="group relative overflow-hidden rounded-2xl border border-white/10 bg-neutral-900/60 p-6 text-left backdrop-blur-sm transition hover:border-white/25 hover:bg-neutral-900">
                <div className={`absolute -right-8 -top-8 h-28 w-28 rounded-full bg-gradient-to-br ${r.accent} opacity-20 blur-2xl transition group-hover:opacity-40`} />
                <div className={`mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${r.accent} text-white shadow-lg`}><Icon className="h-6 w-6" /></div>
                <h3 className="text-xl font-bold">{r.name}</h3><p className="mt-1.5 text-sm text-neutral-400">{r.tagline}</p>
                <div className="mt-4 flex items-center gap-1.5 text-xs text-neutral-500"><Layers className="h-3.5 w-3.5" /> {r.episodes.length} episodes<ChevronRight className="ml-auto h-4 w-4 opacity-0 transition group-hover:opacity-100" /></div>
              </motion.button>) })}
          </div>
        </div>
      </ScreenBg>
    )
  }

  // ======================= EPISODES =======================
  if (screen === 'episodes' && role) {
    return (
      <ScreenBg image={HERO_IMG}>
        <div className="mx-auto max-w-4xl px-6 py-12">
          <button onClick={() => setScreen('roles')} className="mb-6 flex items-center gap-1.5 text-sm text-neutral-400 hover:text-white"><ArrowLeft className="h-4 w-4" /> All characters</button>
          <h2 className="text-4xl font-black tracking-tight">{role.name}</h2><p className="mt-2 text-neutral-400">{role.tagline}</p>
          <div className="mt-8 space-y-4">
            {role.episodes.map((ep, i) => (
              <motion.button key={ep.id} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }} onClick={() => startEpisode(ep)}
                className="group flex w-full items-center gap-5 rounded-2xl border border-white/10 bg-neutral-900/60 p-5 text-left backdrop-blur-sm transition hover:border-amber-500/40 hover:bg-neutral-900">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-lg font-black text-amber-400">{i + 1}</div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><h3 className="text-lg font-bold">{ep.title}</h3><Badge variant="outline" className="border-amber-500/30 text-amber-300">{ep.campaign}</Badge></div>
                  <p className="mt-1 text-sm text-neutral-400">{ep.summary}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-neutral-500"><span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{ep.duration}</span><span>{ep.difficulty}</span><span className="flex items-center gap-1"><ScrollText className="h-3.5 w-3.5" />{ep.laws.join(' · ')}</span></div>
                </div>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-500/10 text-amber-400 transition group-hover:bg-amber-500 group-hover:text-neutral-950"><Play className="h-4 w-4" /></div>
              </motion.button>
            ))}
          </div>
        </div>
      </ScreenBg>
    )
  }

  // ======================= TRIALS LIST =======================
  if (screen === 'trials') {
    return (
      <ScreenBg image={LOCATION_IMG.court}>
        <div className="mx-auto max-w-4xl px-6 py-12">
          <button onClick={() => setScreen('roles')} className="mb-6 flex items-center gap-1.5 text-sm text-neutral-400 hover:text-white"><ArrowLeft className="h-4 w-4" /> Back</button>
          <div className="flex items-center gap-2 text-amber-400"><Swords className="h-5 w-5" /><span className="text-sm font-medium uppercase tracking-widest">Courtroom Trials</span></div>
          <h2 className="mt-2 text-4xl font-black tracking-tight">Cross-Examination</h2>
          <p className="mt-2 max-w-2xl text-neutral-400">You are counsel. A witness takes the stand. Choose your questions carefully — break their credibility before your questions run out, using lawful cross-examination under the Bharatiya Sakshya Adhiniyam.</p>
          <div className="mt-8 space-y-4">
            {trials.map((c, i) => (
              <motion.button key={c.id} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }} onClick={() => startTrial(c)}
                className="group flex w-full items-center gap-5 rounded-2xl border border-white/10 bg-neutral-900/60 p-5 text-left backdrop-blur-sm transition hover:border-amber-500/50 hover:bg-neutral-900">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-amber-500/20 bg-amber-500/10 text-amber-400"><Gavel className="h-6 w-6" /></div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><h3 className="text-lg font-bold">{c.title}</h3><Badge variant="outline" className="border-amber-500/30 text-amber-300">You: {c.side}</Badge><span className="text-xs text-neutral-500">{c.difficulty}</span></div>
                  <p className="mt-1 text-sm text-neutral-400">{c.summary}</p>
                  <div className="mt-2 flex flex-wrap gap-2">{c.focus.map((f, j) => <span key={j} className="rounded bg-white/5 px-2 py-0.5 text-xs text-neutral-400">{f}</span>)}</div>
                </div>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-500/10 text-amber-400 transition group-hover:bg-amber-500 group-hover:text-neutral-950"><Play className="h-4 w-4" /></div>
              </motion.button>
            ))}
          </div>
        </div>
      </ScreenBg>
    )
  }

  // ======================= TRIAL PLAY =======================
  if (screen === 'trial') {
    const w = tSetup?.witness
    const credColor = cred > 60 ? 'from-emerald-500 to-emerald-400' : cred > 30 ? 'from-amber-500 to-amber-400' : 'from-rose-600 to-rose-400'
    return (
      <div className="relative min-h-screen w-full overflow-hidden">
        <div className="fixed inset-0"><img src={LOCATION_IMG.court} alt="" className="h-full w-full object-cover" /><div className="absolute inset-0 bg-gradient-to-t from-neutral-950/95 via-neutral-950/85 to-emerald-950/50" /><Vignette /></div>

        {/* objection flash */}
        <AnimatePresence>
          {objectionFlash && (
            <motion.div initial={{ opacity: 0, scale: 1.4 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center">
              <div className="rounded-2xl border-2 border-rose-500 bg-neutral-950/80 px-8 py-5 text-center shadow-2xl shadow-rose-500/30 backdrop-blur">
                <div className="text-3xl font-black text-rose-400">OBJECTION!</div>
                <div className="mt-1 text-sm text-neutral-300">{objectionFlash.sustained ? 'Sustained' : 'Overruled'} — {objectionFlash.reason}</div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* HUD */}
        <div className="fixed left-0 right-0 top-0 z-30 border-b border-white/10 bg-neutral-950/60 backdrop-blur-md">
          <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
            <button onClick={() => setScreen('trials')} className="flex items-center gap-1 text-sm text-neutral-400 hover:text-white"><ArrowLeft className="h-4 w-4" /></button>
            <div className="min-w-0"><div className="truncate text-sm font-semibold">{tCase?.title}</div><div className="truncate text-xs text-neutral-500">Cross-examination · You: {tSetup?.yourSide || tCase?.side}</div></div>
            <div className="ml-auto flex items-center gap-2">
              <Stat icon={Trophy} value={tXp} color="text-amber-400" />
              <div className="flex items-center gap-1">{Array.from({ length: 6 }).map((_, i) => <Gavel key={i} className={`h-4 w-4 ${i < attempts ? 'text-amber-400' : 'text-neutral-700'}`} />)}</div>
            </div>
          </div>
        </div>

        <div className="relative z-20 mx-auto flex min-h-screen max-w-3xl flex-col justify-end px-4 pb-6 pt-24">
          {error && <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-300">{error} <button onClick={() => setError(null)} className="ml-2 underline">dismiss</button></div>}

          {tLoading && !tTurn ? (
            <div className="flex flex-1 items-center justify-center"><GmThinking text="The witness takes the stand…" /></div>
          ) : tTurn ? (
            <>
              {/* Witness card */}
              {w && (
                <div className="mb-4 rounded-3xl border border-white/10 bg-neutral-950/80 p-4 backdrop-blur-xl">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full border border-amber-500/30 bg-amber-500/10 text-2xl">{REACTION[tTurn.reaction] || '🧑‍⚖️'}</div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2"><span className="font-bold">{w.name}</span><span className="text-xs text-neutral-500">{w.role}</span></div>
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-800"><motion.div className={`h-full rounded-full bg-gradient-to-r ${credColor}`} animate={{ width: `${cred}%` }} transition={{ duration: 0.6 }} /></div>
                        <span className="text-xs tabular-nums text-neutral-400">{cred}</span>
                      </div>
                      <div className="mt-0.5 text-[10px] uppercase tracking-wider text-neutral-500">Witness composure</div>
                    </div>
                  </div>
                </div>
              )}

              <AnimatePresence mode="wait">
                <motion.div key={(tTurn.witnessResponse || '').slice(0, 20) + attempts} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.4 }}>
                  {/* Objective / brief on setup */}
                  {tSetup?.objective && attempts >= 6 && (
                    <div className="mb-3 rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4">
                      <div className="text-xs font-semibold uppercase tracking-wider text-amber-400">Your objective</div>
                      <p className="mt-1 text-sm text-neutral-200">{tSetup.objective}</p>
                      {tSetup.caseBrief && <p className="mt-2 text-xs text-neutral-400">{tSetup.caseBrief}</p>}
                    </div>
                  )}

                  {/* hit banner */}
                  {tTurn.hit && attempts < 6 && (
                    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="mb-3 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-300">
                      <Flame className="h-4 w-4" /> Contradiction exposed! Composure −{Math.max(0, 100 - cred - (100 - cred))}<span className="font-semibold">the witness falters</span>
                    </motion.div>
                  )}

                  {/* Witness speech box */}
                  <div className="rounded-3xl border border-white/10 bg-neutral-950/85 p-6 shadow-2xl backdrop-blur-xl">
                    <div className="text-xs font-semibold uppercase tracking-wider text-amber-400">{w?.name || 'Witness'}</div>
                    <Typewriter key={(tTurn.witnessResponse || '').slice(0, 30)} text={tTurn.witnessResponse || tSetup?.testimony || ''} className="mt-2 text-[17px] leading-relaxed text-neutral-100" />
                    {tTurn.bsaNote?.explanation && (
                      <div className="mt-4 border-t border-white/10 pt-3">
                        <div className="flex items-center gap-2 text-sm"><Scale className="h-4 w-4 text-amber-400" /><span className="font-semibold text-amber-300">{tTurn.bsaNote.act} {tTurn.bsaNote.section}</span><span className="text-neutral-400">— {tTurn.bsaNote.title}</span></div>
                        <p className="mt-1 pl-6 text-sm text-neutral-300">{tTurn.bsaNote.explanation}</p>
                      </div>
                    )}
                  </div>

                  {/* Questions */}
                  <div className="mt-4 space-y-2.5">
                    {tLoading ? <GmThinking text="The witness considers your question…" /> : (
                      <>
                        <div className="px-1 text-xs font-medium uppercase tracking-widest text-neutral-500">Your line of questioning</div>
                        {(tTurn.questions || []).map((q, i) => (
                          <motion.button key={q.id || i} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.08 }} onClick={() => askQuestion(q)} disabled={tLoading}
                            className="group flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-neutral-950/70 p-4 text-left backdrop-blur-md transition hover:border-amber-500/60 hover:bg-neutral-900/90 disabled:opacity-50">
                            <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-bold uppercase text-neutral-400 group-hover:text-amber-400">{q.kind?.replace('_', ' ') || 'ask'}</span>
                            <span className="flex-1 text-[15px] text-neutral-100">{q.text}</span>
                            <ChevronRight className="h-4 w-4 text-neutral-600 transition group-hover:translate-x-1 group-hover:text-amber-400" />
                          </motion.button>
                        ))}
                      </>
                    )}
                  </div>
                </motion.div>
              </AnimatePresence>
            </>
          ) : null}
        </div>
      </div>
    )
  }

  // ======================= TRIAL END =======================
  if (screen === 'trialEnd' && tResult) {
    return (
      <ScreenBg image={LOCATION_IMG.court}>
        <div className="mx-auto max-w-2xl px-6 py-14">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
            <div className={`mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-2xl text-4xl shadow-2xl ${tResult.won ? 'bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-emerald-500/30' : 'bg-gradient-to-br from-rose-500 to-rose-700 shadow-rose-500/30'}`}>{tResult.won ? '⚖️' : <HeartCrack className="h-9 w-9 text-white" />}</div>
            <div className={`text-sm font-medium uppercase tracking-widest ${tResult.won ? 'text-emerald-400' : 'text-rose-400'}`}>{tResult.won ? 'Witness Broken' : 'Testimony Holds'}</div>
            <h2 className="mt-2 text-3xl font-black">{tResult.title}</h2>
            <p className="mx-auto mt-3 max-w-xl text-neutral-300">{tResult.summary}</p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-1.5 text-sm text-amber-300"><Trophy className="h-4 w-4" /> +{tXp} XP{tResult.badge && <> · <Award className="h-4 w-4" /> {tResult.badge.name} {tResult.badge.emoji}</>}</div>
          </motion.div>
          {tResult.lawsUsed?.length > 0 && (<Section title="Evidence law you wielded" icon={ScrollText}><div className="flex flex-wrap gap-2">{tResult.lawsUsed.map((l, i) => <div key={i} className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-sm"><span className="font-semibold text-amber-300">{l.act} {l.section}</span> <span className="text-neutral-400">— {l.title}</span></div>)}</div></Section>)}
          {tResult.lesson && (<Section title="Cross-examination masterclass" icon={Quote}><p className="text-sm leading-relaxed text-neutral-200">{tResult.lesson}</p></Section>)}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button onClick={() => setScreen('trials')} className="h-12 flex-1 bg-amber-500 font-semibold text-neutral-950 hover:bg-amber-400">Another trial</Button>
            <Button onClick={() => setScreen('roles')} variant="outline" className="h-12 flex-1 border-white/15 bg-transparent hover:bg-white/5">Back to menu</Button>
          </div>
        </div>
      </ScreenBg>
    )
  }

  // ======================= DEBRIEF =======================
  if (screen === 'debrief' && debrief) {
    return (
      <ScreenBg image={sceneImg || LOCATION_IMG.court}>
        <div className="mx-auto max-w-3xl px-6 py-12">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-4xl shadow-2xl shadow-amber-500/30">{debrief.badge?.emoji || '⚖️'}</div>
            <div className="text-sm font-medium uppercase tracking-widest text-amber-400">Episode Complete</div>
            <h2 className="mt-2 text-3xl font-black">{debrief.verdictTitle || session?.episode?.title}</h2>
            <p className="mx-auto mt-3 max-w-xl text-neutral-300">{debrief.summary}</p>
            {debrief.badge && <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-1.5 text-sm text-amber-300"><Award className="h-4 w-4" /> Badge earned: {debrief.badge.name}</div>}
          </motion.div>
          <div className="mt-8 grid grid-cols-2 gap-4">
            <div className="rounded-2xl border border-white/10 bg-neutral-900/70 p-5 text-center backdrop-blur-sm"><Trophy className="mx-auto mb-1 h-6 w-6 text-amber-400" /><div className="text-3xl font-black">{stats.xp}</div><div className="text-xs text-neutral-500">Experience</div></div>
            <div className="rounded-2xl border border-white/10 bg-neutral-900/70 p-5 text-center backdrop-blur-sm"><Brain className="mx-auto mb-1 h-6 w-6 text-sky-400" /><div className="text-3xl font-black">{stats.insight}</div><div className="text-xs text-neutral-500">Legal Insight</div></div>
          </div>
          {debrief.lawsEncountered?.length > 0 && <Section title="Laws you encountered" icon={ScrollText}><div className="flex flex-wrap gap-2">{debrief.lawsEncountered.map((l, i) => <div key={i} className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-sm"><span className="font-semibold text-amber-300">{l.act} {l.section}</span> <span className="text-neutral-400">— {l.title}</span></div>)}</div></Section>}
          {debrief.mistakes?.length > 0 && <Section title="Where you slipped" icon={AlertTriangle}><ul className="space-y-2">{debrief.mistakes.map((m, i) => <li key={i} className="flex gap-2 text-sm text-neutral-300"><XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />{m}</li>)}</ul></Section>}
          {debrief.alternativePaths?.length > 0 && <Section title="The legally savvy path" icon={Sparkles}><ul className="space-y-2">{debrief.alternativePaths.map((m, i) => <li key={i} className="flex gap-2 text-sm text-neutral-300"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />{m}</li>)}</ul></Section>}
          {debrief.practicalAdvice && <Section title="Real-life takeaway" icon={Quote}><p className="text-sm leading-relaxed text-neutral-200">{debrief.practicalAdvice}</p></Section>}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button onClick={resetToRoles} className="h-12 flex-1 bg-amber-500 font-semibold text-neutral-950 hover:bg-amber-400">Play another episode</Button>
            <Button onClick={() => setScreen('episodes')} variant="outline" className="h-12 flex-1 border-white/15 bg-transparent hover:bg-white/5">More {role?.name} cases</Button>
          </div>
        </div>
      </ScreenBg>
    )
  }

  // ======================= STORY PLAY =======================
  const scene = turn?.scene
  const outcome = turn?.outcome
  const loc = scene?.location || 'court'
  const bgImg = sceneImg || LOCATION_IMG[loc] || HERO_IMG
  const tint = LOCATION_TINT[loc] || 'from-neutral-950/70'
  return (
    <div className="relative min-h-screen w-full overflow-hidden">
      <AnimatePresence mode="wait">
        <motion.div key={bgImg.slice(0, 40) + loc} initial={{ opacity: 0, scale: 1.06 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.1, ease: 'easeOut' }} className="fixed inset-0">
          <img src={bgImg} alt="" className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none' }} />
          <div className={`absolute inset-0 bg-gradient-to-t ${tint} via-neutral-950/85 to-neutral-950/95`} /><Vignette />
        </motion.div>
      </AnimatePresence>

      <div className="fixed left-0 right-0 top-0 z-30 border-b border-white/10 bg-neutral-950/60 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-3">
          <button onClick={resetToRoles} className="flex items-center gap-1 text-sm text-neutral-400 hover:text-white"><ArrowLeft className="h-4 w-4" /></button>
          <div className="min-w-0"><div className="truncate text-sm font-semibold">{session?.episode?.title}</div><div className="truncate text-xs text-neutral-500">{session?.role?.name} · {session?.episode?.campaign}</div></div>
          <div className="ml-auto flex items-center gap-2">
            {imgLoading && <span className="hidden items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-neutral-400 sm:flex"><Loader2 className="h-3.5 w-3.5 animate-spin" /> painting</span>}
            <Stat icon={Trophy} value={stats.xp} color="text-amber-400" /><Stat icon={Brain} value={stats.insight} color="text-sky-400" />
            <button onClick={() => setShowCards(true)} className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-sm hover:bg-white/10"><BookOpen className="h-4 w-4 text-emerald-400" /> {lawCards.length}</button>
          </div>
        </div>
      </div>

      <div className="relative z-20 mx-auto flex min-h-screen max-w-3xl flex-col justify-end px-4 pb-6 pt-24">
        {error && <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-300">{error} <button onClick={() => setError(null)} className="ml-2 underline">dismiss</button></div>}
        {loading && !turn ? (
          <div className="flex flex-1 items-center justify-center"><GmThinking text="The Game Master is setting the scene…" /></div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div key={(scene?.title || 'x') + (outcome ? '-o' : '')} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.5 }}>
              {scene && <div className="mb-3 flex items-center gap-2"><span className="rounded-full border border-white/15 bg-black/40 px-3 py-1 text-xs font-medium uppercase tracking-widest text-neutral-300 backdrop-blur-sm">{loc.replace('_', ' ')}</span></div>}
              {outcome && <OutcomeCard outcome={outcome} />}
              {scene && (
                <div className={`${outcome ? 'mt-4' : ''} rounded-3xl border border-white/10 bg-neutral-950/80 p-6 shadow-2xl backdrop-blur-xl`}>
                  <h2 className="text-xl font-black tracking-tight text-amber-100">{scene.title}</h2>
                  <Typewriter key={scene.title} text={scene.narrative} className="mt-3 whitespace-pre-wrap text-[17px] leading-relaxed text-neutral-100" />
                  {scene.dialogue?.length > 0 && (
                    <div className="mt-5 space-y-3">{scene.dialogue.map((d, i) => (
                      <motion.div key={i} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.25 }} className="rounded-2xl rounded-tl-sm border border-amber-500/20 bg-gradient-to-br from-amber-500/10 to-transparent p-4">
                        <div className="text-xs font-semibold uppercase tracking-wider text-amber-400">{d.speaker}</div><div className="mt-1 text-neutral-100">"{d.line}"</div>
                      </motion.div>))}
                    </div>
                  )}
                </div>
              )}
              {scene && (
                <div className="mt-4 space-y-2.5">
                  {loading ? <GmThinking text="Consequences unfolding…" /> : (
                    <><div className="px-1 text-xs font-medium uppercase tracking-widest text-neutral-500">What do you do?</div>
                    {scene.choices?.map((c, i) => (
                      <motion.button key={c.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.09 }} onClick={() => makeChoice(c)} disabled={loading}
                        className="group flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-neutral-950/70 p-4 text-left backdrop-blur-md transition hover:border-amber-500/60 hover:bg-neutral-900/90 hover:shadow-lg hover:shadow-amber-500/10 disabled:opacity-50">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/10 bg-white/5 text-xs font-bold text-neutral-400 group-hover:border-amber-500/40 group-hover:text-amber-400">{String.fromCharCode(65 + i)}</span>
                        <span className="flex-1 text-[15px] text-neutral-100">{c.text}</span><ChevronRight className="h-4 w-4 text-neutral-600 transition group-hover:translate-x-1 group-hover:text-amber-400" />
                      </motion.button>))}</>
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      <AnimatePresence>
        {showCards && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" onClick={() => setShowCards(false)}>
            <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 26, stiffness: 240 }} onClick={(e) => e.stopPropagation()} className="absolute right-0 top-0 h-full w-full max-w-md overflow-y-auto border-l border-white/10 bg-neutral-950 p-6">
              <div className="mb-5 flex items-center justify-between"><h3 className="flex items-center gap-2 text-lg font-bold"><BookOpen className="h-5 w-5 text-emerald-400" /> Law Cards</h3><button onClick={() => setShowCards(false)} className="rounded-lg p-1.5 hover:bg-white/10"><X className="h-5 w-5" /></button></div>
              {lawCards.length === 0 ? <p className="text-sm text-neutral-500">No law cards yet. Make choices to unlock the laws behind them.</p> : (
                <div className="space-y-3">{lawCards.map((c, i) => (
                  <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className="rounded-xl border border-emerald-500/20 bg-gradient-to-br from-emerald-500/10 to-transparent p-4">
                    <Badge className="bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/20">{c.act} {c.section}</Badge><div className="mt-2 font-semibold">{c.title}</div><p className="mt-1 text-sm text-neutral-400">{c.summary}</p>
                  </motion.div>))}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function ScreenBg({ image, children }) {
  return (
    <div className="relative min-h-screen w-full overflow-hidden">
      <div className="fixed inset-0"><img src={image} alt="" className="h-full w-full object-cover opacity-15" onError={(e) => { e.currentTarget.style.display = 'none' }} /><div className="absolute inset-0 bg-gradient-to-b from-neutral-950 via-neutral-950/95 to-neutral-950" /><Vignette /></div>
      <div className="relative z-10">{children}</div>
    </div>
  )
}
function Vignette() { return <div className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.55) 100%)' }} /> }

function Typewriter({ text = '', className = '', speed = 16 }) {
  const [shown, setShown] = useState(''); const [done, setDone] = useState(false); const ref = useRef(text)
  useEffect(() => {
    ref.current = text; setShown(''); setDone(false); let i = 0
    const id = setInterval(() => { i += 2; if (i >= text.length) { setShown(text); setDone(true); clearInterval(id) } else setShown(text.slice(0, i)) }, speed)
    return () => clearInterval(id)
  }, [text, speed])
  return (<p className={className} onClick={() => { setShown(ref.current); setDone(true) }}>{done ? text : shown}{!done && <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-amber-400 align-middle" />}</p>)
}
function Stat({ icon: Icon, value, color }) {
  return (<motion.div key={value} initial={{ scale: 1.25 }} animate={{ scale: 1 }} className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-sm"><Icon className={`h-4 w-4 ${color}`} /> <span className="font-semibold tabular-nums">{value}</span></motion.div>)
}
function Section({ title, icon: Icon, children }) {
  return (<div className="mt-6 rounded-2xl border border-white/10 bg-neutral-900/70 p-5 backdrop-blur-sm"><h3 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-neutral-400"><Icon className="h-4 w-4" /> {title}</h3>{children}</div>)
}
function OutcomeCard({ outcome }) {
  const v = VERDICT[outcome.verdict] || VERDICT.warning; const VIcon = v.icon
  return (
    <motion.div initial={{ opacity: 0, scale: 0.96, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} className={`rounded-3xl border ${v.ring} p-5 shadow-2xl ${v.glow} backdrop-blur-xl`}>
      <div className="flex items-center gap-2"><VIcon className={`h-5 w-5 ${v.color}`} /><span className={`text-sm font-bold uppercase tracking-wider ${v.color}`}>{v.label}</span>{outcome.consequenceTag && <span className="ml-auto rounded-full bg-black/40 px-3 py-1 text-xs font-medium text-neutral-200">{outcome.consequenceTag}</span>}</div>
      <p className="mt-3 text-[15px] leading-relaxed text-neutral-100">{outcome.resultText}</p>
      {(outcome.xp > 0 || outcome.insight > 0) && <div className="mt-3 flex gap-3 text-xs">{outcome.xp > 0 && <span className="flex items-center gap-1 text-amber-400"><Trophy className="h-3.5 w-3.5" /> +{outcome.xp} XP</span>}{outcome.insight > 0 && <span className="flex items-center gap-1 text-sky-400"><Brain className="h-3.5 w-3.5" /> +{outcome.insight} Insight</span>}</div>}
      {outcome.legalInsights?.length > 0 && (
        <div className="mt-4 space-y-3 border-t border-white/10 pt-4">{outcome.legalInsights.map((l, i) => (
          <div key={i}><div className="flex items-center gap-2 text-sm"><Scale className="h-4 w-4 text-amber-400" /><span className="font-semibold text-amber-300">{l.act} {l.section}</span><span className="text-neutral-400">— {l.title}</span></div><p className="mt-1 pl-6 text-sm leading-relaxed text-neutral-300">{l.explanation}</p>{l.right && <p className="mt-1 pl-6 text-xs text-emerald-400/90">Right / duty involved: {l.right}</p>}</div>))}
        </div>
      )}
    </motion.div>
  )
}
function GmThinking({ text }) {
  return (<motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center justify-center gap-4 py-14 text-center"><div className="relative"><div className="absolute inset-0 animate-ping rounded-full bg-amber-500/20" /><div className="relative flex h-16 w-16 items-center justify-center rounded-full border border-amber-500/30 bg-amber-500/10"><Gavel className="h-7 w-7 text-amber-400" /></div></div><div className="flex items-center gap-2 text-neutral-400"><Loader2 className="h-4 w-4 animate-spin" /> {text}</div></motion.div>)
}

export default App
