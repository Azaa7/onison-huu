import express from 'express'
import http from 'node:http'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { Server } from 'socket.io'

const app = express()
const server = http.createServer(app)
const io = new Server(server, { cors: { origin: '*' } })
const db = new DatabaseSync('game.db')
const gameQuestionQueues = new Map<string, string[]>()

db.exec(`
  CREATE TABLE IF NOT EXISTS rooms (
    code TEXT PRIMARY KEY,
    state TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );
`)

const readRoom = (code: string) => {
  const row = db.prepare('SELECT state FROM rooms WHERE code = ?').get(code) as {state:string}|undefined
  if (!row) return null
  const state = JSON.parse(row.state)
  delete state.gameQuestions
  return state
}

const writeRoom = (code: string, state: any) => {
  const persistedState = { ...state }
  delete persistedState.gameQuestions
  db.prepare('INSERT INTO rooms(code,state,updated_at) VALUES(?,?,?) ON CONFLICT(code) DO UPDATE SET state=excluded.state,updated_at=excluded.updated_at')
    .run(code, JSON.stringify(persistedState), Date.now())
}

const randomCode = () => Math.random().toString(36).slice(2, 8).toUpperCase()
const questions = [
  'Хэн нь хамгийн нууц амрагтай болох магадлалтай вэ?',
  'Хэн нь хамгийн түрүүнд гэнэт баяжих вэ?',
  'Хэн нь хамгийн их stalk хийдэг вэ?',
  'Хэн нь хамгийн түрүүнд хуримаа хийх вэ?',
  'Хэн нь хамгийн олон удаа салж нийлэх вэ?',
  'Хэн нь хамгийн их attention хүсдэг вэ?',
  'Хэн нь хамгийн их драм үүсгэдэг вэ?',
  'Хэн нь хамгийн түрүүнд reality show-д орох вэ?',
  'Хэн нь хамгийн их crush-тай вэ?',
  'Хэн нь хамгийн амархан баригдах худалч вэ?',
  'Хэн нь хамгийн түрүүнд найзынхаа экс-тэй үерхэх вэ?',
  'Хэн нь хамгийн түрүүлж гэрлэх вэ?',
  'Хэн нь хамгийн баян болох вэ?',
  'Хэн нь хамгийн их унтдаг вэ?',
  'Хэн нь хамгийн түрүүнд алдартай болох вэ?',
  'Хэн нь хамгийн их худлаа ярьдаг вэ?',
  'Хэн нь хамгийн хөгжилтэй вэ?',
  'Хэн нь хамгийн их хоцордог вэ?',
  'Хэн нь хамгийн амархан дурладаг вэ?',
  'Хэн нь хамгийн ухаалаг вэ?',
]

