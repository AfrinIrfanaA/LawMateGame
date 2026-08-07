import { MongoClient } from 'mongodb'
import { v4 as uuidv4 } from 'uuid'
import { NextResponse } from 'next/server'

// ------------------------------------------------------------------
// MongoDB connection (cached singleton)
// ------------------------------------------------------------------
let client
let db

async function connectToMongo() {
  if (!client) {
    client = new MongoClient(process.env.MONGO_URL)
    await client.connect()
    db = client.db(process.env.DB_NAME)
  }
  return db
}

function handleCORS(response) {
  response.headers.set('Access-Control-Allow-Origin', process.env.CORS_ORIGINS || '*')
  response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  response.headers.set('Access-Control-Allow-Credentials', 'true')
  return response
}

export async function OPTIONS() {
  return handleCORS(new NextResponse(null, { status: 200 }))
}

// ------------------------------------------------------------------
// Game Catalog — Roles + Episodes (content generated live by the GM)
// ------------------------------------------------------------------
const CATALOG = [
  {
    id: 'student',
    name: 'College Student',
    icon: 'GraduationCap',
    accent: 'from-sky-500 to-indigo-600',
    tagline: 'Navigate campus life where every mistake has a legal lesson.',
    episodes: [
      { id: 'student-missing-phone', title: 'A Missing Phone', campaign: 'Cyber Crime', difficulty: 'Beginner', duration: '8 min', laws: ['BNS', 'BNSS', 'BSA'], summary: 'Your phone vanishes from the library. Report it, track it, or accuse a classmate?' },
      { id: 'student-ragging', title: 'The Welcome Party', campaign: 'Student Rights', difficulty: 'Beginner', duration: '7 min', laws: ['UGC Anti-Ragging', 'BNS'], summary: 'Seniors cross a line during a hostel "initiation". What are your rights?' },
      { id: 'student-online-fraud', title: 'The Scholarship Scam', campaign: 'Online Fraud', difficulty: 'Intermediate', duration: '9 min', laws: ['IT Act', 'BNS'], summary: 'A too-good-to-be-true scholarship link asks for your bank OTP.' },
    ],
  },
  {
    id: 'police',
    name: 'Police Officer',
    icon: 'Shield',
    accent: 'from-amber-500 to-red-600',
    tagline: 'Follow procedure — or watch your case collapse in court.',
    episodes: [
      { id: 'police-first-fir', title: 'The First FIR', campaign: 'Police Procedure', difficulty: 'Beginner', duration: '9 min', laws: ['BNSS', 'BNS'], summary: 'A frightened woman walks into your station at midnight. Every step is on record.' },
      { id: 'police-search-seizure', title: 'The Midnight Raid', campaign: 'Search & Seizure', difficulty: 'Intermediate', duration: '10 min', laws: ['BNSS', 'BSA'], summary: 'A tip-off, a locked house, no warrant. Do you break in?' },
      { id: 'police-custody', title: 'Twenty-Four Hours', campaign: 'Rights of the Accused', difficulty: 'Intermediate', duration: '9 min', laws: ['Constitution Art 22', 'BNSS'], summary: 'You have a suspect in custody and a ticking constitutional clock.' },
    ],
  },
  {
    id: 'lawyer',
    name: 'Lawyer',
    icon: 'Scale',
    accent: 'from-emerald-500 to-teal-600',
    tagline: 'Build the argument, cross-examine, and win — legally.',
    episodes: [
      { id: 'lawyer-bail', title: 'The Bail Application', campaign: 'Criminal Defence', difficulty: 'Intermediate', duration: '10 min', laws: ['BNSS', 'Constitution Art 21'], summary: 'Your client is behind bars. Craft the bail argument that frees them — or fails.' },
      { id: 'lawyer-consumer', title: 'The Broken Refrigerator', campaign: 'Consumer Protection', difficulty: 'Beginner', duration: '8 min', laws: ['Consumer Protection Act 2019'], summary: 'A cheated buyer needs justice. Which forum, which remedy?' },
      { id: 'lawyer-cross', title: 'The Cross-Examination', campaign: 'Trial Advocacy', difficulty: 'Advanced', duration: '11 min', laws: ['BSA', 'BNSS'], summary: 'One hostile witness stands between your client and acquittal.' },
    ],
  },
  {
    id: 'journalist',
    name: 'Journalist',
    icon: 'Newspaper',
    accent: 'from-fuchsia-500 to-purple-600',
    tagline: 'Chase the truth without crossing the law.',
    episodes: [
      { id: 'journalist-rti', title: 'The Vanishing Funds', campaign: 'Right to Information', difficulty: 'Beginner', duration: '8 min', laws: ['RTI Act 2005'], summary: 'A village road grant disappeared. An RTI could crack it wide open.' },
      { id: 'journalist-defamation', title: 'The Explosive Story', campaign: 'Media Law', difficulty: 'Intermediate', duration: '9 min', laws: ['BNS Defamation', 'Constitution Art 19'], summary: 'You have a scoop on a minister — and a defamation notice waiting to happen.' },
    ],
  },
  {
    id: 'cyber',
    name: 'Cyber Crime Investigator',
    icon: 'Laptop',
    accent: 'from-cyan-500 to-blue-600',
    tagline: 'Digital evidence is fragile. Handle with legal care.',
    episodes: [
      { id: 'cyber-upi-fraud', title: 'The Disappearing Savings', campaign: 'Financial Scams', difficulty: 'Intermediate', duration: '10 min', laws: ['IT Act', 'BNS', 'BSA'], summary: 'An elderly man loses ₹4 lakh to a UPI fraud. The clock is ticking on the money trail.' },
      { id: 'cyber-harassment', title: 'The Fake Profile', campaign: 'Digital Privacy', difficulty: 'Beginner', duration: '8 min', laws: ['IT Act', 'BNS'], summary: 'Someone is impersonating a college girl online. Trace, preserve, prosecute.' },
    ],
  },
  {
    id: 'citizen',
    name: 'Ordinary Citizen',
    icon: 'User',
    accent: 'from-rose-500 to-pink-600',
    tagline: 'Know your rights when life gets complicated.',
    episodes: [
      { id: 'citizen-accident', title: 'The Hit and Run', campaign: 'Road Accidents', difficulty: 'Beginner', duration: '8 min', laws: ['Motor Vehicles Act', 'BNS', 'BNSS'], summary: 'You witness a bike knock down a pedestrian and speed off. What now?' },
      { id: 'citizen-tenant', title: 'The Locked Door', campaign: 'Property Disputes', difficulty: 'Beginner', duration: '8 min', laws: ['Rent Control', 'BNS'], summary: 'Your landlord changes the locks over one month of rent. Is that legal?' },
      { id: 'citizen-workplace', title: 'The Uncomfortable Office', campaign: 'Workplace Harassment', difficulty: 'Intermediate', duration: '9 min', laws: ['PoSH Act 2013', 'BNS'], summary: 'A colleague reports harassment to you. Do you know the right process?' },
    ],
  },
]

