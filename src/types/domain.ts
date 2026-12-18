export type ParticipantStatus = 'eligible' | 'won' | 'forfeited';

export interface Participant {
  id: string;
  nomorRangka: string;
  nama: string;
  nomorHp: string;
  status: ParticipantStatus;
  createdAt: number;
}

export interface Prize {
  id: string;
  namaHadiah: string;
  gambarDataUrl: string;
  jumlah: number;
  urutan: number;
  createdAt: number;
}

export interface ElementPlacement {
  x: number; // percentage 5 - 95
  y: number; // percentage 5 - 95
  scale: number; // 0.5 - 1.8
  visible: boolean;
}

export interface StageLayout {
  logo: ElementPlacement;
  eventName: ElementPlacement;
  prize: ElementPlacement;
  lottery: ElementPlacement;
}

export type CardTheme = 'obsidian-gold' | 'pearl-light' | 'crimson-gala' | 'minimal-clear';

export type LotteryDesign = 'gala-card' | 'split-flap' | 'spotlight-minimal' | 'marquee-banner';

export type StageFontStyle = 'ibm-modern' | 'playfair-gala' | 'outfit-stage' | 'cinzel-prestige';

export interface EventConfig {
  id: string;
  name: string;
  backgroundDataUrl: string;
  backgroundFit: 'cover' | 'contain' | 'fill';
  backgroundOverlay: number; // 0 - 75
  logoDataUrl: string;
  cardTheme: CardTheme;
  lotteryDesign?: LotteryDesign;
  fontStyle?: StageFontStyle;
  fontScale?: number; // 0.7 - 1.5 (default 1)
  accentColor: string;
  textColor: string;
  layout: StageLayout;
  isActive: boolean;
  updatedAt: number;
}

export type DrawRecordStatus = 'won' | 'forfeited';

export interface DrawRecord {
  id: string;
  eventId: string;
  eventName: string;
  prizeId: string;
  prizeName: string;
  prizeOrder: number;
  participantId: string;
  nomorRangka: string;
  nama: string;
  nomorHp: string;
  status: DrawRecordStatus;
  drawnAt: number;
}

export type DrawPhase = 'idle' | 'rolling' | 'stopping' | 'revealed' | 'prize_recap';

export interface ActivePrizeSnapshot {
  id: string;
  namaHadiah: string;
  gambarDataUrl: string;
  jumlah: number;
  wonCount: number;
  urutan: number;
}

export interface WinnerSnapshot {
  participantId: string;
  recordId: string;
  nomorRangka: string;
  nama: string;
  nomorHp: string;
}

export interface StageStateSnapshot {
  phase: DrawPhase;
  rollingNomorRangka: string;
  lockedCharCount?: number;
  winner: WinnerSnapshot | null;
  prizeWinners?: WinnerSnapshot[];
  activePrize: ActivePrizeSnapshot | null;
  activeEvent: EventConfig;
  eligibleCount: number;
  confettiNonce: number;
}

export type SyncMessage =
  | { type: 'DISPLAY_READY' }
  | { type: ' DISPLAY_PING' }
  | { type: 'STAGE_STATE'; payload: StageStateSnapshot };

export interface BackupArchive {
  version: 1;
  exportedAt: string;
  participants: Participant[];
  prizes: Prize[];
  events: EventConfig[];
  records: DrawRecord[];
}