io.on('connection', socket => {
  socket.on('room:create', ({ name = '' }: { name?: string }, acknowledge) => {
    const hostName = name.trim()
    if (!hostName) return acknowledge?.({ ok:false, error:'Нэрээ заавал оруулна уу' })
    let code = randomCode()
    while (readRoom(code)) code = randomCode()
    const reconnectToken = `${Date.now()}-${Math.random().toString(36).slice(2)}`
    const players = [{ id: 0, name: hostName, isBot: false, connected: true, reconnectToken, votes: 0, totalVotes: 0 }]
    const state = { code, phase: 'waiting', questionIndex: -1, question: '', players, hostSocketId: socket.id, hostPlayerId: 0, voteProgress: {}, connectedPlayerIds: [0], closed: false, gameQuestions: [] as string[], questionId: '', result: null }
    writeRoom(code, state)
    socket.join(code)
    socket.data.roomCode = code
    socket.data.playerId = 0
    acknowledge?.({ ok: true, code, state, playerId: 0, reconnectToken })
  })

  socket.on('room:join', ({ code, name = '', reconnectToken }: { code:string; name?:string; reconnectToken?:string }, acknowledge) => {
    const normalizedCode = code.trim().toUpperCase()
    if (!normalizedCode) return acknowledge?.({ ok:false, error:'Өрөөний кодыг оруулна уу' })
    const state = readRoom(normalizedCode)
    if (!state || state.closed) return acknowledge?.({ ok:false, error:'Өрөөний код буруу байна' })

    const existing = reconnectToken
      ? state.players.find((player:any) => player.reconnectToken === reconnectToken)
      : undefined

    let playerId: number
    if (existing) {
      playerId = existing.id
      existing.connected = true
      existing.name = name.trim() || existing.name
      if (existing.id === state.hostPlayerId) state.hostSocketId = socket.id
    } else {
      if (!name.trim()) return acknowledge?.({ ok:false, error:'Нэрээ заавал оруулна уу' })
      if (state.players.length >= 20) return acknowledge?.({ ok:false, error:'Өрөө дүүрсэн байна (20/20)' })
      playerId = 0
      while (state.players.some((player:any) => player.id === playerId)) playerId += 1
      const token = reconnectToken || `${Date.now()}-${Math.random().toString(36).slice(2)}`
      state.players.push({ id: playerId, name: name.trim(), isBot: false, connected: true, reconnectToken: token, votes: 0, totalVotes: 0 })
    }

    state.connectedPlayerIds = Array.from(new Set([...(state.connectedPlayerIds || []), playerId]))
    writeRoom(normalizedCode, state)
    socket.join(normalizedCode)
    socket.data.roomCode = normalizedCode
    socket.data.playerId = playerId
    acknowledge?.({ ok:true, code:normalizedCode, state, playerId, reconnectToken: existing?.reconnectToken || state.players.find((p:any) => p.id === playerId)?.reconnectToken })
    io.to(normalizedCode).emit('room:state', state)
  })

  socket.on('room:bot:add', ({ code }, acknowledge) => {
    const state = readRoom(code)
    if (!state) return acknowledge?.({ ok:false, error:'Өрөө олдсонгүй' })
    if (socket.id !== state.hostSocketId) return acknowledge?.({ ok:false, error:'Зөвхөн Host bot нэмэх эрхтэй' })
    if (state.phase !== 'waiting') return acknowledge?.({ ok:false, error:'Тоглоом эхэлсний дараа bot нэмэх боломжгүй' })
    if (state.players.length >= 20) return acknowledge?.({ ok:false, error:'Өрөө дүүрсэн байна (20/20)' })
    let id = 0
    while (state.players.some((player:any) => player.id === id)) id += 1
    state.players.push({ id, name: `Bot ${id + 1}`, isBot: true, connected: true, votes: 0, totalVotes: 0 })
    state.connectedPlayerIds = Array.from(new Set([...(state.connectedPlayerIds || []), id]))
    writeRoom(code, state)
    io.to(code).emit('room:state', state)
    acknowledge?.({ ok:true, state })
  })

  socket.on('room:bot:remove', ({ code, botId }, acknowledge) => {
    const state = readRoom(code)
    if (!state) return acknowledge?.({ ok:false })
    if (socket.id !== state.hostSocketId) return acknowledge?.({ ok:false, error:'Зөвхөн Host bot хасах эрхтэй' })
    const bot = state.players.find((player:any) => player.id === botId && player.isBot)
    if (!bot) return acknowledge?.({ ok:false })
    state.players = state.players.filter((player:any) => player.id !== botId)
    state.connectedPlayerIds = (state.connectedPlayerIds || []).filter((id:number) => id !== botId)
    writeRoom(code, state)
    io.to(code).emit('room:state', state)
    acknowledge?.({ ok:true, state })
  })

  socket.on('room:close', ({ code }, acknowledge) => {
    const state = readRoom(code)
    if (!state) return acknowledge?.({ ok:false })
    if (socket.id !== state.hostSocketId) return acknowledge?.({ ok:false, error:'Зөвхөн Host өрөө хаах эрхтэй' })
    state.closed = true
    gameQuestionQueues.delete(code)
    writeRoom(code, state)
    io.to(code).emit('room:closed')
    acknowledge?.({ ok:true })
  })

  socket.on('room:leave', ({ code }, acknowledge) => {
    const state = readRoom(code)
    if (!state) return acknowledge?.({ ok:false })
    const playerId = socket.data.playerId
    if (playerId === state.hostPlayerId) return acknowledge?.({ ok:false, error:'Host leave хийхийн оронд өрөөг хаана' })
    const player = state.players.find((p:any) => p.id === playerId && !p.isBot)
    if (player) {
      player.connected = false
      state.players = state.players.filter((p:any) => p.id !== playerId)
    }
    state.connectedPlayerIds = (state.connectedPlayerIds || []).filter((id:number) => id !== playerId)
    writeRoom(code, state)
    io.to(code).emit('room:state', state)
    socket.leave(code)
    acknowledge?.({ ok:true })
  })

  socket.on('game:start', ({ code, mode, privateQuestions = [] }: { code:string; mode:'mixed'|'custom'; privateQuestions?:string[] }, acknowledge) => {
    const state = readRoom(code)
    if (!state) return acknowledge?.({ ok:false })
    if (socket.id !== state.hostSocketId) return acknowledge?.({ ok:false, error:'Зөвхөн Host тоглоом эхлүүлэх эрхтэй' })
    if (state.players.length < 2) return acknowledge?.({ ok:false, error:'Доод тал нь 2 тоглогч шаардлагатай' })
    const customTexts = privateQuestions
      .filter((text) => typeof text === 'string')
      .map((text) => text.trim())
      .filter((text) => /^Хэн нь хамгийн/.test(text))
    if (mode === 'custom' && customTexts.length === 0) {
      return acknowledge?.({ ok:false, error:'Өөрсдийн асуулт байхгүй байна' })
    }

    const combined = Array.from(new Set(mode === 'mixed'
      ? [...questions, ...customTexts]
      : [...customTexts]))
    const shuffled = combined
      .map((text) => ({ text, sort: Math.random() }))
      .sort((a, b) => a.sort - b.sort)
      .map((item) => item.text)

    state.gameQuestions = shuffled
    gameQuestionQueues.set(code, shuffled)
    state.phase = 'question'
    state.questionIndex = 0
    state.question = shuffled[0]
    state.questionId = `${code}-${state.questionIndex}-${Date.now()}`
    state.voteProgress = {}
    state.result = null
    state.players.forEach((p:any) => { p.votes = 0; p.totalVotes = 0 })
    writeRoom(code, state)
    delete state.gameQuestions
    io.to(code).emit('room:state', state)
    acknowledge?.({ ok:true })
  })

  socket.on('room:next', ({ code }, acknowledge) => {
    const state = readRoom(code)
    if (!state) return acknowledge?.({ ok:false })
    if (socket.id !== state.hostSocketId) return acknowledge?.({ ok:false, error:'Зөвхөн Host дараагийн асуулт руу шилжүүлнэ' })
    if (state.phase !== 'result') return acknowledge?.({ ok:false, error:'Ялагч харагдаж дуусаагүй байна' })
    let gameQuestions = gameQuestionQueues.get(code)
    if (!gameQuestions || gameQuestions.length === 0) {
      gameQuestions = [
        ...(state.question ? [state.question] : []),
        ...questions.filter((text) => text !== state.question),
      ]
      state.questionIndex = 0
      gameQuestionQueues.set(code, gameQuestions)
      writeRoom(code, state)
    }

    if (state.questionIndex + 1 >= gameQuestions.length) {
      const maxTotal = Math.max(...state.players.map((p:any) => p.totalVotes || 0))
      const winners = state.players.filter((p:any) => (p.totalVotes || 0) === maxTotal).map((p:any) => p.name)
      state.phase = 'finished'
      state.result = { winners, tied: winners.length > 1, maxVotes: maxTotal, final: true }
      writeRoom(code, state)
      io.to(code).emit('room:state', state)
      acknowledge?.({ ok:true, finished:true })
      return
    }

    state.phase = 'question'
    state.questionIndex += 1
    state.voteProgress = {}
    state.result = null
    state.questionId = `${code}-${state.questionIndex}-${Date.now()}`
    state.question = gameQuestions[state.questionIndex]
    state.players.forEach((p:any) => p.votes = 0)
    writeRoom(code, state)
    io.to(code).emit('room:state', state)
    acknowledge?.({ ok:true })
  })

  socket.on('game:vote', ({ code, playerId, candidateId, questionId }, acknowledge) => {
    const state = readRoom(code)
    if (!state || state.phase !== 'question') return acknowledge?.({ ok:false })
    if (state.questionId !== questionId) return acknowledge?.({ ok:false, error:'Хуучин асуулт' })
    if (playerId < 0 || playerId >= state.players.length) return acknowledge?.({ ok:false })

    const progress = state.voteProgress as Record<string, number>
    if (progress[String(playerId)] !== undefined) return acknowledge?.({ ok:false, error:'Та энэ асуултад санал өгсөн байна' })

    progress[String(playerId)] = candidateId
    const candidate = state.players.find((p:any) => p.id === candidateId)
    if (!candidate) return acknowledge?.({ ok:false })
    candidate.votes += 1
    candidate.totalVotes = (candidate.totalVotes || 0) + 1

    writeRoom(code, state)
    io.to(code).emit('room:state', state)

    for (const bot of state.players.filter((p:any) => p.isBot)) {
      if (progress[String(bot.id)] !== undefined) continue
      progress[String(bot.id)] = state.players[Math.floor(Math.random() * state.players.length)].id
      const botCandidate = state.players.find((p:any) => p.id === progress[String(bot.id)])
      if (botCandidate) { botCandidate.votes += 1; botCandidate.totalVotes = (botCandidate.totalVotes || 0) + 1 }
    }

    writeRoom(code, state)
    io.to(code).emit('room:state', state)

    if (Object.keys(progress).length === state.players.length) {
      const maxVotes = Math.max(...state.players.map((p:any) => p.votes))
      const winners = state.players.filter((p:any) => p.votes === maxVotes).map((p:any) => p.name)
      state.phase = 'result'
      state.result = { winners, tied: winners.length > 1, maxVotes }
      writeRoom(code, state)
      io.to(code).emit('room:state', state)
    }

    acknowledge?.({ ok:true })
  })

  socket.on('disconnect', () => {
    const code = socket.data.roomCode
    const playerId = socket.data.playerId
    if (code === undefined || playerId === undefined) return
    const state = readRoom(code)
    if (!state) return
    const player = state.players.find((p:any) => p.id === playerId && !p.isBot)
    if (player) player.connected = false
    state.connectedPlayerIds = (state.connectedPlayerIds || []).filter((id:number) => id !== playerId)
    writeRoom(code, state)
    io.to(code).emit('room:state', state)
  })
})

app.use(express.json())
app.use(express.static(path.resolve('dist')))
app.use((_req,res) => res.sendFile(path.resolve('dist/index.html')))

const port = Number(process.env.PORT || 5500)
server.listen(port, '0.0.0.0', () => console.log(`Server listening on ${port}`))
