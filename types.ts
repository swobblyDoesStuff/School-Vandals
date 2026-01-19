
export enum ToolType {
  TAG = 'TAG',
  CLEAN = 'CLEAN'
}

export interface Tool {
  id: string;
  name: string;
  levelRequired: number;
  type: ToolType;
  power: number; 
  maturationMs?: number; 
  cost: number; 
  fatigueCost: number; 
}

export interface TagSymbol {
  name: string;
  levelRequired: number;
  cost: number;
}

export interface Tag {
  id: string;
  toolId: string;
  creatorId: string;
  creatorName: string;
  startTime: number;
  durationMs: number;
  schoolId: string;
  classId: number;
  deskId: number;
  hardness: number;
  symbol: number;
  totalCost: number;
  isMatured?: boolean;
}

export interface Desk {
  id: number;
  lastSearched: number; 
  hasTreasure: boolean;
  isDirtySplodge?: boolean;
}

export interface Class {
  id: number;
  name: string;
  desks: Desk[];
  blackboardLogs: BlackboardMessage[];
}

export interface BlackboardMessage {
  id: string;
  senderName: string;
  content: string;
  timestamp: number;
}

export interface ActivityLog {
  id: string;
  type: 'TAG' | 'CLEAN' | 'FIND';
  playerName: string;
  schoolName: string;
  content: string;
  timestamp: number;
}

export interface SchoolMember {
  id: string;
  name: string;
  level: number;
  reputation: number;
  lastActive: number;
}

export interface School {
  id: string;
  name: string;
  level: number;
  principalId: string;
  principalName: string; 
  deputyId?: string;
  memberIds: string[];
  members?: SchoolMember[]; 
  classes: Class[];
  totalTags: number;
  totalCleans: number;
  schoolPoints: number; 
}

export interface Player {
  id: string;
  name: string;
  level: number;
  xp: number;
  coins: number;
  fatigue: number; 
  fatigueImmunityExpires?: number; // New field for chocolate bar effect
  backpackSize: number;
  inventory: string[]; 
  schoolId?: string;
  cooldownUntil: number; 
  lastDailyTreasure: number;
  lastActive: number; 
  lastLessonAwarded: number; 
  stats: {
    tagsPlaced: number;
    tagsCleaned: number;
    treasuresFound: number;
  };
}

export interface GameState {
  player: Player;
  schools: School[];
  activeTags: Tag[];
  globalLogs: ActivityLog[];
}
