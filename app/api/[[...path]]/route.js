import dns from 'node:dns'
import { MongoClient } from 'mongodb'
import { v4 as uuidv4 } from 'uuid'
import { NextResponse } from 'next/server'
import { DETECTIVE_CHAPTERS, DETECTIVE_CASES } from '../../../lib/detective'

// ------------------------------------------------------------------
// MongoDB
// ------------------------------------------------------------------
let client
let db
async function connectToMongo() {
  const mongoDnsServers = process.env.MONGO_DNS_SERVERS?.split(',').map((server) => server.trim()).filter(Boolean)
  const dnsServers = mongoDnsServers?.length ? mongoDnsServers : ['1.1.1.1', '1.0.0.1']

  if (!process.env.MONGO_URL || !process.env.DB_NAME) {
    throw new Error('Database is not configured. Set MONGO_URL and DB_NAME in .env.local.')
  }
  if (!client) {
    let connectionUri = process.env.MONGO_URL
    if (connectionUri.startsWith('mongodb+srv://')) {
      try {
        const parsed = new URL(connectionUri)
        const username = encodeURIComponent(parsed.username)
        const password = encodeURIComponent(parsed.password)
        const clusterHost = parsed.hostname
        const resolver = new dns.promises.Resolver()
        resolver.setServers(dnsServers)
        const srvRecords = await resolver.resolveSrv(`_mongodb._tcp.${clusterHost}`)
        const txtRecords = await resolver.resolveTxt(clusterHost).catch(() => [])
        const txtOptions = txtRecords.flat().join('&')
        const replicaSetMatch = txtOptions.match(/(?:^|&)replicaSet=([^&]+)/)
        const authSourceMatch = txtOptions.match(/(?:^|&)authSource=([^&]+)/)
        const hosts = srvRecords
          .sort((a, b) => a.priority - b.priority)
          .map((record) => `${record.name}:${record.port}`)
          .join(',')
        const options = new URLSearchParams()
        if (replicaSetMatch) options.set('replicaSet', decodeURIComponent(replicaSetMatch[1]))
        options.set('authSource', authSourceMatch ? decodeURIComponent(authSourceMatch[1]) : 'admin')
        options.set('tls', 'true')
        options.set('retryWrites', 'true')
        options.set('w', 'majority')
        connectionUri = `mongodb://${username}:${password}@${hosts}/${process.env.DB_NAME || 'lawgame'}?${options.toString()}`
      } catch (error) {
        console.error('MongoDB DNS fallback failed:', error.code || error.message)
      }
    }
    const mongoClient = new MongoClient(connectionUri)
    await mongoClient.connect()
    client = mongoClient
    db = mongoClient.db(process.env.DB_NAME)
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
export async function OPTIONS() { return handleCORS(new NextResponse(null, { status: 200 })) }

// ------------------------------------------------------------------
// Catalog — Roles + Episodes
// ------------------------------------------------------------------
const CATALOG = [
  { id: 'student', name: 'College Student', icon: 'GraduationCap', accent: 'from-sky-500 to-indigo-600', tagline: 'Navigate campus life where every mistake has a legal lesson.', episodes: [
    { id: 'student-missing-phone', title: 'A Missing Phone', campaign: 'Cyber Crime', difficulty: 'Beginner', duration: '8 min', laws: ['BNS', 'BNSS', 'BSA'], summary: 'Your phone vanishes from the library. Report it, track it, or accuse a classmate?' },
    { id: 'student-ragging', title: 'The Welcome Party', campaign: 'Student Rights', difficulty: 'Beginner', duration: '7 min', laws: ['UGC Anti-Ragging', 'BNS'], summary: 'Seniors cross a line during a hostel "initiation". What are your rights?' },
    { id: 'student-online-fraud', title: 'The Scholarship Scam', campaign: 'Online Fraud', difficulty: 'Intermediate', duration: '9 min', laws: ['IT Act', 'BNS'], summary: 'A too-good-to-be-true scholarship link asks for your bank OTP.' },
  ]},
  { id: 'police', name: 'Police Officer', icon: 'Shield', accent: 'from-amber-500 to-red-600', tagline: 'Follow procedure — or watch your case collapse in court.', episodes: [
    { id: 'police-first-fir', title: 'The First FIR', campaign: 'Police Procedure', difficulty: 'Beginner', duration: '9 min', laws: ['BNSS', 'BNS'], summary: 'A frightened woman walks into your station at midnight. Every step is on record.' },
    { id: 'police-search-seizure', title: 'The Midnight Raid', campaign: 'Search & Seizure', difficulty: 'Intermediate', duration: '10 min', laws: ['BNSS', 'BSA'], summary: 'A tip-off, a locked house, no warrant. Do you break in?' },
    { id: 'police-custody', title: 'Twenty-Four Hours', campaign: 'Rights of the Accused', difficulty: 'Intermediate', duration: '9 min', laws: ['Constitution Art 22', 'BNSS'], summary: 'You have a suspect in custody and a ticking constitutional clock.' },
  ]},
  { id: 'lawyer', name: 'Lawyer', icon: 'Scale', accent: 'from-emerald-500 to-teal-600', tagline: 'Build the argument, cross-examine, and win — legally.', episodes: [
    { id: 'lawyer-bail', title: 'The Bail Application', campaign: 'Criminal Defence', difficulty: 'Intermediate', duration: '10 min', laws: ['BNSS', 'Constitution Art 21'], summary: 'Your client is behind bars. Craft the bail argument that frees them — or fails.' },
    { id: 'lawyer-consumer', title: 'The Broken Refrigerator', campaign: 'Consumer Protection', difficulty: 'Beginner', duration: '8 min', laws: ['Consumer Protection Act 2019'], summary: 'A cheated buyer needs justice. Which forum, which remedy?' },
    { id: 'lawyer-cross', title: 'The Cross-Examination', campaign: 'Trial Advocacy', difficulty: 'Advanced', duration: '11 min', laws: ['BSA', 'BNSS'], summary: 'One hostile witness stands between your client and acquittal.' },
  ]},
  { id: 'journalist', name: 'Journalist', icon: 'Newspaper', accent: 'from-fuchsia-500 to-purple-600', tagline: 'Chase the truth without crossing the law.', episodes: [
    { id: 'journalist-rti', title: 'The Vanishing Funds', campaign: 'Right to Information', difficulty: 'Beginner', duration: '8 min', laws: ['RTI Act 2005'], summary: 'A village road grant disappeared. An RTI could crack it wide open.' },
    { id: 'journalist-defamation', title: 'The Explosive Story', campaign: 'Media Law', difficulty: 'Intermediate', duration: '9 min', laws: ['BNS Defamation', 'Constitution Art 19'], summary: 'You have a scoop on a minister — and a defamation notice waiting to happen.' },
  ]},
  { id: 'cyber', name: 'Cyber Crime Investigator', icon: 'Laptop', accent: 'from-cyan-500 to-blue-600', tagline: 'Digital evidence is fragile. Handle with legal care.', episodes: [
    { id: 'cyber-upi-fraud', title: 'The Disappearing Savings', campaign: 'Financial Scams', difficulty: 'Intermediate', duration: '10 min', laws: ['IT Act', 'BNS', 'BSA'], summary: 'An elderly man loses ₹4 lakh to a UPI fraud. The clock is ticking on the money trail.' },
    { id: 'cyber-harassment', title: 'The Fake Profile', campaign: 'Digital Privacy', difficulty: 'Beginner', duration: '8 min', laws: ['IT Act', 'BNS'], summary: 'Someone is impersonating a college girl online. Trace, preserve, prosecute.' },
  ]},
  { id: 'citizen', name: 'Ordinary Citizen', icon: 'User', accent: 'from-rose-500 to-pink-600', tagline: 'Know your rights when life gets complicated.', episodes: [
    { id: 'citizen-accident', title: 'The Hit and Run', campaign: 'Road Accidents', difficulty: 'Beginner', duration: '8 min', laws: ['Motor Vehicles Act', 'BNS', 'BNSS'], summary: 'You witness a bike knock down a pedestrian and speed off. What now?' },
    { id: 'citizen-tenant', title: 'The Locked Door', campaign: 'Property Disputes', difficulty: 'Beginner', duration: '8 min', laws: ['Rent Control', 'BNS'], summary: 'Your landlord changes the locks over one month of rent. Is that legal?' },
    { id: 'citizen-workplace', title: 'The Uncomfortable Office', campaign: 'Workplace Harassment', difficulty: 'Intermediate', duration: '9 min', laws: ['PoSH Act 2013', 'BNS'], summary: 'A colleague reports harassment to you. Do you know the right process?' },
  ]},
]
function findEpisode(episodeId) {
  for (const role of CATALOG) { const ep = role.episodes.find((e) => e.id === episodeId); if (ep) return { role, episode: ep } }
  return null
}

function getPublicDetectiveCase(detectiveCase) {
  return {
    ...detectiveCase,
    missions: detectiveCase.missions.map((mission) => ({
      id: mission.id,
      title: mission.title,
      type: mission.type,
      instructions: mission.instructions,
      ...(mission.options ? { options: mission.options } : {}),
      ...(mission.type === 'briefing' ? { briefing: detectiveCase.briefing, incident: detectiveCase.incident, characters: detectiveCase.characters } : {}),
      ...(mission.type === 'evidence' ? { evidence: detectiveCase.evidence } : {}),
      ...(mission.type === 'recap' ? {
        recap: {
          law: detectiveCase.law,
          principle: detectiveCase.principle,
          sourceUrl: detectiveCase.sourceUrl,
        },
      } : {}),
    })),
  }
}

// ------------------------------------------------------------------
// Courtroom Trials — cross-examination cases
// ------------------------------------------------------------------
const TRIALS = [
  { id: 'trial-alibi', title: 'The Alibi That Cracked', side: 'Prosecution', difficulty: 'Intermediate', witness: 'Defence alibi witness', summary: 'A witness swears the accused was at a wedding during the robbery. Dismantle the alibi under cross-examination.', focus: ['BSA cross-examination', 'Leading questions', 'Contradiction'] },
  { id: 'trial-eyewitness', title: 'The Certain Eyewitness', side: 'Defence', difficulty: 'Beginner', witness: 'Eyewitness', summary: 'The eyewitness is "one hundred percent sure" it was your client. Test their perception, lighting and memory.', focus: ['BSA credibility', 'Test of perception'] },
  { id: 'trial-expert', title: 'The Paid Expert', side: 'Defence', difficulty: 'Advanced', witness: 'Forensic expert', summary: 'A hired forensic expert backs the prosecution. Expose bias, assumptions and the limits of the science.', focus: ['BSA expert opinion', 'Bias', 'Impeachment'] },
]

// ------------------------------------------------------------------
// LLM helpers
// ------------------------------------------------------------------
function extractJson(text) {
  if (!text) throw new Error('empty LLM response')
  let t = text.trim()
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fence) t = fence[1].trim()
  if (!t.startsWith('{')) { const f = t.indexOf('{'); const l = t.lastIndexOf('}'); if (f !== -1 && l !== -1) t = t.slice(f, l + 1) }
  return JSON.parse(t)
}

async function callLLM(messages, systemPrompt, maxTokens = 2200) {
  const key = process.env.EMERGENT_LLM_KEY
  const base = process.env.EMERGENT_LLM_BASE_URL
  const model = process.env.EMERGENT_LLM_MODEL || 'claude-sonnet-4-5-20250929'
  if (!key || !base) throw new Error('LLM not configured')
  const res = await fetch(`${base.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({ model, max_tokens: maxTokens, temperature: 0.85, messages: [{ role: 'system', content: systemPrompt }, ...messages] }),
    signal: AbortSignal.timeout(90_000),
  })
  const rawText = await res.text()
  if (!res.ok) { console.error('LLM error', res.status, rawText.slice(0, 400)); throw new Error(`LLM ${res.status}`) }
  const envelope = JSON.parse(rawText)
  return extractJson(envelope?.choices?.[0]?.message?.content)
}

async function callTutor(message, legalContext) {
  const key = process.env.EMERGENT_LLM_KEY
  const base = process.env.EMERGENT_LLM_BASE_URL
  const model = process.env.EMERGENT_LLM_MODEL || 'qwen2.5:3b'
  if (!key || !base) throw new Error('AI tutor not configured')
  const systemPrompt = `You are an Indian-law educational tutor inside a fictional detective game. Use ONLY this verified context: ${JSON.stringify(legalContext)}. Explain simply. Do not invent sections, judgments or cases. Do not act as a lawyer or give personalized legal advice. End by reminding the user to consult a qualified professional for real situations.`
  const res = await fetch(`${base.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({ model, max_tokens: 350, temperature: 0.3, messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: message }] }),
    signal: AbortSignal.timeout(20_000),
  })
  if (!res.ok) throw new Error(`AI tutor ${res.status}`)
  const envelope = await res.json()
  return envelope?.choices?.[0]?.message?.content || 'The AI tutor is unavailable. Review the learning recap and official source instead.'
}

