import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Edit3,
  FileSpreadsheet,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { createId, db, normalizeRangka } from '../../db/storage';
import {
  downloadParticipantTemplate,
  parseParticipantExcel,
  type ParsedParticipantImport,
} from '../../services/excel';
import type { Participant, ParticipantStatus } from '../../types/domain';
import { ConfirmDangerModal } from '../../components/ui/ConfirmDangerModal';

interface ParticipantsPanelProps {
  participants: Participant[];
  isDrawingActive: boolean;
  onRefresh: () => Promise<void>;
}

export const ParticipantsPanel: React.FC<ParticipantsPanelProps> = ({
  participants,
  isDrawingActive,
  onRefresh,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ParticipantStatus>('all');
  const [importSummary, setImportSummary] = useState<ParsedParticipantImport | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  // Single participant form (add / edit)
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nomorRangka, setNomorRangka] = useState('');
  const [nama, setNama] = useState('');
  const [nomorHp, setNomorHp] = useState('');

  // Danger modal for Delete All
  const [deleteAllOpen, setDeleteAllOpen] = useState(false);

  const counts = useMemo(() => {
    let eligible = 0;
    let won = 0;
    let forfeited = 0;
    for (const p of participants) {
      if (p.status === 'eligible') eligible++;
      else if (p.status === 'won') won++;
      else forfeited++;
    }
    return { total: participants.length, eligible, won, forfeited };
  }, [participants]);

  const filteredParticipants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return participants.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.nomorRangka.toLowerCase().includes(q) ||
        p.nama.toLowerCase().includes(q) ||
        p.nomorHp.toLowerCase().includes(q)
      );
    });
  }, [participants, searchQuery, statusFilter]);

  const handleExcelSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    setIsImporting(true);
    try {
      const parsed = await parseParticipantExcel(file, participants);
      if (parsed.validRows.length > 0) {
        await db.participants.bulkPut(parsed.validRows);
        await onRefresh();
      }
      setImportSummary(parsed);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal membaca file Excel.');
    } finally {
      setIsImporting(false);
    }
  };

  const openAddForm = () => {
    setEditingId(null);
    setNomorRangka('');
    setNama('');
    setNomorHp('');
    setErrorMsg(null);
    setFormOpen(true);
  };

  const openEditForm = (p: Participant) => {
    setEditingId(p.id);
    setNomorRangka(p.nomorRangka);
    setNama(p.nama);
    setNomorHp(p.nomorHp === '-' ? '' : p.nomorHp);
    setErrorMsg(null);
    setFormOpen(true);
  };

  const handleSaveSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanRangka = nomorRangka.trim().toUpperCase();
    const cleanNama = nama.trim();
    const cleanHp = nomorHp.trim() || '-';

    if (!cleanRangka || !cleanNama) {
      setErrorMsg('Nomor Rangka dan Nama wajib diisi.');
      return;
    }

    const key = normalizeRangka(cleanRangka);
    const conflict = participants.find(
      (p) => p.id !== editingId && normalizeRangka(p.nomorRangka) === key
    );
    if (conflict) {
      setErrorMsg(`Nomor Rangka "${cleanRangka}" sudah terdaftar atas nama ${conflict.nama}.`);
      return;
    }

    if (editingId) {
      await db.participants.update(editingId, {
        nomorRangka: cleanRangka,
        nama: cleanNama,
        nomorHp: cleanHp,
      });
    } else {
      await db.participants.put({
        id: createId('pst'),
        nomorRangka: cleanRangka,
        nama: cleanNama,
        nomorHp: cleanHp,
        status: 'eligible',
        createdAt: Date.now(),
      });
    }

    setFormOpen(false);
    await onRefresh();
  };

  const handleDeleteOne = async (p: Participant) => {
    if (isDrawingActive) return;
    if (!window.confirm(`Hapus peserta ${p.nama} (${p.nomorRangka})?`)) return;
    await db.participants.delete(p.id);
    await onRefresh();
  };

  const handleConfirmDeleteAll = async () => {
    await db.participants.clear();
    setDeleteAllOpen(false);
    setImportSummary(null);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      {/* Header & Primary Actions */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#DDD8CE] pb-5 lg:flex-row lg:items-end">
        <div>
          <h2 className="text-2xl font-bold text-[#1A1815]">Data Peserta Undian</h2>
          <p className="mt-1 max-w-[68ch] text-sm text-[#524D45]">
            Import daftar peserta dari Excel dengan kolom{' '}
            <span className="font-semibold text-[#1A1815]">Nomor Rangka</span>,{' '}
            <span className="font-semibold text-[#1A1815]">Nama</span>, dan{' '}
            <span className="font-semibold text-[#1A1815]">Nomor HP</span>, atau tambahkan peserta susulan secara manual.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={downloadParticipantTemplate}
            className="inline-flex items-center gap-2 rounded-lg border border-[#C5BEB0] bg-white px-3.5 py-2 text-sm font-semibold text-[#1A1815] transition-colors hover:bg-[#ECE9E1]"
          >
            <Download className="h-4 w-4" strokeWidth={1.75} />
            <span>Unduh Template Excel</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleExcelSelected}
            className="hidden"
          />
          <button
            type="button"
            disabled={isImporting || isDrawingActive}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#136F4A] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0E583A] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileSpreadsheet className="h-4 w-4" strokeWidth={1.75} />
            <span>{isImporting ? 'Memproses Excel...' : 'Import Excel'}</span>
          </button>

          <button
            type="button"
            disabled={isDrawingActive}
            onClick={openAddForm}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1A1815] px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#332F2A] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            <span>Tambah Manual</span>
          </button>

          {participants.length > 0 && (
            <button
              type="button"
              disabled={isDrawingActive}
              onClick={() => setDeleteAllOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2 text-sm font-semibold text-[#B91C1C] transition-colors hover:bg-[#FEE2E2] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" strokeWidth={1.75} />
              <span>Hapus Semua</span>
            </button>
          )}
        </div>
      </div>

      {/* Feedback Alerts */}
      {errorMsg && (
        <div className="flex items-center justify-between rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#991B1B]">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="rounded p-1 hover:bg-[#FEE2E2]"
            aria-label="Tutup pesan error"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      )}

      {importSummary && (
        <div className="flex items-start justify-between gap-4 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3.5 text-sm text-[#065F46]">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#136F4A]" strokeWidth={1.75} />
            <div>
              <p className="font-bold">
                Hasil Import: {importSummary.validRows.length} peserta baru berhasil ditambahkan.
              </p>
              <p className="tabular-nums mt-0.5 text-xs text-[#047857]">
                Duplikat di dalam file: {importSummary.duplicateInFileCount} · Sudah ada di database:{' '}
                {importSummary.duplicateInDbCount} · Baris tidak lengkap: {importSummary.invalidRowCount}
                {importSummary.sampleDuplicates.length > 0 &&
                  ` (Contoh dilewati: ${importSummary.sampleDuplicates.join(', ')})`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setImportSummary(null)}
            className="rounded p-1 text-[#065F46] hover:bg-[#D1FAE5]"
            aria-label="Tutup ringkasan import"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      )}

      {/* Inline Add / Edit Participant Drawer */}
      {formOpen && (
        <form
          onSubmit={handleSaveSingle}
          className="rounded-xl border border-[#C5BEB0] bg-white p-5"
          style={{ boxShadow: 'var(--shadow-panel)' }}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#1A1815]">
              {editingId ? 'Edit Data Peserta' : 'Tambah Peserta Manual'}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg p-1 text-[#524D45] hover:bg-[#ECE9E1]"
              aria-label="Tutup form peserta"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="pst-rangka" className="block text-xs font-semibold text-[#524D45]">
                Nomor Rangka *
              </label>
              <input
                id="pst-rangka"
                type="text"
                required
                value={nomorRangka}
                onChange={(e) => setNomorRangka(e.target.value)}
                placeholder="MH1JM5118PK102938"
                className="font-mono-tabular mt-1 w-full rounded-lg border border-[#C5BEB0] bg-white px-3 py-2 text-sm uppercase text-[#1A1815] placeholder:text-[#6E685E]"
              />
            </div>

            <div>
              <label htmlFor="pst-nama" className="block text-xs font-semibold text-[#524D45]">
                Nama Peserta *
              </label>
              <input
                id="pst-nama"
                type="text"
                required
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Budi Santoso"
                className="mt-1 w-full rounded-lg border border-[#C5BEB0] bg-white px-3 py-2 text-sm text-[#1A1815] placeholder:text-[#6E685E]"
              />
            </div>

            <div>
              <label htmlFor="pst-hp" className="block text-xs font-semibold text-[#524D45]">
                Nomor HP
              </label>
              <input
                id="pst-hp"
                type="text"
                value={nomorHp}
                onChange={(e) => setNomorHp(e.target.value)}
                placeholder="081234567890"
                className="font-mono-tabular mt-1 w-full rounded-lg border border-[#C5BEB0] bg-white px-3 py-2 text-sm text-[#1A1815] placeholder:text-[#6E685E]"
              />
            </div>
          </div>

          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg border border-[#C5BEB0] bg-white px-4 py-2 text-sm font-semibold text-[#1A1815] hover:bg-[#F5F3EE]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#1A1815] px-4 py-2 text-sm font-semibold text-white hover:bg-[#332F2A]"
            >
              Simpan Peserta
            </button>
          </div>
        </form>
      )}

      {/* Compact Ledger Strip + Search & Filter Bar */}
      <div
        className="rounded-xl border border-[#DDD8CE] bg-white"
        style={{ boxShadow: 'var(--shadow-panel)' }}
      >
        <div className="flex flex-col justify-between gap-3 border-b border-[#DDD8CE] px-5 py-4 md:flex-row md:items-center">
          <div className="tabular-nums flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
            <span className="font-bold text-[#1A1815]">Total: {counts.total}</span>
            <span className="text-[#136F4A]">Siap Diundi: {counts.eligible}</span>
            <span className="text-[#9A7213]">Sudah Menang: {counts.won}</span>
            <span className="text-[#B91C1C]">Gugur / Hangus: {counts.forfeited}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[240px] flex-1 sm:flex-initial">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#524D45]"
                strokeWidth={1.75}
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari rangka, nama, atau HP..."
                className="w-full rounded-lg border border-[#C5BEB0] bg-[#F5F3EE]/60 py-1.5 pr-3 pl-9 text-sm text-[#1A1815] placeholder:text-[#524D45]"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | ParticipantStatus)}
              aria-label="Filter status peserta"
              className="rounded-lg border border-[#C5BEB0] bg-white px-3 py-1.5 text-sm font-medium text-[#1A1815]"
            >
              <option value="all">Semua Status</option>
              <option value="eligible">Siap Diundi</option>
              <option value="won">Sudah Menang</option>
              <option value="forfeited">Gugur / Hangus</option>
            </select>
          </div>
        </div>

        {/* Table */}
        {participants.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <h3 className="text-base font-bold text-[#1A1815]">Belum Ada Data Peserta</h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-[#524D45]">
              Unduh template Excel terlebih dahulu, isi data Nomor Rangka, Nama, dan Nomor HP, lalu klik tombol Import Excel di kanan atas.
            </p>
          </div>
        ) : (
          <div className="max-h-[540px] overflow-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="sticky top-0 z-10 border-b border-[#DDD8CE] bg-[#F5F3EE] text-xs font-semibold text-[#524D45]">
                <tr>
                  <th className="w-14 px-5 py-3">No</th>
                  <th className="px-4 py-3">Nomor Rangka</th>
                  <th className="px-4 py-3">Nama Peserta</th>
                  <th className="px-4 py-3">Nomor HP</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="w-28 px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE9E1]">
                {filteredParticipants.map((p, idx) => (
                  <tr key={p.id} className="transition-colors hover:bg-[#F5F3EE]/60">
                    <td className="tabular-nums px-5 py-3 text-[#524D45]">{idx + 1}</td>
                    <td className="font-mono-tabular px-4 py-3 font-semibold text-[#1A1815]">
                      {p.nomorRangka}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#1A1815]">{p.nama}</td>
                    <td className="font-mono-tabular px-4 py-3 text-[#524D45]">{p.nomorHp}</td>
                    <td className="px-4 py-3">
                      {p.status === 'eligible' && (
                        <span className="inline-flex rounded-md border border-[#A7F3D0] bg-[#ECFDF5] px-2 py-0.5 text-xs font-semibold text-[#065F46]">
                          Siap Diundi
                        </span>
                      )}
                      {p.status === 'won' && (
                        <span className="inline-flex rounded-md border border-[#E7D59F] bg-[#FEF9EC] px-2 py-0.5 text-xs font-semibold text-[#855F0E]">
                          Menang
                        </span>
                      )}
                      {p.status === 'forfeited' && (
                        <span className="inline-flex rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 text-xs font-semibold text-[#991B1B]">
                          Gugur
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={isDrawingActive}
                          onClick={() => openEditForm(p)}
                          className="rounded-md p-1.5 text-[#524D45] transition-colors hover:bg-[#ECE9E1] hover:text-[#1A1815] disabled:opacity-40"
                          title="Edit peserta"
                          aria-label={`Edit ${p.nama}`}
                        >
                          <Edit3 className="h-4 w-4" strokeWidth={1.75} />
                        </button>
                        <button
                          type="button"
                          disabled={isDrawingActive}
                          onClick={() => handleDeleteOne(p)}
                          className="rounded-md p-1.5 text-[#B91C1C] transition-colors hover:bg-[#FEE2E2] disabled:opacity-40"
                          title="Hapus peserta"
                          aria-label={`Hapus ${p.nama}`}
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredParticipants.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-sm text-[#524D45]">
                      Tidak ada peserta yang cocok dengan pencarian &ldquo;{searchQuery}&rdquo;.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDangerModal
        open={deleteAllOpen}
        title="Hapus Seluruh Data Peserta"
        description={`Tindakan ini akan menghapus seluruh ${participants.length} data peserta dari penyimpanan lokal. Data yang sudah dihapus tidak dapat dikembalikan kecuali Anda memiliki file Excel atau Backup JSON.`}
        confirmWord="HAPUS"
        confirmButtonLabel="Hapus Seluruh Peserta"
        onCancel={() => setDeleteAllOpen(false)}
        onConfirm={handleConfirmDeleteAll}
      />
    </div>
  );
};
