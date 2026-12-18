import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Gift,
  ListChecks,
  Play,
  RotateCcw,
  Square,
  Timer,
  UserX,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { stageAudio, type WinnerSoundPreset } from '../../services/audio';
import type {
  ActivePrizeSnapshot,
  DrawPhase,
  DrawRecord,
  Prize,
  WinnerSnapshot,
} from '../../types/domain';

interface DrawControlPanelProps {
  sortedPrizes: Prize[];
  selectedPrize: Prize | null;
  activePrizeSnapshot: ActivePrizeSnapshot | null;
  records: DrawRecord[];
  eligibleCount: number;
  totalParticipantsCount: number;
  phase: DrawPhase;
  rollingNomorRangka: string;
  winner: WinnerSnapshot | null;
  nextPrize: Prize | null;
  canStartDraw: boolean;
  stopDelayMs: number;
  onChangeStopDelayMs: (ms: number) => void;
  displayConnected: boolean;
  onOpenDisplay: () => void;
  onSelectPrize: (prizeId: string) => void;
  onStartDraw: () => void;
  onStopDraw: () => void;
  onResetWinner: (recordId: string, mode: 'forfeit' | 'return_to_pool') => Promise<void>;
  onStandby: () => void;
  onShowRecap: () => void;
  onNextPrize: () => void;
  onNavigateTab: (tab: 'participants' | 'prizes') => void;
}

