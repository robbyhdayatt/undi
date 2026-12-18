import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { recordWinnerTransaction, resetWinnerDecision } from '../../db/storage';
import { stageAudio } from '../../services/audio';
import { stageSync } from '../../services/sync';
import type {
  ActivePrizeSnapshot,
  DrawPhase,
  DrawRecord,
  EventConfig,
  Participant,
  Prize,
  WinnerSnapshot,
} from '../../types/domain';

function pickCryptoRandomIndex(length: number): number {
  const buf = new Uint32Array(1);
  const maxUnbiased = Math.floor(0xffffffff / length) * length;
  let val = 0xffffffff;
  while (val >= maxUnbiased) {
    crypto.getRandomValues(buf);
    val = buf[0];
  }
  return val % length;
}

function scrambleFrameString(template: string): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789';
  const base = template.length >= 8 ? template : 'MH1JM5118PK102938';
  let out = '';
  for (let i = 0; i < base.length; i++) {
    const ch = base[i];
    if (ch === '-' || ch === ' ') {
      out += ch;
    } else if (i < 3) {
      out += ch;
    } else {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
  }
  return out;
}

interface UseLotteryControllerParams {
  participants: Participant[];
  prizes: Prize[];
  records: DrawRecord[];
  activeEvent: EventConfig;
  onRefreshData: () => Promise<void>;
}

const STOP_DELAY_STORAGE_KEY = 'undi_stop_delay_ms';

function readInitialStopDelay(): number {
  try {
    const raw = localStorage.getItem(STOP_DELAY_STORAGE_KEY);
    const num = raw !== null ? Number(raw) : 1500;
    if (Number.isFinite(num) && num >= 0 && num <= 8000) return num;
  } catch {
    // Ignore storage errors
  }
  return 1500;
}

