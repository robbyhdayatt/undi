import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  RotateCcw,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { resetTotalEventDraw } from '../../db/storage';
import { downloadJsonBackup, importJsonBackup } from '../../services/backup';
import { exportDrawReportExcel } from '../../services/excel';
import type { DrawRecord, DrawRecordStatus, EventConfig, Participant, Prize } from '../../types/domain';
import { ConfirmDangerModal } from '../../components/ui/ConfirmDangerModal';

interface ReportsPanelProps {
  records: DrawRecord[];
  participants: Participant[];
  prizes: Prize[];
  activeEvent: EventConfig;
  isDrawingActive: boolean;
  onAfterResetOrRestore: () => Promise<void>;
}

export const ReportsPanel: React.FC<ReportsPanelProps> = ({
  records,
  participants,
  prizes,
  activeEvent,
  isDrawingActive,
  onAfterResetOrRestore,
}) => {
  const restoreInputRef = useRef<HTMLInputElement | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | DrawRecordStatus>('all');
  const [prizeFilter, setPrizeFilter] = useState<string>('all');

  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [wipeMasterData, setWipeMasterData] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const summary = useMemo(() => {
    const won = records.filter((r) => r.status === 'won').length;
    const forfeited = records.filter((r) => r.status === 'forfeited').length;
    const totalQuota = prizes.reduce((acc, p) => acc + p.jumlah, 0);
    const eligible = participants.filter((p) => p.status === 'eligible').length;
    return { won, forfeited, totalQuota, eligible };
  }, [records, prizes, participants]);

  const sortedRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...records]
      .filter((r) => {
        if (statusFilter !== 'all' && r.status !== statusFilter) return false;
        if (prizeFilter !== 'all' && r.prizeId !== prizeFilter) return false;
        if (!q) return true;
        return (
          r.nomorRangka.toLowerCase().includes(q) ||
          r.nama.toLowerCase().includes(q) ||
          r.nomorHp.toLowerCase().includes(q) ||
          r.prizeName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.prizeOrder - b.prizeOrder || a.drawnAt - b.drawnAt);
  }, [records, statusFilter, prizeFilter, searchQuery]);

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const archive = await importJsonBackup(file);
      await onAfterResetOrRestore();
      setFeedbackMsg({
        kind: 'ok',
        text: `Backup berhasil dipulihkan (${archive.participants.length} peserta, ${archive.prizes.length} hadiah, ${archive.records.length} riwayat undian).`,
      });
    } catch (err) {
      setFeedbackMsg({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Gagal memulihkan file backup.',
      });
    }
  };

  const handleConfirmTotalReset = async () => {
    await resetTotalEventDraw(wipeMasterData);
    setResetModalOpen(false);
    setWipeMasterData(false);
    await onAfterResetOrRestore();
    setFeedbackMsg({
      kind: 'ok',
      text: wipeMasterData
        ? 'Seluruh hasil undian, data peserta, dan daftar hadiah telah dibersihkan.'
        : 'Seluruh hasil undian telah direset dan semua peserta kembali ke status Siap Diundi.',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header & Export / Backup / Reset Controls */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#DDD8CE] pb-5 lg:flex-row lg:items-end">
        <div>
          <h2 className="text-2xl font-bold text-[#1A1815]">Laporan Rekap Undian & Cadangan Data</h2>
          <p className="mt-1 max-w-[68ch] text-sm text-[#524D45]">
            Lihat seluruh riwayat pemenang sah maupun peserta yang gugur, export laporan akhir ke Excel, simpan file cadangan JSON, atau lakukan reset total event.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => exportDrawReportExcel(records, activeEvent.name)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#136F4A] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0E583A]"
          >
            <FileSpreadsheet className="h-4 w-4" strokeWidth={1.75} />
            <span>Export Rekap Excel</span>
          </button>

          <button
            type="button"
            onClick={() => downloadJsonBackup(activeEvent.name)}
            className="inline-flex items-center gap-2 rounded-lg border border-[#C5BEB0] bg-white px-3.5 py-2 text-sm font-semibold text-[#1A1815] transition-colors hover:bg-[#ECE9E1]"
          >
            <Download className="h-4 w-4" strokeWidth={1.75} />
            <span>Backup JSON</span>
          </button>

          <input
            ref={restoreInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleRestoreFile}
            className="hidden"
          />
          <button
            type="button"
            disabled={isDrawingActive}
            onClick={() => restoreInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-[#C5BEB0] bg-white px-3.5 py-2 text-sm font-semibold text-[#1A1815] transition-colors hover:bg-[#ECE9E1] disabled:opacity-45"
          >
            <Upload className="h-4 w-4" strokeWidth={1.75} />
            <span>Restore JSON</span>
          </button>

          <button
            type="button"
            disabled={isDrawingActive}
            onClick={() => {
              setWipeMasterData(false);
              setResetModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2 text-sm font-semibold text-[#B91C1C] transition-colors hover:bg-[#FEE2E2] disabled:opacity-45"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
            <span>Reset Total Event</span>
          </button>
        </div>
      </div>

      {feedbackMsg && (
        <div
          className={`flex items-center justify-between rounded-lg border px-4 py-3 text-sm font-medium ${
            feedbackMsg.kind === 'ok'
              ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
              : 'border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B]'
          }`}
        >
          <span>{feedbackMsg.text}</span>
          <button
            type="button"
            onClick={() => setFeedbackMsg(null)}
            aria-label="Tutup notifikasi"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      )}

      {/* Report Table Container */}
      <div
        className="rounded-xl border border-[#DDD8CE] bg-white"
        style={{ boxShadow: 'var(--shadow-panel)' }}
      >
        {/* Summary Ledger & Filters */}
        <div className="flex flex-col justify-between gap-3 border-b border-[#DDD8CE] px-5 py-4 lg:flex-row lg:items-center">
          <div className="tabular-nums flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
            <span className="font-bold text-[#1A1815]">
              Pemenang Sah: {summary.won} / {summary.totalQuota} Hadiah
            </span>
            <span className="text-[#B91C1C]">Gugur / Hangus: {summary.forfeited}</span>
            <span className="text-[#524D45]">Sisa Peserta Eligible: {summary.eligible}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[220px] flex-1 sm:flex-initial">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#524D45]"
                strokeWidth={1.75}
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari pemenang atau hadiah..."
                className="w-full rounded-lg border border-[#C5BEB0] bg-[#F5F3EE]/60 py-1.5 pr-3 pl-9 text-sm text-[#1A1815] placeholder:text-[#524D45]"
              />
            </div>

            <select
              value={prizeFilter}
              onChange={(e) => setPrizeFilter(e.target.value)}
              aria-label="Filter berdasarkan hadiah"
              className="rounded-lg border border-[#C5BEB0] bg-white px-3 py-1.5 text-sm font-medium text-[#1A1815]"
            >
              <option value="all">Semua Hadiah</option>
              {[...prizes]
                .sort((a, b) => a.urutan - b.urutan)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    #{p.urutan} — {p.namaHadiah}
                  </option>
                ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | DrawRecordStatus)}
              aria-label="Filter status pemenang"
              className="rounded-lg border border-[#C5BEB0] bg-white px-3 py-1.5 text-sm font-medium text-[#1A1815]"
            >
              <option value="all">Semua Status</option>
              <option value="won">Pemenang Sah</option>
              <option value="forfeited">Gugur / Hangus</option>
            </select>
          </div>
        </div>

        {records.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <h3 className="text-base font-bold text-[#1A1815]">Belum Ada Riwayat Undian</h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-[#524D45]">
              Setiap pemenang yang ditetapkan maupun yang dinyatakan gugur dari menu Kontrol Undian akan tercatat otomatis di sini.
            </p>
          </div>
        ) : (
          <div className="max-h-[540px] overflow-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="sticky top-0 z-10 border-b border-[#DDD8CE] bg-[#F5F3EE] text-xs font-semibold text-[#524D45]">
                <tr>
                  <th className="w-14 px-5 py-3">No</th>
                  <th className="px-4 py-3">Hadiah</th>
                  <th className="px-4 py-3">Nomor Rangka</th>
                  <th className="px-4 py-3">Nama Peserta</th>
                  <th className="px-4 py-3">Nomor HP</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3">Waktu Undi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE9E1]">
                {sortedRecords.map((rec, idx) => (
                  <tr key={rec.id} className="transition-colors hover:bg-[#F5F3EE]/60">
                    <td className="tabular-nums px-5 py-3 text-[#524D45]">{idx + 1}</td>
                    <td className="px-4 py-3">
                      <span className="font-mono-tabular mr-1.5 rounded bg-[#ECE9E1] px-1.5 py-0.5 text-xs font-bold text-[#1A1815]">
                        #{rec.prizeOrder}
                      </span>
                      <span className="font-semibold text-[#1A1815]">{rec.prizeName}</span>
                    </td>
                    <td className="font-mono-tabular px-4 py-3 font-semibold text-[#1A1815]">
                      {rec.nomorRangka}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#1A1815]">{rec.nama}</td>
                    <td className="font-mono-tabular px-4 py-3 text-[#524D45]">{rec.nomorHp}</td>
                    <td className="px-4 py-3">
                      {rec.status === 'won' ? (
                        <span className="inline-flex rounded-md border border-[#A7F3D0] bg-[#ECFDF5] px-2 py-0.5 text-xs font-semibold text-[#065F46]">
                          Sah (Menang)
                        </span>
                      ) : (
                        <span className="inline-flex rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 text-xs font-semibold text-[#991B1B]">
                          Gugur / Hangus
                        </span>
                      )}
                    </td>
                    <td className="tabular-nums px-5 py-3 text-xs text-[#524D45]">
                      {new Date(rec.drawnAt).toLocaleString('id-ID')}
                    </td>
                  </tr>
                ))}
                {sortedRecords.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-sm text-[#524D45]">
                      Tidak ditemukan data rekap sesuai filter yang dipilih.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDangerModal
        open={resetModalOpen}
        title="Reset Total Event"
        description="Seluruh rekapan pemenang dan riwayat peserta gugur akan dihapus, sehingga semua peserta kembali ke status Siap Diundi untuk pengundian baru. Disarankan melakukan Export Excel atau Backup JSON terlebih dahulu."
        confirmWord="RESET"
        confirmButtonLabel="Reset Total Sekarang"
        extraOption={{
          label: 'Sekaligus hapus seluruh daftar peserta dan daftar hadiah hingga bersih',
          checked: wipeMasterData,
          onChange: setWipeMasterData,
        }}
        onCancel={() => setResetModalOpen(false)}
        onConfirm={handleConfirmTotalReset}
      />
    </div>
  );
};