export const DrawControlPanel: React.FC<DrawControlPanelProps> = ({
  sortedPrizes,
  selectedPrize,
  activePrizeSnapshot,
  records,
  eligibleCount,
  totalParticipantsCount,
  phase,
  rollingNomorRangka,
  winner,
  nextPrize,
  canStartDraw,
  stopDelayMs,
  onChangeStopDelayMs,
  displayConnected,
  onOpenDisplay,
  onSelectPrize,
  onStartDraw,
  onStopDraw,
  onResetWinner,
  onStandby,
  onShowRecap,
  onNextPrize,
  onNavigateTab,
}) => {
  const [muted, setMuted] = useState(() => stageAudio.isMuted());
  const [winnerSound, setWinnerSound] = useState<WinnerSoundPreset>(() =>
    stageAudio.getWinnerPreset()
  );
  const [resetTargetRecord, setResetTargetRecord] = useState<DrawRecord | null>(null);

  const isBusy = phase === 'rolling' || phase === 'stopping';

  const currentPrizeWinners = useMemo(() => {
    if (!selectedPrize) return [];
    return records
      .filter((r) => r.prizeId === selectedPrize.id && r.status === 'won')
      .sort((a, b) => b.drawnAt - a.drawnAt);
  }, [records, selectedPrize]);

  const selectedPrizeIndex = useMemo(
    () => sortedPrizes.findIndex((p) => p.id === selectedPrize?.id),
    [sortedPrizes, selectedPrize]
  );

  // Spacebar shortcut & Escape modal close
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && resetTargetRecord) {
        setResetTargetRecord(null);
        return;
      }
      if (e.code !== 'Space' || e.repeat) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') {
        return;
      }
      if (resetTargetRecord) return;

      if (phase === 'rolling') {
        e.preventDefault();
        onStopDraw();
      } else if (canStartDraw) {
        e.preventDefault();
        onStartDraw();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, canStartDraw, onStartDraw, onStopDraw, resetTargetRecord]);

  const toggleMute = () => {
    const next = !muted;
    stageAudio.setMuted(next);
    setMuted(next);
  };

  const activeWinnerRecord = useMemo(() => {
    if (winner) {
      return records.find((r) => r.id === winner.recordId) ?? null;
    }
    return currentPrizeWinners[0] ?? null;
  }, [winner, records, currentPrizeWinners]);

  const displayRangka =
    phase === 'revealed' && winner
      ? winner.nomorRangka
      : phase === 'rolling' || phase === 'stopping'
        ? rollingNomorRangka || 'MH1••••••••••••••'
        : '• • • • • • • • • • • •';

  return (
    <div className="space-y-6">
      {/* Header & Sound / Shortcut Bar */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#DDD8CE] pb-5 lg:flex-row lg:items-end">
        <div>
          <h2 className="text-2xl font-bold text-[#1A1815]">Meja Kontrol Undian</h2>
          <p className="mt-1 max-w-[68ch] text-sm text-[#524D45]">
            Kendalikan jalannya pengundian secara langsung. Anda juga dapat menekan tombol{' '}
            <kbd className="font-mono-tabular rounded border border-[#C5BEB0] bg-white px-1.5 py-0.5 text-xs font-bold text-[#1A1815]">
              Space
            </kbd>{' '}
            pada keyboard untuk Mulai atau Stop undian mengikuti aba-aba MC.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 rounded-lg border border-[#C5BEB0] bg-white px-3 py-1.5 text-sm font-semibold text-[#1A1815]">
            <Timer className="h-4 w-4 text-[#524D45]" strokeWidth={1.75} />
            <label htmlFor="draw-stop-delay" className="text-xs font-semibold text-[#524D45]">
              Jeda Stop:
            </label>
            <select
              id="draw-stop-delay"
              disabled={isBusy}
              value={stopDelayMs}
              onChange={(e) => onChangeStopDelayMs(Number(e.target.value))}
              className="font-mono-tabular bg-transparent text-sm font-bold text-[#1A1815] focus:outline-none disabled:opacity-50"
            >
              <option value={0}>0 dtk (Langsung)</option>
              <option value={500}>0.5 dtk (Cepat)</option>
              <option value={1000}>1.0 dtk</option>
              <option value={1500}>1.5 dtk (Normal)</option>
              <option value={2500}>2.5 dtk (Dramatis)</option>
              <option value={4000}>4.0 dtk (Hadiah Utama)</option>
              <option value={6000}>6.0 dtk (Ekstra Lama)</option>
            </select>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#C5BEB0] bg-white px-3 py-1.5 text-sm font-semibold text-[#1A1815]">
            <label htmlFor="draw-winner-sound" className="text-xs font-semibold text-[#524D45]">
              Backsound:
            </label>
            <select
              id="draw-winner-sound"
              value={winnerSound}
              onChange={(e) => {
                const next = e.target.value as WinnerSoundPreset;
                stageAudio.setWinnerPreset(next);
                setWinnerSound(next);
              }}
              className="bg-transparent text-sm font-bold text-[#1A1815] focus:outline-none"
            >
              <option value="gala-fanfare">Fanfare Gala (3.8 dtk)</option>
              <option value="grand-orchestra">Perayaan Akbar (5.2 dtk)</option>
              <option value="festival-chime">Meriah Berkilau (4.2 dtk)</option>
              <option value="classic-short">Klasik Singkat (1.3 dtk)</option>
            </select>
            <button
              type="button"
              disabled={muted}
              onClick={() => stageAudio.playWinnerFanfare(winnerSound)}
              className="ml-1 rounded border border-[#C5BEB0] bg-[#F5F3EE] px-2 py-0.5 text-xs font-bold text-[#1A1815] hover:bg-[#ECE9E1] disabled:opacity-40"
              title="Putar contoh suara pemenang"
            >
              Tes
            </button>
          </div>

          <button
            type="button"
            onClick={toggleMute}
            className="inline-flex items-center gap-2 rounded-lg border border-[#C5BEB0] bg-white px-3.5 py-2 text-sm font-semibold text-[#1A1815] transition-colors hover:bg-[#ECE9E1]"
          >
            {muted ? (
              <>
                <VolumeX className="h-4 w-4 text-[#B91C1C]" strokeWidth={1.75} />
                <span>Suara: Mati</span>
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4 text-[#136F4A]" strokeWidth={1.75} />
                <span>Suara: Aktif</span>
              </>
            )}
          </button>

          {!displayConnected && (
            <button
              type="button"
              onClick={onOpenDisplay}
              className="inline-flex items-center gap-2 rounded-lg border border-[#D4AF37] bg-[#FEF9EC] px-3.5 py-2 text-sm font-semibold text-[#855F0E] transition-colors hover:bg-[#FDF0CC]"
            >
              <ExternalLink className="h-4 w-4" strokeWidth={1.75} />
              <span>Layar Utama Belum Dibuka — Klik untuk Buka</span>
            </button>
          )}
        </div>
      </div>

      {/* Readiness Alerts if participants or prizes are missing */}
      {(totalParticipantsCount === 0 || sortedPrizes.length === 0) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E7D59F] bg-[#FEF9EC] px-5 py-4 text-sm text-[#78540A]">
          <div>
            <p className="font-bold text-[#1A1815]">Persiapan Data Belum Lengkap</p>
            <p className="mt-0.5">
              {totalParticipantsCount === 0 && 'Daftar peserta masih kosong. '}
              {sortedPrizes.length === 0 && 'Daftar hadiah belum ditambahkan.'}
            </p>
          </div>
          <div className="flex gap-2">
            {totalParticipantsCount === 0 && (
              <button
                type="button"
                onClick={() => onNavigateTab('participants')}
                className="rounded-lg bg-[#1A1815] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#332F2A]"
              >
                Isi Data Peserta
              </button>
            )}
            {sortedPrizes.length === 0 && (
              <button
                type="button"
                onClick={() => onNavigateTab('prizes')}
                className="rounded-lg bg-[#1A1815] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#332F2A]"
              >
                Tambah Hadiah
              </button>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN: Active Prize Card & Prize Winner List */}
        <div
          className="rounded-xl border border-[#DDD8CE] bg-white p-5 lg:col-span-5"
          style={{ boxShadow: 'var(--shadow-panel)' }}
        >
          {/* Prize Selector */}
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="draw-prize-select" className="text-xs font-semibold text-[#524D45]">
              Hadiah yang Sedang Diundi
            </label>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={isBusy || selectedPrizeIndex <= 0}
                onClick={() => {
                  if (selectedPrizeIndex > 0) {
                    onSelectPrize(sortedPrizes[selectedPrizeIndex - 1].id);
                  }
                }}
                className="rounded-md border border-[#C5BEB0] p-1 text-[#1A1815] hover:bg-[#F5F3EE] disabled:opacity-35"
                title="Hadiah sebelumnya"
                aria-label="Hadiah sebelumnya"
              >
                <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                disabled={
                  isBusy ||
                  selectedPrizeIndex < 0 ||
                  selectedPrizeIndex >= sortedPrizes.length - 1
                }
                onClick={() => {
                  if (selectedPrizeIndex < sortedPrizes.length - 1) {
                    onSelectPrize(sortedPrizes[selectedPrizeIndex + 1].id);
                  }
                }}
                className="rounded-md border border-[#C5BEB0] p-1 text-[#1A1815] hover:bg-[#F5F3EE] disabled:opacity-35"
                title="Hadiah berikutnya"
                aria-label="Hadiah berikutnya"
              >
                <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          </div>

          <select
            id="draw-prize-select"
            disabled={isBusy || sortedPrizes.length === 0}
            value={selectedPrize?.id ?? ''}
            onChange={(e) => onSelectPrize(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-[#C5BEB0] bg-[#F5F3EE] px-3 py-2.5 text-sm font-bold text-[#1A1815] disabled:opacity-50"
          >
            {sortedPrizes.length === 0 && <option value="">Belum ada hadiah</option>}
            {sortedPrizes.map((p) => {
              const won = records.filter((r) => r.prizeId === p.id && r.status === 'won').length;
              return (
                <option key={p.id} value={p.id}>
                  Urutan #{p.urutan} — {p.namaHadiah} ({won}/{p.jumlah} Terundi)
                </option>
              );
            })}
          </select>

          {/* Prize Preview */}
          <div className="mt-4 flex flex-col items-center rounded-xl border border-[#DDD8CE] bg-[#F5F3EE]/65 p-5 text-center">
            {activePrizeSnapshot?.gambarDataUrl ? (
              <div className="flex h-44 w-full items-center justify-center overflow-hidden rounded-lg bg-white p-3">
                <img
                  src={activePrizeSnapshot.gambarDataUrl}
                  alt={activePrizeSnapshot.namaHadiah}
                  className="max-h-full max-w-full object-contain"
                />
              </div>
            ) : (
              <div className="flex h-36 w-full items-center justify-center rounded-lg bg-white text-[#9A7213]">
                <Gift className="h-12 w-12" strokeWidth={1.5} />
              </div>
            )}

            <h3 className="mt-3 text-lg font-bold text-[#1A1815]">
              {activePrizeSnapshot ? activePrizeSnapshot.namaHadiah : 'Pilih Hadiah Terlebih Dahulu'}
            </h3>

            {activePrizeSnapshot && (
              <div className="tabular-nums mt-1.5 inline-flex items-center gap-2 rounded-full border border-[#C5BEB0] bg-white px-3 py-1 text-xs font-semibold text-[#1A1815]">
                <span>Urutan #{activePrizeSnapshot.urutan}</span>
                <span>·</span>
                <span
                  className={
                    activePrizeSnapshot.wonCount >= activePrizeSnapshot.jumlah
                      ? 'text-[#136F4A]'
                      : 'text-[#9A7213]'
                  }
                >
                  Terundi {activePrizeSnapshot.wonCount} dari {activePrizeSnapshot.jumlah} Unit
                </span>
              </div>
            )}
          </div>

          {/* List of Winners for THIS Prize (each can be individually reset!) */}
          <div className="mt-5 border-t border-[#ECE9E1] pt-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-[#1A1815]">Pemenang pada Hadiah Ini</h4>
              <span className="tabular-nums text-xs font-semibold text-[#524D45]">
                {currentPrizeWinners.length} Pemenang
              </span>
            </div>

            {currentPrizeWinners.length === 0 ? (
              <p className="mt-2 text-xs text-[#524D45]">
                Belum ada pemenang terpilih untuk hadiah ini.
              </p>
            ) : (
              <ul className="mt-2.5 max-h-56 divide-y divide-[#ECE9E1] overflow-y-auto rounded-lg border border-[#DDD8CE]">
                {currentPrizeWinners.map((rec) => (
                  <li
                    key={rec.id}
                    className="flex items-center justify-between gap-3 bg-white px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-[#1A1815]">{rec.nama}</p>
                      <p className="font-mono-tabular truncate text-[#524D45]">
                        {rec.nomorRangka} · {rec.nomorHp}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setResetTargetRecord(rec)}
                      className="shrink-0 rounded-md border border-[#FCA5A5] bg-[#FEF2F2] px-2.5 py-1 font-semibold text-[#B91C1C] transition-colors hover:bg-[#FEE2E2] disabled:opacity-40"
                    >
                      Reset
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Live Lottery Monitor & Primary Controls */}
        <div
          className="rounded-xl border border-[#DDD8CE] bg-white p-6 lg:col-span-7"
          style={{ boxShadow: 'var(--shadow-panel)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#C5BEB0] bg-[#F5F3EE] px-3 py-1 text-xs font-semibold text-[#1A1815]">
              <span
                className={`h-2 w-2 rounded-full ${
                  phase === 'rolling' || phase === 'stopping'
                    ? 'animate-ping bg-[#B91C1C]'
                    : phase === 'revealed'
                      ? 'bg-[#136F4A]'
                      : 'bg-[#9A7213]'
                }`}
              />
              <span>
                {phase === 'rolling'
                  ? 'Sedang Mengacak Nomor Rangka'
                  : phase === 'stopping'
                    ? 'Mengunci Pemenang...'
                    : phase === 'revealed'
                      ? 'Pemenang Terpilih'
                      : 'Standby — Siap Mengundi'}
              </span>
            </div>

            <span className="tabular-nums text-xs font-semibold text-[#524D45]">
              Peserta Siap Diundi: <strong className="text-[#1A1815]">{eligibleCount}</strong> dari{' '}
              {totalParticipantsCount}
            </span>
          </div>

          {/* Operator Lotre Undian Display */}
          <div className="mt-5 rounded-2xl border border-[#2A2620] bg-[#141310] p-6 text-center text-[#FAF8F5]">
            <p className="text-xs font-semibold text-[#D6CEBF]">
              {activePrizeSnapshot ? activePrizeSnapshot.namaHadiah : 'Lotre Undian'}
            </p>

            <div className="mt-3 flex min-h-[88px] items-center justify-center rounded-xl border border-[#D4AF37]/35 bg-white/[0.04] px-4 py-4">
              <span
                className={`font-mono-tabular break-all text-2xl font-bold tracking-wider sm:text-4xl ${
                  phase === 'revealed' ? 'text-[#E5C158]' : 'text-[#FAF8F5]'
                }`}
              >
                {displayRangka}
              </span>
            </div>

            <div className="mt-4 flex min-h-[72px] flex-col items-center justify-center">
              {phase === 'revealed' && winner ? (
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5C158]">
                    <Award className="h-4 w-4" strokeWidth={2} />
                    <span>Pemenang Sah</span>
                  </div>
                  <p className="text-2xl font-extrabold text-white sm:text-3xl">{winner.nama}</p>
                  <p className="font-mono-tabular text-xs text-[#D6CEBF]">
                    No. HP (Khusus Operator): {winner.nomorHp}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-[#D6CEBF]">
                  {phase === 'rolling'
                    ? 'Tekan tombol STOP UNDI saat MC memberi aba-aba berhenti'
                    : phase === 'stopping'
                      ? 'Memperlambat putaran lotre...'
                      : 'Tekan tombol MULAI UNDI untuk memutar nomor rangka'}
                </p>
              )}
            </div>
          </div>

          {/* Quota Full & Stage Call-Up Controls */}
          {activePrizeSnapshot &&
            activePrizeSnapshot.wonCount >= activePrizeSnapshot.jumlah &&
            phase !== 'rolling' &&
            phase !== 'stopping' && (
              <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3.5 text-xs text-[#065F46] sm:flex-row sm:items-center">
                <div>
                  <p className="font-bold">
                    Hadiah &ldquo;{activePrizeSnapshot.namaHadiah}&rdquo; Selesai Diundi (
                    {activePrizeSnapshot.wonCount}/{activePrizeSnapshot.jumlah})
                  </p>
                  <p className="mt-0.5">
                    {phase === 'prize_recap'
                      ? 'Rekap pemenang sedang tampil di Layar Utama untuk dipanggil ke panggung.'
                      : 'Klik Tampilkan Rekap jika ingin menampilkan daftar pemenang ke Layar Utama.'}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {phase !== 'prize_recap' && (
                    <button
                      type="button"
                      onClick={onShowRecap}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#136F4A] bg-white px-3 py-2 font-bold text-[#136F4A] transition-colors hover:bg-[#D1FAE5]"
                    >
                      <ListChecks className="h-4 w-4" strokeWidth={2} />
                      <span>Tampilkan Rekap</span>
                    </button>
                  )}
                  {nextPrize && (
                    <button
                      type="button"
                      onClick={onNextPrize}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A1815] px-3.5 py-2 font-bold text-white transition-colors hover:bg-[#332F2A]"
                    >
                      <span>Lanjut: {nextPrize.namaHadiah}</span>
                      <ArrowRight className="h-4 w-4" strokeWidth={2} />
                    </button>
                  )}
                </div>
              </div>
            )}

          {/* Primary Action Buttons: Mulai Undi, Stop Undi, Reset Undian */}
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <button
              type="button"
              disabled={!canStartDraw}
              onClick={onStartDraw}
              className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#136F4A] px-5 py-4 text-base font-bold text-white transition-colors hover:bg-[#0E583A] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Play className="h-5 w-5 fill-current" strokeWidth={1.75} />
              <span>Mulai Undi</span>
            </button>

            <button
              type="button"
              disabled={phase !== 'rolling'}
              onClick={onStopDraw}
              className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#B91C1C] px-5 py-4 text-base font-bold text-white transition-colors hover:bg-[#991B1B] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Square className="h-5 w-5 fill-current" strokeWidth={1.75} />
              <span>Stop Undi</span>
            </button>

            <button
              type="button"
              disabled={isBusy || !activeWinnerRecord}
              onClick={() => {
                if (activeWinnerRecord) {
                  setResetTargetRecord(activeWinnerRecord);
                }
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#C5BEB0] bg-white px-5 py-4 text-base font-bold text-[#1A1815] transition-colors hover:bg-[#ECE9E1] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <RotateCcw className="h-5 w-5" strokeWidth={1.75} />
              <span>Reset Undian</span>
            </button>
          </div>

          {(phase === 'revealed' || phase === 'prize_recap') && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              {currentPrizeWinners.length > 0 && phase !== 'prize_recap' ? (
                <button
                  type="button"
                  onClick={onShowRecap}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#136F4A] underline hover:text-[#0E583A]"
                >
                  <ListChecks className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Tampilkan Rekap Pemenang Hadiah Ini di Layar Utama</span>
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={onStandby}
                className="text-xs font-semibold text-[#524D45] underline hover:text-[#1A1815]"
              >
                Bersihkan Layar ke Mode Standby (Simpan Pemenang)
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Two-Mode Winner Reset Dialog (Hangus/Gugur vs Ulangi/Kembali ke Pool) */}
      {resetTargetRecord && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A1815]/60 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-winner-title"
        >
          <div
            className="w-full max-w-lg rounded-xl border border-[#DDD8CE] bg-white p-6"
            style={{ boxShadow: 'var(--shadow-elevated)' }}
          >
            <h3 id="reset-winner-title" className="text-lg font-bold text-[#1A1815]">
              Reset Pemenang pada Hadiah Ini
            </h3>
            <p className="mt-1.5 text-sm text-[#524D45]">
              Pilih alasan pembatalan untuk{' '}
              <strong className="text-[#1A1815]">{resetTargetRecord.nama}</strong> (
              <span className="font-mono-tabular font-semibold text-[#1A1815]">
                {resetTargetRecord.nomorRangka}
              </span>
              ) pada hadiah <strong className="text-[#1A1815]">{resetTargetRecord.prizeName}</strong>:
            </p>

            <div className="mt-4 space-y-3">
              <button
                type="button"
                onClick={async () => {
                  const id = resetTargetRecord.id;
                  setResetTargetRecord(null);
                  await onResetWinner(id, 'forfeit');
                }}
                className="flex w-full items-start gap-3.5 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-4 text-left transition-colors hover:bg-[#FEE2E2]"
              >
                <UserX className="mt-0.5 h-5 w-5 shrink-0 text-[#B91C1C]" strokeWidth={1.75} />
                <div>
                  <p className="text-sm font-bold text-[#991B1B]">
                    1. Gugur / Tidak Hadir (Hangus)
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#7F1D1D]">
                    Peserta tidak dapat menang lagi pada event ini dan tetap tercatat sebagai Gugur di menu Report. Kuota hadiah dibuka kembali untuk diundi ulang.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={async () => {
                  const id = resetTargetRecord.id;
                  setResetTargetRecord(null);
                  await onResetWinner(id, 'return_to_pool');
                }}
                className="flex w-full items-start gap-3.5 rounded-xl border border-[#C5BEB0] bg-[#F5F3EE] p-4 text-left transition-colors hover:bg-[#ECE9E1]"
              >
                <RotateCcw className="mt-0.5 h-5 w-5 shrink-0 text-[#1A1815]" strokeWidth={1.75} />
                <div>
                  <p className="text-sm font-bold text-[#1A1815]">
                    2. Ulangi (Kembalikan ke Daftar Peserta)
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#524D45]">
                    Batalkan pencatatan karena kesalahan teknis/salah tekan. Peserta dikembalikan ke status Siap Diundi dan kuota hadiah dibuka kembali.
                  </p>
                </div>
              </button>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setResetTargetRecord(null)}
                className="rounded-lg border border-[#C5BEB0] bg-white px-4 py-2 text-sm font-semibold text-[#1A1815] hover:bg-[#F5F3EE]"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
