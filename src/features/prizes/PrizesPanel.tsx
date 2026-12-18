import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Gift,
  ImagePlus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { createId, db } from '../../db/storage';
import { optimizeImageFile } from '../../services/image';
import type { DrawRecord, Prize } from '../../types/domain';

interface PrizesPanelProps {
  prizes: Prize[];
  records: DrawRecord[];
  isDrawingActive: boolean;
  onRefresh: () => Promise<void>;
}

export const PrizesPanel: React.FC<PrizesPanelProps> = ({
  prizes,
  records,
  isDrawingActive,
  onRefresh,
}) => {
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [namaHadiah, setNamaHadiah] = useState('');
  const [jumlah, setJumlah] = useState<number>(1);
  const [urutan, setUrutan] = useState<number>(prizes.length + 1);
  const [gambarDataUrl, setGambarDataUrl] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isReordering, setIsReordering] = useState(false);

  const sortedPrizes = useMemo(
    () => [...prizes].sort((a, b) => a.urutan - b.urutan || a.createdAt - b.createdAt),
    [prizes]
  );

  const wonCountByPrize = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of records) {
      if (r.status === 'won') {
        map.set(r.prizeId, (map.get(r.prizeId) ?? 0) + 1);
      }
    }
    return map;
  }, [records]);

  const resetForm = (nextOrder?: number) => {
    setEditingId(null);
    setNamaHadiah('');
    setJumlah(1);
    setUrutan(nextOrder ?? (sortedPrizes.at(-1)?.urutan ?? 0) + 1);
    setGambarDataUrl('');
    setErrorMsg(null);
  };

  const handleSelectEdit = (prize: Prize) => {
    setEditingId(prize.id);
    setNamaHadiah(prize.namaHadiah);
    setJumlah(prize.jumlah);
    setUrutan(prize.urutan);
    setGambarDataUrl(prize.gambarDataUrl);
    setErrorMsg(null);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/jpg'].includes(file.type)) {
      setErrorMsg('Format gambar hadiah harus berupa JPG, JPEG, atau PNG.');
      return;
    }

    try {
      const optimized = await optimizeImageFile(file, {
        maxWidth: 960,
        maxHeight: 960,
        quality: 0.88,
      });
      setGambarDataUrl(optimized);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memproses gambar hadiah.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanName = namaHadiah.trim();
    if (!cleanName) {
      setErrorMsg('Nama hadiah wajib diisi.');
      return;
    }
    const cleanQty = Math.max(1, Math.floor(Number(jumlah) || 1));
    const cleanOrder = Math.max(1, Math.floor(Number(urutan) || 1));

    if (editingId) {
      await db.prizes.update(editingId, {
        namaHadiah: cleanName,
        jumlah: cleanQty,
        urutan: cleanOrder,
        gambarDataUrl,
      });
    } else {
      await db.prizes.put({
        id: createId('prz'),
        namaHadiah: cleanName,
        jumlah: cleanQty,
        urutan: cleanOrder,
        gambarDataUrl,
        createdAt: Date.now(),
      });
    }

    await onRefresh();
    resetForm(cleanOrder + 1);
  };

  const handleDelete = async (prize: Prize) => {
    if (isDrawingActive) return;
    const won = wonCountByPrize.get(prize.id) ?? 0;
    const msg =
      won > 0
        ? `Hadiah "${prize.namaHadiah}" sudah memiliki ${won} pemenang tercatat. Tetap hapus dari daftar hadiah?`
        : `Hapus hadiah "${prize.namaHadiah}"?`;
    if (!window.confirm(msg)) return;
    await db.prizes.delete(prize.id);
    if (editingId === prize.id) resetForm();
    await onRefresh();
  };

  const handleSwapOrder = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (isReordering || targetIdx < 0 || targetIdx >= sortedPrizes.length) return;

    setIsReordering(true);
    try {
      const reordered = [...sortedPrizes];
      const [moved] = reordered.splice(index, 1);
      reordered.splice(targetIdx, 0, moved);

      await db.transaction('rw', db.prizes, async () => {
        await Promise.all(
          reordered.map((item, idx) => db.prizes.update(item.id, { urutan: idx + 1 }))
        );
      });
      await onRefresh();
    } finally {
      setIsReordering(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#DDD8CE] pb-5">
        <h2 className="text-2xl font-bold text-[#1A1815]">Manajemen Hadiah & Urutan Undian</h2>
        <p className="mt-1 max-w-[68ch] text-sm text-[#524D45]">
          Atur daftar hadiah, foto produk, kuota pemenang, dan urutan pengundian. Hadiah dengan jumlah lebih dari 1 unit akan diundi satu per satu sesuai kuotanya.
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Form Panel */}
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-[#DDD8CE] bg-white p-5 lg:col-span-5"
          style={{ boxShadow: 'var(--shadow-panel)' }}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#1A1815]">
              {editingId ? 'Edit Hadiah' : 'Tambah Hadiah Baru'}
            </h3>
            {editingId && (
              <button
                type="button"
                onClick={() => resetForm()}
                className="text-xs font-semibold text-[#524D45] underline hover:text-[#1A1815]"
              >
                Batal Edit
              </button>
            )}
          </div>

          {errorMsg && (
            <div className="mt-3 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#991B1B]">
              {errorMsg}
            </div>
          )}

          <div className="mt-4 space-y-4">
            <div>
              <label htmlFor="prz-name" className="block text-xs font-semibold text-[#524D45]">
                Nama Hadiah *
              </label>
              <input
                id="prz-name"
                type="text"
                required
                value={namaHadiah}
                onChange={(e) => setNamaHadiah(e.target.value)}
                placeholder="Contoh: 1 Unit Sepeda Motor Sport"
                className="mt-1 w-full rounded-lg border border-[#C5BEB0] bg-white px-3 py-2 text-sm text-[#1A1815] placeholder:text-[#6E685E]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="prz-qty" className="block text-xs font-semibold text-[#524D45]">
                  Jumlah Hadiah *
                </label>
                <input
                  id="prz-qty"
                  type="number"
                  min={1}
                  max={999}
                  required
                  value={jumlah}
                  onChange={(e) => setJumlah(Number(e.target.value))}
                  className="font-mono-tabular mt-1 w-full rounded-lg border border-[#C5BEB0] bg-white px-3 py-2 text-sm text-[#1A1815]"
                />
              </div>

              <div>
                <label htmlFor="prz-order" className="block text-xs font-semibold text-[#524D45]">
                  Urutan Pengundian *
                </label>
                <input
                  id="prz-order"
                  type="number"
                  min={1}
                  max={999}
                  required
                  value={urutan}
                  onChange={(e) => setUrutan(Number(e.target.value))}
                  className="font-mono-tabular mt-1 w-full rounded-lg border border-[#C5BEB0] bg-white px-3 py-2 text-sm text-[#1A1815]"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#524D45]">
                Gambar Hadiah (JPG / JPEG / PNG)
              </span>

              <input
                ref={imageInputRef}
                type="file"
                accept="image/png,image/jpeg,image/jpg"
                onChange={handleImageUpload}
                className="hidden"
              />

              {gambarDataUrl ? (
                <div className="relative mt-1.5 flex h-44 w-full items-center justify-center overflow-hidden rounded-lg border border-[#C5BEB0] bg-[#F5F3EE] p-3">
                  <img
                    src={gambarDataUrl}
                    alt="Preview hadiah"
                    className="max-h-full max-w-full object-contain"
                  />
                  <div className="absolute top-2 right-2 flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => imageInputRef.current?.click()}
                      className="rounded-md border border-[#C5BEB0] bg-white/95 px-2.5 py-1 text-xs font-semibold text-[#1A1815] hover:bg-white"
                    >
                      Ganti
                    </button>
                    <button
                      type="button"
                      onClick={() => setGambarDataUrl('')}
                      className="rounded-md bg-[#B91C1C] p-1 text-white hover:bg-[#991B1B]"
                      aria-label="Hapus gambar hadiah"
                    >
                      <X className="h-3.5 w-3.5" strokeWidth={2} />
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="mt-1.5 flex h-36 w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-[#C5BEB0] bg-[#F5F3EE]/60 text-sm font-medium text-[#524D45] transition-colors hover:border-[#1A1815] hover:bg-[#F5F3EE] hover:text-[#1A1815]"
                >
                  <ImagePlus className="h-6 w-6" strokeWidth={1.75} />
                  <span>Pilih Gambar Hadiah (PNG Transparan Disarankan)</span>
                </button>
              )}
            </div>
          </div>

          <div className="mt-5 flex justify-end gap-2">
            {editingId && (
              <button
                type="button"
                onClick={() => resetForm()}
                className="rounded-lg border border-[#C5BEB0] bg-white px-4 py-2 text-sm font-semibold text-[#1A1815] hover:bg-[#F5F3EE]"
              >
                Batal
              </button>
            )}
            <button
              type="submit"
              disabled={isDrawingActive}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1A1815] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#332F2A] disabled:opacity-50"
            >
              <Plus className="h-4 w-4" strokeWidth={1.75} />
              <span>{editingId ? 'Simpan Perubahan' : 'Simpan Hadiah'}</span>
            </button>
          </div>
        </form>

        {/* Prize Sequence List */}
        <div
          className="rounded-xl border border-[#DDD8CE] bg-white lg:col-span-7"
          style={{ boxShadow: 'var(--shadow-panel)' }}
        >
          <div className="flex items-center justify-between border-b border-[#DDD8CE] px-5 py-4">
            <h3 className="text-base font-bold text-[#1A1815]">Daftar Urutan Pengundian</h3>
            <span className="tabular-nums text-xs font-semibold text-[#524D45]">
              {sortedPrizes.length} Kategori Hadiah
            </span>
          </div>

          {sortedPrizes.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <Gift className="mx-auto h-8 w-8 text-[#6E685E]" strokeWidth={1.6} />
              <h4 className="mt-2 text-base font-bold text-[#1A1815]">Belum Ada Hadiah</h4>
              <p className="mx-auto mt-1 max-w-sm text-sm text-[#524D45]">
                Tambahkan hadiah beserta urutan pengundiannya melalui formulir di sebelah kiri.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#ECE9E1]">
              {sortedPrizes.map((prize, index) => {
                const won = wonCountByPrize.get(prize.id) ?? 0;
                const isDone = won >= prize.jumlah;

                return (
                  <li
                    key={prize.id}
                    className={`flex items-center gap-4 px-5 py-4 transition-colors ${
                      editingId === prize.id ? 'bg-[#FEF9EC]' : 'hover:bg-[#F5F3EE]/50'
                    }`}
                  >
                    {/* Order controls */}
                    <div className="flex flex-col items-center gap-1">
                      <button
                        type="button"
                        disabled={index === 0 || isDrawingActive || isReordering}
                        onClick={() => handleSwapOrder(index, -1)}
                        className="rounded p-1 text-[#524D45] hover:bg-[#ECE9E1] hover:text-[#1A1815] disabled:opacity-30"
                        aria-label="Naikkan urutan"
                      >
                        <ArrowUp className="h-3.5 w-3.5" strokeWidth={2} />
                      </button>
                      <span className="font-mono-tabular inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#C5BEB0] bg-[#F5F3EE] text-xs font-bold text-[#1A1815]">
                        {prize.urutan}
                      </span>
                      <button
                        type="button"
                        disabled={index === sortedPrizes.length - 1 || isDrawingActive || isReordering}
                        onClick={() => handleSwapOrder(index, 1)}
                        className="rounded p-1 text-[#524D45] hover:bg-[#ECE9E1] hover:text-[#1A1815] disabled:opacity-30"
                        aria-label="Turunkan urutan"
                      >
                        <ArrowDown className="h-3.5 w-3.5" strokeWidth={2} />
                      </button>
                    </div>

                    {/* Thumbnail */}
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#DDD8CE] bg-[#F5F3EE] p-1.5">
                      {prize.gambarDataUrl ? (
                        <img
                          src={prize.gambarDataUrl}
                          alt={prize.namaHadiah}
                          className="max-h-full max-w-full object-contain"
                        />
                      ) : (
                        <Gift className="h-6 w-6 text-[#6E685E]" strokeWidth={1.6} />
                      )}
                    </div>

                    {/* Details */}
                    <div className="min-w-0 flex-1">
                      <h4 className="truncate text-base font-bold text-[#1A1815]">
                        {prize.namaHadiah}
                      </h4>
                      <div className="tabular-nums mt-1 flex flex-wrap items-center gap-2.5 text-xs font-medium text-[#524D45]">
                        <span>Kuota: {prize.jumlah} Pemenang</span>
                        <span>·</span>
                        <span
                          className={
                            isDone ? 'font-semibold text-[#136F4A]' : 'font-semibold text-[#9A7213]'
                          }
                        >
                          Terundi: {won} / {prize.jumlah}
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={isDrawingActive}
                        onClick={() => handleSelectEdit(prize)}
                        className="rounded-lg p-2 text-[#524D45] transition-colors hover:bg-[#ECE9E1] hover:text-[#1A1815] disabled:opacity-40"
                        aria-label={`Edit ${prize.namaHadiah}`}
                      >
                        <Edit3 className="h-4 w-4" strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        disabled={isDrawingActive}
                        onClick={() => handleDelete(prize)}
                        className="rounded-lg p-2 text-[#B91C1C] transition-colors hover:bg-[#FEE2E2] disabled:opacity-40"
                        aria-label={`Hapus ${prize.namaHadiah}`}
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
