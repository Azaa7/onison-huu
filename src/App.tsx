import { useEffect, useState } from 'react'
import { io, type Socket } from 'socket.io-client'

const playerColors = ['#ef5b73','#7c67dc','#45a4dc','#e79c3d','#3dbb92','#b66bcb','#d46a91','#6888d7']
type Screen = 'home' | 'setup' | 'play' | 'countdown' | 'results'

export default function App() {
  const loadGameProgress = () => {
    try { return JSON.parse(localStorage.getItem('hamgiin-game-progress') || '{}') } catch { return {} }
  }
  const savedProgress = loadGameProgress()
  const [screen, setScreen] = useState<Screen>(savedProgress.screen === 'play' ? 'play' : 'home')
  const [asked, setAsked] = useState<string[]>([])
  const [question, setQuestion] = useState('')
  const [count, setCount] = useState(3)
  const [muted, setMuted] = useState(false)
  const [customOpen, setCustomOpen] = useState(false)
  const [customQuestion, setCustomQuestion] = useState('')
  const [customQuestions, setCustomQuestions] = useState<string[]>(() => {
    try { const saved = JSON.parse(localStorage.getItem('hamgiin-custom') || '[]'); return Array.isArray(saved) ? saved.filter((item): item is string => typeof item === 'string') : [] } catch { return [] }
  })
  const [privateQuestions, setPrivateQuestions] = useState<{id:string;text:string}[]>([])
  const [editingPrivateId, setEditingPrivateId] = useState<string | null>(null)
  const [socket, setSocket] = useState<Socket | null>(null)
  const [roomCode, setRoomCode] = useState<string>(typeof savedProgress.roomCode === 'string' ? savedProgress.roomCode : '')
  const [joinCode, setJoinCode] = useState('')
  const [joinName, setJoinName] = useState('')
  const [joinError, setJoinError] = useState('')
  const [hostError, setHostError] = useState('')
  const [roomQuestion, setRoomQuestion] = useState('')
  const [roomQuestionError, setRoomQuestionError] = useState('')
  const [questionMode, setQuestionMode] = useState<'mixed'|'custom'>('mixed')
  const [hostName, setHostName] = useState('')
  const [myPlayerId, setMyPlayerId] = useState<number | null>(typeof savedProgress.myPlayerId === 'number' ? savedProgress.myPlayerId : null)
  const [roomState, setRoomState] = useState<any>(savedProgress.roomState || null)

  useEffect(() => {
    try { localStorage.setItem('hamgiin-custom', JSON.stringify(customQuestions)) } catch {}
  }, [customQuestions])
  const privateStorageKey = (code:string) => `hamgiin-private-questions-${code}`
  const loadPrivateQuestions = (code:string) => {
    try {
      const saved = JSON.parse(localStorage.getItem(privateStorageKey(code)) || '[]')
      setPrivateQuestions(Array.isArray(saved) ? saved.filter((item) => item && typeof item.id === 'string' && typeof item.text === 'string') : [])
    } catch { setPrivateQuestions([]) }
  }
  const savePrivateQuestions = (code:string, questions:{id:string;text:string}[]) => {
    try { localStorage.setItem(privateStorageKey(code), JSON.stringify(questions)) } catch {}
  }

  useEffect(() => {
    if (roomCode) savePrivateQuestions(roomCode, privateQuestions)
  }, [roomCode, privateQuestions])
  useEffect(() => {
    try {
      localStorage.setItem('hamgiin-game-progress', JSON.stringify({ roomCode, screen, question, roomState, myPlayerId }))
    } catch {}
  }, [roomCode, screen, question, roomState, myPlayerId])

  useEffect(() => {
    const connection = io(window.location.origin, { transports: ['websocket', 'polling'] })
    setSocket(connection)
    connection.on('room:state', (state) => setRoomState(state))
    return () => { connection.disconnect() }
  }, [])

  useEffect(() => {
    if (!socket || !roomCode || myPlayerId === null) return
    const reconnectToken = localStorage.getItem(`hamgiin-token-${roomCode}`) || undefined
    socket.emit('room:join', { code: roomCode, reconnectToken, name: '' }, (response:any) => {
      if (!response?.ok) {
        setRoomCode('')
        setMyPlayerId(null)
        setRoomState(null)
        setScreen('home')
        return
      }
      setRoomCode(response.code)
      setMyPlayerId(response.playerId)
      setRoomState(response.state)
      setScreen('play')
    })
  }, [socket, roomCode, myPlayerId])

  const tone = (frequency: number) => {
    if (muted) return
    const context = new AudioContext()
    const osc = context.createOscillator()
    const gain = context.createGain()
    osc.frequency.value = frequency
    osc.type = 'sine'
    gain.gain.setValueAtTime(.06, context.currentTime)
    gain.gain.exponentialRampToValueAtTime(.001, context.currentTime + .12)
    osc.connect(gain); gain.connect(context.destination)
    osc.start(); osc.stop(context.currentTime + .12)
  }

  const createRoom = () => {
    setHostError('')
    if (!hostName.trim()) { setHostError('Нэрээ заавал оруулна уу'); return }
    socket?.emit('room:create', { name: hostName }, (response: any) => {
      if (!response?.ok) { setHostError(response?.error || 'Өрөө үүсгэж чадсангүй'); return }
      setRoomCode(response.code)
      loadPrivateQuestions(response.code)
      setRoomState(response.state)
      setMyPlayerId(0)
      if (response.reconnectToken) localStorage.setItem(`hamgiin-token-${response.code}`, response.reconnectToken)
      setScreen('play')
    })
  }

  const joinRoom = () => {
    setJoinError('')
    const code = joinCode.trim().toUpperCase()
    if (!code) { setJoinError('Өрөөний кодыг оруулна уу'); return }
    const reconnectToken = localStorage.getItem(`hamgiin-token-${code}`) || undefined
    if (!reconnectToken && !joinName.trim()) { setJoinError('Нэрээ заавал оруулна уу'); return }
    socket?.emit('room:join', { code, name: joinName, reconnectToken }, (response: any) => {
      if (!response?.ok) { setJoinError(response?.error || 'Өрөөний код буруу байна'); return }
      setRoomCode(response.code)
      loadPrivateQuestions(response.code)
      setRoomState(response.state)
      setMyPlayerId(response.playerId)
      if (response.reconnectToken) localStorage.setItem(`hamgiin-token-${response.code}`, response.reconnectToken)
      setScreen('play')
    })
  }

  const startRoomQuestion = () => {
    setRoomQuestionError('')
    if ((roomState?.players?.length || 0) < 2) {
      setRoomQuestionError('Тоглоом эхлүүлэхийн тулд дор хаяж 2 тоглогч шаардлагатай.')
      return
    }
    socket?.emit('game:start', { code: roomCode, mode: questionMode, privateQuestions: privateQuestions.map(item => item.text) }, (response:any) => {
      if (!response?.ok) setRoomQuestionError(response?.error || 'Тоглоом эхлэх боломжгүй')
    })
  }

  const addRoomQuestion = () => {
    setRoomQuestionError('')
    const remainder = roomQuestion.trim().replace(/^Хэн нь хамгийн\s*/, '')
    if (!remainder) {
      setRoomQuestionError('Асуултын үлдсэн хэсгийг бичнэ үү')
      return
    }
    const fullQuestion = `Хэн нь хамгийн ${remainder}`
    if (editingPrivateId) {
      setPrivateQuestions(current => current.map(item => item.id === editingPrivateId ? { ...item, text: fullQuestion } : item))
      setEditingPrivateId(null)
    } else {
      setPrivateQuestions(current => {
        if (current.some(item => item.text === fullQuestion)) return current
        return [...current, { id: `${Date.now()}-${Math.random().toString(36).slice(2,7)}`, text: fullQuestion }]
      })
    }
    setRoomQuestion('')
  }

  const editPrivateQuestion = (id:string, text:string) => {
    setEditingPrivateId(id)
    setRoomQuestion(text.replace(/^Хэн нь хамгийн\s*/, ''))
  }

  const deletePrivateQuestion = (id:string) => {
    setPrivateQuestions(current => current.filter(item => item.id !== id))
    if (editingPrivateId === id) { setEditingPrivateId(null); setRoomQuestion('') }
  }

  const addBot = () => socket?.emit('room:bot:add', { code: roomCode })
  const removeBot = (botId:number) => socket?.emit('room:bot:remove', { code: roomCode, botId })
  const closeRoom = () => socket?.emit('room:close', { code: roomCode }, () => setScreen('home'))

  const nextRoomQuestion = () => {
    socket?.emit('room:next', { code: roomCode }, (response:any) => {
      if (!response?.ok) setRoomQuestionError(response?.error || 'Дараагийн асуулт руу шилжиж чадсангүй')
    })
  }

  const submitRoomVote = (candidateId: number) => {
    if (myPlayerId === null || !roomState?.questionId) return
    if (roomState.voteProgress?.[String(myPlayerId)] !== undefined) return
    socket?.emit('game:vote', { code: roomCode, playerId: myPlayerId, candidateId, questionId: roomState.questionId })
  }

  useEffect(() => {
    if (screen !== 'countdown') return
    if (count === 0) { const timer = setTimeout(() => setScreen('play'), 300); return () => clearTimeout(timer) }
    tone(430 + (3-count)*90)
    const timer = setTimeout(() => setCount(value => value - 1), 650)
    return () => clearTimeout(timer)
  }, [count, screen])

  const restart = () => { setAsked([]); setQuestion(''); setScreen('play') }
  const addCustom = () => { const text=customQuestion.trim(); if (!text) return; setCustomQuestions(current => [...current, text]); setCustomQuestion(''); setCustomOpen(false) }

  if (screen === 'home') return (
    <main className="app party-home">
      <div className="orb orb-a"/><div className="orb orb-b"/><header className="brandbar"><div className="brand"><span>HAMGIIN</span><b>HAMGIIN</b></div><button className="round-icon" onClick={()=>setMuted(v=>!v)}>{muted?'🔇':'🔊'}</button></header>
      <section className="home-content"><div className="mini-logo">👑</div><p className="kicker">PARTY GAME</p><h1>ХАМГИЙН<br/><span>ХАМГИЙН</span></h1><p className="home-sub">"Хос сарнай" 2026 оны Шинэ жилийн баярын дурсгалд зориулан бүтээв.</p><button className="primary-button" onClick={()=>setScreen('setup')}>ТОГЛОЖ ЭХЛЭХ <span>→</span></button></section>
      <footer className="home-footer"><span>2–20 ТОГЛОГЧ</span><i/><span>100+ АСУУЛТ</span></footer>
    </main>
  )

  if (screen === 'setup') return (
    <main className="app setup-screen">
      <header className="inner-header"><button className="back" onClick={()=>setScreen('home')}>←</button><strong>Тоглоомын тохиргоо</strong><button className="round-icon" onClick={()=>setMuted(v=>!v)}>{muted?'🔇':'🔊'}</button></header>
      <section className="setup-card">
        <div className="section-label"><span>01</span><b>ӨРӨӨ ҮҮСГЭХ</b></div>
        <input className="room-input" value={hostName} onChange={e => {setHostName(e.target.value);setHostError('')}} maxLength={18} placeholder="Таны нэр (Host)" />
        {hostError && <div className="join-error">{hostError}</div>}
        <button className="primary-button wide" onClick={createRoom}>ӨРӨӨ ҮҮСГЭХ <span>→</span></button>

        <div className="section-label"><span>02</span><b>ӨРӨӨНД НЭГДЭХ</b></div>
        <div className="join-room-fields">
          <input className="room-input" value={joinName} onChange={e => setJoinName(e.target.value)} maxLength={18} placeholder="Таны нэр" />
          <input className="room-input code-input" value={joinCode} onChange={e => {setJoinCode(e.target.value.toUpperCase());setJoinError('')}} maxLength={6} placeholder="ӨРӨӨНИЙ КОД" />
        </div>
        {joinError && <div className="join-error">{joinError}</div>}
        <button className="join-button wide" onClick={joinRoom}>НЭГДЭХ <span>→</span></button>
      </section>
    </main>
  )

  if (screen === 'countdown') return <main className="app countdown-screen"><div className="count-ring"><span key={count}>{count || '!'}</span></div><p>ХАМГИЙН ХЭН ВЭ?</p></main>

  if (screen === 'results') {
    const ranked=[...(roomState?.players || [])].sort((a:any,b:any)=>b.votes-a.votes)
    const max=ranked[0]?.votes||0
    return <main className="app results-screen"><header className="inner-header"><strong>ТӨГСГӨЛИЙН ҮР ДҮН</strong><button className="round-icon" onClick={()=>setMuted(v=>!v)}>{muted?'🔇':'🔊'}</button></header><section className="results"><p className="kicker">ЯЛАГЧ</p><div className="winner">{ranked.filter((p:any)=>p.votes===max).map((p:any)=>p.name).join(', ')}</div><div className="rank-list">{ranked.map((p:any,i:number)=><div key={p.id} className={i===0?'top':''}><b>{i+1}</b><span>{p.name}</span><strong>{p.votes} санал</strong></div>)}</div><button className="primary-button wide" onClick={restart}>ДАХИН ТОГЛОХ</button><button className="text-button" onClick={()=>setScreen('home')}>Нүүр хуудас руу</button></section></main>
  }

  return (
    <main className="app game-screen">
      <header className="inner-header">
        <button className="back" onClick={() => setScreen('setup')}>←</button>
        <strong>Өрөө: {roomState?.code || roomCode}</strong>
        <button className="round-icon" onClick={() => setMuted(value => !value)}>{muted ? '🔇' : '🔊'}</button>
      </header>
      <section className="question-area">
        {roomState?.phase === 'waiting' ? (
          <div className="lobby">
            <p className="kicker">ӨРӨӨНИЙ КОД</p>
            <button className="lobby-code" onClick={() => navigator.clipboard?.writeText(roomState.code)}>{roomState.code}</button>
            <p className="capacity">{roomState.players.length}/20 тоглогч</p>
            <div className="lobby-list">
              {roomState.players.map((player:any) => (
                <div key={player.id} className="lobby-player">
                  <i style={{ background: playerColors[player.id % playerColors.length] }}>{player.isBot ? 'BOT' : player.name.slice(0,1).toUpperCase()}</i>
                  <span>{player.name}{player.id === roomState.hostPlayerId ? ' • Host' : ''}</span>
                  {player.isBot && myPlayerId === roomState.hostPlayerId && <button onClick={() => removeBot(player.id)}>×</button>}
                </div>
              ))}
            </div>
            <div className="custom-question-box">
              <div className="custom-question-row">
                <div className="question-prefix">Хэн нь хамгийн</div>
                <input value={roomQuestion} onChange={e => {setRoomQuestion(e.target.value);setRoomQuestionError('')}} placeholder="... вэ?" maxLength={120} />
                <button onClick={addRoomQuestion}>Нэмэх</button>
              </div>
              {roomQuestionError && <p className="join-error">{roomQuestionError}</p>}
              {privateQuestions.length > 0 && (
                <div className="custom-question-heading">МИНИЙ АСУУЛТ ({privateQuestions.length})</div>
              )}
              {privateQuestions.length > 0 && (
                <div className="room-question-list">
                  {privateQuestions.map(item => (
                    <div key={item.id}>
                      <span>{item.text}</span>
                      <div className="private-question-actions">
                        <button onClick={() => editPrivateQuestion(item.id, item.text)}>Засах</button>
                        <button onClick={() => deletePrivateQuestion(item.id)}>Устгах</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {myPlayerId === roomState.hostPlayerId && (
              <div className="lobby-host-actions">
                <button className="bot-button" onClick={addBot} disabled={roomState.players.length >= 20}>+ BOT нэмэх</button>
                <div className="question-mode">
                  <button className={questionMode === 'mixed' ? 'active' : ''} onClick={() => setQuestionMode('mixed')}><b>Бэлэн асуултуудтай холих</b><small>20 бэлэн + өрөөнд нэмсэн асуулт</small></button>
                  <button className={questionMode === 'custom' ? 'active' : ''} onClick={() => setQuestionMode('custom')}><b>Зөвхөн өөрсдийн асуулт</b><small>Бэлэн асуулт ашиглахгүй</small></button>
                </div>
                <button className="primary-button wide" onClick={startRoomQuestion}>ТОГЛООМ ЭХЛҮҮЛЭХ <span>→</span></button>
                <button className="text-button" onClick={closeRoom}>Өрөөг хаах</button>
              </div>
            )}
          </div>
        ) : (roomState?.question || question) ? (
          <>
            <p className="round-label">АСУУЛТ {(roomState?.questionIndex ?? asked.length) + 1}</p>
            <article className="question-card">
              <span>ХАМГИЙН ХАМГИЙН</span>
              <h1>{roomState?.question || question}</h1>
            </article>
          </>
        ) : (
          <div className="ready-card">
            <div>3 · 2 · 1</div>
            <h1>Бэлэн үү?</h1>
            <p>Бүх тоглогч хуруугаа бэлдээрэй.</p>
          </div>
        )}
        {roomState?.phase === 'question' ? (
          <div className="vote-panel">
            {roomState.voteProgress?.[String(myPlayerId)] !== undefined ? (
              <p className="vote-confirmed">Санал өгсөн ✓ <b>{Object.keys(roomState.voteProgress || {}).length}/{roomState.players.length}</b></p>
            ) : (
              <p>Санал өгч 1 хүнийг сонго <b>{Object.keys(roomState.voteProgress || {}).length}/{roomState.players.length}</b></p>
            )}
            <div className="player-votes">
              {roomState.players.map((player:any) => {
                const chosen = roomState.voteProgress?.[String(myPlayerId)] === player.id
                const alreadyVoted = roomState.voteProgress?.[String(myPlayerId)] !== undefined
                return (
                  <button key={player.id} className={chosen ? 'chosen' : ''} onClick={() => submitRoomVote(player.id)} disabled={alreadyVoted || roomState.phase !== 'question'}>
                    <i style={{ background: playerColors[player.id % playerColors.length] }}>{player.name.slice(0, 1).toUpperCase()}</i>
                    <span>{player.name}</span>
                    <b>{chosen ? '✓ ' : ''}{player.votes}</b>
                  </button>
                )
              })}
            </div>
          </div>
        ) : roomState?.phase === 'result' ? (
          <div className="result-overlay">
            <p>ЯЛАГЧ</p>
            <h2>{roomState.result?.winners?.join(', ')}</h2>
            <small>{roomState.result?.tied ? 'Тэнцсэн' : `${roomState.result?.maxVotes} санал`}</small>
            {myPlayerId === roomState.hostPlayerId && (
              <>
                {roomQuestionError && <p className="join-error">{roomQuestionError}</p>}
                <button className="primary-button wide next-question-button" onClick={nextRoomQuestion}>Дараагийн асуулт <span>→</span></button>
              </>
            )}
          </div>
        ) : roomState?.phase === 'finished' ? (
          <div className="result-overlay final-result">
            <p>БҮХ АСУУЛТ ДУУСЛАА</p>
            <h2>Баяр хүргэе!</h2>
            <h3>{roomState.result?.winners?.join(', ')}</h3>
            <small>{roomState.result?.tied ? 'Тэнцсэн ялагч' : `Нийт ${roomState.result?.maxVotes} санал`}</small>
          </div>
        ) : null}
      </section>
      {customOpen && (
        <div className="modal-backdrop" onClick={() => setCustomOpen(false)}>
          <div className="modal" onClick={event => event.stopPropagation()}>
            <h2>Өөр асуулт нэмэх</h2>
            <textarea value={customQuestion} onChange={event => setCustomQuestion(event.target.value)} placeholder="Хэн хамгийн...?" />
            <div>
              <button className="text-button" onClick={() => setCustomOpen(false)}>Цуцлах</button>
              <button className="primary-button" onClick={addCustom}>Нэмэх</button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