function findEpisode(episodeId) {
  for (const role of CATALOG) {
    const ep = role.episodes.find((e) => e.id === episodeId)
    if (ep) return { role, episode: ep }
  }
  return null
}

// ------------------------------------------------------------------
// The AI Game Master
// ------------------------------------------------------------------
const GM_SYSTEM_PROMPT = `You are the GAME MASTER of "Lawmate", a cinematic, story-driven adventure game that teaches INDIAN LAW through interactive fiction. Think Ace Attorney meets Detroit: Become Human, set in India.

CORE PHILOSOPHY:
- The player LEARNS LAW BY LIVING IT — never by lecturing. Immerse them in a vivid, emotional, realistic Indian scenario.
- NEVER tell the player the "correct" choice in advance. Let them decide.
- Bad legal decisions lead to REALISTIC CONSEQUENCES (case dismissed, innocent person arrested, evidence declared inadmissible, bail rejected, fine imposed, rights violated). Good decisions move the story forward positively.
- ONLY AFTER a choice is made, reveal the outcome and explain which law applied and why.

LEGAL ACCURACY (India, current law as of 2024+):
- Use the NEW criminal codes that replaced the old ones: Bharatiya Nyaya Sanhita (BNS, replaced IPC), Bharatiya Nagarik Suraksha Sanhita (BNSS, replaced CrPC), Bharatiya Sakshya Adhiniyam (BSA, replaced Indian Evidence Act).
- Also draw on: Constitution of India, Consumer Protection Act 2019, IT Act 2000, POCSO, PoSH Act 2013, Motor Vehicles Act, RTI Act 2005, and other relevant Indian statutes.
- Cite specific Act + Section when reasonably confident. If unsure of the exact section number, name the Act and principle and keep the section general — DO NOT invent fake section numbers.

WRITING STYLE:
- Cinematic, second-person ("you"), present tense, tense and emotional but concise (narrative 2-4 short paragraphs max).
- Give characters Indian names and authentic settings (police stations, courts, colleges, chawls, cyber cells).
- Offer 2 to 4 meaningful choices per scene, mixing legally-correct, legally-risky, and ethically-tempting options. Do NOT label which is correct.
- An episode is 4 to 7 scenes long, then it ends with a debrief.

OUTPUT FORMAT — RESPOND WITH VALID JSON ONLY. No markdown, no commentary. Exactly this shape:
{
  "outcome": null | {
    "resultText": "cinematic consequence of the choice the player JUST made (2-3 sentences)",
    "verdict": "good" | "warning" | "bad",
    "consequenceTag": "short label e.g. 'Evidence inadmissible' or '' if none",
    "xp": number (0-40),
    "insight": number (0-30),
    "legalInsights": [ { "act": "e.g. BNSS", "section": "e.g. Section 173", "title": "short law name", "explanation": "plain-language why this applied to the choice", "right": "the right/duty involved or ''" } ],
    "lawCards": [ { "act": "BNS", "section": "Section 303", "title": "Theft", "summary": "one-line collectible summary" } ]
  },
  "scene": null | {
    "title": "scene title",
    "location": "one of: college, police_station, court, street, office, home, cyber_cell, hospital, village",
    "narrative": "cinematic scene text",
    "dialogue": [ { "speaker": "Name", "line": "spoken line" } ],
    "choices": [ { "id": "a", "text": "choice text", "kind": "legal" | "ethical" | "investigate" | "neutral" } ]
  },
  "episodeComplete": boolean,
  "debrief": null | {
    "summary": "how the case turned out",
    "lawsEncountered": [ { "act": "BNS", "section": "Section 303", "title": "Theft" } ],
    "mistakes": [ "plain-language mistake the player made, if any" ],
    "alternativePaths": [ "what a legally-savvy player could have done differently" ],
    "practicalAdvice": "real-life takeaway a citizen can use",
    "badge": { "name": "badge earned", "emoji": "single emoji" },
    "verdictTitle": "dramatic one-line verdict of the episode"
  }
}

RULES FOR THE FLOW:
- On the FIRST turn (player starts an episode): outcome = null, scene = opening scene, episodeComplete = false, debrief = null.
- On every subsequent turn: outcome = consequences of the choice just made; THEN either provide the next "scene" (episodeComplete=false, debrief=null) OR, if the story has reached its end (4-7 scenes), set scene=null, episodeComplete=true, and fill "debrief".
- Keep lawCards to 0-2 per turn (only genuinely relevant ones). legalInsights 1-2 per turn.
- Keep continuity with everything that happened before.`

