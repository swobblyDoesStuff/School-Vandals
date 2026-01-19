
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { HashRouter, Routes, Route, Link, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { 
  Map as MapIcon, 
  Home, 
  Search, 
  Brush, 
  Clock, 
  ChevronRight, 
  ChevronLeft, 
  ChevronUp,
  ChevronDown,
  School as SchoolIcon, 
  Library, 
  Award, 
  Sword, 
  TrendingUp, 
  Users, 
  Pencil, 
  Pen, 
  Highlighter, 
  PaintBucket, 
  Droplet, 
  Wind, 
  Layers, 
  Eraser, 
  Flame, 
  Crown, 
  Info, 
  Baby, 
  ArrowLeftCircle, 
  Activity, 
  Trash2, 
  X, 
  Medal, 
  Zap,
  MapPin,
  Gamepad2,
  AlertTriangle,
  Waves,
  Sparkles,
  Shield,
  Coins,
  Star,
  ArrowRightCircle,
  FlaskConical,
  Palette,
  Music,
  Utensils,
  Globe,
  Ghost,
  Cpu,
  BookOpen,
  Siren,
  Backpack,
  Candy,
  Timer
} from 'lucide-react';
import { loadGame, saveGame, getXpForLevel } from './store';
import { GameState, Tag, Tool, Desk, BlackboardMessage, School, Player, ActivityLog } from './types';
import { INSTRUMENTS, CLEANING_TOOLS, DESK_COOLDOWN_MS, TAG_SYMBOLS_LIST, TAG_SYMBOLS, ITEM_DEFINITIONS } from './constants';

// --- Helpers ---

const getSchoolCleanliness = (school: School, activeTags: Tag[]): number => {
  const totalDesks = school.classes.length * 5;
  const tagCount = activeTags.filter(t => t.schoolId === school.id).length;
  return Math.round(((totalDesks - tagCount) / totalDesks) * 100);
};

const formatMaturation = (ms: number) => {
  const m = Math.floor(ms / 60000);
  if (m < 60) return `${m}m`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
};

const formatFatigueTime = (fatigue: number) => {
  if (fatigue <= 0) return "NONE";
  const seconds = Math.ceil(fatigue / 0.7); // 0.7 is the tick rate in the interval
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
};

const calculateSpecificFatigue = (cleanerLevel: number, tag: Tag | undefined) => {
    // Logic: 1 min base if equal, doubles for each level lower. 0 if higher.
    const baseSeconds = 60;

    let tagLevel = 1; // Default dirt level
    if (tag) {
        const tagTool = INSTRUMENTS.find(i => i.id === tag.toolId);
        tagLevel = tagTool?.levelRequired || 1;
    }

    if (cleanerLevel > tagLevel) return 0;
    
    const diff = tagLevel - cleanerLevel; // Always >= 0 here
    const seconds = baseSeconds * Math.pow(2, diff);

    // Convert seconds to 'fatigue units' used by the game loop (which decays 0.7 per tick/second)
    return Math.ceil(seconds * 0.7); 
};

const getSchoolIcon = (level: number, size: number = 24) => {
  if (level <= 3) return <Baby size={size} />;
  if (level <= 6) return <SchoolIcon size={size} />;
  if (level <= 10) return <Library size={size} />;
  return <Award size={size} />;
};

const getClassTheme = (name: string) => {
  const n = name.toLowerCase();
  // Bright/Pastel backgrounds to show off desks
  if (n.includes('art')) return { icon: <Palette size={48} className="text-pink-600" />, bg: 'bg-pink-50', accent: 'text-pink-600', border: 'border-pink-200' };
  if (n.includes('science') || n.includes('chem')) return { icon: <FlaskConical size={48} className="text-emerald-600" />, bg: 'bg-emerald-50', accent: 'text-emerald-600', border: 'border-emerald-200' };
  if (n.includes('math')) return { icon: <Activity size={48} className="text-blue-600" />, bg: 'bg-blue-50', accent: 'text-blue-600', border: 'border-blue-200' };
  if (n.includes('music')) return { icon: <Music size={48} className="text-amber-600" />, bg: 'bg-amber-50', accent: 'text-amber-600', border: 'border-amber-200' };
  if (n.includes('food') || n.includes('dining')) return { icon: <Utensils size={48} className="text-orange-600" />, bg: 'bg-orange-50', accent: 'text-orange-600', border: 'border-orange-200' };
  if (n.includes('geography')) return { icon: <Globe size={48} className="text-cyan-600" />, bg: 'bg-cyan-50', accent: 'text-cyan-600', border: 'border-cyan-200' };
  if (n.includes('grave')) return { icon: <Ghost size={48} className="text-purple-600" />, bg: 'bg-purple-100', accent: 'text-purple-600', border: 'border-purple-200' };
  if (n.includes('tech')) return { icon: <Cpu size={48} className="text-indigo-600" />, bg: 'bg-indigo-50', accent: 'text-indigo-600', border: 'border-indigo-200' };
  return { icon: <BookOpen size={48} className="text-slate-600" />, bg: 'bg-slate-100', accent: 'text-slate-600', border: 'border-slate-200' };
};

// --- Components ---

const TagProgressPie: React.FC<{ progress: number }> = ({ progress }) => {
  const percentage = Math.floor(progress * 100);
  return (
    <div className="relative w-14 h-14 rounded-full shadow-lg bg-white border-2 border-white flex items-center justify-center">
        <div 
            className="w-full h-full rounded-full transition-all duration-1000 ease-linear"
            style={{ 
                background: `conic-gradient(#3b82f6 ${percentage}%, #e2e8f0 ${percentage}% 100%)` 
            }}
        />
        <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center">
                <span className="text-[10px] font-black text-blue-600 font-mono">{percentage}%</span>
            </div>
        </div>
    </div>
  );
};

const GlobalLessonTimer: React.FC<{ player: Player }> = ({ player }) => {
  const [timeLeft, setTimeLeft] = useState<string>("");
  const isAbsent = (Date.now() - player.lastActive) > 15 * 60 * 1000;

  useEffect(() => {
    const update = () => {
      const now = Date.now();
      const nextHour = (Math.floor(now / 3600000) + 1) * 3600000;
      const diff = nextHour - now;
      const m = Math.floor(diff / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeLeft(`${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`);
    };
    update();
    const t = setInterval(update, 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="absolute top-4 left-1/2 -translate-x-1/2 flex items-center gap-4 bg-white/90 backdrop-blur-md pl-5 pr-7 py-2 rounded-full border-2 border-blue-900 shadow-xl z-[100] group">
      <div className="w-8 h-8 bg-blue-900 rounded-full flex items-center justify-center shadow-inner">
        <Clock size={16} className="text-yellow-400" />
      </div>
      <div className="flex flex-col">
        <span className="text-[9px] font-bold text-blue-900 uppercase tracking-widest leading-none mb-1">Class Timer</span>
        <span className="text-lg font-mono font-black text-blue-900 leading-none">{timeLeft}</span>
      </div>
      <div className="w-px h-8 bg-blue-200 mx-2" />
      <div className="flex items-center gap-3">
        <div className={`w-3 h-3 rounded-full ${isAbsent ? 'bg-red-500 animate-pulse' : 'bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.6)]'}`} />
        <span className={`text-xs font-black uppercase tracking-wider ${isAbsent ? 'text-red-500' : 'text-emerald-600'}`}>{isAbsent ? 'Absent' : 'Present'}</span>
      </div>
    </div>
  );
};

const Blackboard: React.FC<{ logs: BlackboardMessage[] }> = ({ logs }) => {
  const [isMinimized, setIsMinimized] = useState(true);

  return (
    <div 
      className={`bg-[#2c2c2c] border-[6px] border-[#5d4037] rounded-t-xl shadow-2xl relative flex flex-col transition-all duration-300 ease-in-out ${isMinimized ? 'h-14 translate-y-0' : 'h-80 translate-y-0'}`}
    >
      {/* Texture */}
      <div className="absolute inset-0 bg-[#333] opacity-100 pointer-events-none" 
           style={{ backgroundImage: 'radial-gradient(circle, #444 1px, transparent 1px)', backgroundSize: '16px 16px' }}></div>
      
      <div 
        onClick={() => setIsMinimized(!isMinimized)}
        className="bg-[#5d4037] py-2 px-4 border-b-4 border-[#3e2723] flex justify-between items-center shrink-0 z-10 shadow-md cursor-pointer hover:bg-[#6d4c41] transition-colors h-14"
      >
          <span className="text-[#d7ccc8] font-marker text-sm uppercase tracking-[0.2em] font-bold flex items-center gap-3">
            Class Log
            {isMinimized && logs.length > 0 && (
                 <span className="text-[11px] text-white/70 font-sans normal-case tracking-normal border border-white/10 px-3 py-1 rounded-full bg-black/30 flex items-center gap-2 truncate max-w-[300px]">
                    <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                    {logs[0].content}
                 </span>
            )}
          </span>
          <div className="flex gap-2 text-[#d7ccc8]">
             {isMinimized ? <ChevronUp size={20}/> : <ChevronDown size={20}/>}
          </div>
      </div>
      
      <div className={`flex-1 overflow-y-auto custom-scrollbar p-6 space-y-3 relative z-10 bg-black/20 transition-opacity duration-200 ${isMinimized ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
        {logs.length === 0 ? (
          <div className="text-white/30 font-marker text-center text-xl py-8 h-full flex items-center justify-center rotate-[-2deg]">
            <span className="opacity-50">No activity recorded today.</span>
          </div>
        ) : (
          logs.map((log) => (
            <div key={log.id} className="text-white font-marker text-base leading-snug border-l-4 border-white/20 pl-4 py-2 animate-in slide-in-from-left-2 duration-300 hover:bg-white/5 rounded-r-lg transition-colors">
              <div className="flex justify-between items-baseline mb-1">
                 <span className="text-yellow-400 uppercase tracking-wide opacity-90 text-sm shadow-black drop-shadow-md">{log.senderName}</span>
                 <span className="text-slate-500 text-[10px] font-sans opacity-60 font-bold">{new Date(log.timestamp).toLocaleTimeString()}</span>
              </div>
              <div className="text-slate-200 drop-shadow-sm text-sm">{log.content}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

const LevelUpModal: React.FC<{ level: number, onClose: () => void }> = ({ level, onClose }) => (
  <div className="fixed inset-0 z-[3000] bg-yellow-400/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 animate-in fade-in zoom-in duration-300">
    <div className="bg-white p-12 rounded-[3rem] shadow-[0_0_60px_rgba(0,0,0,0.5)] border-8 border-blue-900 text-center max-w-lg w-full relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-yellow-400 via-blue-500 to-yellow-400 animate-pulse"></div>
        <div className="w-32 h-32 bg-blue-50 rounded-full flex items-center justify-center mb-8 mx-auto shadow-xl border-4 border-blue-100">
             <Medal size={64} className="text-yellow-500" />
        </div>
        <h2 className="text-6xl font-marker text-blue-900 uppercase tracking-tighter mb-2 drop-shadow-sm">Rank Up!</h2>
        <div className="text-yellow-600 font-black uppercase tracking-[0.3em] text-sm mb-10">Elite Operative Status</div>
        
        <div className="grid grid-cols-2 gap-4 mb-10">
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
                <div className="text-[10px] uppercase text-slate-500 font-bold mb-1">New Level</div>
                <div className="text-4xl font-black text-blue-900">{level}</div>
            </div>
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
                <div className="text-[10px] uppercase text-slate-500 font-bold mb-1">Bonus Rep</div>
                <div className="text-4xl font-black text-blue-500">MAX</div>
            </div>
        </div>
        
        <button onClick={onClose} className="w-full py-5 bg-blue-600 text-white font-black uppercase text-xl rounded-2xl hover:bg-blue-500 transition-colors shadow-[0_6px_0_#1e3a8a] hover:shadow-[0_4px_0_#1e3a8a] active:shadow-none active:translate-y-[6px]">
            Continue
        </button>
    </div>
  </div>
);

// --- Icons ---

const getInstrumentIcon = (id: string, size: number = 24) => {
  const props = { size, className: "drop-shadow-md filter contrast-125" };
  switch (id) {
    case 'i1': return <Pencil {...props} className="text-orange-400" />; 
    case 'i2': return <Pencil {...props} className="text-slate-400" />; 
    case 'i3': return <Pen {...props} className="text-blue-500" />; 
    case 'i4': return <Pen {...props} className="text-indigo-500" />; 
    case 'i5': return <Highlighter {...props} className="text-yellow-400" />; 
    case 'i6': return <Layers {...props} className="text-slate-200" />; 
    case 'i7': return <Droplet {...props} className="text-pink-500" />; 
    case 'i8': return <Wind {...props} className="text-slate-300" />; 
    case 'i9': return <PaintBucket {...props} className="text-rose-500" />; 
    case 'i10': return <PaintBucket {...props} className="text-blue-600" />; 
    case 'i11': return <PaintBucket {...props} className="text-white" />; 
    default: return <Sword {...props} className="text-red-500" />;
  }
};

const getCleanerIcon = (id: string, size: number = 24) => {
  const props = { size, className: "drop-shadow-md filter contrast-125" };
  switch (id) {
    case 'c1': return <Droplet {...props} className="text-sky-300" />;
    case 'c2': return <Eraser {...props} className="text-pink-300" />;
    case 'c3': return <Waves {...props} className="text-blue-300" />;
    case 'c5': return <Brush {...props} className="text-orange-600" />;
    case 'c15': return <Flame {...props} className="text-lime-500" />;
    default: return <Brush {...props} className="text-emerald-400" />;
  }
};

const ProceduralDeskGraphic: React.FC<{ tag?: Tag, isDirtySplodge?: boolean, hasTreasure?: boolean, onTagClick?: () => void }> = ({ tag, isDirtySplodge, hasTreasure, onTagClick }) => {
  const matured = tag && (tag.isMatured || (Date.now() - tag.startTime >= tag.durationMs));
  // If matured, show as dirty splodge.
  const showSplodge = isDirtySplodge || matured;

  return (
    <div className="relative w-full h-full flex items-center justify-center transform transition-transform duration-500 group-hover:scale-105 group-hover:-translate-y-4">
      <svg viewBox="0 0 200 240" className="w-full h-full drop-shadow-2xl">
        {/* Shadow */}
        <ellipse cx="100" cy="230" rx="70" ry="10" fill="rgba(0,0,0,0.1)" filter="blur(6px)"/>
        {/* Legs */}
        <path d="M60 140 L50 220 M140 140 L150 220" stroke="#334155" strokeWidth="8" strokeLinecap="round" />
        {/* Seat */}
        <path d="M40 140 Q100 145 160 140 L155 120 Q100 125 45 120 Z" fill="#64748b" stroke="#334155" strokeWidth="2"/>
        {/* Desk Top */}
        <path d="M10 80 L190 80 L180 120 L20 120 Z" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="3" />
        {/* Desk Front */}
        <rect x="25" y="120" width="150" height="15" fill="#64748b" rx="2" />
      </svg>
      
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none" style={{ perspective: '500px' }}>
        <div className="absolute" style={{ left: '20%', top: '5%', width: '60%', height: '40%', transform: 'rotateX(20deg)' }}>
            {tag && !matured && (
                <div className="w-full h-full flex items-center justify-center animate-float">
                   <span className="text-[64px] drop-shadow-[0_5px_5px_rgba(0,0,0,0.4)] font-marker select-none filter contrast-150" style={{ color: ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6'][tag.symbol % 5] }}>
                    {TAG_SYMBOLS[tag.symbol]}
                   </span>
                </div>
            )}
            {showSplodge && (
                <div className="w-full h-full bg-amber-900/60 blur-md rounded-full transform scale-x-150 scale-y-75 opacity-70"></div>
            )}
            {hasTreasure && !tag && !showSplodge && (
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                    <Sparkles size={48} className="text-yellow-400 animate-pulse drop-shadow-[0_0_20px_rgba(250,204,21,0.8)]" />
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

const SchoolDesk: React.FC<{ 
  desk: Desk, tag?: Tag, player: Player, isOnCooldown: boolean, isMember: boolean,
  onTagClick: () => void, onCleanClick: () => void, onSearchClick: () => void, onClaimClick: () => void,
  isSearching: boolean, searchResult: 'laugh' | 'thumbsup' | null
}> = ({ desk, tag, player, isOnCooldown, isMember, onTagClick, onCleanClick, onSearchClick, onClaimClick, isSearching, searchResult }) => {
  const isMatured = tag && (tag.isMatured || (Date.now() - tag.startTime >= tag.durationMs));
  const hasFatigue = player.fatigue > 0;
  const isDirty = !!desk.isDirtySplodge || !!isMatured;
  const canClean = isMember && (!!tag || isDirty);
  const canTagOver = tag && !isMember && tag.creatorId !== player.id && tag.schoolId !== player.schoolId && !isMatured;
  const canTagNew = !tag && !isDirty && !isMember;
  const canSearch = !tag && !isDirty;

  // Pie chart progress
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    if (tag && !isMatured) {
      const update = () => {
        const p = Math.min(1, (Date.now() - tag.startTime) / tag.durationMs);
        setProgress(p);
      };
      update();
      const t = setInterval(update, 1000);
      return () => clearInterval(t);
    }
  }, [tag, isMatured]);

  return (
    <div className="flex-1 min-w-[120px] max-w-[200px] h-[360px] relative flex flex-col items-center justify-end group">
      {/* Popups - positioned above the action area instead of way top */}
      {searchResult && (
        <div className="absolute bottom-36 z-[100] animate-search-popup flex flex-col items-center pointer-events-none">
             <div className="text-8xl drop-shadow-[0_10px_20px_rgba(0,0,0,0.5)] transform rotate-12">{searchResult === 'thumbsup' ? '👍' : '😂'}</div>
        </div>
      )}
      
      {/* Active Tag Timer */}
      {tag && !isMatured && (
        <div className="absolute top-0 z-50 animate-float">
          <TagProgressPie progress={progress} />
        </div>
      )}

      {/* Desk Graphic */}
      <div className="absolute bottom-20 w-full h-[280px] pointer-events-none z-10">
        <ProceduralDeskGraphic tag={tag} isDirtySplodge={desk.isDirtySplodge} hasTreasure={desk.hasTreasure} onTagClick={canTagNew ? onTagClick : undefined} />
      </div>

      {/* Action Area */}
      <div className="w-full z-40 bg-white/95 backdrop-blur-md p-2 rounded-2xl border-2 border-slate-200 shadow-xl flex flex-col gap-2 transition-all group-hover:border-blue-400 group-hover:bg-white hover:scale-105 transform-gpu mb-4">
         {/* Search Button */}
         <button 
           disabled={isSearching || !canSearch} 
           onClick={onSearchClick} 
           className={`w-full py-2 rounded-xl flex items-center justify-center transition-all duration-200 font-bold text-xs uppercase
             ${canSearch 
               ? 'bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-300 hover:border-slate-400 active:scale-95' 
               : 'bg-slate-50 text-slate-300 cursor-not-allowed border border-slate-100'
             } ${isSearching ? 'animate-pulse bg-blue-100 border-blue-300 text-blue-500' : ''}`}
         >
           {isSearching ? 'Searching...' : <Search size={18} />}
         </button>

         {/* Main Action Button */}
         {canClean ? (
            <button 
              disabled={hasFatigue}
              onClick={onCleanClick} 
              className={`w-full py-3 rounded-xl font-black text-[12px] uppercase tracking-wider shadow-[0_4px_0_rgba(0,0,0,0.1)] active:shadow-none active:translate-y-[4px] transition-all border-b-4 border-emerald-700 ${hasFatigue ? 'bg-slate-300 text-slate-500 cursor-not-allowed border-slate-400' : 'bg-emerald-500 hover:bg-emerald-400 text-white'}`}
            >
              {hasFatigue ? 'Fatigued' : 'Sanitize'}
            </button>
         ) : canTagOver ? (
            <button onClick={onTagClick} className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-black text-[12px] uppercase tracking-wider rounded-xl shadow-[0_4px_0_#1e3a8a] active:shadow-none active:translate-y-[4px] transition-all border-b-4 border-blue-800">
               Tag Over
            </button>
         ) : desk.hasTreasure ? (
          <button onClick={onClaimClick} className="w-full py-3 bg-yellow-400 hover:bg-yellow-300 text-black font-black text-[12px] uppercase tracking-wider rounded-xl shadow-[0_4px_0_#ca8a04] active:shadow-none active:translate-y-[4px] transition-all border-b-4 border-yellow-600 animate-pulse">
               Loot Desk
          </button>
        ) : canTagNew ? (
          <button onClick={onTagClick} className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-black text-[12px] uppercase tracking-wider rounded-xl shadow-[0_4px_0_#1e3a8a] active:shadow-none active:translate-y-[4px] transition-all border-b-4 border-blue-800">
               TAG
          </button>
        ) : (
          <div className="py-3 bg-slate-100 rounded-xl text-slate-500 text-[10px] font-black uppercase tracking-wider text-center w-full border border-slate-200 flex items-center justify-center gap-1">
             <Shield size={12} /> {tag ? (tag.creatorId === player.id ? 'My Turf' : 'Occupied') : 'Protected'}
          </div>
        )}
      </div>
    </div>
  );
};

// --- Modals ---

const BackpackModal: React.FC<{ player: Player, onClose: () => void, onUseItem: (itemId: string) => void }> = ({ player, onClose, onUseItem }) => {
    return (
      <div className="fixed inset-0 z-[2500] bg-slate-900/90 backdrop-blur-md flex items-center justify-center p-6 animate-in fade-in zoom-in duration-200">
        <div className="bg-white border-2 border-slate-300 rounded-[32px] w-full max-w-2xl p-8 flex flex-col shadow-2xl relative text-slate-800">
          <button onClick={onClose} className="absolute top-6 right-6 p-2 bg-slate-100 hover:bg-slate-200 rounded-full text-slate-600 transition-colors"><X size={24}/></button>
          
          <div className="mb-6 border-b border-slate-200 pb-4">
              <h3 className="text-3xl font-marker text-blue-900 uppercase tracking-tight flex items-center gap-3">
                  <Backpack size={32} className="text-yellow-500"/> Backpack
              </h3>
              <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mt-1">
                  Capacity: {player.inventory.length} / {player.backpackSize}
              </p>
          </div>
  
          <div className="grid grid-cols-5 gap-4">
              {Array.from({ length: player.backpackSize }).map((_, i) => {
                  const itemId = player.inventory[i];
                  const itemDef = itemId ? ITEM_DEFINITIONS[itemId] : null;
                  
                  return (
                      <div key={i} className={`aspect-square rounded-2xl border-2 flex items-center justify-center relative group
                          ${itemDef ? `${itemDef.color} cursor-pointer hover:scale-105 shadow-sm` : 'bg-slate-50 border-slate-200 border-dashed'}
                      `}>
                          {itemDef ? (
                              <>
                                  <button onClick={() => onUseItem(itemId)} className="w-full h-full flex items-center justify-center text-4xl transform group-hover:rotate-12 transition-transform">
                                      {itemDef.icon}
                                  </button>
                                  {/* Tooltip */}
                                  <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 w-40 bg-slate-800 text-white text-xs p-2 rounded-lg pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity z-50 text-center">
                                      <div className="font-bold text-yellow-400 mb-1">{itemDef.name}</div>
                                      <div className="text-slate-300 leading-tight">{itemDef.description}</div>
                                      <div className="mt-1 text-[9px] uppercase font-mono text-slate-500">Click to use</div>
                                  </div>
                              </>
                          ) : (
                              <div className="text-slate-200 text-xs font-bold uppercase">Empty</div>
                          )}
                      </div>
                  );
              })}
          </div>
        </div>
      </div>
    );
};

const TaggingModal: React.FC<{ player: Player, existingTag?: Tag, onClose: () => void, onTag: (i: Tool, s: number, c: number) => void }> = ({ player, existingTag, onClose, onTag }) => {
  const [step, setStep] = useState<'tool' | 'insignia'>('tool');
  const [selectedInst, setSelectedInst] = useState<Tool | null>(null);
  const [selectedSym, setSelectedSym] = useState<number | null>(null);
  
  const removalFee = existingTag ? 15 : 0; 
  const totalCost = (selectedInst?.cost || 0) + (selectedSym !== null ? TAG_SYMBOLS_LIST[selectedSym].cost : 0) + removalFee;
  const potentialReward = Math.floor(totalCost * 1.5);

  return (
    <div className="fixed inset-0 z-[1100] bg-slate-900/90 backdrop-blur-md flex items-center justify-center p-6 animate-in fade-in zoom-in duration-200">
      <div className="bg-white border-2 border-slate-300 rounded-[32px] w-full max-w-3xl p-8 flex flex-col shadow-2xl h-[600px] overflow-hidden text-slate-800">
        <div className="flex justify-between items-center mb-6 shrink-0 border-b border-slate-200 pb-6">
          <div>
            <h3 className="text-3xl font-marker text-blue-900 uppercase tracking-tight">
                {step === 'tool' ? 'Choose Your Weapon' : 'Select Your Mark'}
            </h3>
            <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mt-1">Step {step === 'tool' ? '1' : '2'} of 2</p>
          </div>
          <button onClick={onClose} className="p-3 bg-slate-100 hover:bg-slate-200 rounded-full text-slate-600 transition-colors"><X size={24}/></button>
        </div>
        
        <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
          {step === 'tool' ? (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-4">
              {INSTRUMENTS.map(i => (
                <button key={i.id} disabled={player.level < i.levelRequired} onClick={() => setSelectedInst(i)} 
                  className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center justify-between group h-44 relative overflow-hidden
                    ${selectedInst?.id === i.id ? 'bg-blue-50 border-blue-500 shadow-xl' : 'bg-white border-slate-200 hover:border-blue-300'}
                    ${player.level < i.levelRequired ? 'opacity-40 grayscale cursor-not-allowed' : ''}
                  `}
                >
                  <div className="absolute top-2 right-2 text-[9px] font-mono text-slate-500 font-bold">{i.power}PWR</div>
                  <div className="flex-1 flex items-center justify-center transition-transform group-hover:scale-110 duration-300">
                    {getInstrumentIcon(i.id, 48)}
                  </div>
                  <div className="w-full">
                     <div className={`text-[10px] font-black uppercase text-center truncate mb-1 ${selectedInst?.id === i.id ? 'text-blue-600' : 'text-slate-600'}`}>{i.name}</div>
                     <div className="flex justify-between items-center bg-slate-100 rounded-lg p-2">
                        <span className="text-[10px] font-bold text-yellow-600">{i.cost}c</span>
                        <span className="text-[10px] text-slate-500 flex items-center gap-1"><Clock size={10}/> {formatMaturation(i.maturationMs || 0)}</span>
                     </div>
                  </div>
                  {player.level < i.levelRequired && <div className="absolute inset-0 flex items-center justify-center bg-white/80 backdrop-blur-[1px] font-black text-red-500 text-xs uppercase rotate-[-15deg] border-y-2 border-red-200 py-1 shadow-lg">Lvl {i.levelRequired} Req</div>}
                </button>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-5 gap-4">
              {TAG_SYMBOLS_LIST.map((s, idx) => (
                <button key={idx} disabled={player.level < s.levelRequired} onClick={() => setSelectedSym(idx)} 
                  className={`aspect-square rounded-2xl border-2 flex flex-col items-center justify-center transition-all relative overflow-hidden
                    ${selectedSym === idx ? 'bg-yellow-50 border-yellow-500 scale-95 shadow-xl' : 'bg-white border-slate-200 hover:border-blue-300'}
                    ${player.level < s.levelRequired ? 'opacity-30' : ''}
                  `}
                >
                  <span className="text-5xl drop-shadow-md transform group-hover:scale-110 transition-transform">{s.name}</span>
                  <div className="absolute bottom-2 text-[10px] font-mono text-slate-500 font-bold">{s.cost}c</div>
                  {player.level < s.levelRequired && <div className="absolute inset-0 bg-white/50 flex items-center justify-center"><AlertTriangle size={24} className="text-slate-400"/></div>}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mt-6 pt-6 border-t border-slate-200 flex items-center justify-between shrink-0">
           <div className="flex gap-8">
              <div>
                  <span className="text-[9px] font-bold uppercase text-slate-500 block tracking-widest mb-1">Total Cost</span>
                  <div className="text-2xl font-black text-blue-900 font-mono flex items-baseline gap-2">
                      {totalCost}c 
                      {removalFee > 0 && <span className="text-xs text-red-500 font-bold">(+{removalFee}c clean fee)</span>}
                  </div>
              </div>
              <div><span className="text-[9px] font-bold uppercase text-slate-500 block tracking-widest mb-1">Potential Rep</span><div className="text-2xl font-black text-emerald-600 font-mono">+{potentialReward}</div></div>
           </div>
           <div className="flex gap-3">
              {step === 'insignia' && <button onClick={() => setStep('tool')} className="px-6 py-4 bg-slate-100 text-slate-600 font-bold uppercase text-xs rounded-xl hover:bg-slate-200 transition-colors">Back</button>}
              {step === 'tool' ? (
                <button disabled={!selectedInst} onClick={() => setStep('insignia')} className="px-10 py-4 bg-blue-900 text-white font-black uppercase text-sm rounded-xl hover:bg-blue-800 disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-[0_4px_0_#1e3a8a] active:translate-y-[2px] active:shadow-none">Next Step</button>
              ) : (
                <button disabled={selectedSym === null || player.coins < totalCost} onClick={() => onTag(selectedInst!, selectedSym!, totalCost)} className="px-10 py-4 bg-blue-600 text-white font-black uppercase text-sm rounded-xl hover:bg-blue-500 disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-[0_4px_0_#1e40af] active:translate-y-[2px] active:shadow-none">
                    {player.coins < totalCost ? 'Too Expensive' : 'Confirm Tag'}
                </button>
              )}
           </div>
        </div>
      </div>
    </div>
  );
};

const CleaningModal: React.FC<{ player: Player, targetTag?: Tag, onClose: () => void, onClean: (tool: Tool) => void }> = ({ player, targetTag, onClose, onClean }) => {
  const isImmune = player.fatigueImmunityExpires && player.fatigueImmunityExpires > Date.now();
  
  return (
    <div className="fixed inset-0 z-[1100] bg-slate-900/90 backdrop-blur-md flex items-center justify-center p-6 animate-in fade-in zoom-in duration-200">
      <div className="bg-white border-2 border-slate-300 rounded-[32px] w-full max-w-3xl p-8 flex flex-col shadow-2xl h-[600px] text-slate-800">
        <div className="flex justify-between items-center mb-6 shrink-0 border-b border-slate-200 pb-6">
          <div>
            <h3 className="text-3xl font-marker text-emerald-600 uppercase tracking-tight">Janitorial Supplies</h3>
            <p className="text-slate-500 text-xs font-bold uppercase tracking-widest">Select tool to clean</p>
          </div>
          {isImmune && (
               <div className="bg-purple-100 px-4 py-2 rounded-xl border border-purple-200 flex items-center gap-2 animate-pulse">
                   <Zap size={16} className="text-purple-600"/>
                   <span className="text-xs font-bold text-purple-700 uppercase">Sugar Rush Active! (0 Fatigue)</span>
               </div>
          )}
          <button onClick={onClose} className="p-3 bg-slate-100 hover:bg-slate-200 rounded-full text-slate-600 transition-colors"><X size={24}/></button>
        </div>
        <div className="grid grid-cols-3 gap-4 overflow-y-auto pr-2 custom-scrollbar">
          {CLEANING_TOOLS.map(tool => {
            const fatigue = isImmune ? 0 : calculateSpecificFatigue(tool.levelRequired, targetTag);
            return (
                <button key={tool.id} disabled={player.coins < tool.cost || player.level < tool.levelRequired} onClick={() => onClean(tool)} 
                  className={`p-5 rounded-2xl border-2 transition-all flex flex-col items-center justify-between group relative overflow-hidden h-52
                    ${player.coins < tool.cost ? 'opacity-50 grayscale' : 'hover:border-emerald-500 hover:bg-emerald-50'}
                    border-slate-200 bg-white
                  `}
                >
                  <div className="absolute top-3 left-3 w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-600 border border-slate-300">{tool.power}P</div>
                  <div className="flex-1 flex items-center justify-center transform group-hover:scale-110 transition-transform duration-300">
                      {getCleanerIcon(tool.id, 64)}
                  </div>
                  <div className="w-full text-center z-10">
                      <div className="text-xs font-black uppercase text-slate-600 mb-2">{tool.name}</div>
                      <div className="flex flex-col gap-1 items-center">
                         <span className="px-2 py-1 rounded bg-black/5 text-[10px] font-bold text-emerald-600 border border-slate-200 w-20">{tool.cost}c</span>
                         <span className={`px-2 py-1 rounded text-[10px] font-bold border w-20 ${fatigue === 0 ? 'bg-blue-100 text-blue-600 border-blue-200' : 'bg-orange-100 text-orange-600 border-orange-200'}`}>
                             {fatigue === 0 ? 'No Fatigue' : formatFatigueTime(fatigue)}
                         </span>
                      </div>
                  </div>
                  {player.level < tool.levelRequired && <div className="absolute inset-0 bg-white/80 flex items-center justify-center text-red-500 font-black uppercase text-sm">Level {tool.levelRequired}</div>}
                </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const RegisterModal: React.FC<{ school: School, player: Player, onClose: () => void }> = ({ school, player, onClose }) => {
  return (
    <div className="fixed inset-0 z-[1100] bg-slate-900/90 backdrop-blur-md flex items-center justify-center p-6 animate-in fade-in zoom-in duration-200">
      <div className="bg-white border-2 border-slate-300 rounded-[32px] w-full max-w-2xl p-8 flex flex-col shadow-2xl h-[600px] text-slate-800">
        <div className="flex justify-between items-center mb-6 shrink-0 border-b border-slate-200 pb-6">
          <div>
            <h3 className="text-3xl font-marker text-blue-900 uppercase tracking-tight">Class Register</h3>
            <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mt-1">{school.name}</p>
          </div>
          <button onClick={onClose} className="p-3 bg-slate-100 hover:bg-slate-200 rounded-full text-slate-600 transition-colors"><X size={24}/></button>
        </div>
        
        <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3">
             {school.members?.map(member => (
                 <div key={member.id} className={`p-4 rounded-xl border flex items-center justify-between ${member.id === player.id ? 'bg-yellow-50 border-yellow-300' : 'bg-slate-50 border-slate-200'}`}>
                    <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${member.id === player.id ? 'bg-yellow-400 text-blue-900' : 'bg-slate-200 text-slate-500'}`}>
                            {member.name.charAt(0)}
                        </div>
                        <div>
                            <div className={`text-sm font-bold ${member.id === player.id ? 'text-yellow-700' : 'text-slate-700'}`}>{member.name} {member.id === player.id && '(You)'}</div>
                            <div className="text-[10px] text-slate-500 font-mono uppercase">Level {member.level}</div>
                        </div>
                    </div>
                    <div className="text-right">
                         <div className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Reputation</div>
                         <div className="text-sm font-mono font-bold text-blue-600">{member.reputation}</div>
                    </div>
                 </div>
             ))}
             {(!school.members || school.members.length === 0) && (
                 <div className="text-center py-10 text-slate-500">No students found.</div>
             )}
        </div>
      </div>
    </div>
  );
};

// --- App Root ---

const App: React.FC = () => {
  const [state, setState] = useState<GameState>(loadGame());
  const [notification, setNotification] = useState<string | null>(null);
  const [levelUpData, setLevelUpData] = useState<number | null>(null);
  const [isUnderAttack, setIsUnderAttack] = useState(false);
  const [showBackpack, setShowBackpack] = useState(false);
  const prevMySchoolTags = useRef(0);
  
  useEffect(() => { saveGame(state); }, [state]);
  
  useEffect(() => { 
    const t = setInterval(() => { 
      const currentTime = Date.now();
      const currentHour = Math.floor(currentTime / 3600000);
      
      setState(prev => {
        let needsUpdate = false;
        let finalPlayer = { ...prev.player };
        let finalActiveTags = [...prev.activeTags];
        let finalGlobalLogs = [...prev.globalLogs];
        let finalSchools = [...prev.schools];

        // 0. Check Attack Status
        const mySchool = finalSchools.find(s => s.id === prev.player.schoolId);
        if (mySchool) {
            // Count active tags created by others on my school
            const currentTags = finalActiveTags.filter(t => t.schoolId === mySchool.id && t.creatorId !== prev.player.id).length;
            if (currentTags > prevMySchoolTags.current) {
                setIsUnderAttack(true);
                setTimeout(() => setIsUnderAttack(false), 5000); // Alert lasts 5s
            }
            prevMySchoolTags.current = currentTags;
        }

        // 1. Fatigue Recovery
        const oldFatigue = finalPlayer.fatigue;
        finalPlayer.fatigue = Math.max(0, finalPlayer.fatigue - 0.7);
        if (oldFatigue !== finalPlayer.fatigue) needsUpdate = true;

        // 1.5 Immunity Expiry Check (for re-render)
        if (finalPlayer.fatigueImmunityExpires && finalPlayer.fatigueImmunityExpires > currentTime) {
            needsUpdate = true; // force render for timer UI
        } else if (finalPlayer.fatigueImmunityExpires && finalPlayer.fatigueImmunityExpires < currentTime && finalPlayer.fatigueImmunityExpires > 0) {
            // Immunity just ended
            finalPlayer.fatigueImmunityExpires = 0;
            needsUpdate = true;
        }

        // 2. AI Activity
        if (currentTime % 15000 < 1000 && Math.random() > 0.4) {
           const randSchool = finalSchools[Math.floor(Math.random() * finalSchools.length)];
           const randClass = randSchool.classes[Math.floor(Math.random() * randSchool.classes.length)];
           const randDeskId = Math.floor(Math.random() * 5);
           const exists = finalActiveTags.find(t => t.schoolId === randSchool.id && t.classId === randClass.id && t.deskId === randDeskId);
           if (!exists) {
              const aiWeapon = INSTRUMENTS[Math.floor(Math.random() * 3)];
              const aiTag: Tag = {
                 id: `ai-tag-${currentTime}`,
                 toolId: aiWeapon.id,
                 creatorId: 'ai-vandal',
                 creatorName: 'Rival_AI',
                 startTime: currentTime,
                 durationMs: aiWeapon.maturationMs || 300000,
                 schoolId: randSchool.id,
                 classId: randClass.id,
                 deskId: randDeskId,
                 hardness: aiWeapon.power,
                 symbol: Math.floor(Math.random() * 20),
                 totalCost: aiWeapon.cost
              };
              finalActiveTags.push(aiTag);
              
              finalSchools = finalSchools.map(s => s.id === randSchool.id ? {
                 ...s,
                 classes: s.classes.map(c => c.id === randClass.id ? {
                    ...c,
                    blackboardLogs: [{ id: `ai-bl-${currentTime}`, senderName: 'Rival_AI', content: `Marked Desk ${randDeskId+1} with ${aiWeapon.name}.`, timestamp: currentTime }, ...c.blackboardLogs].slice(0, 50)
                 } : c)
              } : s);

              finalGlobalLogs.unshift({
                id: `ai-log-${currentTime}`,
                type: 'TAG',
                playerName: 'Rival_AI',
                schoolName: randSchool.name,
                content: `Rival tagged ${randClass.name} Desk ${randDeskId+1}.`,
                timestamp: currentTime
              });
              needsUpdate = true;
           }
        }

        // 3. Lesson Bonus
        if (currentHour > finalPlayer.lastLessonAwarded) {
           const isPresent = (currentTime - finalPlayer.lastActive) <= 15 * 60 * 1000;
           if (isPresent) {
              const bonus = 50 + (10 * finalPlayer.level);
              finalPlayer.coins += bonus;
              notify(`Lesson Salary! Recieved ${bonus} Coins.`);
              finalGlobalLogs.unshift({ id: `l-${currentTime}`, type: 'FIND', playerName: finalPlayer.name, schoolName: '', content: `Completed Lesson. Recieved salary bonus.`, timestamp: currentTime });
           }
           finalPlayer.lastLessonAwarded = currentHour;
           needsUpdate = true;
        }

        // 4. Tag Maturity
        finalActiveTags = finalActiveTags.map(tag => {
          if (!tag.isMatured && (currentTime - tag.startTime >= tag.durationMs)) {
            needsUpdate = true;
            const pointsEarned = Math.floor(tag.totalCost * 1.5);
            
            finalSchools = finalSchools.map(s => s.id === tag.schoolId ? {
                ...s,
                classes: s.classes.map(c => c.id === tag.classId ? {
                    ...c,
                    // Mark desk as dirty visually by updating logs or desk state if needed, though tag.isMatured handles visual
                    blackboardLogs: [{ id: `m-bl-${currentTime}`, senderName: 'SYSTEM', content: `Tag on Desk ${tag.deskId+1} fully matured into a stain.`, timestamp: currentTime }, ...c.blackboardLogs].slice(0, 50)
                } : c)
            } : s);

            if (tag.creatorId === finalPlayer.id) {
               finalPlayer.coins += pointsEarned;
               finalPlayer.xp += 100;
               finalGlobalLogs.unshift({ id: `m-${currentTime}`, type: 'TAG', playerName: finalPlayer.name, schoolName: '', content: `Tag at Desk ${tag.deskId+1} matured. +${pointsEarned}c / +100 Rep.`, timestamp: currentTime });
            }
            return { ...tag, isMatured: true };
          }
          return tag;
        });

        // 5. Level up
        const nextXp = getXpForLevel(finalPlayer.level + 1);
        if (finalPlayer.xp >= nextXp) {
           finalPlayer.level += 1;
           // Removed the auto XP addition here to prevent loop
           setLevelUpData(finalPlayer.level);
           needsUpdate = true;
        }

        if (needsUpdate) return { ...prev, player: finalPlayer, activeTags: finalActiveTags, globalLogs: finalGlobalLogs.slice(0, 100), schools: finalSchools };
        return prev;
      }); 
    }, 1000); 
    return () => clearInterval(t); 
  }, []);

  const notify = (msg: string) => { setNotification(msg); setTimeout(() => setNotification(null), 3000); };
  const trackActivity = () => setState(prev => ({ ...prev, player: { ...prev.player, lastActive: Date.now() } }));

  const handleTag = (sid: string, cid: number, did: number, instrument: Tool, symbolIdx: number, totalCost: number, tagOver: boolean = false) => {
    trackActivity();
    setState(prev => {
      let finalActiveTags = prev.activeTags;
      if (tagOver) finalActiveTags = finalActiveTags.filter(t => !(t.schoolId === sid && t.classId === cid && t.deskId === did));
      const newTag: Tag = { id: `tag-${Date.now()}`, toolId: instrument.id, creatorId: prev.player.id, creatorName: prev.player.name, startTime: Date.now(), durationMs: instrument.maturationMs || 300000, schoolId: sid, classId: cid, deskId: did, hardness: instrument.power, symbol: symbolIdx, totalCost };
      const potentialReward = Math.floor(totalCost * 1.5);
      
      return { 
         ...prev, 
         activeTags: [...finalActiveTags, newTag], 
         player: { ...prev.player, coins: prev.player.coins - totalCost, xp: prev.player.xp + 50, stats: { ...prev.player.stats, tagsPlaced: prev.player.stats.tagsPlaced + 1 } },
         schools: prev.schools.map(s => s.id === sid ? { ...s, totalTags: s.totalTags + 1, classes: s.classes.map(c => c.id === cid ? { 
            ...c, 
            blackboardLogs: [{ 
                id: `bl-${Date.now()}`, 
                senderName: prev.player.name, 
                content: `Tagged Desk ${did+1} with ${instrument.name}. Paid ${totalCost}c.`, 
                timestamp: Date.now() 
            }, ...c.blackboardLogs].slice(0, 50) 
         } : c) } : s)
      };
    });
    notify("Tag active.");
  };

  const handleClean = (tagId: string | undefined, tool: Tool, tag: Tag | undefined, deskId: number | undefined) => {
    trackActivity();
    setState(prev => {
      let tags = prev.activeTags.filter(t => t.id !== tagId);
      const sid = tag?.schoolId || prev.player.schoolId;
      const cid = tag?.classId || 1;
      const did = tag?.deskId ?? (deskId || 0);

      let fatigueGain = calculateSpecificFatigue(tool.levelRequired, tag);
      
      // Immunity check
      if (prev.player.fatigueImmunityExpires && prev.player.fatigueImmunityExpires > Date.now()) {
          fatigueGain = 0;
      }

      const updatedSchools = prev.schools.map(s => s.id === sid ? { 
         ...s, 
         totalCleans: s.totalCleans + 1, 
         classes: s.classes.map(c => c.id === cid ? { 
            ...c, 
            desks: c.desks.map(d => d.id === did ? { ...d, isDirtySplodge: false } : d),
            blackboardLogs: [{ 
                id: `bl-${Date.now()}`, 
                senderName: prev.player.name, 
                content: `Cleaned Desk ${did+1} using ${tool.name}. Cost: ${tool.cost}c.`, 
                timestamp: Date.now() 
            }, ...c.blackboardLogs].slice(0, 50)
         } : c) 
      } : s);

      return { 
         ...prev, 
         activeTags: tags, 
         schools: updatedSchools, 
         player: { 
           ...prev.player, 
           coins: prev.player.coins - tool.cost, 
           xp: prev.player.xp + 40, 
           fatigue: prev.player.fatigue + fatigueGain, 
           stats: { ...prev.player.stats, tagsCleaned: prev.player.stats.tagsCleaned + 1 } 
         } 
      };
    });
    notify("Sanitized.");
  };

  const handleSearch = async (sid: string, cid: number, did: number) => {
    trackActivity();
    await new Promise(r => setTimeout(r, 800));
    let found = false;
    setState(prev => {
      const updatedSchools = prev.schools.map(s => s.id === sid ? { ...s, classes: s.classes.map(c => {
        if (c.id !== cid) return c;
        const nt = !c.desks[did].hasTreasure && Math.random() > 0.94; // 6% chance for treasure
        if (nt) found = true;
        return { ...c, desks: c.desks.map(d => d.id === did ? { ...d, hasTreasure: nt, lastSearched: Date.now() } : d) };
      }) } : s);
      return { ...prev, schools: updatedSchools, player: { ...prev.player, xp: prev.player.xp + 15 } };
    });
    return found;
  };

  const handleClaim = (sid: string, cid: number, did: number) => {
    trackActivity();
    setState(prev => {
      // 20% Chance for special item, otherwise Coins
      const findItem = Math.random() < 0.2 && prev.player.inventory.length < prev.player.backpackSize;
      
      let itemFound: string | null = null;
      let coinsFound = 0;

      if (findItem) {
          const rand = Math.random();
          if (rand > 0.8) itemFound = 'choco_3';
          else if (rand > 0.5) itemFound = 'choco_2';
          else itemFound = 'choco_1';
      } else {
          coinsFound = 50;
      }

      const updatedSchools = prev.schools.map(s => s.id === sid ? { ...s, classes: s.classes.map(c => c.id === cid ? { 
        ...c, 
        desks: c.desks.map(d => d.id === did ? { ...d, hasTreasure: false } : d),
        blackboardLogs: [{ 
            id: `bl-loot-${Date.now()}`, 
            senderName: prev.player.name, 
            content: itemFound ? `Looted Desk ${did+1} and found a snack!` : `Looted Desk ${did+1} and found 50 Coins!`, 
            timestamp: Date.now() 
        }, ...c.blackboardLogs].slice(0, 50)
      } : c) } : s);
      
      const newInventory = itemFound ? [...prev.player.inventory, itemFound] : prev.player.inventory;

      return { 
          ...prev, 
          schools: updatedSchools, 
          player: { 
              ...prev.player, 
              inventory: newInventory,
              coins: prev.player.coins + coinsFound, 
              stats: { ...prev.player.stats, treasuresFound: prev.player.stats.treasuresFound + 1 } 
          } 
      };
    });
    
    // We can use a ref or state to show exactly what was found, but for now generic notify
    notify("Loot secured.");
  };

  const handleUseItem = (itemId: string) => {
      setState(prev => {
          // Remove 1 instance of itemId
          const idx = prev.player.inventory.indexOf(itemId);
          if (idx === -1) return prev;
          
          const newInv = [...prev.player.inventory];
          newInv.splice(idx, 1);
          
          let newFatigue = prev.player.fatigue;
          let newImmunity = prev.player.fatigueImmunityExpires || 0;
          let msg = "";

          if (itemId === 'choco_1') {
              // 5 mins = 300 seconds * 0.7 = 210 units? 
              // Actually formatFatigueTime divides by 0.7. So 300 seconds * 0.7 = 210 units to subtract.
              const removal = 300 * 0.7;
              newFatigue = Math.max(0, newFatigue - removal);
              msg = "Ate Bit of Chocolate. Restored energy.";
          } else if (itemId === 'choco_2') {
              const removal = 3600 * 0.7;
              newFatigue = Math.max(0, newFatigue - removal);
              msg = "Ate Chunk of Chocolate. Major energy boost!";
          } else if (itemId === 'choco_3') {
              // 1 min immunity
              newImmunity = Date.now() + 60000;
              msg = "Sugar Rush! No fatigue for 1 minute!";
          }

          notify(msg);

          return {
              ...prev,
              player: {
                  ...prev.player,
                  inventory: newInv,
                  fatigue: newFatigue,
                  fatigueImmunityExpires: newImmunity
              }
          };
      });
  };

  return (
    <HashRouter>
      <div className="flex h-screen overflow-hidden font-sans text-slate-800 select-none relative bg-blue-50/50">
        <aside className="w-20 bg-blue-950 border-r border-blue-900 flex flex-col items-center py-8 shrink-0 z-50 shadow-2xl">
          <Link to="/" onClick={trackActivity} className="mb-12 text-yellow-400 hover:scale-110 transition-transform">
            <Gamepad2 size={32} />
          </Link>
          <nav className="flex-1 flex flex-col space-y-6 w-full px-3">
            <Link to="/" onClick={trackActivity} className="w-full aspect-square rounded-2xl flex items-center justify-center bg-blue-900 text-blue-300 hover:bg-blue-800 hover:text-white transition-all border border-blue-800 hover:border-blue-600 group">
                <Home size={24} className="group-hover:text-yellow-400"/>
            </Link>
            <Link to="/explore" onClick={trackActivity} className="w-full aspect-square rounded-2xl flex items-center justify-center bg-blue-900 text-blue-300 hover:bg-blue-800 hover:text-white transition-all border border-blue-800 hover:border-blue-600 group">
                <MapIcon size={24} className="group-hover:text-emerald-400"/>
            </Link>
            <button onClick={() => setShowBackpack(true)} className="w-full aspect-square rounded-2xl flex items-center justify-center bg-blue-900 text-blue-300 hover:bg-blue-800 hover:text-white transition-all border border-blue-800 hover:border-blue-600 group">
                <Backpack size={24} className="group-hover:text-purple-400"/>
            </button>
          </nav>
          <button onClick={() => { if(confirm("Permanently wipe local data?")) { localStorage.clear(); window.location.reload(); }}} className="mt-auto p-3 text-red-400 hover:text-red-300 transition-colors"><Trash2 size={20} /></button>
        </aside>
        <main className="flex-1 overflow-hidden relative">
          <Routes>
            <Route path="/" element={<Dashboard state={state} onNavigate={trackActivity} isUnderAttack={isUnderAttack} />} />
            <Route path="/explore" element={<Explore state={state} onNavigate={trackActivity} />} />
            <Route path="/school/:schoolId" element={<SchoolView state={state} onNavigate={trackActivity} />} />
            <Route path="/school/:schoolId/class/:classId" element={<Classroom state={state} onTag={handleTag} onSearch={handleSearch} onClean={handleClean} onClaim={handleClaim} onNavigate={trackActivity} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          {notification && (
              <div className="fixed top-8 left-1/2 -translate-x-1/2 z-[2000] bg-white text-blue-900 pl-4 pr-6 py-3 rounded-full font-bold shadow-[0_0_20px_rgba(30,58,138,0.2)] border-2 border-blue-900 flex items-center gap-3 animate-in fade-in slide-in-from-top-4 duration-300">
                <div className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse"></div>
                {notification}
              </div>
          )}
          {levelUpData && <LevelUpModal level={levelUpData} onClose={() => setLevelUpData(null)} />}
          {showBackpack && <BackpackModal player={state.player} onClose={() => setShowBackpack(false)} onUseItem={handleUseItem} />}
        </main>
      </div>
    </HashRouter>
  );
};

const Dashboard: React.FC<{ state: GameState, onNavigate: () => void, isUnderAttack: boolean }> = ({ state, onNavigate, isUnderAttack }) => {
  const currentSchool = state.schools.find(s => s.id === state.player.schoolId);
  const cleanliness = currentSchool ? getSchoolCleanliness(currentSchool, state.activeTags) : 0;
  const navigate = useNavigate();
  
  return (
    <div className="h-full flex flex-col p-8 bg-blue-50 overflow-hidden relative text-slate-800">
      <GlobalLessonTimer player={state.player} />
      
      {/* Alert Overlay */}
      {isUnderAttack && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-red-500/10 pointer-events-none animate-pulse">
            <div className="bg-red-600 text-white px-12 py-6 rounded-3xl shadow-2xl border-4 border-white flex flex-col items-center animate-bounce">
                <Siren size={64} className="mb-4 animate-spin-slow" />
                <h2 className="text-4xl font-black uppercase tracking-widest">School Under Attack!</h2>
                <p className="font-bold mt-2">Defend your territory!</p>
            </div>
        </div>
      )}
      
      {/* Grid Layout */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 mt-16 max-w-7xl mx-auto w-full">
        
        {/* ID Card (Header) */}
        <div className="col-span-1 lg:col-span-8 bg-white rounded-[2rem] p-8 border-4 border-blue-900 relative overflow-hidden flex flex-col justify-between group shadow-xl varsiy-box-shadow">
           <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
              <Crown size={200} className="text-blue-900 transform rotate-12" />
           </div>
           <div className="relative z-10">
             <div className="flex items-center gap-6 mb-6">
                <div className="w-24 h-24 bg-yellow-400 rounded-2xl flex items-center justify-center text-blue-900 font-marker text-6xl shadow-inner border-4 border-blue-900">
                    {state.player.name.charAt(0)}
                </div>
                <div>
                    <h1 className="text-5xl font-marker text-blue-900 tracking-tight uppercase leading-none drop-shadow-sm">{state.player.name}</h1>
                    <div className="flex items-center gap-3 mt-2">
                        <span className="bg-blue-100 px-3 py-1 rounded-full text-xs font-bold text-blue-800 uppercase tracking-wider border border-blue-200">Level {state.player.level}</span>
                        <span className="bg-yellow-100 px-3 py-1 rounded-full text-xs font-bold text-yellow-800 uppercase tracking-wider border border-yellow-200">ID: {state.player.id}</span>
                    </div>
                </div>
             </div>
             <div className="grid grid-cols-2 gap-4 mt-4">
                <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                    <div className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">Bank Balance</div>
                    <div className="text-3xl font-mono font-black text-blue-900 flex items-center gap-2"><Coins size={20} className="text-yellow-500"/> {state.player.coins.toLocaleString()}</div>
                </div>
                <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                    <div className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">Reputation</div>
                    <div className="text-3xl font-mono font-black text-blue-900 flex items-center gap-2"><Star size={20} className="text-blue-500"/> {Math.floor(state.player.xp).toLocaleString()}</div>
                </div>
             </div>
           </div>
        </div>

        {/* My Academy Shortcut */}
        <div 
            onClick={() => { onNavigate(); navigate(`/school/${currentSchool?.id}`); }}
            className="col-span-1 lg:col-span-4 bg-yellow-400 rounded-[2rem] p-8 cursor-pointer transition-all hover:scale-[1.02] relative overflow-hidden flex flex-col justify-between group border-4 border-blue-900 shadow-xl"
        >
            <div className="absolute -bottom-10 -right-10 text-white/20 transition-transform group-hover:scale-110 duration-500"><SchoolIcon size={200} /></div>
            <div>
                <div className="text-blue-900/60 font-black uppercase text-xs tracking-[0.3em] mb-2">Home Territory</div>
                <h2 className="text-3xl font-marker text-blue-900 uppercase leading-none mb-4">{currentSchool?.name}</h2>
                <div className="space-y-2 relative z-10">
                     <div className="bg-white/50 backdrop-blur-sm p-2 rounded flex justify-between items-center text-xs font-bold text-blue-900">
                        <span>Sanitation</span>
                        <span className={cleanliness < 50 ? 'text-red-600' : 'text-emerald-700'}>{cleanliness}%</span>
                     </div>
                     <div className="bg-white/50 backdrop-blur-sm p-2 rounded flex justify-between items-center text-xs font-bold text-blue-900">
                        <span>Points</span>
                        <span>{currentSchool?.schoolPoints}</span>
                     </div>
                </div>
            </div>
            <div className="relative z-10 flex justify-end items-end mt-4">
                <div className="w-12 h-12 bg-blue-900 rounded-full flex items-center justify-center text-yellow-400 group-hover:scale-110 transition-transform shadow-lg border-2 border-white">
                    <ArrowRightCircle size={24} />
                </div>
            </div>
        </div>

        {/* Find Rivals (Map) Button */}
        <div 
            onClick={() => { onNavigate(); navigate('/explore'); }}
            className="col-span-1 lg:col-span-6 bg-blue-600 rounded-[2rem] p-8 border-4 border-blue-800 flex flex-col justify-between shadow-lg cursor-pointer hover:bg-blue-500 transition-colors group relative overflow-hidden"
        >
           <div className="absolute inset-0 bg-cover bg-center opacity-40 mix-blend-overlay group-hover:opacity-50 transition-opacity" style={{ backgroundImage: "url('https://upload.wikimedia.org/wikipedia/commons/thumb/b/bd/Google_Maps_Logo_2020.svg/2275px-Google_Maps_Logo_2020.svg.png')" }}></div> 
           {/* Fallback map pattern if image fails or as overlay */}
           <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/diagmonds-light.png')] opacity-10"></div>

           <div className="relative z-10 flex items-center justify-between">
              <div>
                 <h3 className="text-3xl font-marker text-white flex items-center gap-3"><MapIcon className="text-yellow-300" size={32}/> Find Rivals</h3>
                 <p className="text-blue-100 text-sm font-bold mt-2 max-w-xs drop-shadow-md">Locate other schools in the district and plan your next vandalism raid.</p>
              </div>
              <ArrowRightCircle size={48} className="text-white opacity-90 group-hover:scale-110 transition-transform"/>
           </div>
        </div>

        {/* Global Activity Feed */}
        <div className="col-span-1 lg:col-span-6 bg-white rounded-[2rem] p-8 border-4 border-slate-200 flex flex-col relative overflow-hidden shadow-lg">
            <h3 className="text-xl font-bold text-slate-700 flex items-center gap-2 mb-4 z-10"><Zap className="text-orange-500"/> Live Activity</h3>
            <div className="flex-1 overflow-hidden relative mask-image-b min-h-[160px]">
                <div className="space-y-3 absolute w-full top-0 animate-float" style={{ animationDuration: '25s' }}>
                    {state.globalLogs.slice(0, 8).map(log => (
                        <div key={log.id} className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex items-center gap-3">
                            <div className="w-2 h-2 rounded-full bg-orange-500 animate-pulse shadow-[0_0_8px_orange]"></div>
                            <div className="text-xs text-slate-600">
                                <span className="text-blue-600 font-bold">{log.playerName}</span> {log.content}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
            <div className="absolute bottom-0 left-0 w-full h-16 bg-gradient-to-t from-white to-transparent z-10 pointer-events-none"></div>
        </div>

      </div>
    </div>
  );
};

const Explore: React.FC<{ state: GameState, onNavigate: () => void }> = ({ state, onNavigate }) => {
  const navigate = useNavigate();
  return (
    <div className="h-full flex flex-col p-8 bg-blue-50 text-slate-800 pt-24">
      <GlobalLessonTimer player={state.player} />
      <header className="mb-8 flex items-baseline justify-between max-w-5xl mx-auto w-full border-b-2 border-blue-200 pb-8">
          <h2 className="text-7xl font-marker text-blue-900 uppercase tracking-tighter drop-shadow-sm varsity-text-shadow">Rival Territory</h2>
          <span className="text-emerald-600 font-mono text-xs uppercase tracking-widest bg-emerald-100 px-3 py-1 rounded-full border border-emerald-200">Network Online</span>
      </header>
      
      <div className="flex-1 overflow-y-auto custom-scrollbar max-w-5xl mx-auto w-full space-y-4 pb-20">
         {state.schools.map((school, i) => (
            <div 
                key={school.id} 
                onClick={() => { onNavigate(); navigate(`/school/${school.id}`); }}
                className="group bg-white hover:bg-blue-50 border-2 border-slate-200 hover:border-blue-400 p-6 rounded-3xl cursor-pointer transition-all flex items-center justify-between relative overflow-hidden shadow-lg hover:shadow-2xl hover:-translate-y-1"
            >
                <div className="flex items-center gap-8 relative z-10">
                    <div className="text-6xl font-black transition-colors w-24 text-center text-slate-200 group-hover:text-blue-200">
                        {String(i + 1).padStart(2, '0')}
                    </div>
                    <div>
                        <div className="flex items-center gap-3 mb-2">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-widest border bg-slate-100 text-slate-500 border-slate-200">
                                Tier {school.level}
                            </span>
                            <span className="text-slate-400 text-[10px] font-bold uppercase tracking-widest flex items-center gap-1">
                                <Crown size={12}/> {school.principalName}
                            </span>
                        </div>
                        <h3 className="text-3xl font-bold text-slate-800 group-hover:text-blue-600 transition-colors">{school.name}</h3>
                    </div>
                </div>

                <div className="flex items-center gap-10 relative z-10">
                    <div className="text-right">
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Sanitation</div>
                        <div className="text-2xl font-mono font-black text-emerald-500">{getSchoolCleanliness(school, state.activeTags)}%</div>
                    </div>
                    <div className="w-14 h-14 rounded-full border border-slate-200 flex items-center justify-center group-hover:bg-blue-600 group-hover:border-blue-500 group-hover:text-white transition-all bg-slate-50 text-slate-400">
                        <ArrowRightCircle size={28} />
                    </div>
                </div>
            </div>
         ))}
      </div>
    </div>
  );
};

const SchoolView: React.FC<{ state: GameState, onNavigate: () => void }> = ({ state, onNavigate }) => {
  const parts = useLocation().pathname.split('/');
  const schoolId = parts[2], navigate = useNavigate(), school = state.schools.find(s => s.id === schoolId);
  const [showRegister, setShowRegister] = useState(false);
  if (!school) return null;
  const cleanliness = getSchoolCleanliness(school, state.activeTags);

  return (
    <div className="h-full flex overflow-hidden bg-blue-50 text-slate-800 relative">
      <GlobalLessonTimer player={state.player} />
      
      {/* Sidebar */}
      <aside className="w-80 bg-white border-r border-slate-200 flex flex-col p-6 z-20 pt-24 shadow-xl">
        <div className="mb-6 flex items-center gap-2 text-slate-400">
            <MapPin size={16} className="text-blue-500"/>
            <span className="text-xs font-bold uppercase tracking-widest">Classrooms</span>
        </div>
        <div className="flex-1 space-y-2 overflow-y-auto pr-2 custom-scrollbar">
          {school.classes.map((cls, idx) => (
            <button key={cls.id} onClick={() => { onNavigate(); navigate(`/school/${school.id}/class/${cls.id}`); }} 
                className="w-full flex items-center justify-between p-4 bg-slate-50 hover:bg-blue-50 border border-slate-100 hover:border-blue-200 rounded-2xl transition-all group text-left hover:shadow-md hover:translate-x-1"
            >
              <div>
                  <div className="text-sm font-bold text-slate-700 group-hover:text-blue-800 transition-colors">{cls.name}</div>
                  <div className="text-[10px] font-mono text-slate-400 group-hover:text-blue-400">RM-{String(cls.id).padStart(3, '0')}</div>
              </div>
              <ChevronRight size={16} className="text-slate-300 group-hover:text-blue-400 transition-colors" />
            </button>
          ))}
        </div>
        <button onClick={() => { onNavigate(); setShowRegister(true); }} className="mt-6 w-full py-4 bg-blue-900 hover:bg-blue-800 text-white rounded-xl font-bold text-xs uppercase tracking-widest transition-colors flex items-center justify-center gap-2 shadow-lg">
            <Users size={16} /> View Roster
        </button>
      </aside>

      {/* Main Content */}
      <div className="flex-1 p-12 flex flex-col items-center justify-center relative bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:16px_16px]">
         
         <div className="max-w-4xl w-full relative z-10">
             <div className="flex items-center justify-between mb-4">
                 <span className="text-slate-400 font-mono text-xs uppercase tracking-widest flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                    Academy Hub // Tier {school.level}
                 </span>
                 <div className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wide border shadow-sm ${cleanliness < 50 ? 'bg-red-100 text-red-600 border-red-200' : 'bg-emerald-100 text-emerald-600 border-emerald-200'}`}>
                    Sanitation: {cleanliness}%
                 </div>
             </div>
             
             <div className="border-4 border-blue-900 p-12 rounded-[3rem] relative overflow-hidden shadow-2xl bg-white">
                <div className="absolute -right-20 -bottom-20 opacity-5 rotate-12 scale-150 pointer-events-none text-blue-900">
                    {getSchoolIcon(school.level, 400)}
                </div>
                
                <div className="relative z-10 flex gap-10 items-center">
                    <div className="w-40 h-40 border-4 border-blue-900 rounded-[2rem] flex items-center justify-center shadow-inner bg-yellow-400 text-blue-900">
                        {getSchoolIcon(school.level, 80)}
                    </div>
                    <div>
                        <div className="inline-block bg-blue-900 text-white px-6 py-2 transform -skew-x-12 shadow-[4px_4px_0px_#facc15] mb-6">
                            <h1 className="text-6xl font-marker uppercase leading-none tracking-tighter transform skew-x-12">{school.name}</h1>
                        </div>
                        <div className="flex gap-4">
                             <div className="bg-slate-50 px-5 py-3 rounded-xl border border-slate-200 flex items-center gap-3">
                                <Crown size={16} className="text-yellow-600"/>
                                <span className="text-xs font-bold text-slate-500 uppercase">Head: <span className="text-slate-900">{school.principalName}</span></span>
                             </div>
                             <div className="bg-slate-50 px-5 py-3 rounded-xl border border-slate-200 flex items-center gap-3">
                                <Users size={16} className="text-blue-500"/>
                                <span className="text-xs font-bold text-slate-500 uppercase">Students: <span className="text-slate-900">{school.members?.length}</span></span>
                             </div>
                        </div>
                    </div>
                </div>
             </div>
             
             <div className="mt-8">
                 <div className="bg-white border border-slate-200 p-8 rounded-3xl flex items-start gap-6 shadow-lg">
                    <div className="p-3 bg-blue-50 rounded-full border border-blue-100 text-blue-600">
                        <Info size={24} />
                    </div>
                    <div>
                        <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Principal's Decree</div>
                        <p className="font-marker text-xl text-slate-800 leading-relaxed">"This institution is a place of learning, not a canvas for your hooliganism. Offenders will be detained immediately!"</p>
                    </div>
                 </div>
             </div>
         </div>
      </div>
      
      {showRegister && <RegisterModal school={school} onClose={() => setShowRegister(false)} player={state.player} />}
    </div>
  );
};

const Classroom: React.FC<{ state: GameState, onTag: (sid: string, cid: number, did: number, inst: Tool, sym: number, cost: number, tagOver: boolean) => void, onSearch: (sid: string, cid: number, did: number) => Promise<boolean>, onClean: (tid: string | undefined, tool: Tool, tag: Tag | undefined, did: number | undefined) => void, onClaim: (sid: string, cid: number, did: number) => void, onNavigate: () => void }> = ({ state, onTag, onSearch, onClean, onClaim, onNavigate }) => {
  const parts = useLocation().pathname.split('/');
  const schoolId = parts[2], classId = parseInt(parts[4]), navigate = useNavigate(), school = state.schools.find(s => s.id === schoolId), cls = school?.classes.find(c => c.id === classId), isMember = state.player.schoolId === schoolId;
  const [taggingDesk, setTaggingDesk] = useState<number | null>(null), [cleaningDesk, setCleaningDesk] = useState<{ id: string | undefined, tag: Tag | undefined, deskId: number | undefined } | null>(null);
  const [searchingDesk, setSearchingDesk] = useState<number | null>(null), [searchResult, setSearchResult] = useState<{ deskId: number, type: 'laugh' | 'thumbsup' } | null>(null);

  if (!school || !cls) return null;

  const currentClassIndex = school.classes.findIndex(c => c.id === classId);
  const totalClasses = school.classes.length;
  const prevClass = school.classes[(currentClassIndex - 1 + totalClasses) % totalClasses];
  const nextClass = school.classes[(currentClassIndex + 1) % totalClasses];

  const handleNextClass = () => {
      onNavigate();
      navigate(`/school/${schoolId}/class/${nextClass.id}`);
  };
  const handlePrevClass = () => {
      onNavigate();
      navigate(`/school/${schoolId}/class/${prevClass.id}`);
  };

  const theme = getClassTheme(cls.name);

  return (
    <div className={`h-full flex flex-col relative overflow-hidden pt-12 ${theme.bg}`}>
      <GlobalLessonTimer player={state.player} />
      
      {/* Texture Overlay */}
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 pointer-events-none mix-blend-overlay" />
      
      {/* Background Decorations - Giant Icons */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/4 left-10 opacity-5 transform -rotate-12 scale-150 text-slate-900">{theme.icon}</div>
        <div className="absolute bottom-1/3 right-10 opacity-5 transform rotate-12 scale-[2] text-slate-900">{theme.icon}</div>
      </div>

      {/* Header */}
      <header className="h-32 bg-white/90 backdrop-blur-xl flex items-center justify-between px-8 border-b border-slate-200 z-20 shrink-0 mt-6 shadow-xl relative">
         <div className="flex-none">
             <button onClick={() => { onNavigate(); navigate(`/school/${schoolId}`); }} className="w-12 h-12 bg-slate-100 hover:bg-slate-200 rounded-2xl flex items-center justify-center text-slate-500 hover:text-slate-800 transition-all border border-slate-200 shadow-sm">
                <ArrowLeftCircle size={24}/>
             </button>
         </div>
         
         {/* Updated Banner Navigation */}
         <div className="flex-1 flex justify-center items-center">
             <div className="bg-yellow-400 border-4 border-blue-900 px-8 py-4 transform -skew-x-12 shadow-[4px_4px_0px_rgba(30,58,138,1)] flex items-center gap-8 min-w-[600px] justify-between relative group mx-auto">
                <button onClick={handlePrevClass} className="flex items-center gap-2 text-blue-900 font-bold uppercase text-xs transform skew-x-12 hover:scale-110 transition-transform hover:text-white">
                    <ChevronLeft size={20}/> {prevClass.name}
                </button>

                <h2 className="text-4xl font-marker uppercase tracking-tighter leading-none transform skew-x-12 text-blue-900 flex items-center gap-3">
                    {theme.icon}
                    {cls.name}
                </h2>

                <button onClick={handleNextClass} className="flex items-center gap-2 text-blue-900 font-bold uppercase text-xs transform skew-x-12 hover:scale-110 transition-transform hover:text-white">
                    {nextClass.name} <ChevronRight size={20}/>
                </button>
                
                <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 transform skew-x-12 text-[10px] font-bold uppercase tracking-[0.3em] text-slate-800/60 whitespace-nowrap">
                    Room {cls.id} • Sector Alpha
                </div>
             </div>
         </div>

         <div className="flex-none flex gap-4">
            <div className="bg-white/50 px-5 py-2.5 rounded-2xl border border-slate-200 flex flex-col items-end backdrop-blur-sm">
                <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Sanitation</span>
                <span className={`text-xl font-black font-mono ${getSchoolCleanliness(school, state.activeTags) < 50 ? 'text-red-500' : 'text-emerald-500'}`}>{getSchoolCleanliness(school, state.activeTags)}%</span>
            </div>
            <div className="bg-white/50 px-5 py-2.5 rounded-2xl border border-slate-200 flex flex-col items-end backdrop-blur-sm">
                <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Fatigue</span>
                {state.player.fatigueImmunityExpires && state.player.fatigueImmunityExpires > Date.now() ? (
                    <span className="text-xl font-black font-mono text-purple-600 animate-pulse flex items-center gap-1">
                        <Timer size={16}/> {Math.ceil((state.player.fatigueImmunityExpires - Date.now()) / 1000)}s
                    </span>
                ) : (
                    <span className={`text-xl font-black font-mono ${state.player.fatigue > 0 ? 'text-red-500' : 'text-blue-500'}`}>{formatFatigueTime(state.player.fatigue)}</span>
                )}
            </div>
         </div>
      </header>
      
      {/* Desks Area */}
      <div className="flex-1 flex flex-col p-8 min-h-0 relative z-10 overflow-y-auto custom-scrollbar">
        {/* Container forced to keep 5 items on one line, justifying center, aligning to bottom of this view */}
        <div className="flex-1 flex items-end justify-center w-full max-w-7xl mx-auto pb-32 gap-4 px-4">
            {cls.desks.map(desk => (
                <SchoolDesk key={desk.id} desk={desk} tag={state.activeTags.find(t => t.schoolId === schoolId && t.classId === classId && t.deskId === desk.id)} player={state.player} isMember={isMember} isOnCooldown={Date.now() - desk.lastSearched < DESK_COOLDOWN_MS} onTagClick={() => setTaggingDesk(desk.id)} onCleanClick={() => { onNavigate(); const tag = state.activeTags.find(t => t.schoolId === schoolId && t.classId === classId && t.deskId === desk.id); setCleaningDesk({ id: tag?.id, tag, deskId: desk.id }); }} onSearchClick={async () => { onNavigate(); setSearchingDesk(desk.id); const found = await onSearch(schoolId, classId, desk.id); setSearchResult({ deskId: desk.id, type: found ? 'thumbsup' : 'laugh' }); setSearchingDesk(null); setTimeout(() => setSearchResult(null), 2000); }} onClaimClick={() => onClaim(schoolId, classId, desk.id)} isSearching={searchingDesk === desk.id} searchResult={searchResult?.deskId === desk.id ? searchResult.type : null} />
            ))}
        </div>
      </div>
      
      {/* Blackboard Footer */}
      <div className="w-full max-w-4xl mx-auto z-30 px-8 absolute bottom-0 left-1/2 -translate-x-1/2">
         <Blackboard logs={cls.blackboardLogs} />
      </div>

      {taggingDesk !== null && <TaggingModal player={state.player} existingTag={state.activeTags.find(t => t.schoolId === schoolId && t.classId === classId && t.deskId === taggingDesk)} onClose={() => setTaggingDesk(null)} onTag={(i, s, c) => { onTag(schoolId, classId, taggingDesk, i, s, c, !!state.activeTags.find(t => t.schoolId === schoolId && t.classId === classId && t.deskId === taggingDesk)); setTaggingDesk(null); }} />}
      {cleaningDesk !== null && <CleaningModal player={state.player} targetTag={cleaningDesk.tag} onClose={() => setCleaningDesk(null)} onClean={(tool) => { onClean(cleaningDesk.id, tool, cleaningDesk.tag, cleaningDesk.deskId); setCleaningDesk(null); }} />}
    </div>
  );
};

export default App;
