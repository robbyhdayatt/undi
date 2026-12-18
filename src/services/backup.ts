import { exportBackupData, restoreBackupData } from '../db/storage';
import type { BackupArchive } from '../types/domain';

export async function downloadJsonBackup(eventName: string): Promise<void> {
  const archive = await exportBackupData();
  const blob = new Blob([JSON.stringify(archive, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const safeName = eventName.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 30) || 'Undian';
  const dateStr = new Date().toISOString().slice(0, 10);

  const a = document.createElement('a');
  a.href = url;
  a.download = `Backup_Data_Undian_${safeName}_${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function importJsonBackup(file: File): Promise<BackupArchive> {
  const text = await file.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('File backup JSON rusak atau tidak valid.');
  }

  if (
    !parsed ||
    typeof parsed !== 'object' ||
    !('version' in parsed) ||
    !Array.isArray((parsed as BackupArchive).participants)
  ) {
    throw new Error('Format file backup tidak sesuai dengan aplikasi undian ini.');
  }

  const archive = parsed as BackupArchive;
  await restoreBackupData(archive);
  return archive;
}
