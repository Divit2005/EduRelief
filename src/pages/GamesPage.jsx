import React, { useState, useEffect, useRef } from 'react';
import { 
  Gamepad2, Sparkles, RefreshCw, X, Play, RotateCcw, 
  Trophy, Zap, Heart, Volume2, VolumeX, Leaf, Sun, ShieldCheck, Image as ImageIcon 
} from 'lucide-react';

export default function GamesPage() {
  const [activeGame, setActiveGame] = useState(null);
  const [isMuted, setIsMuted] = useState(false);

  // ==========================================
  // WEB AUDIO API: SYNTHESIZER & SOUND ENGINE
  // ==========================================
  const audioCtxRef = useRef(null);

  const getAudioContext = () => {
    if (!audioCtxRef.current) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        audioCtxRef.current = new AudioCtx();
      }
    }
    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  };

  // Pentatonic Chime Synthesizer
  const playPentatonicChime = (index = 0, type = 'chime') => {
    if (isMuted) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;

      const pentatonicScale = [
        261.63, // C4
        293.66, // D4
        329.63, // E4
        392.00, // G4
        440.00, // A4
        523.25, // C5
        587.33, // D5
        659.25, // E5
        783.99, // G5
        880.00  // A5
      ];

      const freq = pentatonicScale[Math.abs(index) % pentatonicScale.length];
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();

      osc.type = type === 'water' ? 'sine' : 'triangle';
      osc2.type = 'sine';

      osc.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq * 2, now);

      const attack = type === 'water' ? 0.03 : 0.015;
      const release = type === 'water' ? 0.7 : 0.45;

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.2, now + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + release);

      gain2.gain.setValueAtTime(0.001, now);
      gain2.gain.linearRampToValueAtTime(0.05, now + attack);
      gain2.gain.exponentialRampToValueAtTime(0.0001, now + release);

      osc.connect(gain);
      osc2.connect(gain2);

      gain.connect(ctx.destination);
      gain2.connect(ctx.destination);

      osc.start(now);
      osc2.start(now);

      osc.stop(now + release + 0.05);
      osc2.stop(now + release + 0.05);
    } catch (e) {
      console.warn("Audio synthesis error:", e);
    }
  };

  // Kalimba / Wooden Bell Synthesizer for Zen Vista
  const playKalimbaTone = (noteIdx = 0) => {
    if (isMuted) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const scale = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00];
      const freq = scale[Math.abs(noteIdx) % scale.length];

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.55);
    } catch (e) {}
  };

  // Ascending Plucked Harp Tone Audio for Constellation Stars
  const playHarpNote = (noteIdx = 0) => {
    if (isMuted) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      const scale = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00];
      const freq = scale[Math.abs(noteIdx) % scale.length];

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.25, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.7);
    } catch (e) {}
  };

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  // ==========================================
  // GAME 1: RISING BUBBLE POP (PRESERVED INTACT)
  // ==========================================
  const [floatingBubbles, setFloatingBubbles] = useState([]);
  const [popParticles, setPopParticles] = useState([]);
  const [bubbleScore, setBubbleScore] = useState(0);

  useEffect(() => {
    if (activeGame !== 'bubble') return;

    setBubbleScore(0);
    setFloatingBubbles([]);
    setPopParticles([]);

    const spawnInterval = setInterval(() => {
      const newBubble = {
        id: Math.random() + Date.now(),
        left: Math.random() * 82 + 9, // % left
        size: Math.floor(Math.random() * 26) + 48, // 48px - 74px
        speed: Math.random() * 3 + 4, // 4s - 7s float
        hue: [195, 260, 320, 150, 42][Math.floor(Math.random() * 5)], // Color hue
        icon: ['🫧', '✨', '🌸', '🌿', '🪷'][Math.floor(Math.random() * 5)],
        noteIndex: Math.floor(Math.random() * 10)
      };

      setFloatingBubbles((prev) => [...prev.slice(-14), newBubble]);
    }, 650);

    return () => clearInterval(spawnInterval);
  }, [activeGame]);

  const popFloatingBubble = (bubble, e) => {
    playPentatonicChime(bubble.noteIndex, 'chime');
    setBubbleScore((prev) => prev + 10);

    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = rect.left + rect.width / 2;
    const clickY = rect.top + rect.height / 2;

    const newParticles = Array.from({ length: 8 }).map((_, i) => {
      const angle = (i * Math.PI * 2) / 8;
      const distance = Math.random() * 30 + 20;
      return {
        id: Math.random() + Date.now() + i,
        x: clickX,
        y: clickY,
        dx: Math.cos(angle) * distance,
        dy: Math.sin(angle) * distance,
        hue: bubble.hue,
        size: Math.random() * 6 + 4
      };
    });

    setPopParticles((prev) => [...prev, ...newParticles]);

    setTimeout(() => {
      setPopParticles((prev) => prev.filter((p) => !newParticles.includes(p)));
    }, 450);

    setFloatingBubbles((prev) => prev.filter((b) => b.id !== bubble.id));
  };

  // ==========================================
  // GAME 2: BOTANICAL MEMORY MATCH (PRESERVED INTACT)
  // ==========================================
  const botanicalIcons = ['🌿', '🪷', '🌸', '🍃', '🌼', '🪵', '🪴', '🌱'];
  const [cards, setCards] = useState([]);
  const [flipped, setFlipped] = useState([]);
  const [matched, setMatched] = useState([]);
  const [moves, setMoves] = useState(0);

  const startMemoryGame = () => {
    const deck = [...botanicalIcons, ...botanicalIcons]
      .sort(() => Math.random() - 0.5)
      .map((icon, id) => ({ id, icon, noteIndex: botanicalIcons.indexOf(icon) }));
    setCards(deck);
    setFlipped([]);
    setMatched([]);
    setMoves(0);
  };

  useEffect(() => {
    if (activeGame === 'memory') startMemoryGame();
  }, [activeGame]);

  const handleCardClick = (index) => {
    if (flipped.length === 2 || flipped.includes(index) || matched.includes(index)) return;

    playPentatonicChime(cards[index].noteIndex, 'chime');

    const newFlipped = [...flipped, index];
    setFlipped(newFlipped);

    if (newFlipped.length === 2) {
      setMoves((m) => m + 1);
      const [first, second] = newFlipped;
      if (cards[first].icon === cards[second].icon) {
        setTimeout(() => {
          playPentatonicChime(8, 'water');
        }, 150);
        setMatched((prev) => [...prev, first, second]);
        setFlipped([]);
      } else {
        setTimeout(() => setFlipped([]), 750);
      }
    }
  };

  // ==========================================
  // GAME 3: ZEN VISTA - AESTHETIC PICTURE SORT (NEW)
  // ==========================================
  const vistaThemes = [
    {
      id: 'mountains',
      name: 'Misty Mountains',
      badge: '🏔️ Serenity',
      url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?q=80&w=800&auto=format&fit=crop'
    },
    {
      id: 'sakura',
      name: 'Cherry Blossoms',
      badge: '🌸 Renewal',
      url: 'https://images.unsplash.com/photo-1522383225653-ed111181a951?q=80&w=800&auto=format&fit=crop'
    },
    {
      id: 'lake',
      name: 'Emerald Lake',
      badge: '🌊 Peace',
      url: 'https://images.unsplash.com/photo-1439853949127-fa647821eba0?q=80&w=800&auto=format&fit=crop'
    },
    {
      id: 'bonsai',
      name: 'Zen Bonsai',
      badge: '🪴 Grounded',
      url: 'https://images.unsplash.com/photo-1512428559087-560fa5ceab42?q=80&w=800&auto=format&fit=crop'
    }
  ];

  const [currentVistaIdx, setCurrentVistaIdx] = useState(0);
  const [vistaTiles, setVistaTiles] = useState([]);
  const [selectedVistaIdx, setSelectedVistaIdx] = useState(null);
  const [vistaMoves, setVistaMoves] = useState(0);
  const [isVistaComplete, setIsVistaComplete] = useState(false);

  const activeVistaTheme = vistaThemes[currentVistaIdx];

  const shuffleVistaTiles = () => {
    const initial = Array.from({ length: 9 }).map((_, i) => ({ id: i, targetIndex: i }));
    let shuffled = [...initial];
    do {
      shuffled = [...initial].sort(() => Math.random() - 0.5);
    } while (shuffled.every((t, idx) => t.targetIndex === idx));

    setVistaTiles(shuffled);
    setSelectedVistaIdx(null);
    setVistaMoves(0);
    setIsVistaComplete(false);
  };

  useEffect(() => {
    if (activeGame === 'vista') {
      shuffleVistaTiles();
    }
  }, [activeGame, currentVistaIdx]);

  const handleVistaTileClick = (index) => {
    if (isVistaComplete) return;

    if (selectedVistaIdx === null) {
      setSelectedVistaIdx(index);
      playKalimbaTone(index);
    } else if (selectedVistaIdx === index) {
      setSelectedVistaIdx(null);
    } else {
      playKalimbaTone(index + 2);
      const newTiles = [...vistaTiles];
      const temp = newTiles[selectedVistaIdx];
      newTiles[selectedVistaIdx] = newTiles[index];
      newTiles[index] = temp;

      setVistaTiles(newTiles);
      setSelectedVistaIdx(null);
      setVistaMoves((m) => m + 1);

      const isSolved = newTiles.every((t, idx) => t.targetIndex === idx);
      if (isSolved) {
        setTimeout(() => {
          playPentatonicChime(9, 'water');
          setIsVistaComplete(true);
        }, 250);
      }
    }
  };

  // ==========================================
  // GAME 4: CONSTELLATION CONNECT (STARLIGHT FLOW - PRESERVED INTACT)
  // ==========================================
  const constellationTemplates = [
    {
      name: 'Lotus Blossom',
      badge: '🌸 Peace',
      nodes: [
        { id: 1, x: 50, y: 72, label: '1' },
        { id: 2, x: 26, y: 55, label: '2' },
        { id: 3, x: 32, y: 30, label: '3' },
        { id: 4, x: 50, y: 22, label: '4' },
        { id: 5, x: 68, y: 30, label: '5' },
        { id: 6, x: 74, y: 55, label: '6' }
      ]
    },
    {
      name: 'Sprout of Life',
      badge: '🌿 Renewal',
      nodes: [
        { id: 1, x: 50, y: 78, label: '1' },
        { id: 2, x: 50, y: 52, label: '2' },
        { id: 3, x: 30, y: 40, label: '3' },
        { id: 4, x: 50, y: 26, label: '4' },
        { id: 5, x: 70, y: 40, label: '5' },
        { id: 6, x: 50, y: 52, label: '6' }
      ]
    },
    {
      name: 'Cosmic Dipper',
      badge: '⭐ Guidance',
      nodes: [
        { id: 1, x: 18, y: 72, label: '1' },
        { id: 2, x: 34, y: 64, label: '2' },
        { id: 3, x: 46, y: 52, label: '3' },
        { id: 4, x: 58, y: 54, label: '4' },
        { id: 5, x: 78, y: 46, label: '5' },
        { id: 6, x: 74, y: 26, label: '6' },
        { id: 7, x: 54, y: 32, label: '7' }
      ]
    }
  ];

  const [currentConstellationIdx, setCurrentConstellationIdx] = useState(0);
  const [connectedNodes, setConnectedNodes] = useState([]);
  const [isConstellationComplete, setIsConstellationComplete] = useState(false);

  const activeConstellation = constellationTemplates[currentConstellationIdx];

  const resetConstellation = () => {
    setConnectedNodes([]);
    setIsConstellationComplete(false);
  };

  useEffect(() => {
    if (activeGame === 'constellation') {
      resetConstellation();
    }
  }, [activeGame, currentConstellationIdx]);

  const handleNodeClick = (nodeId) => {
    if (isConstellationComplete) return;

    const nextRequiredId = connectedNodes.length + 1;
    if (nodeId === nextRequiredId) {
      playHarpNote(connectedNodes.length);
      const newConnected = [...connectedNodes, nodeId];
      setConnectedNodes(newConnected);

      if (newConnected.length === activeConstellation.nodes.length) {
        setTimeout(() => {
          playPentatonicChime(9, 'water');
          setIsConstellationComplete(true);
        }, 200);
      }
    }
  };

  const nextConstellation = () => {
    setCurrentConstellationIdx((prev) => (prev + 1) % constellationTemplates.length);
  };

  return (
    <div className="space-y-6 animate-fade-in pb-16 text-[#2D332D]">
      {/* Header Banner */}
      <div className="pt-2 flex justify-between items-start">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-serif font-bold text-[#2D332D]">Wellness Arcade</h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#E8EFE5] text-[#2D5240] font-semibold border border-[#2D5240]/15">
              Soothing Mini-Games
            </span>
          </div>
          <p className="text-xs text-[#2D332D]/70 font-medium mt-1">
            Tactile, audio-rich experiences designed to calm the mind and ease exam anxiety.
          </p>
        </div>

        <button
          onClick={() => setIsMuted(!isMuted)}
          className={`p-2.5 rounded-2xl border transition active:scale-95 ${
            isMuted
              ? 'bg-[#EFE8DC] text-[#2D332D]/50 border-[#EFE8DC]'
              : 'bg-[#FAF7F0] text-[#2D5240] border-[#2D5240]/20 shadow-2xs'
          }`}
          title={isMuted ? "Unmute Audio Chimes" : "Mute Audio Chimes"}
        >
          {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>
      </div>

      {/* Main Arcade Menu Hub Grid */}
      <div className="grid grid-cols-2 gap-4">
        {/* Card 1: Iridescent Bubble Float */}
        <button
          onClick={() => setActiveGame('bubble')}
          className="bg-[#FAF7F0]/90 backdrop-blur-md p-4.5 rounded-3xl border border-[#EFE8DC] text-left space-y-3.5 hover:bg-[#E8EFE5]/60 hover:shadow-md transition-all duration-300 active:scale-98 group relative overflow-hidden flex flex-col justify-between h-44 shadow-xs"
        >
          <div className="flex justify-between items-start">
            <div className="w-12 h-12 bg-sky-100/80 text-sky-600 rounded-2xl flex items-center justify-center text-2xl shadow-2xs group-hover:scale-110 transition-transform">
              🫧
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200/60">
              Calming Touch
            </span>
          </div>
          <div>
            <h3 className="text-xs font-bold text-[#2D332D] group-hover:text-sky-700 transition">
              Rising Bubble Float
            </h3>
            <p className="text-[10px] text-[#2D332D]/65 font-medium mt-1 leading-relaxed">
              Pop iridescent glass bubbles and release tension with soft pentatonic chimes.
            </p>
          </div>
        </button>

        {/* Card 2: Botanical Memory Match */}
        <button
          onClick={() => setActiveGame('memory')}
          className="bg-[#FAF7F0]/90 backdrop-blur-md p-4.5 rounded-3xl border border-[#EFE8DC] text-left space-y-3.5 hover:bg-[#FFF4E0]/60 hover:shadow-md transition-all duration-300 active:scale-98 group relative overflow-hidden flex flex-col justify-between h-44 shadow-xs"
        >
          <div className="flex justify-between items-start">
            <div className="w-12 h-12 bg-[#FFF4E0] text-[#D97706] rounded-2xl flex items-center justify-center text-2xl shadow-2xs group-hover:scale-110 transition-transform">
              🃏
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200/60">
              Mindful Focus
            </span>
          </div>
          <div>
            <h3 className="text-xs font-bold text-[#2D332D] group-hover:text-[#D97706] transition">
              Botanical Memory
            </h3>
            <p className="text-[10px] text-[#2D332D]/65 font-medium mt-1 leading-relaxed">
              3D flip elegant leaf and flower cards to ground your focus and memory.
            </p>
          </div>
        </button>

        {/* Card 3: Zen Picture Sort */}
        <button
          onClick={() => setActiveGame('vista')}
          className="bg-[#FAF7F0]/90 backdrop-blur-md p-4.5 rounded-3xl border border-[#EFE8DC] text-left space-y-3.5 hover:bg-emerald-50/70 hover:shadow-md transition-all duration-300 active:scale-98 group relative overflow-hidden flex flex-col justify-between h-44 shadow-xs"
        >
          <div className="flex justify-between items-start">
            <div className="w-12 h-12 bg-[#E8EFE5] text-[#2D5240] rounded-2xl flex items-center justify-center text-2xl shadow-2xs group-hover:scale-110 transition-transform">
              🖼️
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/60">
              Aesthetic Vista
            </span>
          </div>
          <div>
            <h3 className="text-xs font-bold text-[#2D332D] group-hover:text-[#2D5240] transition">
              Zen Picture Sort
            </h3>
            <p className="text-[10px] text-[#2D332D]/65 font-medium mt-1 leading-relaxed">
              Reassemble peaceful aesthetic vistas to calm your mind.
            </p>
          </div>
        </button>

        {/* Card 4: Constellation Connect */}
        <button
          onClick={() => setActiveGame('constellation')}
          className="bg-[#FAF7F0]/90 backdrop-blur-md p-4.5 rounded-3xl border border-[#EFE8DC] text-left space-y-3.5 hover:bg-indigo-50/60 hover:shadow-md transition-all duration-300 active:scale-98 group relative overflow-hidden flex flex-col justify-between h-44 shadow-xs"
        >
          <div className="flex justify-between items-start">
            <div className="w-12 h-12 bg-indigo-100/80 text-indigo-600 rounded-2xl flex items-center justify-center text-2xl shadow-2xs group-hover:scale-110 transition-transform">
              🌌
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/60">
              Starlight Flow
            </span>
          </div>
          <div>
            <h3 className="text-xs font-bold text-[#2D332D] group-hover:text-indigo-700 transition">
              Constellation Connect
            </h3>
            <p className="text-[10px] text-[#2D332D]/65 font-medium mt-1 leading-relaxed">
              Connect glowing star nodes with neon laser lines and ascending harp notes.
            </p>
          </div>
        </button>
      </div>

      {/* Daily Wellness Quote Banner */}
      <div className="bg-[#E8EFE5]/50 p-4 rounded-3xl border border-[#2D5240]/15 flex items-center gap-3 shadow-2xs">
        <div className="w-10 h-10 bg-[#2D5240] text-white rounded-2xl flex items-center justify-center shrink-0">
          <Sparkles className="w-5 h-5" />
        </div>
        <div>
          <p className="text-xs font-bold text-[#2D332D]">Tactile Sound Therapy</p>
          <p className="text-[11px] text-[#2D332D]/75 font-medium mt-0.5 leading-relaxed">
            Playing short mini-games engages your senses and interrupts anxious thought loops.
          </p>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 🚀 GAME 1: IRIDESCENT BUBBLE FLOAT (FULLSCREEN MODAL) */}
      {/* ========================================================= */}
      {activeGame === 'bubble' && (
        <div className="fixed inset-0 bg-gradient-to-b from-[#0F172A] via-[#1E293B] to-[#0F172A] z-50 flex flex-col justify-between p-4 overflow-hidden select-none animate-fade-in">
          {/* Top Control Bar */}
          <div className="flex justify-between items-center z-20 pt-2 px-2">
            <div className="flex items-center gap-2 text-white">
              <Trophy className="w-5 h-5 text-amber-400" />
              <span className="font-serif font-bold text-lg">{bubbleScore} Pts</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsMuted(!isMuted)}
                className="p-2.5 rounded-2xl bg-white/10 text-white hover:bg-white/20 transition active:scale-95"
              >
                {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </button>
              <button
                onClick={() => setActiveGame(null)}
                className="p-2.5 rounded-2xl bg-white/10 hover:bg-rose-500 text-white transition active:scale-95"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
          </div>

          {/* Floating Bubble Canvas Area */}
          <div className="relative flex-1 w-full overflow-hidden my-2">
            {popParticles.map((p) => (
              <div
                key={p.id}
                style={{
                  left: `${p.x}px`,
                  top: `${p.y}px`,
                  transform: `translate(${p.dx}px, ${p.dy}px)`,
                  width: `${p.size}px`,
                  height: `${p.size}px`,
                  backgroundColor: `hsl(${p.hue}, 80%, 75%)`
                }}
                className="absolute rounded-full pointer-events-none transition-all duration-500 opacity-0 animate-ping"
              />
            ))}

            {floatingBubbles.map((bubble) => (
              <button
                key={bubble.id}
                onClick={(e) => popFloatingBubble(bubble, e)}
                style={{
                  left: `${bubble.left}%`,
                  bottom: `-80px`,
                  animationName: 'floatUp',
                  animationDuration: `${bubble.speed}s`,
                  animationTimingFunction: 'linear',
                  animationFillMode: 'forwards',
                  width: `${bubble.size}px`,
                  height: `${bubble.size}px`
                }}
                className="absolute rounded-full backdrop-blur-md bg-white/20 border-2 border-white/40 shadow-xl flex items-center justify-center text-xl transition-transform active:scale-125 hover:brightness-125 cursor-pointer animate-float-up group"
              >
                <div 
                  className="absolute inset-0 rounded-full opacity-60 pointer-events-none"
                  style={{
                    background: `radial-gradient(circle at 30% 30%, hsl(${bubble.hue}, 90%, 80%), transparent 70%)`
                  }}
                />
                <span className="relative z-10 filter drop-shadow-sm group-hover:scale-110 transition-transform">
                  {bubble.icon}
                </span>
              </button>
            ))}
          </div>

          <div className="text-center text-xs text-white/60 font-medium pb-2">
            Tap rising iridescent bubbles to release tension & synthesize chimes.
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 🚀 GAME 2: BOTANICAL MEMORY MATCH (FULLSCREEN MODAL) */}
      {/* ========================================================= */}
      {activeGame === 'memory' && (
        <div className="fixed inset-0 bg-[#FAF7F0] z-50 flex flex-col justify-between p-4 overflow-y-auto select-none animate-fade-in">
          {/* Header */}
          <div className="flex justify-between items-center border-b border-[#EFE8DC] pb-3 pt-2">
            <div>
              <h2 className="font-serif font-bold text-lg text-[#2D332D] flex items-center gap-2">
                Botanical Memory <Leaf className="w-5 h-5 text-[#2D5240]" />
              </h2>
              <p className="text-xs text-[#2D332D]/70 font-medium">Moves: {moves}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={startMemoryGame}
                className="p-2.5 rounded-2xl bg-[#E8EFE5] text-[#2D5240] hover:bg-[#2D5240] hover:text-white transition active:scale-95"
                title="Restart Deck"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsMuted(!isMuted)}
                className="p-2.5 rounded-2xl bg-[#EFE8DC] text-[#2D332D] hover:bg-[#E8EFE5] transition active:scale-95"
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                onClick={() => setActiveGame(null)}
                className="p-2.5 rounded-2xl bg-[#EFE8DC] text-[#2D332D] hover:bg-rose-500 hover:text-white transition active:scale-95"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Cards Grid (4x4) */}
          <div className="grid grid-cols-4 gap-3 my-auto max-w-sm mx-auto w-full py-4">
            {cards.map((card, idx) => {
              const isFlipped = flipped.includes(idx) || matched.includes(idx);
              const isMatchedCard = matched.includes(idx);

              return (
                <button
                  key={card.id}
                  onClick={() => handleCardClick(idx)}
                  className={`h-20 rounded-2xl font-bold text-2xl flex items-center justify-center transition-all duration-300 transform perspective-500 shadow-2xs ${
                    isMatchedCard
                      ? 'bg-[#E8EFE5] border-2 border-[#2D5240]/40 text-[#2D5240] scale-95 opacity-80'
                      : isFlipped
                      ? 'bg-[#FAF7F0] border-2 border-[#2D5240] shadow-md rotate-y-180'
                      : 'bg-[#2D5240] text-white hover:bg-[#234233] border border-[#1E372B]'
                  }`}
                >
                  {isFlipped ? (
                    <span className="animate-fade-in">{card.icon}</span>
                  ) : (
                    <span className="text-sm opacity-40">🌿</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Win Overlay */}
          {matched.length === cards.length && cards.length > 0 && (
            <div className="p-4 bg-[#E8EFE5] rounded-3xl border border-[#2D5240]/20 text-center space-y-2 max-w-xs mx-auto mb-4 animate-bounce shadow-lg">
              <span className="text-3xl">🌸✨</span>
              <p className="text-sm font-serif font-bold text-[#2D5240]">Mind Grounded!</p>
              <p className="text-xs text-[#2D332D]/80 font-medium">Completed in {moves} gentle moves.</p>
              <button
                onClick={startMemoryGame}
                className="px-5 py-2 bg-[#2D5240] text-white text-xs font-bold rounded-full transition active:scale-95 shadow-md flex items-center gap-1.5 mx-auto"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Play Again
              </button>
            </div>
          )}

          <div className="text-center text-xs text-[#2D332D]/60 font-medium pb-2">
            Match matching leaf & flower pairs to clear the board.
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 🚀 GAME 3: ZEN VISTA - AESTHETIC PICTURE SORT (FULLSCREEN MODAL) */}
      {/* ========================================================= */}
      {activeGame === 'vista' && (
        <div className="fixed inset-0 bg-[#0F172A] z-50 flex flex-col justify-between p-4 overflow-hidden select-none animate-fade-in text-white">
          {/* Top Control & Theme Header */}
          <div className="flex justify-between items-center z-20 pt-2 px-1 border-b border-white/10 pb-3">
            <div className="flex items-center gap-3">
              {/* Target Image Preview Thumbnail */}
              <div className="relative w-11 h-11 rounded-2xl overflow-hidden border border-emerald-400/40 shadow-md group shrink-0">
                <img 
                  src={activeVistaTheme.url} 
                  alt={activeVistaTheme.name} 
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-slate-950/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                  <span className="text-[8px] font-bold text-emerald-300 uppercase">Target</span>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-1.5">
                  <h2 className="font-serif font-bold text-base text-white">
                    {activeVistaTheme.name}
                  </h2>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-400/30">
                    Target Preview
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 font-medium">Swaps: {vistaMoves}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={shuffleVistaTiles}
                className="p-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white transition active:scale-95"
                title="Reshuffle Tiles"
              >
                <RefreshCw className="w-4.5 h-4.5" />
              </button>
              <button
                onClick={() => setIsMuted(!isMuted)}
                className="p-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white transition active:scale-95"
              >
                {isMuted ? <VolumeX className="w-4.5 h-4.5" /> : <Volume2 className="w-4.5 h-4.5" />}
              </button>
              <button
                onClick={() => setActiveGame(null)}
                className="p-2.5 rounded-2xl bg-white/10 hover:bg-rose-500 text-white transition active:scale-95"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Theme Selector Pills */}
          <div className="flex items-center justify-center gap-2 py-2 overflow-x-auto shrink-0">
            {vistaThemes.map((theme, idx) => (
              <button
                key={theme.id}
                onClick={() => setCurrentVistaIdx(idx)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition flex items-center gap-1.5 whitespace-nowrap ${
                  currentVistaIdx === idx
                    ? 'bg-emerald-500 text-slate-950 shadow-md font-bold'
                    : 'bg-white/10 text-slate-300 hover:bg-white/20'
                }`}
              >
                {theme.badge}
              </button>
            ))}
          </div>

          {/* 3x3 Sliced Image Puzzle Grid Canvas */}
          <div className="relative flex-1 w-full max-w-sm mx-auto flex flex-col items-center justify-center py-2">
            <div className={`grid grid-cols-3 gap-2 w-full aspect-square p-2 bg-slate-900/90 backdrop-blur-xl rounded-3xl border border-white/10 shadow-2xl transition-all duration-500 ${isVistaComplete ? 'gap-0 p-0 border-emerald-400/50' : ''}`}>
              {vistaTiles.map((tile, idx) => {
                const isSelected = selectedVistaIdx === idx;
                const isCorrect = tile.targetIndex === idx;

                const targetRow = Math.floor(tile.targetIndex / 3);
                const targetCol = tile.targetIndex % 3;

                // 3x3 background positions: (0%, 50%, 100%)
                const posX = (targetCol / 2) * 100;
                const posY = (targetRow / 2) * 100;

                return (
                  <button
                    key={tile.id}
                    onClick={() => handleVistaTileClick(idx)}
                    style={{
                      backgroundImage: `url(${activeVistaTheme.url})`,
                      backgroundSize: '300% 300%',
                      backgroundPosition: `${posX}% ${posY}%`
                    }}
                    className={`relative rounded-2xl transition-all duration-300 flex items-center justify-center cursor-pointer overflow-hidden shadow-md border ${
                      isVistaComplete
                        ? 'rounded-none border-none shadow-none'
                        : isSelected
                        ? 'ring-4 ring-white shadow-2xl scale-105 z-20 animate-pulse border-white'
                        : isCorrect
                        ? 'border-emerald-400/60 shadow-emerald-500/20'
                        : 'border-white/20 hover:border-white/50 hover:scale-98'
                    }`}
                  >
                    {/* Inner Gloss */}
                    {!isVistaComplete && (
                      <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-black/20 pointer-events-none" />
                    )}

                    {/* Slot Check Indicator when in correct position */}
                    {isCorrect && !isVistaComplete && (
                      <div className="absolute top-1.5 right-1.5 w-5 h-5 bg-emerald-950/80 border border-emerald-400 rounded-full flex items-center justify-center text-[10px] text-emerald-300 font-bold z-10 shadow-md">
                        ✓
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Victory Mind in Harmony Modal */}
            {isVistaComplete && (
              <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center space-y-3.5 z-30 animate-fade-in rounded-3xl">
                <span className="text-4xl animate-bounce">🖼️🌸✨</span>
                <h3 className="text-xl font-serif font-bold text-amber-300">
                  Mind in Harmony ✨
                </h3>
                <p className="text-xs text-slate-200 font-medium max-w-xs leading-relaxed">
                  You reassembled the <span className="text-emerald-300 font-bold">{activeVistaTheme.name}</span> vista in <span className="text-amber-400 font-bold">{vistaMoves}</span> gentle moves.
                </p>
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={shuffleVistaTiles}
                    className="px-5 py-2.5 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-full transition active:scale-95 border border-white/20 flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Re-Sort Vista
                  </button>
                  <button
                    onClick={() => setCurrentVistaIdx((prev) => (prev + 1) % vistaThemes.length)}
                    className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-bold rounded-full transition active:scale-95 shadow-lg flex items-center gap-1.5"
                  >
                    Next Vista ➔
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Guide Banner */}
          <div className="text-center text-xs text-slate-400 font-medium pb-2">
            Tap any two image tiles to swap them until the peaceful vista is complete.
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 🚀 GAME 4: CONSTELLATION CONNECT (FULLSCREEN MODAL) */}
      {/* ========================================================= */}
      {activeGame === 'constellation' && (
        <div className="fixed inset-0 bg-[#0F172A] z-50 flex flex-col justify-between p-4 overflow-hidden select-none animate-fade-in text-white">
          {/* Top Control Bar */}
          <div className="flex justify-between items-center z-20 pt-2 px-1 border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-semibold border border-indigo-400/30">
                {activeConstellation.badge}
              </span>
              <h2 className="font-serif font-bold text-base text-white">
                {activeConstellation.name}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={resetConstellation}
                className="p-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white transition active:scale-95"
                title="Reset Constellation"
              >
                <RefreshCw className="w-4.5 h-4.5" />
              </button>
              <button
                onClick={() => setIsMuted(!isMuted)}
                className="p-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white transition active:scale-95"
              >
                {isMuted ? <VolumeX className="w-4.5 h-4.5" /> : <Volume2 className="w-4.5 h-4.5" />}
              </button>
              <button
                onClick={() => setActiveGame(null)}
                className="p-2.5 rounded-2xl bg-white/10 hover:bg-rose-500 text-white transition active:scale-95"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Constellation Celestial Canvas Area */}
          <div className="relative flex-1 w-full max-w-sm mx-auto my-2 overflow-hidden bg-slate-900/60 rounded-3xl border border-white/10 shadow-2xl">
            {/* Background Stardust Particles */}
            <div className="absolute inset-0 opacity-40 pointer-events-none">
              <div className="w-2 h-2 rounded-full bg-white absolute top-12 left-10 animate-pulse" />
              <div className="w-1.5 h-1.5 rounded-full bg-sky-300 absolute top-28 right-12 animate-ping" />
              <div className="w-2 h-2 rounded-full bg-indigo-300 absolute bottom-20 left-16 animate-pulse" />
              <div className="w-1.5 h-1.5 rounded-full bg-amber-200 absolute bottom-36 right-20 animate-pulse" />
            </div>

            {/* Connecting Neon Laser Lines SVG Layer */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none z-10">
              {connectedNodes.map((nodeId, idx) => {
                if (idx === 0) return null;
                const prevNode = activeConstellation.nodes.find((n) => n.id === connectedNodes[idx - 1]);
                const currNode = activeConstellation.nodes.find((n) => n.id === nodeId);
                if (!prevNode || !currNode) return null;

                return (
                  <line
                    key={`${prevNode.id}-${currNode.id}`}
                    x1={`${prevNode.x}%`}
                    y1={`${prevNode.y}%`}
                    x2={`${currNode.x}%`}
                    y2={`${currNode.y}%`}
                    stroke="#38BDF8"
                    strokeWidth="3"
                    strokeDasharray="6 2"
                    className="animate-pulse filter drop-shadow-[0_0_8px_#38BDF8]"
                  />
                );
              })}
            </svg>

            {/* Star Nodes */}
            {activeConstellation.nodes.map((node) => {
              const isConnected = connectedNodes.includes(node.id);
              const isNextTarget = connectedNodes.length + 1 === node.id;

              return (
                <button
                  key={node.id}
                  onClick={() => handleNodeClick(node.id)}
                  style={{
                    left: `${node.x}%`,
                    top: `${node.y}%`
                  }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-11 h-11 rounded-full flex items-center justify-center transition-all duration-300 z-20 ${
                    isConnected
                      ? 'bg-sky-400 text-slate-950 font-bold shadow-[0_0_15px_#38BDF8] scale-110'
                      : isNextTarget
                      ? 'bg-indigo-600 text-white font-bold ring-4 ring-sky-300 animate-bounce shadow-lg scale-105'
                      : 'bg-slate-800/80 text-slate-300 border border-white/20 hover:bg-slate-700'
                  }`}
                >
                  <span className="text-xs">{node.label}</span>
                </button>
              );
            })}

            {/* Completion Banner */}
            {isConstellationComplete && (
              <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center space-y-3 z-30 animate-fade-in">
                <span className="text-4xl animate-bounce">✨🌌</span>
                <h3 className="text-xl font-serif font-bold text-amber-300">
                  Constellation Complete ✨
                </h3>
                <p className="text-xs text-indigo-200 font-medium max-w-xs">
                  You revealed the celestial <span className="text-sky-300 font-bold">{activeConstellation.name}</span> constellation.
                </p>
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={resetConstellation}
                    className="px-5 py-2.5 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-full transition active:scale-95 border border-white/20 flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Replay Shape
                  </button>
                  <button
                    onClick={nextConstellation}
                    className="px-5 py-2.5 bg-sky-400 hover:bg-sky-500 text-slate-950 text-xs font-bold rounded-full transition active:scale-95 shadow-lg flex items-center gap-1.5"
                  >
                    Next Star Shape ➔
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="text-center text-xs text-indigo-200/70 font-medium pb-2">
            Tap glowing star nodes in numerical order (1 ➔ 2 ➔ 3...) to reveal the constellation.
          </div>
        </div>
      )}
    </div>
  );
}