export function useLotteryController({
  participants,
  prizes,
  records,
  activeEvent,
  onRefreshData,
}: UseLotteryControllerParams) {
  const sortedPrizes = useMemo(
    () => [...prizes].sort((a, b) => a.urutan - b.urutan || a.createdAt - b.createdAt),
    [prizes]
  );

  const [selectedPrizeId, setSelectedPrizeId] = useState<string>('');
  const [phase, setPhase] = useState<DrawPhase>('idle');
  const [rollingNomorRangka, setRollingNomorRangka] = useState<string>('');
  const [lockedCharCount, setLockedCharCount] = useState<number>(0);
  const [winner, setWinner] = useState<WinnerSnapshot | null>(null);
  const [confettiNonce, setConfettiNonce] = useState<number>(0);
  const [stopDelayMs, setStopDelayMsState] = useState<number>(readInitialStopDelay);

  const setStopDelayMs = useCallback((ms: number) => {
    const clamped = Math.max(0, Math.min(8000, Math.round(ms)));
    setStopDelayMsState(clamped);
    try {
      localStorage.setItem(STOP_DELAY_STORAGE_KEY, String(clamped));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const rollIntervalRef = useRef<number | null>(null);
  const stopTimersRef = useRef<number[]>([]);

  const eligibleParticipants = useMemo(
    () => participants.filter((p) => p.status === 'eligible'),
    [participants]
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

  // Keep selectedPrizeId pointing at a valid prize (prefer first incomplete prize initially)
  useEffect(() => {
    if (sortedPrizes.length === 0) {
      if (selectedPrizeId !== '') setSelectedPrizeId('');
      return;
    }
    const exists = sortedPrizes.some((p) => p.id === selectedPrizeId);
    if (!exists) {
      const firstIncomplete = sortedPrizes.find(
        (p) => (wonCountByPrize.get(p.id) ?? 0) < p.jumlah
      );
      setSelectedPrizeId((firstIncomplete ?? sortedPrizes[0]).id);
    }
  }, [sortedPrizes, selectedPrizeId, wonCountByPrize]);

  const selectedPrize = useMemo(
    () => sortedPrizes.find((p) => p.id === selectedPrizeId) ?? null,
    [sortedPrizes, selectedPrizeId]
  );

  const currentPrizeWinnersSnapshot: WinnerSnapshot[] = useMemo(() => {
    if (!selectedPrize) return [];
    return records
      .filter((r) => r.prizeId === selectedPrize.id && r.status === 'won')
      .sort((a, b) => a.drawnAt - b.drawnAt)
      .map((r) => ({
        participantId: r.participantId,
        recordId: r.id,
        nomorRangka: r.nomorRangka,
        nama: r.nama,
        nomorHp: r.nomorHp,
      }));
  }, [records, selectedPrize]);

  const activePrizeSnapshot: ActivePrizeSnapshot | null = useMemo(() => {
    if (!selectedPrize) return null;
    return {
      id: selectedPrize.id,
      namaHadiah: selectedPrize.namaHadiah,
      gambarDataUrl: selectedPrize.gambarDataUrl,
      jumlah: selectedPrize.jumlah,
      wonCount: wonCountByPrize.get(selectedPrize.id) ?? 0,
      urutan: selectedPrize.urutan,
    };
  }, [selectedPrize, wonCountByPrize]);

  const clearTimers = useCallback(() => {
    if (rollIntervalRef.current !== null) {
      window.clearInterval(rollIntervalRef.current);
      rollIntervalRef.current = null;
    }
    stopTimersRef.current.forEach((id) => window.clearTimeout(id));
    stopTimersRef.current = [];
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  // Broadcast stage snapshot whenever state, event layout, or prize changes
  useEffect(() => {
    stageSync.broadcastStageState({
      phase,
      rollingNomorRangka,
      lockedCharCount,
      winner,
      prizeWinners: currentPrizeWinnersSnapshot,
      activePrize: activePrizeSnapshot,
      activeEvent,
      eligibleCount: eligibleParticipants.length,
      confettiNonce,
    });
  }, [
    phase,
    rollingNomorRangka,
    lockedCharCount,
    winner,
    currentPrizeWinnersSnapshot,
    activePrizeSnapshot,
    activeEvent,
    eligibleParticipants.length,
    confettiNonce,
  ]);

  const selectPrize = useCallback(
    (prizeId: string) => {
      if (phase === 'rolling' || phase === 'stopping') return;
      setSelectedPrizeId(prizeId);
      setPhase('idle');
      setWinner(null);
      setRollingNomorRangka('');
      setLockedCharCount(0);
    },
    [phase]
  );

  const canStartDraw = Boolean(
    (phase === 'idle' || phase === 'revealed' || phase === 'prize_recap') &&
      selectedPrize &&
      (wonCountByPrize.get(selectedPrize.id) ?? 0) < selectedPrize.jumlah &&
      eligibleParticipants.length > 0
  );

  const startDraw = useCallback(() => {
    if (!canStartDraw || !selectedPrize) return;
    clearTimers();

    setWinner(null);
    setLockedCharCount(0);
    setPhase('rolling');
    stageAudio.playStartCue();

    let tickCounter = 0;
    rollIntervalRef.current = window.setInterval(() => {
      tickCounter++;
      let frameText: string;
      if (eligibleParticipants.length > 1) {
        const idx = Math.floor(Math.random() * eligibleParticipants.length);
        frameText = eligibleParticipants[idx].nomorRangka;
      } else {
        frameText = scrambleFrameString(eligibleParticipants[0]?.nomorRangka ?? 'MH100000000');
      }
      setRollingNomorRangka(frameText);
      if (tickCounter % 2 === 0) {
        stageAudio.playTick(1);
      }
    }, 52);
  }, [canStartDraw, selectedPrize, clearTimers, eligibleParticipants]);

  const stopDraw = useCallback(() => {
    if (phase !== 'rolling' || !selectedPrize || eligibleParticipants.length === 0) return;
    clearTimers();
    setPhase('stopping');

    const winnerIdx = pickCryptoRandomIndex(eligibleParticipants.length);
    const chosen = eligibleParticipants[winnerIdx];
    const targetCode = chosen.nomorRangka;
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789';

    // Progressive left-to-right character lock-in scaled to stopDelayMs
      if (stopDelayMs <= 0) {
        setLockedCharCount(targetCode.length);
        setRollingNomorRangka(chosen.nomorRangka);
        void (async () => {
          const prevWon = wonCountByPrize.get(selectedPrize.id) ?? 0;
          const rec = await recordWinnerTransaction({
            event: activeEvent,
            prize: selectedPrize,
            participant: chosen,
          });
          setWinner({
            participantId: chosen.id,
            recordId: rec.id,
            nomorRangka: chosen.nomorRangka,
            nama: chosen.nama,
            nomorHp: chosen.nomorHp,
          });
          setPhase('revealed');
          setConfettiNonce((n) => n + 1);
          stageAudio.playWinnerFanfare();
          await onRefreshData();

          if (prevWon + 1 >= selectedPrize.jumlah) {
            const recapTimer = window.setTimeout(() => {
              setPhase('prize_recap');
            }, 2600);
            stopTimersRef.current.push(recapTimer);
          }
        })();
        return;
      }

    const totalSteps = 12;
    const baseRatios = [0.035, 0.075, 0.12, 0.17, 0.225, 0.29, 0.36, 0.44, 0.53, 0.63, 0.74, 0.86];

    baseRatios.forEach((ratio, stepIdx) => {
      const delay = Math.round(stopDelayMs * ratio);
      const timerId = window.setTimeout(() => {
        const progress = (stepIdx + 1) / totalSteps;
        const lockedCount =
          stepIdx === totalSteps - 1
            ? targetCode.length
            : Math.min(targetCode.length - 1, Math.floor(progress * targetCode.length));

        let composed = targetCode.slice(0, lockedCount);
        for (let i = lockedCount; i < targetCode.length; i++) {
          const ch = targetCode[i];
          composed += ch === '-' || ch === ' ' ? ch : chars[Math.floor(Math.random() * chars.length)];
        }

        setLockedCharCount(lockedCount);
        setRollingNomorRangka(composed);
        stageAudio.playTick(1 - stepIdx * 0.055);
      }, delay);
      stopTimersRef.current.push(timerId);
    });

    const finalizeTimer = window.setTimeout(async () => {
      const prevWon = wonCountByPrize.get(selectedPrize.id) ?? 0;
      const rec = await recordWinnerTransaction({
        event: activeEvent,
        prize: selectedPrize,
        participant: chosen,
      });

      setLockedCharCount(targetCode.length);
      setRollingNomorRangka(chosen.nomorRangka);
      setWinner({
        participantId: chosen.id,
        recordId: rec.id,
        nomorRangka: chosen.nomorRangka,
        nama: chosen.nama,
        nomorHp: chosen.nomorHp,
      });
      setPhase('revealed');
      setConfettiNonce((n) => n + 1);
      stageAudio.playWinnerFanfare();
      await onRefreshData();

      if (prevWon + 1 >= selectedPrize.jumlah) {
        const recapTimer = window.setTimeout(() => {
          setPhase('prize_recap');
        }, 2800);
        stopTimersRef.current.push(recapTimer);
      }
    }, stopDelayMs);

    stopTimersRef.current.push(finalizeTimer);
  }, [phase, selectedPrize, eligibleParticipants, clearTimers, activeEvent, onRefreshData, stopDelayMs, wonCountByPrize]);

  const resetSpecificWinner = useCallback(
    async (recordId: string, mode: 'forfeit' | 'return_to_pool') => {
      if (phase === 'rolling' || phase === 'stopping') return;
      clearTimers();
      await resetWinnerDecision(recordId, mode);
      if (winner?.recordId === recordId || phase === 'prize_recap') {
        setWinner(null);
        setRollingNomorRangka('');
        setLockedCharCount(0);
        setPhase('idle');
      }
      await onRefreshData();
    },
    [phase, winner, onRefreshData, clearTimers]
  );

  const setStageStandby = useCallback(() => {
    if (phase === 'rolling' || phase === 'stopping') return;
    clearTimers();
    setWinner(null);
    setRollingNomorRangka('');
    setLockedCharCount(0);
    setPhase('idle');
  }, [phase, clearTimers]);

  const showPrizeRecap = useCallback(() => {
    if (phase === 'rolling' || phase === 'stopping') return;
    clearTimers();
    setPhase('prize_recap');
  }, [phase, clearTimers]);

  const nextPrize = useMemo(() => {
    if (!selectedPrize) return null;
    const idx = sortedPrizes.findIndex((p) => p.id === selectedPrize.id);
    if (idx < 0 || idx >= sortedPrizes.length - 1) return null;
    return sortedPrizes[idx + 1];
  }, [sortedPrizes, selectedPrize]);

  const goToNextPrize = useCallback(() => {
    if (!nextPrize || phase === 'rolling' || phase === 'stopping') return;
    clearTimers();
    setSelectedPrizeId(nextPrize.id);
    setWinner(null);
    setRollingNomorRangka('');
    setLockedCharCount(0);
    setPhase('idle');
  }, [nextPrize, phase, clearTimers]);

  return {
    sortedPrizes,
    selectedPrize,
    activePrizeSnapshot,
    eligibleParticipants,
    phase,
    rollingNomorRangka,
    lockedCharCount,
    winner,
    nextPrize,
    canStartDraw,
    stopDelayMs,
    setStopDelayMs,
    selectPrize,
    startDraw,
    stopDraw,
    resetSpecificWinner,
    setStageStandby,
    showPrizeRecap,
    goToNextPrize,
  };
}
