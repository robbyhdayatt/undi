import Dexie, { type Table } from 'dexie';
import type {
  BackupArchive,
  DrawRecord,
  EventConfig,
  Participant,
  Prize,
  StageLayout,
} from '../types/domain';

export const DEFAULT_STAGE_LAYOUT: StageLayout = {
  logo: { x: 50, y: 11, scale: 1, visible: true },
  eventName: { x: 50, y: 22, scale: 1, visible: true },
  prize: { x: 30, y: 60, scale: 1, visible: true },
  lottery: { x: 68, y: 60, scale: 1, visible: true },
};

export const CENTERED_STAGE_LAYOUT: StageLayout = {
  logo: { x: 50, y: 10, scale: 1, visible: true },
  eventName: { x: 50, y: 20, scale: 1, visible: true },
  prize: { x: 50, y: 43, scale: 0.95, visible: true },
  lottery: { x: 50, y: 76, scale: 1, visible: true },
};

export function createDefaultEvent(): EventConfig {
  return {
    id: 'evt-default',
    name: 'Gebyar Undian Pelanggan Utama',
    backgroundDataUrl: '',
    backgroundFit: 'cover',
    backgroundOverlay: 18,
    logoDataUrl: '',
    cardTheme: 'obsidian-gold',
    lotteryDesign: 'split-flap',
    fontStyle: 'ibm-modern',
    fontScale: 1,
    accentColor: '#D4AF37',
    textColor: '#FAF8F5',
    layout: structuredClone(DEFAULT_STAGE_LAYOUT),
    isActive: true,
    updatedAt: Date.now(),
  };
}

class UndianDatabase extends Dexie {
  participants!: Table<Participant, string>;
  prizes!: Table<Prize, string>;
  events!: Table<EventConfig, string>;
  records!: Table<DrawRecord, string>;

  constructor() {
    super('UndianOfflineDB_v1');
    this.version(1).stores({
      participants: 'id, nomorRangka, status, createdAt',
      prizes: 'id, urutan, createdAt',
      events: 'id, isActive, updatedAt',
      records: 'id, prizeId, participantId, status, drawnAt',
    });
  }
}

export const db = new UndianDatabase();

export function createId(prefix: string): string {
  const rand = crypto.getRandomValues(new Uint32Array(2));
  return `${prefix}-${Date.now().toString(36)}-${rand[0].toString(36)}${rand[1].toString(36).slice(0, 4)}`;
}

export function normalizeRangka(value: string): string {
  return value.trim().replace(/\s+/g, '').toUpperCase();
}

export async function ensureSeedEvent(): Promise<EventConfig> {
  const all = await db.events.toArray();
  if (all.length === 0) {
    const seeded = createDefaultEvent();
    await db.events.put(seeded);
    return seeded;
  }
  const active = all.find((e) => e.isActive);
  if (active) return active;

  const first = { ...all[0], isActive: true, updatedAt: Date.now() };
  await db.events.put(first);
  return first;
}

export async function setActiveEventById(eventId: string): Promise<void> {
  await db.transaction('rw', db.events, async () => {
    const all = await db.events.toArray();
    await Promise.all(
      all.map((ev) =>
        db.events.update(ev.id, {
          isActive: ev.id === eventId,
        })
      )
    );
  });
}

export async function recordWinnerTransaction(params: {
  event: EventConfig;
  prize: Prize;
  participant: Participant;
}): Promise<DrawRecord> {
  const record: DrawRecord = {
    id: createId('rec'),
    eventId: params.event.id,
    eventName: params.event.name,
    prizeId: params.prize.id,
    prizeName: params.prize.namaHadiah,
    prizeOrder: params.prize.urutan,
    participantId: params.participant.id,
    nomorRangka: params.participant.nomorRangka,
    nama: params.participant.nama,
    nomorHp: params.participant.nomorHp,
    status: 'won',
    drawnAt: Date.now(),
  };

  await db.transaction('rw', db.participants, db.records, async () => {
    await db.participants.update(params.participant.id, { status: 'won' });
    await db.records.put(record);
  });

  return record;
}

export async function resetWinnerDecision(
  recordId: string,
  mode: 'forfeit' | 'return_to_pool'
): Promise<void> {
  await db.transaction('rw', db.participants, db.records, async () => {
    const rec = await db.records.get(recordId);
    if (!rec) return;

    if (mode === 'forfeit') {
      await db.records.update(recordId, { status: 'forfeited' });
      await db.participants.update(rec.participantId, { status: 'forfeited' });
    } else {
      await db.records.delete(recordId);
      await db.participants.update(rec.participantId, { status: 'eligible' });
    }
  });
}

export async function resetTotalEventDraw(wipeMasterData: boolean): Promise<void> {
  await db.transaction('rw', db.participants, db.prizes, db.records, async () => {
    await db.records.clear();
    if (wipeMasterData) {
      await db.participants.clear();
      await db.prizes.clear();
    } else {
      await db.participants.toCollection().modify({ status: 'eligible' });
    }
  });
}

export async function exportBackupData(): Promise<BackupArchive> {
  const [participants, prizes, events, records] = await Promise.all([
    db.participants.toArray(),
    db.prizes.toArray(),
    db.events.toArray(),
    db.records.toArray(),
  ]);
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    participants,
    prizes,
    events,
    records,
  };
}

export async function restoreBackupData(archive: BackupArchive): Promise<void> {
  await db.transaction('rw', db.participants, db.prizes, db.events, db.records, async () => {
    await Promise.all([
      db.participants.clear(),
      db.prizes.clear(),
      db.events.clear(),
      db.records.clear(),
    ]);
    if (archive.participants?.length) await db.participants.bulkPut(archive.participants);
    if (archive.prizes?.length) await db.prizes.bulkPut(archive.prizes);
    if (archive.events?.length) await db.events.bulkPut(archive.events);
    if (archive.records?.length) await db.records.bulkPut(archive.records);
  });
  await ensureSeedEvent();
}
