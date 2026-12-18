import React, { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Maximize2, Minimize2 } from 'lucide-react';
import { createDefaultEvent, db, ensureSeedEvent } from '../../db/storage';
import { stageSync } from '../../services/sync';
import type { StageStateSnapshot } from '../../types/domain';
import { StageCanvasView } from '../../components/stage/StageCanvasView';

export const StageDisplay: React.FC = () => {
  const [stageState, setStageState] = useState<StageStateSnapshot>(() => ({
    phase: 'idle',
    rollingNomorRangka: '',
    winner: null,
    activePrize: null,
    activeEvent: createDefaultEvent(),
    eligibleCount: 0,
    confettiNonce: 0,
  }));

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showHud, setShowHud] = useState(true);
  const lastConfettiRef = useRef<number>(0);
  const hudTimerRef = useRef<number | null>(null);

  // Load initial local snapshot if sharing IndexedDB, then handshake with Operator window
  useEffect(() => {
    document.title = 'Tampilan Utama — Undian Live';

    void (async () => {
      try {
        const activeEvent = await ensureSeedEvent();
        const prizes = await db.prizes.orderBy('urutan').toArray();
        const records = await db.records.toArray();
        const firstPrize = prizes[0];

        setStageState((prev) => {
          if (prev.activePrize) return prev;
          return {
            ...prev,
            activeEvent,
            activePrize: firstPrize
              ? {
                  id: firstPrize.id,
                  namaHadiah: firstPrize.namaHadiah,
                  gambarDataUrl: firstPrize.gambarDataUrl,
                  jumlah: firstPrize.jumlah,
                  wonCount: records.filter(
                    (r) => r.prizeId === firstPrize.id && r.status === 'won'
                  ).length,
                  urutan: firstPrize.urutan,
                }
              : null,
          };
        });
      } catch {
        // Ignore IndexedDB error if opened in strict isolated context; postMessage will hydrate
      }
      stageSync.announceDisplayReady();
    })();

    let handshakeDone = false;
    let retryHandshake: number | null = null;

    const unsub = stageSync.subscribeStageState((incoming) => {
      handshakeDone = true;
      if (retryHandshake !== null) {
        window.clearInterval(retryHandshake);
        retryHandshake = null;
      }
      setStageState(incoming);
    });

    retryHandshake = window.setInterval(() => {
      if (!handshakeDone) {
        stageSync.announceDisplayReady();
      }
    }, 1500);

    return () => {
      unsub();
      if (retryHandshake !== null) {
        window.clearInterval(retryHandshake);
      }
    };
  }, []);

  // Celebratory measured confetti burst on new winner reveal
  useEffect(() => {
    if (
      stageState.confettiNonce > 0 &&
      stageState.confettiNonce !== lastConfettiRef.current &&
      stageState.phase === 'revealed'
    ) {
      lastConfettiRef.current = stageState.confettiNonce;
      const palette = [stageState.activeEvent.accentColor, '#F4E3B2', '#FAF8F5', '#C81E1E'];

      void confetti({
        particleCount: 65,
        angle: 60,
        spread: 58,
        origin: { x: 0.04, y: 0.68 },
        colors: palette,
        ticks: 220,
      });
      void confetti({
        particleCount: 65,
        angle: 120,
        spread: 58,
        origin: { x: 0.96, y: 0.68 },
        colors: palette,
        ticks: 220,
      });
    }
  }, [stageState.confettiNonce, stageState.phase, stageState.activeEvent.accentColor]);

  // Auto-hide fullscreen button after cursor idle
  useEffect(() => {
    const revealHud = () => {
      setShowHud(true);
      if (hudTimerRef.current !== null) window.clearTimeout(hudTimerRef.current);
      hudTimerRef.current = window.setTimeout(() => setShowHud(false), 2400);
    };

    revealHud();
    window.addEventListener('mousemove', revealHud);
    window.addEventListener('touchstart', revealHud);

    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);

    return () => {
      window.removeEventListener('mousemove', revealHud);
      window.removeEventListener('touchstart', revealHud);
      document.removeEventListener('fullscreenchange', onFsChange);
      if (hudTimerRef.current !== null) window.clearTimeout(hudTimerRef.current);
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen permission error
    }
  };

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#0E0D0B]">
      <StageCanvasView
        event={stageState.activeEvent}
        phase={stageState.phase}
        rollingNomorRangka={stageState.rollingNomorRangka}
        lockedCharCount={stageState.lockedCharCount}
        winner={stageState.winner}
        prizeWinners={stageState.prizeWinners}
        activePrize={stageState.activePrize}
      />

      {/* Discreet auto-hiding Fullscreen button for TV / Projector setup */}
      <button
        type="button"
        onClick={toggleFullscreen}
        className={`fixed top-4 right-4 z-50 inline-flex items-center gap-2 rounded-lg border border-white/20 bg-black/65 px-3 py-2 text-xs font-semibold text-white backdrop-blur-md transition-opacity duration-300 hover:bg-black/85 ${
          showHud ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        {isFullscreen ? (
          <>
            <Minimize2 className="h-3.5 w-3.5" strokeWidth={2} />
            <span>Keluar Layar Penuh</span>
          </>
        ) : (
          <>
            <Maximize2 className="h-3.5 w-3.5" strokeWidth={2} />
            <span>Layar Penuh</span>
          </>
        )}
      </button>
    </main>
  );
};
