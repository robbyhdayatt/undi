import * as XLSX from 'xlsx';
import { createId, normalizeRangka } from '../db/storage';
import type { DrawRecord, Participant } from '../types/domain';

export interface ParsedParticipantImport {
  validRows: Participant[];
  duplicateInFileCount: number;
  duplicateInDbCount: number;
  invalidRowCount: number;
  sampleDuplicates: string[];
}

export function downloadParticipantTemplate(): void {
  const sampleData = [
    {
      'Nomor Rangka': 'MH1JM5118PK102938',
      'Nama': 'Budi Santoso',
      'Nomor HP': '081234567890',
    },
    {
      'Nomor Rangka': 'MH1KF7115PK204811',
      'Nama': 'Siti Rahmawati',
      'Nomor HP': '081398765432',
    },
  ];

  const ws = XLSX.utils.json_to_sheet(sampleData);
  ws['!cols'] = [{ wch: 24 }, { wch: 28 }, { wch: 18 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Peserta');
  XLSX.writeFile(wb, 'Template_Import_Peserta_Undian.xlsx');
}

export async function parseParticipantExcel(
  file: File,
  existingParticipants: Participant[]
): Promise<ParsedParticipantImport> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error('File Excel tidak memiliki sheet.');
  }

  const sheet = workbook.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
  });

  if (rawRows.length === 0) {
    throw new Error('Sheet Excel kosong atau belum berisi baris data.');
  }

  const existingKeys = new Set(existingParticipants.map((p) => normalizeRangka(p.nomorRangka)));
  const seenInFile = new Set<string>();

  const validRows: Participant[] = [];
  let duplicateInFileCount = 0;
  let duplicateInDbCount = 0;
  let invalidRowCount = 0;
  const sampleDuplicates: string[] = [];

  const now = Date.now();

  rawRows.forEach((row, index) => {
    const nomorRangka = extractField(row, [
      'nomorrangka',
      'norangka',
      'rangka',
      'vin',
      'frame',
      'nomor_rangka',
    ]);
    const nama = extractField(row, ['nama', 'namapeserta', 'namalengkap', 'pemilik', 'customer']);
    const nomorHp = extractField(row, [
      'nomorhp',
      'nohp',
      'hp',
      'handphone',
      'nomorhandphone',
      'nohandphone',
      'mobilephone',
      'mobile',
      'phone',
      'telepon',
      'notelepon',
      'telp',
      'wa',
      'whatsapp',
      'nomor_hp',
    ]);

    if (!nomorRangka && !nama && !nomorHp) {
      return;
    }

    if (!nomorRangka || !nama) {
      invalidRowCount++;
      return;
    }

    const key = normalizeRangka(nomorRangka);
    if (seenInFile.has(key)) {
      duplicateInFileCount++;
      if (sampleDuplicates.length < 5) sampleDuplicates.push(nomorRangka);
      return;
    }

    if (existingKeys.has(key)) {
      duplicateInDbCount++;
      if (sampleDuplicates.length < 5) sampleDuplicates.push(nomorRangka);
      return;
    }

    seenInFile.add(key);
    validRows.push({
      id: createId('pst'),
      nomorRangka: nomorRangka.trim().toUpperCase(),
      nama: nama.trim(),
      nomorHp: nomorHp.trim() || '-',
      status: 'eligible',
      createdAt: now + index,
    });
  });

  return {
    validRows,
    duplicateInFileCount,
    duplicateInDbCount,
    invalidRowCount,
    sampleDuplicates,
  };
}

function extractField(row: Record<string, unknown>, aliases: string[]): string {
  for (const [rawKey, rawVal] of Object.entries(row)) {
    const normalizedKey = rawKey.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (aliases.some((alias) => normalizedKey === alias.replace(/[^a-z0-9]/g, '') || normalizedKey.includes(alias.replace(/[^a-z0-9]/g, '')))) {
      return String(rawVal ?? '').trim();
    }
  }
  return '';
}

export function exportDrawReportExcel(records: DrawRecord[], eventName: string): void {
  const sorted = [...records].sort((a, b) => a.prizeOrder - b.prizeOrder || a.drawnAt - b.drawnAt);

  const rows = sorted.map((rec, idx) => ({
    'No': idx + 1,
    'Event': rec.eventName,
    'Urutan Hadiah': rec.prizeOrder,
    'Nama Hadiah': rec.prizeName,
    'Nomor Rangka': rec.nomorRangka,
    'Nama Pemenang': rec.nama,
    'Nomor HP': rec.nomorHp,
    'Status': rec.status === 'won' ? 'SAH (MENANG)' : 'GUGUR / HANGUS',
    'Waktu Undi': new Date(rec.drawnAt).toLocaleString('id-ID'),
  }));

  const ws = XLSX.utils.json_to_sheet(
    rows.length > 0
      ? rows
      : [
          {
            'No': '-',
            'Event': eventName,
            'Urutan Hadiah': '-',
            'Nama Hadiah': 'Belum ada data pemenang',
            'Nomor Rangka': '-',
            'Nama Pemenang': '-',
            'Nomor HP': '-',
            'Status': '-',
            'Waktu Undi': '-',
          },
        ]
  );

  ws['!cols'] = [
    { wch: 6 },
    { wch: 26 },
    { wch: 14 },
    { wch: 26 },
    { wch: 24 },
    { wch: 26 },
    { wch: 18 },
    { wch: 18 },
    { wch: 22 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Rekap Undian');
  const safeName = eventName.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 32) || 'Event';
  const datePart = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `Rekap_Undian_${safeName}_${datePart}.xlsx`);
}