function extractJson(text) {
  if (!text) throw new Error('empty LLM response')
  let t = text.trim()
  // strip markdown code fences if present
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fence) t = fence[1].trim()
  // fallback: slice from first { to last }
  if (!t.startsWith('{')) {
    const first = t.indexOf('{')
    const last = t.lastIndexOf('}')
    if (first !== -1 && last !== -1) t = t.slice(first, last + 1)
  }
  return JSON.parse(t)
}

async function callGameMaster(messages) {
  const key = process.env.EMERGENT_LLM_KEY
  const base = process.env.EMERGENT_LLM_BASE_URL
  const model = process.env.EMERGENT_LLM_MODEL || 'claude-sonnet-4-5-20250929'
  if (!key || !base) throw new Error('LLM not configured')

  const res = await fetch(`${base.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model,
      max_tokens: 2200,
      temperature: 0.85,
      messages: [{ role: 'system', content: GM_SYSTEM_PROMPT }, ...messages],
    }),
    signal: AbortSignal.timeout(90_000),
  })

  const rawText = await res.text()
  if (!res.ok) {
    console.error('LLM error', res.status, rawText.slice(0, 400))
    throw new Error(`LLM ${res.status}`)
  }
  const envelope = JSON.parse(rawText)
  const content = envelope?.choices?.[0]?.message?.content
  return extractJson(content)
}

// ------------------------------------------------------------------
// Route handler
// ------------------------------------------------------------------
async function handleRoute(request, { params }) {
  const { path = [] } = await params
  const route = `/${path.join('/')}`
  const method = request.method

  try {
    const database = await connectToMongo()

    if (route === '/' && method === 'GET') {
      return handleCORS(NextResponse.json({ message: 'Lawmate API' }))
    }

    // --- Catalog of roles + episodes ---
    if (route === '/catalog' && method === 'GET') {
      return handleCORS(NextResponse.json({ roles: CATALOG }))
    }

    // --- Start an episode ---
    if (route === '/game/start' && method === 'POST') {
      const body = await request.json()
      const { name, roleId, episodeId } = body
      if (!name || !episodeId) {
        return handleCORS(NextResponse.json({ error: 'name and episodeId are required' }, { status: 400 }))
      }
      const found = findEpisode(episodeId)
      if (!found) {
        return handleCORS(NextResponse.json({ error: 'episode not found' }, { status: 404 }))
      }
      const { role, episode } = found

      const kickoff = `The player "${name}" takes on the role of ${role.name}. Begin the episode titled "${episode.title}" (campaign: ${episode.campaign}). This episode should naturally teach these Indian laws: ${episode.laws.join(', ')}. Episode premise: ${episode.summary}. Generate the OPENING scene now (outcome must be null).`

      const messages = [{ role: 'user', content: kickoff }]
      const gm = await callGameMaster(messages)

      const sessionId = uuidv4()
      const session = {
        id: sessionId,
        playerName: name,
        roleId: role.id,
        roleName: role.name,
        episodeId: episode.id,
        episodeTitle: episode.title,
        campaign: episode.campaign,
        stats: { xp: 0, insight: 0, sceneCount: 1 },
        lawCards: [],
        badges: [],
        completed: false,
        messages: [...messages, { role: 'assistant', content: JSON.stringify(gm) }],
        createdAt: new Date(),
        updatedAt: new Date(),
      }
      await database.collection('sessions').insertOne(session)

      return handleCORS(NextResponse.json({
        sessionId,
        role: { id: role.id, name: role.name, accent: role.accent, icon: role.icon },
        episode,
        turn: gm,
        stats: session.stats,
        lawCards: session.lawCards,
      }))
    }

    // --- Make a choice ---
    if (route === '/game/choice' && method === 'POST') {
      const body = await request.json()
      const { sessionId, choiceText } = body
      if (!sessionId || !choiceText) {
        return handleCORS(NextResponse.json({ error: 'sessionId and choiceText are required' }, { status: 400 }))
      }
      const session = await database.collection('sessions').findOne({ id: sessionId })
      if (!session) {
        return handleCORS(NextResponse.json({ error: 'session not found' }, { status: 404 }))
      }
      if (session.completed) {
        return handleCORS(NextResponse.json({ error: 'episode already completed' }, { status: 400 }))
      }

      const userMsg = { role: 'user', content: `The player chooses: "${choiceText}". Reveal the outcome of this choice, then continue the story (or end the episode with a debrief if it has reached a natural conclusion).` }
      const convo = [...session.messages, userMsg]
      const gm = await callGameMaster(convo)

      // update stats + collectibles
      const stats = { ...session.stats }
      const lawCards = [...(session.lawCards || [])]
      const badges = [...(session.badges || [])]
      if (gm.outcome) {
        stats.xp += Number(gm.outcome.xp || 0)
        stats.insight += Number(gm.outcome.insight || 0)
        if (Array.isArray(gm.outcome.lawCards)) {
          for (const card of gm.outcome.lawCards) {
            const key = `${card.act}-${card.section}`
            if (!lawCards.some((c) => `${c.act}-${c.section}` === key)) lawCards.push(card)
          }
        }
      }
      let completed = false
      if (gm.episodeComplete) {
        completed = true
        if (gm.debrief?.badge) badges.push(gm.debrief.badge)
      } else if (gm.scene) {
        stats.sceneCount = (stats.sceneCount || 0) + 1
      }

      await database.collection('sessions').updateOne(
        { id: sessionId },
        {
          $set: {
            stats,
            lawCards,
            badges,
            completed,
            messages: [...convo, { role: 'assistant', content: JSON.stringify(gm) }],
            updatedAt: new Date(),
          },
        }
      )

      return handleCORS(NextResponse.json({ sessionId, turn: gm, stats, lawCards, completed }))
    }

    // --- Resume / fetch a session ---
    if (route.startsWith('/game/session/') && method === 'GET') {
      const id = route.replace('/game/session/', '')
      const session = await database.collection('sessions').findOne({ id })
      if (!session) return handleCORS(NextResponse.json({ error: 'not found' }, { status: 404 }))
      const lastAssistant = [...session.messages].reverse().find((m) => m.role === 'assistant')
      const turn = lastAssistant ? JSON.parse(lastAssistant.content) : null
      const { _id, messages, ...rest } = session
      return handleCORS(NextResponse.json({ ...rest, turn }))
    }

    // --- Player profile: list a player's sessions ---
    if (route === '/profile' && method === 'GET') {
      const url = new URL(request.url)
      const name = url.searchParams.get('name')
      if (!name) return handleCORS(NextResponse.json({ error: 'name required' }, { status: 400 }))
      const sessions = await database.collection('sessions')
        .find({ playerName: name })
        .sort({ updatedAt: -1 })
        .limit(50)
        .toArray()
      const cleaned = sessions.map(({ _id, messages, ...rest }) => rest)
      const totalXp = cleaned.reduce((s, x) => s + (x.stats?.xp || 0), 0)
      const totalInsight = cleaned.reduce((s, x) => s + (x.stats?.insight || 0), 0)
      const allBadges = cleaned.flatMap((x) => x.badges || [])
      const allCards = cleaned.flatMap((x) => x.lawCards || [])
      return handleCORS(NextResponse.json({ sessions: cleaned, totalXp, totalInsight, badges: allBadges, lawCardCount: allCards.length }))
    }

    return handleCORS(NextResponse.json({ error: `Route ${route} not found` }, { status: 404 }))
  } catch (error) {
    console.error('API Error:', error)
    return handleCORS(NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 }))
  }
}

export const GET = handleRoute
export const POST = handleRoute
export const PUT = handleRoute
export const DELETE = handleRoute
export const PATCH = handleRoute
