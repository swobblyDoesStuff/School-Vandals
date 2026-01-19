
import { GameState, Player, School, Tag, ToolType, BlackboardMessage, ActivityLog, SchoolMember } from './types';
import { INSTRUMENTS, CLEANING_TOOLS, TAG_SYMBOLS } from './constants';

const STORAGE_KEY = 'school_vandals_save_v10';

const CLASS_POOL = [
  "The Classroom", "English Room", "Maths Room", "School Library", 
  "Religious Studies", "Dining Hall", "Bike Shed", "Art Class", 
  "Sports Hall", "Music Room", "Broom Cupboard", "Graveyard", 
  "Technology Class", "Food Tech", "Geography Studies", "Headmasters Office"
];

const NAMES_POOL = ["Jaxon", "Skye", "Dexter", "Raven", "Finn", "Luna", "Kai", "Sloane", "Milo", "Vesper", "Axel", "Jade", "Zion", "Echo", "Atlas"];
const PRINCIPAL_NAMES = ["Dr. Grimshaw", "Mrs. Trunchbull", "Mr. Sowerberry", "Prof. Snape", "Headmaster Black", "Ms. Hardbroom"];

const generateMockMembers = (count: number, avgLevel: number): SchoolMember[] => {
  return Array.from({ length: count }, (_, i) => ({
    id: `npc-mem-${Math.random()}`,
    name: NAMES_POOL[Math.floor(Math.random() * NAMES_POOL.length)] + "_" + (i + 1),
    level: Math.max(1, Math.floor(avgLevel + (Math.random() * 4 - 2))),
    reputation: Math.floor(Math.random() * 1000),
    lastActive: Date.now() - Math.floor(Math.random() * 1800000) // Active in last 30 mins
  }));
};

const INITIAL_PLAYER: Player = {
  id: 'player-1',
  name: 'Vandal_Alpha',
  level: 5, 
  xp: 0,
  coins: 500,
  fatigue: 0,
  backpackSize: 10,
  inventory: [], 
  schoolId: 's-1',
  cooldownUntil: 0,
  lastDailyTreasure: 0,
  lastActive: Date.now(),
  lastLessonAwarded: Math.floor(Date.now() / 3600000),
  stats: {
    tagsPlaced: 0,
    tagsCleaned: 0,
    treasuresFound: 0
  }
};

const generateSchool = (id: string, name: string, level: number, isPlayerSchool: boolean = false): School => {
  const roomCount = Math.min(level, CLASS_POOL.length);
  const classes = CLASS_POOL.slice(0, roomCount).map((className, i) => ({
    id: i + 1,
    name: className,
    desks: Array.from({ length: 5 }, (_, d) => ({ id: d, lastSearched: 0, hasTreasure: false })),
    blackboardLogs: []
  }));

  return {
    id,
    name,
    level,
    principalId: 'npc-p-' + id,
    principalName: PRINCIPAL_NAMES[Math.floor(Math.random() * PRINCIPAL_NAMES.length)],
    memberIds: isPlayerSchool ? ['npc-p-' + id, 'player-1'] : ['npc-p-' + id],
    members: generateMockMembers(Math.floor(Math.random() * 15) + 5, level),
    classes,
    totalTags: Math.floor(Math.random() * 100) + 10,
    totalCleans: Math.floor(Math.random() * 40) + 5,
    schoolPoints: Math.floor(Math.random() * 5000)
  };
};

const MOCK_SCHOOLS: School[] = [
  generateSchool('s-1', 'Little Sprouts Nursery', 1, true),
  generateSchool('s-2', 'St. Jude’s Primary', 5),
  generateSchool('s-3', 'Highgate Secondary', 11),
  generateSchool('s-4', 'King’s College VI Form', 15),
];

class GameDatabase {
  private state: GameState;

  constructor() {
    this.state = this.loadFromDisk();
  }

  private loadFromDisk(): GameState {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.player && parsed.schools && parsed.activeTags) {
          return parsed;
        }
      } catch (e) {
        console.error("Persistence failure, resetting state.", e);
      }
    }

    return {
      player: INITIAL_PLAYER,
      schools: MOCK_SCHOOLS,
      activeTags: [],
      globalLogs: []
    };
  }

  public getState(): GameState {
    return this.state;
  }

  public save(state: GameState) {
    this.state = state;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }
}

const db = new GameDatabase();

export function loadGame(): GameState {
  return db.getState();
}

export function saveGame(state: GameState) {
  db.save(state);
}

export function getXpForLevel(level: number) {
  return level * 150;
}
