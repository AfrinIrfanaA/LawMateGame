'use client'

import { useEffect, useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  GraduationCap, Shield, Scale, Newspaper, Laptop, User, Gavel, Sparkles,
  Brain, Trophy, BookOpen, ChevronRight, Loader2, ArrowLeft, Clock, Layers,
  CheckCircle2, AlertTriangle, XCircle, ScrollText, Award, Quote, Play, X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'

const ICONS = { GraduationCap, Shield, Scale, Newspaper, Laptop, User }

const LOCATION_BG = {
  college: 'from-sky-900/40 via-neutral-950 to-neutral-950',
  police_station: 'from-amber-900/40 via-neutral-950 to-neutral-950',
  court: 'from-emerald-900/40 via-neutral-950 to-neutral-950',
  street: 'from-indigo-900/50 via-neutral-950 to-neutral-950',
  office: 'from-slate-800/50 via-neutral-950 to-neutral-950',
  home: 'from-rose-900/40 via-neutral-950 to-neutral-950',
  cyber_cell: 'from-cyan-900/40 via-neutral-950 to-neutral-950',
  hospital: 'from-teal-900/40 via-neutral-950 to-neutral-950',
  village: 'from-lime-900/40 via-neutral-950 to-neutral-950',
}

const VERDICT = {
  good: { icon: CheckCircle2, color: 'text-emerald-400', ring: 'border-emerald-500/40 bg-emerald-500/10', label: 'Good call' },
  warning: { icon: AlertTriangle, color: 'text-amber-400', ring: 'border-amber-500/40 bg-amber-500/10', label: 'Risky move' },
  bad: { icon: XCircle, color: 'text-rose-400', ring: 'border-rose-500/40 bg-rose-500/10', label: 'Legal misstep' },
}

const HERO_IMG = 'https://images.unsplash.com/photo-1645570990200-2701a49d45ca?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA2MjJ8MHwxfHNlYXJjaHwxfHxjb3VydHJvb20lMjBqdXN0aWNlfGVufDB8fHxibGFja3wxNzg2MDg4MTYwfDA&ixlib=rb-4.1.0&q=85'

function App() {
  const [screen, setScreen] = useState('welcome') // welcome | roles | episodes | play | debrief
  const [name, setName] = useState('')
  const [catalog, setCatalog] = useState([])
  const [role, setRole] = useState(null)
  const [session, setSession] = useState(null) // {sessionId, episode, role}
  const [turn, setTurn] = useState(null)
  const [stats, setStats] = useState({ xp: 0, insight: 0 })
  const [lawCards, setLawCards] = useState([])
  const [loading, setLoading] = useState(false)
  const [showCards, setShowCards] = useState(false)
  const [debrief, setDebrief] = useState(null)
  const [error, setError] = useState(null)
  const sceneRef = useRef(null)

  useEffect(() => {
    const saved = localStorage.getItem('lawmate_name')
    if (saved) setName(saved)
    fetch('/api/catalog').then((r) => r.json()).then((d) => setCatalog(d.roles || [])).catch(() => {})
  }, [])

  useEffect(() => {
    if (sceneRef.current) sceneRef.current.scrollTo({ top: 0, behavior: 'smooth' })
  }, [turn])

  const startGame = () => {
    if (!name.trim()) return
    localStorage.setItem('lawmate_name', name.trim())
    setScreen('roles')
  }

  const startEpisode = async (episode) => {
    setLoading(true); setError(null)
    setScreen('play')
    setTurn(null); setDebrief(null); setStats({ xp: 0, insight: 0 }); setLawCards([])
    try {
      const r = await fetch('/api/game/start', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), roleId: role.id, episodeId: episode.id }),
      })
      const d = await r.json()
      if (!r.ok) throw new Error(d.error || 'Failed to start')
      setSession({ sessionId: d.sessionId, episode, role })
      setTurn(d.turn); setStats(d.stats); setLawCards(d.lawCards || [])
    } catch (e) { setError(e.message) } finally { setLoading(false) }
  }

  const makeChoice = async (choice) => {
    setLoading(true); setError(null)
    try {
      const r = await fetch('/api/game/choice', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: session.sessionId, choiceText: choice.text }),
      })
      const d = await r.json()
      if (!r.ok) throw new Error(d.error || 'Failed')
      setStats(d.stats); setLawCards(d.lawCards || [])
      setTurn(d.turn)
      if (d.completed && d.turn.debrief) {
        setDebrief(d.turn.debrief)
        setTimeout(() => setScreen('debrief'), 300)
      }
    } catch (e) { setError(e.message) } finally { setLoading(false) }
  }

  const resetToRoles = () => { setScreen('roles'); setSession(null); setTurn(null); setDebrief(null) }

  // ---------------- WELCOME ----------------
  if (screen === 'welcome') {
    return (
      <div className="relative min-h-screen overflow-hidden">
        <div className="absolute inset-0">
          <img src={HERO_IMG} alt="" className="h-full w-full object-cover opacity-30" />
          <div className="absolute inset-0 bg-gradient-to-b from-neutral-950/70 via-neutral-950/85 to-neutral-950" />
        </div>
        <div className="relative z-10 mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center px-6 text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-1.5 text-sm text-amber-300">
              <Gavel className="h-4 w-4" /> Learn Indian law by living it
            </div>
            <h1 className="bg-gradient-to-br from-white via-amber-100 to-amber-400 bg-clip-text text-6xl font-black tracking-tight text-transparent sm:text-7xl">
              Lawmate
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-lg text-neutral-300">
              A story-driven adventure where every decision has legal consequences. Investigate, argue, choose — and discover the <span className="text-amber-300">Bharatiya Nyaya Sanhita</span>, your rights, and real Indian law through the story itself.
            </p>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.6 }}
            className="mt-10 w-full max-w-md rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-xl">
            <label className="mb-2 block text-left text-sm font-medium text-neutral-300">Enter your name, player</label>
            <div className="flex gap-2">
              <Input value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && startGame()}
                placeholder="e.g. Aarav" className="h-12 border-white/10 bg-neutral-900/80 text-base" />
              <Button onClick={startGame} disabled={!name.trim()} className="h-12 bg-amber-500 px-6 font-semibold text-neutral-950 hover:bg-amber-400">
                Begin <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
            <div className="mt-4 flex items-center justify-center gap-4 text-xs text-neutral-500">
              <span className="flex items-center gap-1"><Sparkles className="h-3 w-3" /> AI Game Master</span>
              <span className="flex items-center gap-1"><Layers className="h-3 w-3" /> Branching stories</span>
              <span className="flex items-center gap-1"><BookOpen className="h-3 w-3" /> Real law cards</span>
            </div>
          </motion.div>
        </div>
      </div>
    )
  }

  // ---------------- ROLE SELECT ----------------
  if (screen === 'roles') {
    return (
      <div className="min-h-screen px-6 py-12">
        <div className="mx-auto max-w-6xl">
          <div className="mb-2 text-sm text-amber-400">Welcome, {name} 👋</div>
          <h2 className="text-4xl font-black tracking-tight">Choose your role</h2>
          <p className="mt-2 text-neutral-400">Each role lives a different side of the law. Your choices — and their consequences — depend on who you are.</p>
          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {catalog.map((r, i) => {
              const Icon = ICONS[r.icon] || User
              return (
                <motion.button key={r.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
                  onClick={() => { setRole(r); setScreen('episodes') }}
                  className="group relative overflow-hidden rounded-2xl border border-white/10 bg-neutral-900/60 p-6 text-left transition hover:border-white/25 hover:bg-neutral-900">
                  <div className={`absolute -right-8 -top-8 h-28 w-28 rounded-full bg-gradient-to-br ${r.accent} opacity-20 blur-2xl transition group-hover:opacity-40`} />
                  <div className={`mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${r.accent} text-white shadow-lg`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-xl font-bold">{r.name}</h3>
                  <p className="mt-1.5 text-sm text-neutral-400">{r.tagline}</p>
                  <div className="mt-4 flex items-center gap-1.5 text-xs text-neutral-500">
                    <Layers className="h-3.5 w-3.5" /> {r.episodes.length} episodes
                    <ChevronRight className="ml-auto h-4 w-4 opacity-0 transition group-hover:opacity-100" />
                  </div>
                </motion.button>
              )
            })}
          </div>
        </div>
      </div>
    )
  }

  // ---------------- EPISODE SELECT ----------------
  if (screen === 'episodes' && role) {
    return (
      <div className="min-h-screen px-6 py-12">
        <div className="mx-auto max-w-4xl">
          <button onClick={() => setScreen('roles')} className="mb-6 flex items-center gap-1.5 text-sm text-neutral-400 hover:text-white">
            <ArrowLeft className="h-4 w-4" /> All roles
          </button>
          <h2 className="text-4xl font-black tracking-tight">{role.name}</h2>
          <p className="mt-2 text-neutral-400">{role.tagline}</p>
          <div className="mt-8 space-y-4">
            {role.episodes.map((ep, i) => (
              <motion.button key={ep.id} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}
                onClick={() => startEpisode(ep)}
                className="group flex w-full items-center gap-5 rounded-2xl border border-white/10 bg-neutral-900/60 p-5 text-left transition hover:border-amber-500/40 hover:bg-neutral-900">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-lg font-black text-amber-400">
                  {i + 1}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-bold">{ep.title}</h3>
                    <Badge variant="outline" className="border-amber-500/30 text-amber-300">{ep.campaign}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-neutral-400">{ep.summary}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-neutral-500">
                    <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{ep.duration}</span>
                    <span>{ep.difficulty}</span>
                    <span className="flex items-center gap-1"><ScrollText className="h-3.5 w-3.5" />{ep.laws.join(' · ')}</span>
                  </div>
                </div>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-500/10 text-amber-400 transition group-hover:bg-amber-500 group-hover:text-neutral-950">
                  <Play className="h-4 w-4" />
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      </div>
    )
  }

  // ---------------- DEBRIEF ----------------
  if (screen === 'debrief' && debrief) {
    return (
      <div className="min-h-screen px-6 py-12">
        <div className="mx-auto max-w-3xl">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-4xl shadow-2xl shadow-amber-500/20">
              {debrief.badge?.emoji || '⚖️'}
            </div>
            <div className="text-sm font-medium uppercase tracking-widest text-amber-400">Episode Complete</div>
            <h2 className="mt-2 text-3xl font-black">{debrief.verdictTitle || session?.episode?.title}</h2>
            <p className="mx-auto mt-3 max-w-xl text-neutral-300">{debrief.summary}</p>
            {debrief.badge && (
              <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-1.5 text-sm text-amber-300">
                <Award className="h-4 w-4" /> Badge earned: {debrief.badge.name}
              </div>
            )}
          </motion.div>

          <div className="mt-8 grid grid-cols-2 gap-4">
            <div className="rounded-2xl border border-white/10 bg-neutral-900/60 p-5 text-center">
              <Trophy className="mx-auto mb-1 h-6 w-6 text-amber-400" />
              <div className="text-3xl font-black">{stats.xp}</div>
              <div className="text-xs text-neutral-500">Experience</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-neutral-900/60 p-5 text-center">
              <Brain className="mx-auto mb-1 h-6 w-6 text-sky-400" />
              <div className="text-3xl font-black">{stats.insight}</div>
              <div className="text-xs text-neutral-500">Legal Insight</div>
            </div>
          </div>

          {debrief.lawsEncountered?.length > 0 && (
            <Section title="Laws you encountered" icon={ScrollText}>
              <div className="flex flex-wrap gap-2">
                {debrief.lawsEncountered.map((l, i) => (
                  <div key={i} className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-sm">
                    <span className="font-semibold text-amber-300">{l.act} {l.section}</span> <span className="text-neutral-400">— {l.title}</span>
                  </div>
                ))}
              </div>
            </Section>
          )}
          {debrief.mistakes?.length > 0 && (
            <Section title="Where you slipped" icon={AlertTriangle}>
              <ul className="space-y-2">{debrief.mistakes.map((m, i) => <li key={i} className="flex gap-2 text-sm text-neutral-300"><XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />{m}</li>)}</ul>
            </Section>
          )}
          {debrief.alternativePaths?.length > 0 && (
            <Section title="The legally savvy path" icon={Sparkles}>
              <ul className="space-y-2">{debrief.alternativePaths.map((m, i) => <li key={i} className="flex gap-2 text-sm text-neutral-300"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />{m}</li>)}</ul>
            </Section>
          )}
          {debrief.practicalAdvice && (
            <Section title="Real-life takeaway" icon={Quote}>
              <p className="text-sm leading-relaxed text-neutral-200">{debrief.practicalAdvice}</p>
            </Section>
          )}

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button onClick={resetToRoles} className="h-12 flex-1 bg-amber-500 font-semibold text-neutral-950 hover:bg-amber-400">Play another episode</Button>
            <Button onClick={() => setScreen('episodes')} variant="outline" className="h-12 flex-1 border-white/15 bg-transparent hover:bg-white/5">More {role?.name} cases</Button>
          </div>
        </div>
      </div>
    )
  }

  // ---------------- PLAY ----------------
  const scene = turn?.scene
  const outcome = turn?.outcome
  const bg = LOCATION_BG[scene?.location] || 'from-neutral-900 via-neutral-950 to-neutral-950'

  return (
    <div className={`min-h-screen bg-gradient-to-b ${bg} transition-colors duration-1000`}>
      {/* HUD */}
      <div className="sticky top-0 z-20 border-b border-white/10 bg-neutral-950/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-3">
          <button onClick={resetToRoles} className="flex items-center gap-1 text-sm text-neutral-400 hover:text-white">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold">{session?.episode?.title}</div>
            <div className="truncate text-xs text-neutral-500">{session?.role?.name} · {session?.episode?.campaign}</div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Stat icon={Trophy} value={stats.xp} color="text-amber-400" />
            <Stat icon={Brain} value={stats.insight} color="text-sky-400" />
            <button onClick={() => setShowCards(true)} className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-sm hover:bg-white/10">
              <BookOpen className="h-4 w-4 text-emerald-400" /> {lawCards.length}
            </button>
          </div>
        </div>
      </div>

      <div ref={sceneRef} className="mx-auto max-w-3xl px-5 py-8">
        {error && (
          <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-300">
            {error} <button onClick={() => setError(null)} className="ml-2 underline">dismiss</button>
          </div>
        )}

        <AnimatePresence mode="wait">
          {loading && !turn ? (
            <GmThinking key="init" text="The Game Master is setting the scene…" />
          ) : (
            <motion.div key={scene?.title || 'turn'} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
              {/* Outcome reveal from previous choice */}
              {outcome && <OutcomeCard outcome={outcome} />}

              {scene && (
                <div className="mt-6">
                  <div className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-neutral-500">
                    <span className="h-px w-6 bg-neutral-700" /> {scene.location?.replace('_', ' ')}
                  </div>
                  <h2 className="text-2xl font-black tracking-tight">{scene.title}</h2>
                  <p className="mt-4 whitespace-pre-wrap text-[17px] leading-relaxed text-neutral-200">{scene.narrative}</p>

                  {scene.dialogue?.length > 0 && (
                    <div className="mt-6 space-y-3">
                      {scene.dialogue.map((d, i) => (
                        <motion.div key={i} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.15 }}
                          className="rounded-2xl rounded-tl-sm border border-white/10 bg-white/5 p-4">
                          <div className="text-xs font-semibold uppercase tracking-wider text-amber-400">{d.speaker}</div>
                          <div className="mt-1 text-neutral-100">"{d.line}"</div>
                        </motion.div>
                      ))}
                    </div>
                  )}

                  {/* Choices */}
                  <div className="mt-8 space-y-3">
                    <div className="text-sm font-medium text-neutral-400">What do you do?</div>
                    {loading ? (
                      <GmThinking text="Consequences unfolding…" />
                    ) : (
                      scene.choices?.map((c, i) => (
                        <motion.button key={c.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.08 }}
                          onClick={() => makeChoice(c)} disabled={loading}
                          className="group flex w-full items-center gap-3 rounded-xl border border-white/10 bg-neutral-900/70 p-4 text-left transition hover:border-amber-500/50 hover:bg-neutral-900 disabled:opacity-50">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/10 bg-white/5 text-xs font-bold text-neutral-400 group-hover:border-amber-500/40 group-hover:text-amber-400">
                            {String.fromCharCode(65 + i)}
                          </span>
                          <span className="flex-1 text-[15px] text-neutral-100">{c.text}</span>
                          <ChevronRight className="h-4 w-4 text-neutral-600 transition group-hover:translate-x-1 group-hover:text-amber-400" />
                        </motion.button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Law Cards drawer */}
      <AnimatePresence>
        {showCards && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" onClick={() => setShowCards(false)}>
            <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 26, stiffness: 240 }}
              onClick={(e) => e.stopPropagation()}
              className="absolute right-0 top-0 h-full w-full max-w-md overflow-y-auto border-l border-white/10 bg-neutral-950 p-6">
              <div className="mb-5 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-lg font-bold"><BookOpen className="h-5 w-5 text-emerald-400" /> Law Cards</h3>
                <button onClick={() => setShowCards(false)} className="rounded-lg p-1.5 hover:bg-white/10"><X className="h-5 w-5" /></button>
              </div>
              {lawCards.length === 0 ? (
                <p className="text-sm text-neutral-500">No law cards yet. Make choices to unlock the laws behind them.</p>
              ) : (
                <div className="space-y-3">
                  {lawCards.map((c, i) => (
                    <div key={i} className="rounded-xl border border-emerald-500/20 bg-gradient-to-br from-emerald-500/10 to-transparent p-4">
                      <div className="flex items-center gap-2">
                        <Badge className="bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/20">{c.act} {c.section}</Badge>
                      </div>
                      <div className="mt-2 font-semibold">{c.title}</div>
                      <p className="mt-1 text-sm text-neutral-400">{c.summary}</p>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Stat({ icon: Icon, value, color }) {
  return (
    <div className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-sm">
      <Icon className={`h-4 w-4 ${color}`} /> <span className="font-semibold tabular-nums">{value}</span>
    </div>
  )
}

function Section({ title, icon: Icon, children }) {
  return (
    <div className="mt-6 rounded-2xl border border-white/10 bg-neutral-900/60 p-5">
      <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-neutral-400"><Icon className="h-4 w-4" /> {title}</h3>
      {children}
    </div>
  )
}

function OutcomeCard({ outcome }) {
  const v = VERDICT[outcome.verdict] || VERDICT.warning
  const VIcon = v.icon
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
      className={`rounded-2xl border ${v.ring} p-5`}>
      <div className="flex items-center gap-2">
        <VIcon className={`h-5 w-5 ${v.color}`} />
        <span className={`text-sm font-bold uppercase tracking-wider ${v.color}`}>{v.label}</span>
        {outcome.consequenceTag && (
          <span className="ml-auto rounded-full bg-black/30 px-3 py-1 text-xs font-medium text-neutral-300">{outcome.consequenceTag}</span>
        )}
      </div>
      <p className="mt-3 text-[15px] leading-relaxed text-neutral-100">{outcome.resultText}</p>

      {(outcome.xp > 0 || outcome.insight > 0) && (
        <div className="mt-3 flex gap-3 text-xs">
          {outcome.xp > 0 && <span className="flex items-center gap-1 text-amber-400"><Trophy className="h-3.5 w-3.5" /> +{outcome.xp} XP</span>}
          {outcome.insight > 0 && <span className="flex items-center gap-1 text-sky-400"><Brain className="h-3.5 w-3.5" /> +{outcome.insight} Insight</span>}
        </div>
      )}

      {outcome.legalInsights?.length > 0 && (
        <div className="mt-4 space-y-3 border-t border-white/10 pt-4">
          {outcome.legalInsights.map((l, i) => (
            <div key={i}>
              <div className="flex items-center gap-2 text-sm">
                <Scale className="h-4 w-4 text-amber-400" />
                <span className="font-semibold text-amber-300">{l.act} {l.section}</span>
                <span className="text-neutral-400">— {l.title}</span>
              </div>
              <p className="mt-1 pl-6 text-sm leading-relaxed text-neutral-300">{l.explanation}</p>
              {l.right && <p className="mt-1 pl-6 text-xs text-emerald-400/90">Right / duty involved: {l.right}</p>}
            </div>
          ))}
        </div>
      )}
    </motion.div>
  )
}

function GmThinking({ text }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="flex flex-col items-center justify-center gap-4 py-16 text-center">
      <div className="relative">
        <div className="absolute inset-0 animate-ping rounded-full bg-amber-500/20" />
        <div className="relative flex h-16 w-16 items-center justify-center rounded-full border border-amber-500/30 bg-amber-500/10">
          <Gavel className="h-7 w-7 text-amber-400" />
        </div>
      </div>
      <div className="flex items-center gap-2 text-neutral-400">
        <Loader2 className="h-4 w-4 animate-spin" /> {text}
      </div>
    </motion.div>
  )
}

export default App
