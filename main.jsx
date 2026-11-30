import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BookOpen, Trophy, Gamepad2, GraduationCap, Volume2, RotateCcw, ChevronRight, Menu, X, Sparkles, Star, CircleHelp, Home, CheckCircle2, Brain, UserRound } from 'lucide-react';
import { LESSONS, QUESTIONS } from './content-data.js';
import './styles.css';
import Board, {ladders, snakes} from './Board.jsx';
import Flashcards from './Flashcards.jsx';
import { supabase, supabaseConfigured } from './supabase.js';

const playerColors = ['#6230b5','#096f9b','#ac3c61','#277044'];
const makePlayers = () => playerColors.map(color=>({color,name:'',position:1,points:0,attempts:0}));
const throwDie = () => Math.floor(Math.random()*6)+1;
const delay = ms => new Promise(resolve=>setTimeout(resolve,ms));

function App() {
  const [requestedPage, setPage] = useState('home');
  const [lessonId, setLessonId] = useState(LESSONS[0].id);
  const [gamePlayers, setGamePlayers] = useState(makePlayers);
  const [gameMode, setGameMode] = useState(4);
  const [walking, setWalking] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const arena = useRef(null);
  const gameBusy = useRef(false);
  const asked = useRef(new Set());
  useEffect(() => {
    const sync = () => setFullscreen(document.fullscreenElement === arena.current);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  const [currentPlayer, setCurrentPlayer] = useState(1);
  const [gameWinner, setGameWinner] = useState(null);
  const [dice, setDice] = useState(null);
  const [rolling, setRolling] = useState(false);
  const [activeQuestion, setActiveQuestion] = useState(null);
  const [chosen, setChosen] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [score, setScore] = useState(0);
  const [solved, setSolved] = useState([]);
  const [player, setPlayer] = useState('');
  const [nameDraft, setNameDraft] = useState(player);
  const [leaderboard, setLeaderboard] = useState([]);
  const [notice, setNotice] = useState('');
  const [mobileMenu, setMobileMenu] = useState(false);
  const [lessonFilter, setLessonFilter] = useState('Semua');
  const [quizTopic, setQuizTopic] = useState('Semua');
  const currentLesson = LESSONS.find(l => l.id === lessonId) || LESSONS[0];
  const vocabularyIcon = meaning => { const m=meaning.toLowerCase(); if(/buku|kitab/.test(m))return '📘'; if(/pena|pensil|penggaris|penghapus|rautan|tulis/.test(m))return '✏️'; if(/pintu/.test(m))return '🚪'; if(/jendela/.test(m))return '🪟'; if(/tas/.test(m))return '🎒'; if(/meja|kursi/.test(m))return '🪑'; if(/guru|siswa|siswi|murid/.test(m))return '🧑‍🏫'; if(/ayah|ibu|keluarga|saudara|kakek|nenek|paman|bibi|anak/.test(m))return '👨‍👩‍👧'; if(/rumah|kamar|dapur|mandi|tidur|lemari|cermin|kunci|lampu|taman|kulkas/.test(m))return '🏠'; if(/air|susu|teh|kopi|minum/.test(m))return '🥤'; if(/nasi|roti|ikan|ayam|daging|telur|apel|pisang|sayur|buah/.test(m))return '🍽️'; if(/pagi|siang|sore|malam|jam|menit|waktu|besok|kemarin/.test(m))return '⏰'; if(/pasar|harga|murah|mahal|penjual|pembeli|kilogram|wortel|kentang|tomat|bawang/.test(m))return '🛍️'; if(/satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|belas|puluh/.test(m))return '🔢'; if(/kata benda|kata kerja|partikel|predikat|subjek|objek|pelaku|rafa|nashab|jar/.test(m))return '✍️'; return '💡'; };
  const progress = Math.round((solved.length / QUESTIONS.length) * 100);
  const activePosition = gamePlayers[currentPlayer-1].position;
  const playerName = number => gamePlayers[number-1].name.trim() || ('Pemain '+number);
  const visiblePlayers = gamePlayers.slice(0,gameMode);
  const busy = rolling || walking || Boolean(activeQuestion);
  const [activityLog, setActivityLog] = useState([]);
  const [authReady, setAuthReady] = useState(!supabaseConfigured);
  const [authClass, setAuthClass] = useState('');
  const [syncStatus, setSyncStatus] = useState('');
  const savedIds = useRef(new Set());
  const [authUser, setAuthUser] = useState(null);
  const [authProfile, setAuthProfile] = useState(null);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authMode, setAuthMode] = useState('login');
  const [cloudProgress, setCloudProgress] = useState([]);
  const [cloudLoadedFor, setCloudLoadedFor] = useState(null);
  const accountId = authUser?.id;
  const page = accountId && cloudLoadedFor === accountId ? requestedPage : 'account';
  useEffect(() => {
    setScore(0);
    setSolved([]);
    setActivityLog([]);
    setPlayer('');
    setNameDraft('');
    setSyncStatus('');
    setGamePlayers(makePlayers());
    setActiveQuestion(null);
    setCurrentPlayer(1);
    setGameWinner(null);
    setDice(null);
    setPage('home');
    savedIds.current = new Set();
  }, [accountId]);
  useEffect(() => { fetch('/api/leaderboard').then(r=>r.ok?r.json():null).then(data=>setLeaderboard(Array.isArray(data?.scores)?data.scores:[])).catch(()=>{}); }, []);
  useEffect(() => {
    if (!supabaseConfigured || !supabase) return;
    const {data:{subscription}} = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthUser(session?.user || null);
      setAuthReady(true);
    });
    return () => subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!supabaseConfigured || !supabase || !authUser) { setAuthProfile(null); return; }
    let cancelled = false;
    setAuthProfile(null);
    supabase.from('profiles').select('*').eq('id', accountId).maybeSingle().then(({data}) => {
      if (cancelled) return;
      setAuthProfile(data || null); if (data?.display_name) { setPlayer(data.display_name); setNameDraft(data.display_name); }
    });
    return () => { cancelled = true; };
  }, [accountId]);
  useEffect(() => {
    let cancelled = false;
    if (!supabaseConfigured || !supabase || !authUser) { setCloudLoadedFor(null); return; }
    setCloudLoadedFor(null);
    supabase.from('learning_progress').select('*').eq('user_id', accountId).then(({data,error}) => {
      if (cancelled) return;
      if (error) { setNotice('Progres akun belum dapat dimuat.'); return; }
      const remoteIds = [...new Set((data || []).flatMap(row => Array.isArray(row.answered_ids) ? row.answered_ids : []))];
      savedIds.current = new Set(remoteIds);
      setSolved(remoteIds);
      setScore(remoteIds.length * 10);
      setCloudLoadedFor(accountId);
    });
    return () => { cancelled = true; };
  }, [accountId]);
  useEffect(() => {
    if (!accountId || cloudLoadedFor !== accountId) return;
    const pending = solved.filter(id => !savedIds.current.has(id));
    if (!pending.length) return;
    let cancelled = false;
    setSyncStatus('Menyimpan hasil latihan…');
    const save = async () => {
      const rows = LESSONS.flatMap(lesson => {
        const ids = pending.filter(id => QUESTIONS.some(q => q.id === id && q.lessonId === lesson.id));
        return ids.length ? [{lesson_id: lesson.id, answered_ids: ids}] : [];
      });
      const {error} = await supabase.rpc('record_learning_progress', {lessons: rows});
      if (cancelled) return;
      if (error) {
        setSyncStatus('Hasil belum tersimpan. Mencoba kembali…');
        timer = setTimeout(save, 5000);
        return;
      }
      pending.forEach(id => savedIds.current.add(id));
      setSyncStatus('');
    };
    let timer;
    save();
    return () => { cancelled = true; clearTimeout(timer); };
  }, [accountId, cloudLoadedFor, solved]);
  useEffect(() => {
    setCloudProgress([]);
    if (authProfile?.id !== accountId || authProfile?.role !== 'teacher' || page !== 'dashboard') return;
    let cancelled = false;
    Promise.all([
      supabase.from('learning_progress').select('*').gt('correct_count', 0).order('updated_at', {ascending: false}),
      supabase.from('profiles').select('id,display_name,class_name').eq('role', 'student')
    ]).then(([progressResult, profileResult]) => {
      if (cancelled) return;
      if (progressResult.error || profileResult.error) {
        setNotice('Rekap siswa gagal dimuat. Buka kembali halaman Progres belajar untuk mencoba lagi.');
        return;
      }
      const students = new Map(profileResult.data.map(profile => [profile.id, profile]));
      setCloudProgress(progressResult.data.filter(row => students.has(row.user_id)).map(row => ({
        ...row, ...Object.fromEntries(['display_name', 'class_name'].map(key => [key, students.get(row.user_id)[key]]))
      })));
    });
    return () => { cancelled = true; };
  }, [accountId, authProfile, page]);
  const nav = [{id:'home',label:'Beranda',icon:Home},{id:'learn',label:'Materi',icon:BookOpen},{id:'game',label:'Ular Tangga',icon:Gamepad2},{id:'quiz',label:'Latihan Soal',icon:Brain},{id:'ranking',label:'Papan Skor',icon:Trophy},{id:'dashboard',label:'Progres belajar',icon:GraduationCap},{id:'account',label:'Akun',icon:UserRound}];
  const go = p => {if ((!accountId || cloudLoadedFor !== accountId) && p !== 'account') return; if (gameBusy.current || activeQuestion) return; setExpanded(false);setPage(p);setMobileMenu(false);setNotice('');};
  const toggleFullscreen = async () => {
    if (document.fullscreenElement === arena.current) {
      await document.exitFullscreen();
      return;
    }
    if (expanded) { setExpanded(false); return; }
    try { await arena.current.requestFullscreen(); }
    catch { setExpanded(true); }
  };
  const movePawn = (index, position) => {
    setGamePlayers(list => list.map((entry,i) => i === index ? {...entry,position} : entry));
  };
  const playQuestion = square => {
    const pool = QUESTIONS.filter(q => q.lessonId === currentLesson.id);
    const fresh = pool.filter(q => !asked.current.has(q.id));
    if (!fresh.length) pool.forEach(q => asked.current.delete(q.id));
    const candidates = fresh.length ? fresh : pool;
    const q = candidates[Math.floor(Math.random()*candidates.length)];
    asked.current.add(q.id);
    setActiveQuestion({...q,square,origin:activePosition});
    setChosen(null);
    setFeedback(null);
  };
  const rollDice = async () => {
    if (gameBusy.current || activeQuestion || gameWinner) return;
    gameBusy.current = true;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setNotice('');
    setRolling(true);
    for (let frame=0; frame < (reduced ? 1 : 8); frame++) {
      setDice(throwDie());
      await delay(reduced ? 60 : 75);
    }
    const n = throwDie();
    setDice(n);
    setRolling(false);
    setWalking(true);
    const landing = Math.min(100,activePosition+n);
    for (let square=activePosition+1; square<=landing; square++) {
      movePawn(currentPlayer-1,square);
      await delay(reduced ? 30 : 175);
    }
    await delay(reduced ? 70 : 520);
    playQuestion(landing);
    setWalking(false);
    gameBusy.current = false;
  };
  const answerQuestion = () => {
    if (chosen === null || !activeQuestion || feedback) return;
    const correct = chosen === activeQuestion.answer;
    const newPersonalCredit = gameMode === 1 && correct && !solved.includes(activeQuestion.id);
    setFeedback({correct,explanation:activeQuestion.explanation});
    setGamePlayers(list => list.map((entry,i) => i === currentPlayer-1
      ? {...entry,attempts:entry.attempts+1,points:entry.points+(correct ? 10 : 0)}
      : entry));
    if (newPersonalCredit) {
      setScore(s=>s+10);
      setSolved(s=>[...s,activeQuestion.id]);
    }
  };
  const closeQuestion = () => {
    if (!activeQuestion || !feedback) return;
    const square = activeQuestion.square;
    const destination = !feedback.correct ? activeQuestion.origin
      : ladders[square] ?? snakes[square] ?? square;
    movePawn(currentPlayer-1,destination);
    if (!feedback.correct) setNotice(playerName(currentPlayer)+' kembali ke petak '+destination+'.');
    else if (ladders[square]) setNotice('Naik tangga ke petak '+destination+'!');
    else if (snakes[square]) setNotice('Turun lewat ular ke petak '+destination+'.');
    else setNotice('Berhenti di petak '+destination+'.');
    setActivityLog(log => [{name:playerName(currentPlayer),correct:feedback.correct,question:activeQuestion.question,at:new Date().toISOString()},...log].slice(0,100));
    if (destination === 100) setGameWinner(currentPlayer);
    else setCurrentPlayer(p=>p % gameMode + 1);
    setActiveQuestion(null);
    setChosen(null);
    setFeedback(null);
  };
  const resetGame = () => {
    if (busy) return;
    setGamePlayers(list=>makePlayers().map((entry,i)=>({...entry,name:list[i].name})));
    asked.current.clear();
    setCurrentPlayer(1);
    setGameWinner(null);
    setDice(null);
    setNotice('Permainan dimulai ulang.');
  };
  const submitScore = async () => {
    const name = nameDraft.trim();
    if (!name) {setNotice('Isi nama panggilan terlebih dahulu.');return;}
    try {
      const res = await fetch('/api/leaderboard',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,score})});
      const data = await res.json();
      if (!res.ok) { setNotice(data.error || 'Skor belum terkirim.'); return; }
      setPlayer(name); setLeaderboard(data.scores||[]); setNotice('Skor berhasil dikirim ke papan skor!');
    } catch { setNotice('Papan skor belum dapat dihubungi. Poinmu tetap tersimpan di perangkat ini.'); }
  };
  const speak = text => { if ('speechSynthesis' in window) { speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(text); u.lang='ar-SA'; speechSynthesis.speak(u); } else setNotice('Browser ini belum mendukung pembaca suara.'); };
  const filteredLessons = LESSONS.filter(l => lessonFilter==='Semua' || l.level===lessonFilter);
  return <div className="app-shell">
    <aside className={`sidebar ${mobileMenu?'open':''}`}>
      <div className="brand"><div className="brand-mark">ع</div><div><b>ArabTangga</b><small>Belajar sambil bermain</small></div><button className="mobile-close" aria-label="Tutup menu" onClick={()=>setMobileMenu(false)}><X size={18}/></button></div>
      <div className="profile-mini"><div className="avatar"><UserRound size={20}/></div><div><b>{player || 'Pemain Baru'}</b><small>Penjelajah Bahasa Arab</small></div></div>
      <div className="nav-label">MENU UTAMA</div>
      <nav>{nav.filter(n => n.id === 'account' || (accountId && cloudLoadedFor === accountId)).map(n=><button key={n.id} className={`nav-item ${page===n.id?'active':''}`} onClick={()=>go(n.id)}><n.icon size={19}/><span>{n.label}</span>{n.id==='learn'&&<span className="nav-count">{LESSONS.length}</span>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="streak"><Sparkles size={18}/><div><b>Terus berlatih!</b><small>10 poin untuk jawaban benar</small></div></div><div className="sidebar-foot">Dibuat untuk pembelajar Bahasa Arab<br/>© 2026 ArabTangga</div></div>
    </aside>
    {mobileMenu && <div className="mobile-scrim" onClick={()=>setMobileMenu(false)}/>}
    <main className="main">
      <header className="topbar"><button className="menu-toggle" aria-label="Buka menu" onClick={()=>setMobileMenu(true)}><Menu/></button><div className="breadcrumb">ArabTangga <ChevronRight size={15}/> <span>{nav.find(n=>n.id===page)?.label}</span></div><div className="top-actions"><div className="score-pill"><Star size={16} fill="currentColor"/><b>{score}</b><span>poin</span></div><button className="avatar top-avatar" onClick={()=>go('account')}><UserRound size={18}/></button></div></header>
      <div className="content">
        {syncStatus && <p role="status">{syncStatus}</p>}
        {notice && <div className="notice" role="status"><span>{notice}</span><button onClick={()=>setNotice('')}><X size={15}/></button></div>}
        {page==='home' && <><section className="hero"><div className="hero-copy"><div className="eyebrow"><Sparkles size={15}/> PETUALANGAN BAHASA ARAB</div><h1>Belajar Bahasa Arab<br/><span>jadi lebih seru!</span></h1><p>Jelajahi materi, jawab tantangan, dan naikkan pionmu di permainan ular tangga Bahasa Arab.</p><div className="hero-actions"><button className="btn-primary" onClick={()=>go('game')}><Gamepad2 size={18}/> Mulai bermain <ChevronRight size={17}/></button><button className="btn-secondary" onClick={()=>go('learn')}>Jelajahi materi</button></div><div className="hero-stats"><div><b>{LESSONS.length}</b><span>Topik materi</span></div><div><b>{QUESTIONS.length}</b><span>Soal latihan</span></div><div><b>{solved.length}</b><span>Soal terjawab benar</span></div></div></div><div className="hero-art"><div className="art-sun">✦</div><div className="art-card"><span className="art-arabic">مَرْحَبًا</span><span className="art-translation">Marhaban! / Halo!</span><div className="art-die">🎲</div></div><div className="floating f1">ا ب ت</div><div className="floating f2">أَهْلًا</div><div className="art-path"></div></div></section>
          <section className="section-head"><div><div className="eyebrow muted">MULAI DARI SINI</div><h2>Jalur belajarmu</h2><p>Pilih aktivitas sesuai kebutuhanmu hari ini.</p></div></section>
          <div className="feature-grid"><button className="feature-card mint" onClick={()=>go('learn')}><div className="feature-icon"><BookOpen/></div><span className="feature-tag">PELAJARI</span><h3>Materi Bahasa Arab</h3><p>Kosakata, contoh kalimat, dan penjelasan sederhana.</p><span className="feature-link">Buka materi <ChevronRight size={16}/></span></button><button className="feature-card peach" onClick={()=>go('game')}><div className="feature-icon"><Gamepad2/></div><span className="feature-tag">BERMAIN</span><h3>Ular Tangga</h3><p>Lempar dadu, jawab soal, dan capai kotak ke-100.</p><span className="feature-link">Main sekarang <ChevronRight size={16}/></span></button><button className="feature-card lavender" onClick={()=>go('quiz')}><div className="feature-icon"><GraduationCap/></div><span className="feature-tag">BERLATIH</span><h3>Kuis Pengetahuan</h3><p>Uji pemahamanmu dari berbagai topik pembelajaran.</p><span className="feature-link">Mulai latihan <ChevronRight size={16}/></span></button></div>
          <section className="section-head top-gap"><div><div className="eyebrow muted">KURIKULUM RINGKAS</div><h2>Topik populer</h2></div><button className="text-button" onClick={()=>go('learn')}>Lihat semua <ChevronRight size={16}/></button></section><div className="lesson-preview">{LESSONS.slice(0,4).map(l=><button className="lesson-mini" key={l.id} onClick={()=>{setLessonId(l.id);go('learn')}}><span className="lesson-emoji">{l.icon}</span><span><b>{l.subtitle}</b><small>{l.vocabulary.length} kosakata · {l.level}</small></span><ChevronRight size={17}/></button>)}</div>
        </>}
        {page==='learn' && <><div className="page-title"><div><div className="eyebrow muted">PERPUSTAKAAN BELAJAR</div><h1>Materi Bahasa Arab</h1><p>Pilih topik MTs, baca contoh, lalu coba latihan dari materi itu.</p></div><div className="title-icon"><BookOpen size={27}/></div></div><div className="filter-row">{['Semua','Pemula','Menengah'].map(f=><button key={f} onClick={()=>setLessonFilter(f)} className={`filter-chip ${lessonFilter===f?'selected':''}`}>{f}</button>)}</div><div className="lesson-layout"><div className="lesson-list">{filteredLessons.map(l=><button key={l.id} onClick={()=>setLessonId(l.id)} className={`lesson-select ${lessonId===l.id?'selected':''}`}><span className="lesson-emoji">{l.icon}</span><span><b>{l.subtitle}</b><small>{l.title}</small></span><ChevronRight size={17}/></button>)}</div><article className="lesson-detail"><div className="lesson-detail-top"><span className="lesson-emoji big">{currentLesson.icon}</span><span className="level-badge">{currentLesson.level}</span></div><h2>{currentLesson.title}</h2><h3>{currentLesson.subtitle}</h3><p className="lesson-explain">{currentLesson.explanation}</p><Flashcards key={currentLesson.id} lesson={currentLesson} speak={speak}/><h4>Kosakata penting <span>{currentLesson.vocabulary.length} kata</span></h4><div className="vocab-grid">{currentLesson.vocabulary.map((v,i)=><div className="vocab-item" key={i}><span className="vocab-pictogram" aria-hidden="true">{vocabularyIcon(v[1])}</span><div><b className="arabic" dir="rtl">{v[0]}</b><small>{v[1]}</small></div><button aria-label="Dengarkan pelafalan" onClick={()=>speak(v[0])}><Volume2 size={17}/></button></div>)}</div><h4>Contoh penggunaan</h4><div className="examples">{currentLesson.examples.map((e,i)=><div key={i}><b className="arabic" dir="rtl">{e[0]}</b><span>{e[1]}</span><button onClick={()=>speak(e[0])}><Volume2 size={16}/></button></div>)}</div><div className="rule-box"><b>Praktik bersama teman</b><p>{currentLesson.task ?? 'Pilih tiga kosakata dari topik ini. Ucapkan dalam bahasa Arab, minta teman menyebutkan artinya, lalu tukar peran. Buat satu kalimat sederhana menggunakan salah satu kata tadi.'}</p></div><button className="btn-primary full-btn" onClick={()=>{setQuizTopic(currentLesson.id);go('quiz')}}>Latihan topik ini <ChevronRight size={17}/></button></article></div></>}
        {page==='game' && <section ref={arena} className={`arena ${expanded?'arena-expanded':''}`}>
          <div className="page-title"><div><h1>Ular Tangga Arab</h1><p>Belajar Bahasa Arab untuk siswa MTs.</p></div><div className="arena-actions">
            <button className="btn-secondary" onClick={toggleFullscreen}>{fullscreen || expanded ? 'Keluar layar penuh' : '⛶ Layar penuh'}</button>
            <button className="btn-secondary" disabled={busy} onClick={resetGame}><RotateCcw size={16}/> Mulai ulang</button>
          </div></div>
          <div className="game-layout"><div className="board-wrap"><div className="board-heading"><div><b>Jalur menuju finis</b><small>🪜 Tangga naik · 🐍 Ular turun · 🏆 Finis</small></div></div>
            <Board players={visiblePlayers} activeIndex={currentPlayer-1}/>
          </div><aside className="game-control">
            <label className="game-topic">Jumlah pemain<select disabled={busy} value={gameMode} onChange={e=>{setGameMode(Number(e.target.value));resetGame();}}>
              {[1,2,3,4].map(count=><option key={count} value={count}>{count} pemain</option>)}
            </select></label>
            <label className="game-topic">Topik soal<select value={lessonId} onChange={e=>setLessonId(e.target.value)} disabled={busy}>
              {LESSONS.map(lesson=><option key={lesson.id} value={lesson.id}>{lesson.subtitle}</option>)}
            </select></label>
            <h3 aria-live="polite">{gameWinner ? '🏆 '+playerName(gameWinner)+' menang!' : 'Giliran '+playerName(currentPlayer)}</h3>
            <div className={`dice ${rolling?'rolling':''}`} aria-label={dice ? 'Dadu '+dice : 'Dadu'}>{dice ? '⚀⚁⚂⚃⚄⚅'[dice-1] : '⚄'}</div>
            <button className="btn-primary full-btn" onClick={rollDice} disabled={busy||!!gameWinner}>
              {rolling?'Mengocok dadu…':walking?'Pion bergerak…':'Lempar dadu 🎲'}
            </button>
            <h4>Skor permainan</h4>
            <div className="arena-score">{visiblePlayers.map((entry,i)=><div className={i===currentPlayer-1?'active-score':''} key={i}>
              <span className="player-token" style={{background:entry.color}}>{i+1}</span>
              <input aria-label={'Nama Pemain '+(i+1)} maxLength={20} disabled={busy} placeholder={'Pemain '+(i+1)} value={entry.name} onChange={e=>{
                const name=e.target.value;
                setGamePlayers(list=>list.map((item,index)=>index===i?{...item,name}:item));
              }}/>
              <small>Petak {entry.position} · {entry.points/10}/{entry.attempts} benar</small>
              <b>{entry.points} poin</b>
            </div>)}</div>
            <div className="rule-box"><b>Cara main</b><p>Dadu menggerakkan pion sebelum soal dibuka. Jawaban benar memberi 10 poin dan mengaktifkan ular atau tangga. Jika salah, pion kembali ke petak awal giliran.</p></div>
            <button className="btn-secondary" disabled={busy} onClick={()=>go('learn')}>Buka materi topik ini</button>
            {notice&&<p className="arena-notice" role="status">{notice}</p>}
          </aside></div>
          {activeQuestion&&<div className="modal-backdrop"><div className="question-modal" role="dialog" aria-modal="true" aria-labelledby="arena-question">
            <span className="question-badge"><CircleHelp size={18}/> PETAK {activeQuestion.square} · {playerName(currentPlayer)}</span>
            <h2 id="arena-question">{activeQuestion.question}</h2>
            <div className="answer-options">{activeQuestion.options.map((o,i)=><button autoFocus={i===0} key={i} disabled={!!feedback} onClick={()=>setChosen(i)} className={`answer-option ${chosen===i?'chosen':''} ${feedback&&i===activeQuestion.answer?'correct':''} ${feedback&&chosen===i&&i!==activeQuestion.answer?'incorrect':''}`}><span>{String.fromCharCode(65+i)}</span>{o}</button>)}</div>
            {feedback&&<div role="status" className={`feedback ${feedback.correct?'good':'bad'}`}><b>{feedback.correct?'Benar! +10 poin permainan':'Belum tepat'}</b><p>{feedback.explanation}</p></div>}
            <div className="modal-footer">{!feedback?<button className="btn-primary full-btn" disabled={chosen===null} onClick={answerQuestion}>Periksa jawaban</button>:<button className="btn-primary full-btn" onClick={closeQuestion}>Kembali ke papan</button>}</div>
          </div></div>}
        </section>}
        {page==='quiz' && <Quiz initialTopic={quizTopic} questions={QUESTIONS} lessons={LESSONS} solved={solved} setSolved={setSolved} score={score} setScore={setScore} speak={speak}/>}
        {page==='ranking' && <><div className="page-title"><div><div className="eyebrow muted">PENCAPAIANMU</div><h1>Papan Skor</h1><p>Lihat perkembangan belajarmu dan rayakan setiap kemajuan.</p></div><div className="title-icon gold"><Trophy size={27}/></div></div><div className="ranking-grid"><div className="ranking-main"><div className="ranking-banner"><Trophy size={35}/><div><h2>Terus kumpulkan poin!</h2><p>Jawaban benar bernilai 10 poin. Progres pribadi tersimpan pada akunmu.</p></div></div><div className="ranking-stats"><div><small>Total poin</small><b>{score}</b></div><div><small>Soal benar</small><b>{solved.length}</b></div><div><small>Progres latihan</small><b>{progress}%</b></div></div><div className="progress-track"><div style={{width:`${progress}%`}}/></div><h3 className="table-heading"><Trophy size={18}/> Peringkat online</h3>{leaderboard.length?<div className="score-table">{leaderboard.map((r,i)=><div className="score-row" key={i}><span className="rank-number">{i+1}</span><span className="rank-avatar">{['🥇','🥈','🥉'][i]||'🎓'}</span><b>{r.name}</b><strong>{r.score} poin</strong></div>)}</div>:<div className="empty-state"><Trophy size={30}/><b>Belum ada skor online</b><p>Setelah website dideploy ke Netlify, kirim skormu untuk mulai mengisi papan skor.</p></div>}</div><aside className="submit-score"><div className="feature-icon gold-icon"><Star/></div><h3>Kirim pencapaian</h3><p>Masukkan nama yang ingin ditampilkan di papan skor online.</p><label>Nama pemain</label><input value={nameDraft} onChange={e=>setNameDraft(e.target.value)} maxLength={24} placeholder="Contoh: Aisyah"/><button className="btn-primary full-btn" onClick={submitScore}>Kirim skor <ChevronRight size={17}/></button><small>Nama panggilan dan skor akan terlihat oleh pengunjung. Papan skor ini untuk latihan.</small></aside></div></>}
        {page==='account' && <><div className="page-title"><div><div className="eyebrow muted">AKUN PEMBELAJAR</div><h1>Akun ArabTangga</h1><p>Masuk untuk mulai belajar dan menyimpan hasil latihan.</p></div><div className="title-icon"><UserRound size={27}/></div></div>{!supabaseConfigured ? <div className="dashboard-panel"><h2>Aktifkan akun online</h2><p className="muted-copy">Fitur akun membutuhkan proyek Supabase gratis. Hubungi guru jika halaman login belum tersedia.</p><ol className="setup-list"><li>Buat proyek di <a href="https://supabase.com" target="_blank" rel="noreferrer">supabase.com</a>.</li><li>Jalankan SQL dari file <code>supabase/schema.sql</code> melalui SQL Editor.</li><li>Salin URL proyek dan anon key ke file <code>.env</code> berdasarkan <code>.env.example</code>.</li><li>Di Netlify, tambahkan environment variables <code>VITE_SUPABASE_URL</code> dan <code>VITE_SUPABASE_ANON_KEY</code>, lalu deploy ulang.</li></ol><p className="muted-copy">Jangan pernah menaruh service-role key di website atau repository publik.</p></div> : !authReady ? <p role="status">Memeriksa sesi masuk…</p> : authUser ? <div className="dashboard-panel account-card"><div className="account-avatar">{(authProfile?.display_name||authUser.email||'A').slice(0,1).toUpperCase()}</div><h2>{authProfile?.display_name || player || 'Pengguna ArabTangga'}</h2><p>{authUser.email}</p><span className="level-badge">Peran: {authProfile?.role === 'teacher' ? 'Guru' : 'Siswa'}</span><p className="muted-copy">Progres akun tersimpan di database. {authProfile?.role==='teacher'?'Dashboard guru dapat melihat rekap siswa yang sudah login.':'Jika guru meminta, gunakan email akun sekolah sesuai petunjuk.'}</p><button className="btn-secondary" disabled={Boolean(syncStatus)} onClick={async()=>{const {error} = await supabase.auth.signOut();setNotice(error ? 'Gagal keluar. Coba lagi.' : 'Kamu sudah keluar dari akun.');}}>Keluar</button></div> : <div className="auth-layout"><div className="dashboard-panel auth-panel"><div className="filter-row"><button className={`filter-chip ${authMode==='login'?'selected':''}`} onClick={()=>setAuthMode('login')}>Masuk</button><button className={`filter-chip ${authMode==='signup'?'selected':''}`} onClick={()=>setAuthMode('signup')}>Daftar siswa</button></div><h2>{authMode==='login'?'Selamat datang kembali':'Buat akun siswa'}</h2><p className="muted-copy">Gunakan email aktif. Jika konfirmasi email diaktifkan, cek kotak masuk setelah mendaftar.</p>{authMode==='signup'&&<><label>Nama tampilan</label><input className="auth-input" value={authName} onChange={e=>setAuthName(e.target.value)} maxLength={40} placeholder="Nama siswa"/><label>Kelas</label><input className="auth-input" value={authClass} onChange={e=>setAuthClass(e.target.value)} maxLength={24} placeholder="Contoh: VII A"/></>}<label>Email</label><input className="auth-input" type="email" value={authEmail} onChange={e=>setAuthEmail(e.target.value)} placeholder="nama@email.com"/><label>Kata sandi</label><input className="auth-input" type="password" value={authPassword} onChange={e=>setAuthPassword(e.target.value)} minLength={8} placeholder="Minimal 8 karakter"/><button className="btn-primary full-btn" onClick={async()=>{if(!authEmail.trim()||authPassword.length<8){setNotice('Isi email dan kata sandi minimal 8 karakter.');return;}if(authMode==='signup'&&(!authName.trim()||!authClass.trim())){setNotice('Isi nama siswa dan kelas.');return;}const result=authMode==='signup'?await supabase.auth.signUp({email:authEmail.trim(),password:authPassword,options:{data:{display_name:authName.trim(),class_name:authClass.trim()}}}):await supabase.auth.signInWithPassword({email:authEmail.trim(),password:authPassword});if(result.error){setNotice(result.error.message);}else{setNotice(authMode==='signup'?'Pendaftaran dikirim. Jika diminta, konfirmasi email terlebih dahulu.':'Berhasil masuk.');setAuthPassword('');}}}>{authMode==='login'?'Masuk':'Daftar akun'}</button><small>Daftar publik otomatis mendapat peran siswa. Peran guru hanya dapat diberikan oleh pengelola melalui database.</small></div></div>}</>}
        {page==='dashboard' && <><div className="page-title"><div><div className="eyebrow muted">RINGKASAN AKTIVITAS</div><h1>Progres belajar</h1><p>Pantau latihan yang tercatat pada akunmu.</p></div><div className="title-icon"><GraduationCap size={27}/></div></div><div className="dashboard-stats"><div><small>Total poin</small><strong>{score}</strong></div><div><small>Soal benar unik</small><strong>{solved.length}</strong></div><div><small>Materi tersedia</small><strong>{LESSONS.length}</strong></div><div><small>Progres bank soal</small><strong>{progress}%</strong></div></div><div className="dashboard-panel"><div className="section-head"><div><h2>Rekap per materi</h2><p>Hitungan soal benar per materi.</p></div><button className="btn-secondary" onClick={()=>{const rows=[['Nama pemain','Materi','Soal benar','Total soal'],...LESSONS.map(l=>[player||'Pemain',l.subtitle,solved.filter(id=>QUESTIONS.some(q=>q.id===id&&q.lessonId===l.id)).length,QUESTIONS.filter(q=>q.lessonId===l.id).length])];const csv=rows.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8;'}));const a=document.createElement('a');a.href=url;a.download='rekap-arabtangga.csv';a.click();URL.revokeObjectURL(url);}}>Unduh CSV</button></div><div className="dashboard-lesson-list">{LESSONS.map(l=><div className="dashboard-lesson" key={l.id}><span>{l.icon}</span><div><b>{l.subtitle}</b><small>{l.vocabulary.length} kosakata · {QUESTIONS.filter(q=>q.lessonId===l.id).length} soal</small></div><button className="text-button" onClick={()=>{setLessonId(l.id);go('learn')}}>Buka materi</button></div>)}</div></div>{authProfile?.id===accountId&&authProfile?.role==='teacher'&&<div className="dashboard-panel"><h2>Rekap siswa online</h2><p className="muted-copy">Data lintas perangkat dari Supabase.</p>{cloudProgress.length?cloudProgress.map((row,i)=><div className="activity-row" key={row.id||i}><span>🎓</span><div><b>{row.display_name} · {row.class_name || 'Kelas belum diisi'}</b><small>{LESSONS.find(l=>l.id===row.lesson_id)?.subtitle||row.lesson_id} · {row.correct_count} jawaban benar · {row.score} poin</small></div><time>{new Date(row.updated_at).toLocaleString('id-ID')}</time></div>):<p className="muted-copy">Belum ada progres siswa yang tersinkron.</p>}</div>}<div className="dashboard-panel"><h2>Aktivitas terbaru</h2>{activityLog.length?activityLog.slice(0,8).map((a,i)=><div className="activity-row" key={i}><span>{a.correct?'✅':'📘'}</span><div><b>{a.name}</b><small>{a.question}</small></div><time>{new Date(a.at).toLocaleDateString('id-ID')}</time></div>):<p className="muted-copy">Aktivitas permainan akan muncul di sini setelah kamu bermain.</p>}</div></>}
        <footer className="footer"><span>ع</span><p><b>ArabTangga</b> · Belajar Bahasa Arab dengan cara menyenangkan.</p><span className="footer-right">Dibuat untuk belajar, tumbuh, dan bermain ✨</span></footer>
      </div>
    </main>
  </div>
}
function Quiz({initialTopic,questions,lessons,solved,setSolved,score,setScore,speak}) {
 const [filter,setFilter]=useState(initialTopic); const [earned,setEarned]=useState(false); const [index,setIndex]=useState(0); const [choice,setChoice]=useState(null); const [checked,setChecked]=useState(false); const [results,setResults]=useState({});
 const list=useMemo(()=>filter==='Semua'?questions:questions.filter(q=>q.lessonId===filter),[filter,questions]);
 useEffect(()=>{setIndex(0);setChoice(null);setChecked(false);setResults({})},[filter]);
 const q=list[index]; if(!q) return null;
 const check=()=>{if(choice===null)return;setChecked(true);const ok=choice===q.answer;setEarned(ok&&!solved.includes(q.id));setResults(r=>({...r,[q.id]:ok}));if(ok&&!solved.includes(q.id)){setScore(s=>s+10);setSolved(s=>[...s,q.id]);}};
 const next=()=>{setIndex(i=>(i+1)%list.length);setChoice(null);setChecked(false)};
 return <><div className="page-title"><div><div className="eyebrow muted">UJI PEMAHAMAN</div><h1>Latihan soal</h1><p>Kerjakan kuis dari materi yang sudah kamu pelajari.</p></div><div className="title-icon"><Brain size={27}/></div></div><div className="quiz-layout"><div className="quiz-main"><div className="quiz-top"><span>SOAL {index+1} DARI {list.length}</span><span className="quiz-score"><Star size={15}/> {score} poin</span></div><div className="progress-track"><div style={{width:`${((index+1)/list.length)*100}%`}}/></div><h2>{q.question}</h2><div className="answer-options">{q.options.map((o,i)=><button key={i} disabled={checked} onClick={()=>setChoice(i)} className={`answer-option ${choice===i?'chosen':''} ${checked&&i===q.answer?'correct':''} ${checked&&choice===i&&i!==q.answer?'incorrect':''}`}><span>{String.fromCharCode(65+i)}</span>{o}{checked&&i===q.answer&&<CheckCircle2 size={18}/>}</button>)}</div>{checked&&<div className={`feedback ${results[q.id]?'good':'bad'}`}><b>{results[q.id]?(earned?'Jawabanmu benar! +10 poin':'Jawabanmu benar!'):'Belum tepat, coba pahami penjelasan ini.'}</b><p>{q.explanation}</p></div>}<div className="quiz-actions">{!checked?<button className="btn-primary" disabled={choice===null} onClick={check}>Periksa jawaban</button>:<button className="btn-primary" onClick={next}>Soal berikutnya <ChevronRight size={17}/></button>}<button className="btn-secondary" onClick={()=>speak(q.question)}><Volume2 size={17}/> Dengarkan</button></div></div><aside className="quiz-side"><h3>Pilih topik</h3><p>Latihan soal sesuai materi.</p><button className={`topic-filter ${filter==='Semua'?'selected':''}`} onClick={()=>setFilter('Semua')}><span>📚</span><b>Semua topik</b><small>{questions.length}</small></button>{lessons.map(l=><button key={l.id} className={`topic-filter ${filter===l.id?'selected':''}`} onClick={()=>setFilter(l.id)}><span>{l.icon}</span><b>{l.subtitle}</b><small>{questions.filter(q=>q.lessonId===l.id).length}</small></button>)}<div className="quiz-tip"><Sparkles size={17}/><p>Tip: baca materi terlebih dahulu. Setiap soal yang benar pertama kali akan menambah 10 poin.</p></div></aside></div></>
}
createRoot(document.getElementById('root')).render(<App/>);