async function generateImage(prompt) {
  const key = process.env.EMERGENT_LLM_KEY
  const base = process.env.EMERGENT_LLM_BASE_URL
  const style = 'Cinematic digital painting, dramatic moody lighting, atmospheric, film-still composition, Indian setting, visual-novel game concept art, no text, no words, no watermark, no captions.'
  const res = await fetch(`${base.replace(/\/$/, '')}/images/generations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({ model: 'gpt-image-1', prompt: `${style} ${prompt}`, n: 1, size: '1536x1024', quality: 'low' }),
    signal: AbortSignal.timeout(90_000),
  })
  const rawText = await res.text()
  if (!res.ok) { console.error('IMG error', res.status, rawText.slice(0, 300)); throw new Error(`IMG ${res.status}`) }
  const env = JSON.parse(rawText)
  const b64 = env?.data?.[0]?.b64_json
  if (!b64) throw new Error('no image returned')
  return `data:image/png;base64,${b64}`
}

// ------------------------------------------------------------------
// System prompts
// ------------------------------------------------------------------
const GM_SYSTEM_PROMPT = `You are the GAME MASTER of "Lawmate", a cinematic, story-driven adventure game that teaches INDIAN LAW through interactive fiction. Think Ace Attorney meets Detroit: Become Human, set in India.

CORE PHILOSOPHY:
- The player LEARNS LAW BY LIVING IT — never by lecturing. Immerse them in a vivid, emotional, realistic Indian scenario.
- NEVER tell the player the "correct" choice in advance.
- Bad legal decisions lead to REALISTIC CONSEQUENCES (case dismissed, innocent person arrested, evidence inadmissible, bail rejected, fine imposed, rights violated). Good decisions move the story forward positively.
- ONLY AFTER a choice is made, reveal the outcome and explain which law applied and why.

LEGAL ACCURACY (India, current law 2024+): Use the NEW codes: Bharatiya Nyaya Sanhita (BNS, replaced IPC), Bharatiya Nagarik Suraksha Sanhita (BNSS, replaced CrPC), Bharatiya Sakshya Adhiniyam (BSA, replaced Evidence Act). Also Constitution, Consumer Protection Act 2019, IT Act 2000, POCSO, PoSH Act 2013, Motor Vehicles Act, RTI Act 2005, etc. Cite Act + Section when reasonably confident; if unsure of the exact number, name the Act and principle — DO NOT invent fake section numbers.

STYLE: Cinematic, second-person, present tense, tense and concise (narrative 2-4 short paragraphs). Indian names and authentic settings. Offer 2-4 meaningful choices mixing legally-correct, risky, and ethically-tempting options without labelling them. An episode is 4-7 scenes then a debrief.

OUTPUT VALID JSON ONLY, exactly this shape:
{
  "outcome": null | { "resultText": "consequence of the choice just made (2-3 sentences)", "verdict": "good"|"warning"|"bad", "consequenceTag": "short label or ''", "xp": 0-40, "insight": 0-30, "legalInsights": [ { "act": "BNSS", "section": "Section 173", "title": "short name", "explanation": "why this applied", "right": "right/duty or ''" } ], "lawCards": [ { "act": "BNS", "section": "Section 303", "title": "Theft", "summary": "one-line collectible" } ] },
  "scene": null | { "title": "scene title", "location": "college|police_station|court|street|office|home|cyber_cell|hospital|village", "narrative": "cinematic scene text", "artPrompt": "one vivid sentence describing this scene visually for an illustrator: setting, key characters, mood, lighting — never include words/letters in the image", "dialogue": [ { "speaker": "Name", "line": "spoken line" } ], "choices": [ { "id": "a", "text": "choice text", "kind": "legal"|"ethical"|"investigate"|"neutral" } ] },
  "episodeComplete": boolean,
  "debrief": null | { "summary": "how the case turned out", "lawsEncountered": [ { "act": "BNS", "section": "Section 303", "title": "Theft" } ], "mistakes": [ "..." ], "alternativePaths": [ "..." ], "practicalAdvice": "real-life takeaway", "badge": { "name": "badge", "emoji": "single emoji" }, "verdictTitle": "dramatic one-line verdict" }
}

FLOW: First turn -> outcome=null, scene=opening, episodeComplete=false. Every later turn -> outcome=consequences of the choice, THEN either next scene OR (after 4-7 scenes) scene=null, episodeComplete=true, debrief filled. lawCards 0-2/turn, legalInsights 1-2/turn. Always include artPrompt on every scene. Keep continuity.`

const TRIAL_SYSTEM_PROMPT = `You are the GAME MASTER running "COURTROOM TRIALS" in Lawmate — a dramatic Indian courtroom CROSS-EXAMINATION mini-game (like Ace Attorney). The player is a lawyer cross-examining a witness. Their goal: break the witness's credibility by choosing the right lines of questioning.

RULES OF THE GAME:
- The witness has a hidden weakness, contradiction, or shaky assumption in their testimony. Good questions expose it; weak/irrelevant/badgering questions do not and may draw a sustained OBJECTION from opposing counsel.
- Apply the Bharatiya Sakshya Adhiniyam (BSA, which replaced the Indian Evidence Act) rules of examination: cross-examination permits LEADING questions; a party may impeach credibility, test perception/memory, expose bias/interest, and confront a witness with prior inconsistent statements; questions must be relevant; irrelevant, scandalous, or indecent questions can be objected to. Cite BSA sections generally (do not invent precise fake numbers if unsure).
- Keep it dramatic, tense, cinematic, and educational. Witness reactions should feel human.

I (the server) manage the witness's CREDIBILITY meter (0-100) and remaining QUESTIONS. On each of my messages I tell you the current credibility and how many questions remain AFTER the current one. You decide the DAMAGE this question does (0-40) based on how legally effective and well-aimed it is.

OUTPUT VALID JSON ONLY, exactly this shape:
{
  "witnessResponse": "what the witness says in reply (1-3 sentences, in character)",
  "reaction": "calm"|"defensive"|"rattled"|"cornered",
  "hit": boolean,
  "damage": 0-40,
  "objection": null | { "by": "Opposing Counsel", "text": "Objection! ...", "sustained": boolean, "reason": "leading|irrelevant|argumentative|badgering|assumes facts" },
  "bsaNote": { "act": "BSA", "section": "Section ...", "title": "short principle", "explanation": "why this question is (or isn't) proper cross-examination under the BSA" },
  "trialComplete": boolean,
  "verdict": null | { "won": boolean, "title": "dramatic verdict headline", "summary": "how the cross-examination resolved", "xp": 0-120, "badge": { "name": "badge", "emoji": "single emoji" }, "lawsUsed": [ { "act": "BSA", "section": "Section ...", "title": "..." } ], "lesson": "real-life cross-examination takeaway" },
  "questions": null | [ { "id": "a", "text": "next question the player could ask", "kind": "leading"|"perception"|"bias"|"prior_statement"|"risky" } ]
}

FLOW:
- On SETUP (first message), also include a "setup" object BEFORE the rest:
  add these fields to your JSON: "caseBrief" (2-3 sentences), "yourSide" ("Prosecution"/"Defence"), "witness" { "name", "role", "demeanour" }, "testimony" (the sworn statement you must break), "objective" (one line). For the setup turn, witnessResponse = the witness delivering their testimony, reaction="calm", hit=false, damage=0, objection=null, bsaNote a general note about the purpose of cross-examination under BSA, trialComplete=false, and provide 3-4 opening "questions".
- On each later turn: react to the chosen question. If credibility would hit 0 (witness breaks) OR questions run out, set trialComplete=true and fill "verdict" (won=true if the witness broke, false if the testimony held), questions=null. Otherwise trialComplete=false, verdict=null, and give 3-4 fresh "questions" that adapt to what's been revealed.
Keep continuity across the whole cross-examination.`

// ------------------------------------------------------------------
// Routes
// ------------------------------------------------------------------
async function handleRoute(request, { params }) {
  const { path = [] } = await params
  const route = `/${path.join('/')}`
  const method = request.method
  try {
    if (route === '/' && method === 'GET') return handleCORS(NextResponse.json({ message: 'Lawmate API' }))
    if (route === '/catalog' && method === 'GET') return handleCORS(NextResponse.json({ roles: CATALOG }))
    if (route === '/trials' && method === 'GET') return handleCORS(NextResponse.json({ trials: TRIALS }))
    if (route === '/detective/catalog' && method === 'GET') {
      const chapters = DETECTIVE_CHAPTERS.map((chapter) => ({
        ...chapter,
        cases: DETECTIVE_CASES.filter((item) => item.chapter === chapter.id).map((item) => ({
          id: item.id,
          title: item.title,
          difficulty: item.difficulty,
          location: item.location,
        })),
      }))
      return handleCORS(NextResponse.json({ chapters }))
    }
    if (route.startsWith('/detective/case/') && method === 'GET') {
      const id = route.replace('/detective/case/', '')
      const detectiveCase = DETECTIVE_CASES.find((item) => item.id === id)
      if (!detectiveCase) return handleCORS(NextResponse.json({ error: 'Case not found' }, { status: 404 }))
      return handleCORS(NextResponse.json({ case: getPublicDetectiveCase(detectiveCase) }))
    }

    const database = await connectToMongo()

    // ---- Scene art generation (progressive) ----
    if (route === '/scene/image' && method === 'POST') {
      const body = await request.json()
      const { sessionId, sceneKey, prompt } = body
      if (!prompt) return handleCORS(NextResponse.json({ error: 'prompt required' }, { status: 400 }))
      const cacheKey = `${sessionId || 'anon'}::${sceneKey || prompt.slice(0, 40)}`
      const cached = await database.collection('scene_images').findOne({ cacheKey })
      if (cached) return handleCORS(NextResponse.json({ imageUrl: cached.imageUrl, cached: true }))
      const imageUrl = await generateImage(prompt)
      await database.collection('scene_images').updateOne(
        { cacheKey }, { $set: { cacheKey, imageUrl, createdAt: new Date() } }, { upsert: true }
      )
      return handleCORS(NextResponse.json({ imageUrl, cached: false }))
    }

    // ---- Legal Quest: Case Detective ----
    if (route === '/detective/start' && method === 'POST') {
      const body = await request.json()
      const { name, caseId } = body
      if (!name || !caseId) return handleCORS(NextResponse.json({ error: 'name and caseId are required' }, { status: 400 }))
      const detectiveCase = DETECTIVE_CASES.find((item) => item.id === caseId)
      if (!detectiveCase) return handleCORS(NextResponse.json({ error: 'Case not found' }, { status: 404 }))
      const sessionId = uuidv4()
      const session = {
        id: sessionId,
        playerName: name,
        caseId,
        missionIndex: 0,
        xp: 0,
        coins: 0,
        completed: false,
        completedMissions: [],
        answers: [],
        startedAt: new Date(),
        updatedAt: new Date(),
      }
      await database.collection('detective_sessions').insertOne(session)
      return handleCORS(NextResponse.json({
        sessionId,
        case: getPublicDetectiveCase(detectiveCase),
        missionIndex: 0,
        xp: 0,
        coins: 0,
        completed: false,
        educationalNotice: 'This game is intended for educational purposes only. Its fictional cases and verdicts are not legal advice or actual court decisions.',
      }))
    }

    if (route === '/detective/action' && method === 'POST') {
      const body = await request.json()
      const { sessionId, missionId, optionIndex, clues = [] } = body
      if (!sessionId || !missionId) return handleCORS(NextResponse.json({ error: 'sessionId and missionId are required' }, { status: 400 }))
      const session = await database.collection('detective_sessions').findOne({ id: sessionId })
      if (!session) return handleCORS(NextResponse.json({ error: 'Detective session not found' }, { status: 404 }))
      if (session.completed) return handleCORS(NextResponse.json({ error: 'Case already completed' }, { status: 400 }))
      const detectiveCase = DETECTIVE_CASES.find((item) => item.id === session.caseId)
      if (!detectiveCase) return handleCORS(NextResponse.json({ error: 'Case not found' }, { status: 404 }))
      const missionIndex = detectiveCase.missions.findIndex((mission) => mission.id === missionId)
      if (missionIndex !== session.missionIndex) return handleCORS(NextResponse.json({ error: 'Mission out of sequence' }, { status: 409 }))
      const mission = detectiveCase.missions[missionIndex]
      let correct = null
      let explanation = null
      let feedback = null
      let xp = session.xp
      let coins = session.coins

      if (['scenario', 'law', 'verdict', 'true-false', 'procedure', 'matching'].includes(mission.type)) {
        const selected = Number(optionIndex)
        if (!Number.isInteger(selected) || selected < 0 || selected >= mission.options.length) {
          return handleCORS(NextResponse.json({ error: 'A valid option is required' }, { status: 400 }))
        }
        correct = selected === mission.correct
        explanation = mission.explanation
        feedback = correct ? 'Correct detective reasoning.' : 'Not quite. Review the evidence and legal principle before continuing.'
        xp += correct ? 30 : 5
        coins += correct ? 10 : 2
      } else if (mission.type === 'evidence') {
        if (!Array.isArray(clues) || clues.length === 0) {
          return handleCORS(NextResponse.json({ error: 'Select at least one clue' }, { status: 400 }))
        }
        xp += 15
        coins += 5
      } else {
        xp += 10
        coins += 3
      }

      const completedMissions = [...new Set([...session.completedMissions, missionId])]
      const answers = correct === null ? session.answers : [...session.answers, { missionId, optionIndex: Number(optionIndex), correct }]
      const collectedClues = mission.type === 'evidence'
        ? [...new Set([...(session.collectedClues || []), ...clues])]
        : session.collectedClues || []
      const nextIndex = missionIndex + 1
      const completed = nextIndex >= detectiveCase.missions.length
      const badge = completed ? 'Case Detective' : null
      await database.collection('detective_sessions').updateOne(
        { id: sessionId },
        { $set: { missionIndex: nextIndex, xp, coins, completed, completedMissions, answers, collectedClues, badge, updatedAt: new Date() } },
      )

      const publicCase = getPublicDetectiveCase(detectiveCase)
      return handleCORS(NextResponse.json({
        correct,
        explanation,
        feedback,
        xp,
        coins,
        missionIndex: completed ? nextIndex : nextIndex,
        completed,
        nextMission: completed ? null : publicCase.missions[nextIndex],
        recap: completed ? publicCase.missions[publicCase.missions.length - 1].recap : null,
        badge,
        collectedClues,
        educationalNotice: 'This is a fictional educational scenario, not legal advice or an actual court decision.',
      }))
    }

    if (route === '/detective/progress' && method === 'GET') {
      const url = new URL(request.url)
      const name = url.searchParams.get('name')
      if (!name) return handleCORS(NextResponse.json({ error: 'name required' }, { status: 400 }))
      const sessions = await database.collection('detective_sessions').find({ playerName: name }).sort({ updatedAt: -1 }).limit(100).toArray()
      const cleaned = sessions.map(({ _id, answers, ...rest }) => ({
        ...rest,
        answerCount: answers?.length || 0,
      }))
      const xp = cleaned.reduce((sum, item) => sum + (item.xp || 0), 0)
      const coins = cleaned.reduce((sum, item) => sum + (item.coins || 0), 0)
      const completedCases = cleaned.filter((item) => item.completed).length
      const level = xp >= 1200 ? 5 : xp >= 700 ? 4 : xp >= 350 ? 3 : xp >= 150 ? 2 : 1
      const levelNames = ['Junior Detective', 'Investigator', 'Legal Researcher', 'Senior Detective', 'Legal Expert']
      return handleCORS(NextResponse.json({
        xp,
        coins,
        level,
        levelName: levelNames[level - 1],
        completedCases,
        sessions: cleaned,
      }))
    }

    if (route === '/detective/tutor' && method === 'POST') {
      const body = await request.json()
      const { message, caseId } = body
      if (!message) return handleCORS(NextResponse.json({ error: 'message required' }, { status: 400 }))
      const detectiveCase = DETECTIVE_CASES.find((item) => item.id === caseId)
      if (!detectiveCase) return handleCORS(NextResponse.json({ error: 'Case not found' }, { status: 404 }))
      try {
        const answer = await callTutor(message, {
          law: detectiveCase.law,
          principle: detectiveCase.principle,
          sourceUrl: detectiveCase.sourceUrl,
          briefing: detectiveCase.briefing,
        })
        return handleCORS(NextResponse.json({ answer, sourceUrl: detectiveCase.sourceUrl }))
      } catch (error) {
        return handleCORS(NextResponse.json({
          answer: `The AI tutor is unavailable. Reviewed context: ${detectiveCase.principle}`,
          sourceUrl: detectiveCase.sourceUrl,
          fallback: true,
        }, { status: 503 }))
      }
    }

    // ---- Story: start ----
    if (route === '/game/start' && method === 'POST') {
      const body = await request.json()
      const { name, roleId, episodeId } = body
      if (!name || !episodeId) return handleCORS(NextResponse.json({ error: 'name and episodeId are required' }, { status: 400 }))
      const found = findEpisode(episodeId)
      if (!found) return handleCORS(NextResponse.json({ error: 'episode not found' }, { status: 404 }))
      const { role, episode } = found
      const kickoff = `The player "${name}" takes on the role of ${role.name}. Begin the episode titled "${episode.title}" (campaign: ${episode.campaign}). It should naturally teach these Indian laws: ${episode.laws.join(', ')}. Premise: ${episode.summary}. Generate the OPENING scene now (outcome must be null).`
      const messages = [{ role: 'user', content: kickoff }]
      const gm = await callLLM(messages, GM_SYSTEM_PROMPT)
      const sessionId = uuidv4()
      const session = { id: sessionId, playerName: name, roleId: role.id, roleName: role.name, episodeId: episode.id, episodeTitle: episode.title, campaign: episode.campaign, stats: { xp: 0, insight: 0, sceneCount: 1 }, lawCards: [], badges: [], completed: false, messages: [...messages, { role: 'assistant', content: JSON.stringify(gm) }], createdAt: new Date(), updatedAt: new Date() }
      await database.collection('sessions').insertOne(session)
      return handleCORS(NextResponse.json({ sessionId, role: { id: role.id, name: role.name, accent: role.accent, icon: role.icon }, episode, turn: gm, stats: session.stats, lawCards: session.lawCards }))
    }

    // ---- Story: choice ----
    if (route === '/game/choice' && method === 'POST') {
      const body = await request.json()
      const { sessionId, choiceText } = body
      if (!sessionId || !choiceText) return handleCORS(NextResponse.json({ error: 'sessionId and choiceText are required' }, { status: 400 }))
      const session = await database.collection('sessions').findOne({ id: sessionId })
      if (!session) return handleCORS(NextResponse.json({ error: 'session not found' }, { status: 404 }))
      if (session.completed) return handleCORS(NextResponse.json({ error: 'episode already completed' }, { status: 400 }))
      const userMsg = { role: 'user', content: `The player chooses: "${choiceText}". Reveal the outcome of this choice, then continue the story (or end the episode with a debrief if it has reached a natural conclusion).` }
      const convo = [...session.messages, userMsg]
      const gm = await callLLM(convo, GM_SYSTEM_PROMPT)
      const stats = { ...session.stats }
      const lawCards = [...(session.lawCards || [])]
      const badges = [...(session.badges || [])]
      if (gm.outcome) {
        stats.xp += Number(gm.outcome.xp || 0); stats.insight += Number(gm.outcome.insight || 0)
        if (Array.isArray(gm.outcome.lawCards)) for (const card of gm.outcome.lawCards) { const k = `${card.act}-${card.section}`; if (!lawCards.some((c) => `${c.act}-${c.section}` === k)) lawCards.push(card) }
      }
      let completed = false
      if (gm.episodeComplete) { completed = true; if (gm.debrief?.badge) badges.push(gm.debrief.badge) }
      else if (gm.scene) stats.sceneCount = (stats.sceneCount || 0) + 1
      await database.collection('sessions').updateOne({ id: sessionId }, { $set: { stats, lawCards, badges, completed, messages: [...convo, { role: 'assistant', content: JSON.stringify(gm) }], updatedAt: new Date() } })
      return handleCORS(NextResponse.json({ sessionId, turn: gm, stats, lawCards, completed }))
    }

    // ---- Story: resume ----
    if (route.startsWith('/game/session/') && method === 'GET') {
      const id = route.replace('/game/session/', '')
      const session = await database.collection('sessions').findOne({ id })
      if (!session) return handleCORS(NextResponse.json({ error: 'not found' }, { status: 404 }))
      const lastAssistant = [...session.messages].reverse().find((m) => m.role === 'assistant')
      const turn = lastAssistant ? JSON.parse(lastAssistant.content) : null
      const { _id, messages, ...rest } = session
      return handleCORS(NextResponse.json({ ...rest, turn }))
    }

    // ---- Trial: start ----
    if (route === '/trial/start' && method === 'POST') {
      const body = await request.json()
      const { name, caseId } = body
      if (!name || !caseId) return handleCORS(NextResponse.json({ error: 'name and caseId are required' }, { status: 400 }))
      const tcase = TRIALS.find((t) => t.id === caseId)
      if (!tcase) return handleCORS(NextResponse.json({ error: 'case not found' }, { status: 404 }))
      const START_CRED = 100, MAX_Q = 6
      const kickoff = `SETUP a new cross-examination. Player "${name}" is the ${tcase.side} lawyer. Case theme: "${tcase.title}" — ${tcase.summary}. The witness is a ${tcase.witness}. Legal focus: ${tcase.focus.join(', ')}. Current witness credibility: ${START_CRED}/100. Questions remaining after this setup: ${MAX_Q}. Produce the SETUP turn now (include caseBrief, yourSide, witness, testimony, objective, and 3-4 opening questions).`
      const messages = [{ role: 'user', content: kickoff }]
      const gm = await callLLM(messages, TRIAL_SYSTEM_PROMPT)
      const sessionId = uuidv4()
      const session = { id: sessionId, playerName: name, caseId, caseTitle: tcase.title, credibility: START_CRED, attemptsLeft: MAX_Q, xp: 0, completed: false, won: false, badges: [], lawsUsed: [], messages: [...messages, { role: 'assistant', content: JSON.stringify(gm) }], createdAt: new Date(), updatedAt: new Date() }
      await database.collection('trials').insertOne(session)
      return handleCORS(NextResponse.json({ sessionId, case: tcase, turn: gm, credibility: START_CRED, attemptsLeft: MAX_Q, xp: 0, completed: false }))
    }

    // ---- Trial: ask a question ----
    if (route === '/trial/ask' && method === 'POST') {
      const body = await request.json()
      const { sessionId, questionText } = body
      if (!sessionId || !questionText) return handleCORS(NextResponse.json({ error: 'sessionId and questionText are required' }, { status: 400 }))
      const session = await database.collection('trials').findOne({ id: sessionId })
      if (!session) return handleCORS(NextResponse.json({ error: 'trial not found' }, { status: 404 }))
      if (session.completed) return handleCORS(NextResponse.json({ error: 'trial already completed' }, { status: 400 }))
      const newAttempts = Math.max(0, session.attemptsLeft - 1)
      const userMsg = { role: 'user', content: `The lawyer asks the witness: "${questionText}". Current witness credibility: ${session.credibility}/100. Questions remaining AFTER this one: ${newAttempts}. If your damage would drop credibility to 0 or below, OR questions remaining is 0, set trialComplete=true and provide the verdict (won=true only if the witness's credibility broke to 0).` }
      const convo = [...session.messages, userMsg]
      const gm = await callLLM(convo, TRIAL_SYSTEM_PROMPT)
      let damage = Math.max(0, Math.min(40, Number(gm.damage || 0)))
      if (gm.objection?.sustained) damage = 0
      const newCred = Math.max(0, session.credibility - damage)
      let completed = newCred <= 0 || newAttempts <= 0 || !!gm.trialComplete
      const won = newCred <= 0
      const xp = session.xp + (gm.hit ? 20 : 5) + (completed && won ? 40 : 0)
      const lawsUsed = [...(session.lawsUsed || [])]
      if (gm.bsaNote?.section) { const k = `${gm.bsaNote.act}-${gm.bsaNote.section}`; if (!lawsUsed.some((l) => `${l.act}-${l.section}` === k)) lawsUsed.push({ act: gm.bsaNote.act, section: gm.bsaNote.section, title: gm.bsaNote.title }) }
      const badges = [...(session.badges || [])]
      if (completed && gm.verdict?.badge) badges.push(gm.verdict.badge)
      // normalise verdict with server truth
      if (completed && !gm.verdict) gm.verdict = { won, title: won ? 'The Witness Breaks!' : 'The Testimony Holds', summary: won ? 'Under relentless, lawful cross-examination the witness contradicts themselves and their credibility collapses.' : 'The witness holds firm and your questions run out. Their testimony stands.', xp: won ? 80 : 30, badge: { name: won ? 'Cross-Examiner' : 'Courtroom Rookie', emoji: won ? '⚖️' : '🎓' }, lawsUsed, lesson: 'Effective cross-examination under the BSA targets perception, memory, bias and prior inconsistent statements — not insults.' }
      if (completed && gm.verdict) gm.verdict.won = won
      gm.credibility = newCred; gm.attemptsLeft = newAttempts; gm.trialComplete = completed
      await database.collection('trials').updateOne({ id: sessionId }, { $set: { credibility: newCred, attemptsLeft: newAttempts, xp, completed, won, badges, lawsUsed, messages: [...convo, { role: 'assistant', content: JSON.stringify(gm) }], updatedAt: new Date() } })
      return handleCORS(NextResponse.json({ sessionId, turn: gm, credibility: newCred, attemptsLeft: newAttempts, xp, completed, won }))
    }

    // ---- Profile ----
    if (route === '/profile' && method === 'GET') {
      const url = new URL(request.url)
      const name = url.searchParams.get('name')
      if (!name) return handleCORS(NextResponse.json({ error: 'name required' }, { status: 400 }))
      const sessions = await database.collection('sessions').find({ playerName: name }).sort({ updatedAt: -1 }).limit(50).toArray()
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
