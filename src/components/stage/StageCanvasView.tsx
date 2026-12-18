import React, { useRef, useState } from 'react';
import { Award, Gift } from 'lucide-react';
import type {
  ActivePrizeSnapshot,
  CardTheme,
  DrawPhase,
  EventConfig,
  LotteryDesign,
  StageFontStyle,
  StageLayout,
  WinnerSnapshot,
} from '../../types/domain';

export type LayoutKey = keyof StageLayout;

interface StageCanvasViewProps {
  event: EventConfig;
  phase: DrawPhase;
  rollingNomorRangka: string;
  lockedCharCount?: number;
  winner: WinnerSnapshot | null;
  prizeWinners?: WinnerSnapshot[];
  activePrize: ActivePrizeSnapshot | null;
  editable?: boolean;
  selectedKey?: LayoutKey | null;
  onSelectKey?: (key: LayoutKey) => void;
  onUpdatePosition?: (key: LayoutKey, x: number, y: number) => void;
}

const REEL_STRIP_CHARS = [
  '0', '7', 'A', '3', 'M', '9', 'K', '5', 'P', '2', 'H', '8', 'R', '4', 'X', '1', 'J', '6',
  '0', '7', 'A', '3', 'M', '9', 'K', '5', 'P', '2', 'H', '8', 'R', '4', 'X', '1', 'J', '6',
];

function getFontFamily(fontStyle?: StageFontStyle): string {
  switch (fontStyle) {
    case 'playfair-gala':
      return '"Playfair Display", Georgia, serif';
    case 'outfit-stage':
      return '"Outfit", "IBM Plex Sans", sans-serif';
    case 'cinzel-prestige':
      return '"Cinzel", Georgia, serif';
    case 'ibm-modern':
    default:
      return '"IBM Plex Sans", ui-sans-serif, sans-serif';
  }
}

function getThemeCardStyle(theme: CardTheme, accentColor: string) {
  switch (theme) {
    case 'pearl-light':
      return {
        background: 'rgba(252, 250, 245, 0.90)',
        border: `1.5px solid ${accentColor}`,
        textPrimary: '#1A1815',
        textMuted: '#575046',
        slotBg: 'rgba(26, 24, 21, 0.06)',
        tileBg: '#F2EFE8',
        tileBorder: 'rgba(26, 24, 21, 0.14)',
        backdropFilter: 'blur(14px)',
      };
    case 'crimson-gala':
      return {
        background: 'linear-gradient(165deg, rgba(78, 11, 16, 0.92) 0%, rgba(36, 7, 10, 0.95) 100%)',
        border: `1.5px solid ${accentColor}`,
        textPrimary: '#FCF9F2',
        textMuted: '#E6D6C3',
        slotBg: 'rgba(12, 4, 5, 0.52)',
        tileBg: 'rgba(18, 4, 6, 0.78)',
        tileBorder: 'rgba(255, 255, 255, 0.16)',
        backdropFilter: 'blur(14px)',
      };
    case 'minimal-clear':
      return {
        background: 'rgba(16, 15, 13, 0.42)',
        border: `1px solid rgba(255, 255, 255, 0.24)`,
        textPrimary: '#FAF8F5',
        textMuted: '#DDD5C7',
        slotBg: 'rgba(10, 9, 8, 0.48)',
        tileBg: 'rgba(14, 13, 11, 0.72)',
        tileBorder: 'rgba(255, 255, 255, 0.2)',
        backdropFilter: 'blur(8px)',
      };
    case 'obsidian-gold':
    default:
      return {
        background: 'linear-gradient(165deg, rgba(25, 23, 20, 0.90) 0%, rgba(14, 13, 11, 0.94) 100%)',
        border: `1.5px solid ${accentColor}`,
        textPrimary: '#FAF8F5',
        textMuted: '#D6CEBF',
        slotBg: 'rgba(255, 255, 255, 0.055)',
        tileBg: 'rgba(12, 11, 9, 0.85)',
        tileBorder: 'rgba(255, 255, 255, 0.14)',
        backdropFilter: 'blur(16px)',
      };
  }
}

export const StageCanvasView: React.FC<StageCanvasViewProps> = ({
  event,
  phase,
  rollingNomorRangka,
  lockedCharCount = 0,
  winner,
  prizeWinners = [],
  activePrize,
  editable = false,
  selectedKey = null,
  onSelectKey,
  onUpdatePosition,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [draggingKey, setDraggingKey] = useState<LayoutKey | null>(null);
  const [snapCenterVertical, setSnapCenterVertical] = useState(false);

  const cardTheme = getThemeCardStyle(event.cardTheme, event.accentColor);
  const stageFont = getFontFamily(event.fontStyle);
  const fontScale = event.fontScale ?? 1;
  const lotteryDesign: LotteryDesign = event.lotteryDesign ?? 'split-flap';

  const handlePointerDown = (key: LayoutKey, e: React.PointerEvent<HTMLDivElement>) => {
    if (!editable) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraggingKey(key);
    onSelectKey?.(key);
  };

  const handlePointerMove = (key: LayoutKey, e: React.PointerEvent<HTMLDivElement>) => {
    if (!editable || draggingKey !== key || !containerRef.current || !onUpdatePosition) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    let rawX = ((e.clientX - rect.left) / rect.width) * 100;
    let rawY = ((e.clientY - rect.top) / rect.height) * 100;

    rawX = Math.max(6, Math.min(94, rawX));
    rawY = Math.max(6, Math.min(94, rawY));

    if (Math.abs(rawX - 50) < 1.6) {
      rawX = 50;
      setSnapCenterVertical(true);
    } else {
      setSnapCenterVertical(false);
    }

    onUpdatePosition(key, Math.round(rawX * 10) / 10, Math.round(rawY * 10) / 10);
  };

  const clearDragState = (key: LayoutKey, e: React.PointerEvent<HTMLDivElement>) => {
    if (!editable || draggingKey !== key) return;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore if pointer already released
    }
    setDraggingKey(null);
    setSnapCenterVertical(false);
  };

  const getPlacementStyle = (key: LayoutKey): React.CSSProperties => {
    const item = event.layout[key];
    return {
      position: 'absolute',
      left: `${item.x}%`,
      top: `${item.y}%`,
      transform: `translate(-50%, -50%) scale(${item.scale})`,
      transformOrigin: 'center center',
      zIndex: selectedKey === key ? 30 : key === 'lottery' ? 20 : 15,
      cursor: editable ? (draggingKey === key ? 'grabbing' : 'grab') : 'default',
      userSelect: 'none',
      touchAction: editable ? 'none' : 'auto',
    };
  };

  const editableRingClass = (key: LayoutKey) =>
    editable
      ? selectedKey === key
        ? 'ring-2 ring-[#D4AF37] ring-offset-2 ring-offset-black/50 rounded-xl'
        : 'hover:ring-1 hover:ring-white/60 rounded-xl'
      : '';

  const isRollingOrStopping = phase === 'rolling' || phase === 'stopping';
  const displayRangka =
    phase === 'revealed' && winner
      ? winner.nomorRangka
      : isRollingOrStopping
        ? rollingNomorRangka || 'MH1JM5118PK102938'
        : 'SIAP DIUNDI';

  const renderAnimatedChars = (tileMode: boolean) => {
    const chars = displayRangka.split('');
    const charCount = Math.max(1, chars.length);
    const allowWrap = charCount > 24;

    return (
      <div
        className={`flex w-full items-center justify-center ${
          allowWrap ? 'flex-wrap' : 'flex-nowrap'
        } ${tileMode ? 'gap-[0.38cqmin]' : 'gap-[0.06em]'}`}
      >
        {chars.map((ch, idx) => {
          const isLocked =
            phase === 'revealed' || (phase === 'stopping' && idx < lockedCharCount);
          const isSpinning =
            phase === 'rolling' || (phase === 'stopping' && idx >= lockedCharCount);
          const isSpace = ch === ' ';

          if (isSpace) {
            return <span key={idx} className={tileMode ? 'w-[0.9cqmin] shrink-0' : 'w-[0.35em] shrink-0'} />;
          }

          const cellHeight = tileMode
            ? 'calc(clamp(38px, 5.9cqmin, 82px) * var(--stage-font-scale, 1))'
            : '1.25em';
          const reelDuration = `${340 + ((idx * 53) % 190)}ms`;
          const reelDelay = `-${(idx * 71) % 300}ms`;

          return (
            <span
              key={idx}
              className="font-mono-tabular relative inline-flex items-center justify-center overflow-hidden font-bold transition-colors duration-150"
              style={{
                flex: tileMode && !allowWrap ? '1 1 0' : '0 0 auto',
                minWidth: tileMode ? 0 : '0.68em',
                maxWidth: tileMode
                  ? 'calc(clamp(26px, 3.2cqmin, 52px) * var(--stage-font-scale, 1))'
                  : undefined,
                width: tileMode
                  ? allowWrap
                    ? 'calc(clamp(24px, 3cqmin, 46px) * var(--stage-font-scale, 1))'
                    : undefined
                  : '0.68em',
                height: cellHeight,
                borderRadius: tileMode ? '0.7cqmin' : '0.18em',
                fontSize: tileMode
                  ? 'calc(clamp(1rem, 2.85cqmin, 2.65rem) * var(--stage-font-scale, 1))'
                  : 'inherit',
                backgroundColor: tileMode
                  ? isLocked
                    ? `${event.accentColor}26`
                    : cardTheme.tileBg
                  : 'transparent',
                border: tileMode
                  ? `1.5px solid ${isLocked ? event.accentColor : cardTheme.tileBorder}`
                  : 'none',
                color: isLocked ? event.accentColor : cardTheme.textPrimary,
                boxShadow:
                  tileMode && isLocked
                    ? `0 4px 12px -2px ${event.accentColor}40`
                    : tileMode
                      ? 'inset 0 2px 4px rgba(0,0,0,0.22)'
                      : 'none',
              }}
            >
              {isSpinning ? (
                <span
                  className="animate-reel-down absolute top-0 right-0 left-0 flex flex-col items-center"
                  style={{
                    animationDuration: reelDuration,
                    animationDelay: reelDelay,
                  }}
                >
                  {REEL_STRIP_CHARS.map((reelCh, rIdx) => (
                    <span
                      key={rIdx}
                      className="flex shrink-0 items-center justify-center"
                      style={{ height: cellHeight, lineHeight: 1 }}
                    >
                      {reelCh}
                    </span>
                  ))}
                </span>
              ) : (
                <span className="flex items-center justify-center" style={{ lineHeight: 1 }}>
                  {ch}
                </span>
              )}
            </span>
          );
        })}
      </div>
    );
  };

  const renderStatusPill = () => (
    <div
      className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 font-semibold"
      style={{
        backgroundColor:
          phase === 'revealed' ? `${event.accentColor}26` : cardTheme.slotBg,
        color: phase === 'revealed' ? event.accentColor : cardTheme.textMuted,
        border: `1px solid ${event.accentColor}55`,
        fontSize: 'calc(clamp(0.9rem, 2.05cqmin, 1.45rem) * var(--stage-font-scale, 1))',
      }}
    >
      {phase === 'revealed' ? (
        <>
          <Award className="h-4 w-4 shrink-0" strokeWidth={2} />
          <span>Pemenang Terpilih</span>
        </>
      ) : isRollingOrStopping ? (
        <>
          <span
            className="h-2 w-2 animate-pulse rounded-full"
            style={{ backgroundColor: event.accentColor }}
          />
          <span>
            {phase === 'stopping' ? 'Mengunci Nomor Rangka...' : 'Mengacak Nomor Rangka...'}
          </span>
        </>
      ) : (
        <span>Siap Diundi</span>
      )}
    </div>
  );

  const renderWinnerRevealText = () => (
    <div
      className="mt-4 flex w-full flex-col items-center justify-center"
      style={{ minHeight: 'clamp(50px, 10cqmin, 118px)' }}
    >
      {phase === 'revealed' && winner ? (
        <div key={winner.recordId} className="animate-winner-reveal w-full">
          <div
            className="font-extrabold tracking-tight"
            style={{
              color:
                lotteryDesign === 'spotlight-minimal'
                  ? event.textColor
                  : cardTheme.textPrimary,
              fontSize: 'calc(clamp(1.65rem, 5.2cqmin, 4.8rem) * var(--stage-font-scale, 1))',
              lineHeight: 1.15,
              textShadow:
                lotteryDesign === 'spotlight-minimal'
                  ? '0 4px 18px rgba(0, 0, 0, 0.72)'
                  : 'none',
            }}
          >
            {winner.nama}
          </div>
          {winner.nomorHp && winner.nomorHp !== '-' && (
            <div
              className="font-mono-tabular mt-2 font-semibold tracking-wide"
              style={{
                color:
                  lotteryDesign === 'spotlight-minimal'
                    ? `${event.textColor}E0`
                    : cardTheme.textMuted,
                fontSize: 'calc(clamp(1.1rem, 2.75cqmin, 2.1rem) * var(--stage-font-scale, 1))',
                textShadow:
                  lotteryDesign === 'spotlight-minimal'
                    ? '0 2px 12px rgba(0, 0, 0, 0.7)'
                    : 'none',
              }}
            >
              {winner.nomorHp}
            </div>
          )}
        </div>
      ) : (
        <p
          className="font-medium"
          style={{
            color:
              lotteryDesign === 'spotlight-minimal'
                ? `${event.textColor}CC`
                : cardTheme.textMuted,
            fontSize: 'calc(clamp(1rem, 2.3cqmin, 1.65rem) * var(--stage-font-scale, 1))',
          }}
        >
          {isRollingOrStopping
            ? 'Menentukan pemenang sah...'
            : 'Nama pemenang akan muncul setelah undian dihentikan'}
        </p>
      )}
    </div>
  );

  const renderLotteryDesign = () => {
    if (phase === 'prize_recap') {
      const useTwoCols = prizeWinners.length > 5;
      return (
        <div
          className="animate-winner-reveal flex flex-col items-center text-center"
          style={{
            width: useTwoCols ? 'clamp(310px, 60cqw, 1080px)' : 'clamp(290px, 52cqw, 960px)',
            padding: 'clamp(16px, 3cqmin, 36px)',
            borderRadius: 'clamp(16px, 2.4cqmin, 28px)',
            background: cardTheme.background,
            border: `2px solid ${event.accentColor}`,
            backdropFilter: cardTheme.backdropFilter,
            boxShadow: 'var(--shadow-stage)',
          }}
        >
          <div
            className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 font-bold"
            style={{
              backgroundColor: `${event.accentColor}26`,
              color: event.accentColor,
              border: `1px solid ${event.accentColor}66`,
              fontSize: 'calc(clamp(0.92rem, 2.15cqmin, 1.5rem) * var(--stage-font-scale, 1))',
            }}
          >
            <Award className="h-5 w-5 shrink-0" strokeWidth={2} />
            <span>
              Rekap Pemenang — {activePrize?.namaHadiah ?? 'Hadiah'}
            </span>
          </div>

          <div
            className={`mt-4 grid w-full gap-[1.1cqmin] text-left ${
              useTwoCols ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
            }`}
            style={{ maxHeight: '52cqh', overflowY: 'auto' }}
          >
            {prizeWinners.map((item, idx) => (
              <div
                key={item.recordId}
                className="flex items-center gap-3.5 rounded-xl px-4 py-3"
                style={{
                  backgroundColor: cardTheme.slotBg,
                  border: `1px solid ${event.accentColor}38`,
                }}
              >
                <span
                  className="font-mono-tabular flex shrink-0 items-center justify-center rounded-lg font-extrabold"
                  style={{
                    width: 'clamp(30px, 4.1cqmin, 50px)',
                    height: 'clamp(30px, 4.1cqmin, 50px)',
                    fontSize: 'calc(clamp(0.92rem, 2cqmin, 1.35rem) * var(--stage-font-scale, 1))',
                    backgroundColor: `${event.accentColor}26`,
                    color: event.accentColor,
                    border: `1px solid ${event.accentColor}55`,
                  }}
                >
                  {idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p
                    className="truncate font-extrabold"
                    style={{
                      color: cardTheme.textPrimary,
                      fontSize: 'calc(clamp(1.1rem, 2.65cqmin, 2rem) * var(--stage-font-scale, 1))',
                      lineHeight: 1.2,
                    }}
                  >
                    {item.nama}
                  </p>
                  <p
                    className="font-mono-tabular truncate font-semibold"
                    style={{
                      color: event.accentColor,
                      fontSize: 'calc(clamp(0.9rem, 1.95cqmin, 1.45rem) * var(--stage-font-scale, 1))',
                    }}
                  >
                    {item.nomorRangka}
                  </p>
                  {item.nomorHp && item.nomorHp !== '-' && (
                    <p
                      className="font-mono-tabular truncate font-medium"
                      style={{
                        color: cardTheme.textMuted,
                        fontSize: 'calc(clamp(0.85rem, 1.75cqmin, 1.3rem) * var(--stage-font-scale, 1))',
                      }}
                    >
                      {item.nomorHp}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (lotteryDesign === 'spotlight-minimal') {
      return (
        <div
          className="flex flex-col items-center text-center"
          style={{ width: 'clamp(280px, 50cqw, 920px)', padding: 'clamp(12px, 2.2cqmin, 28px)' }}
        >
          {renderStatusPill()}

          <div
            className="mt-4 w-full border-y py-4"
            style={{
              borderColor: `${event.accentColor}88`,
              textShadow: '0 4px 20px rgba(0,0,0,0.75)',
            }}
          >
            <div
              className="break-all tracking-wider"
              style={{ fontSize: 'calc(clamp(1.4rem, 4.7cqmin, 4.4rem) * var(--stage-font-scale, 1))', lineHeight: 1.15 }}
            >
              {renderAnimatedChars(false)}
            </div>
          </div>

          {renderWinnerRevealText()}
        </div>
      );
    }

    if (lotteryDesign === 'marquee-banner') {
      return (
        <div
          className="flex flex-col items-center text-center"
          style={{
            width: 'clamp(300px, 58cqw, 1020px)',
            padding: 'clamp(16px, 3cqmin, 36px)',
            borderRadius: 'clamp(14px, 2cqmin, 24px)',
            background: cardTheme.background,
            border: `2px solid ${event.accentColor}`,
            backdropFilter: cardTheme.backdropFilter,
            boxShadow: 'var(--shadow-stage)',
          }}
        >
          <div className="flex w-full items-center justify-between gap-3 border-b pb-3" style={{ borderColor: `${event.accentColor}38` }}>
            {renderStatusPill()}
            <span
              className="font-mono-tabular font-semibold"
              style={{
                color: cardTheme.textMuted,
                fontSize: 'calc(clamp(0.88rem, 1.9cqmin, 1.35rem) * var(--stage-font-scale, 1))',
              }}
            >
              {activePrize ? activePrize.namaHadiah : 'Undian Utama'}
            </span>
          </div>

          <div className="mt-4 w-full rounded-xl px-4 py-4" style={{ backgroundColor: cardTheme.slotBg }}>
            {renderAnimatedChars(true)}
          </div>

          {renderWinnerRevealText()}
        </div>
      );
    }

    const useSplitTiles = lotteryDesign === 'split-flap';

    return (
      <div
        className="flex flex-col items-center text-center"
        style={{
          width: useSplitTiles ? 'clamp(300px, 58cqw, 1080px)' : 'clamp(280px, 50cqw, 960px)',
          padding: 'clamp(16px, 3.2cqmin, 40px)',
          borderRadius: 'clamp(16px, 2.4cqmin, 28px)',
          background: cardTheme.background,
          border:
            phase === 'revealed'
              ? `2px solid ${event.accentColor}`
              : cardTheme.border,
          backdropFilter: cardTheme.backdropFilter,
          boxShadow: 'var(--shadow-stage)',
        }}
      >
        {renderStatusPill()}

        <div
          className="mt-4 flex w-full items-center justify-center rounded-xl px-3.5 py-4"
          style={{
            backgroundColor: cardTheme.slotBg,
            border: `1px solid ${event.accentColor}3B`,
            minHeight: 'clamp(64px, 12cqmin, 140px)',
          }}
        >
          {useSplitTiles ? (
            renderAnimatedChars(true)
          ) : (
            <div
              className="break-all tracking-wider"
              style={{ fontSize: 'calc(clamp(1.3rem, 4.3cqmin, 4rem) * var(--stage-font-scale, 1))', lineHeight: 1.15 }}
            >
              {renderAnimatedChars(false)}
            </div>
          )}
        </div>

        {renderWinnerRevealText()}
      </div>
    );
  };

  return (
    <div
      ref={containerRef}
      className="stage-viewport h-full w-full select-none"
      style={{
        fontFamily: stageFont,
        '--stage-font-scale': fontScale,
        background: event.backgroundDataUrl
          ? '#0E0D0B'
          : 'radial-gradient(circle at 50% 18%, #292318 0%, #141210 56%, #0B0A09 100%)',
      } as React.CSSProperties}
    >
      {/* Background image */}
      {event.backgroundDataUrl ? (
        <img
          src={event.backgroundDataUrl}
          alt=""
          className={`pointer-events-none absolute inset-0 h-full w-full ${
            event.backgroundFit === 'contain'
              ? 'object-contain'
              : event.backgroundFit === 'fill'
                ? 'object-fill'
                : 'object-cover'
          }`}
        />
      ) : (
        <div
          className="pointer-events-none absolute inset-[2.4cqmin] rounded-[1.8cqmin] border"
          style={{ borderColor: `${event.accentColor}38` }}
        />
      )}

      {/* Configurable backdrop dimming overlay */}
      {event.backgroundOverlay > 0 && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundColor: `rgba(10, 9, 8, ${event.backgroundOverlay / 100})`,
          }}
        />
      )}

      {/* Center snap alignment guide in layout editor */}
      {editable && snapCenterVertical && (
        <div className="pointer-events-none absolute inset-y-0 left-1/2 z-40 w-px -translate-x-1/2 bg-[#D4AF37]" />
      )}

      <div
        className={
          editable
            ? 'relative h-full w-full'
            : 'relative flex h-full w-full flex-col items-center justify-center gap-4 overflow-y-auto p-4 sm:block sm:overflow-hidden sm:p-0'
        }
      >
        {/* 1. LOGO EVENT */}
        {event.layout.logo.visible && (event.logoDataUrl || editable) && (
          <div
            style={getPlacementStyle('logo')}
            onPointerDown={(e) => handlePointerDown('logo', e)}
            onPointerMove={(e) => handlePointerMove('logo', e)}
            onPointerUp={(e) => clearDragState('logo', e)}
            onPointerCancel={(e) => clearDragState('logo', e)}
            onLostPointerCapture={(e) => clearDragState('logo', e)}
            className={`${!editable ? 'stage-mobile-stack' : ''} ${editableRingClass('logo')}`}
          >
            {event.logoDataUrl ? (
              <img
                src={event.logoDataUrl}
                alt="Logo Event"
                draggable={false}
                style={{
                  maxHeight: '13cqmin',
                  maxWidth: '36cqw',
                  filter: 'drop-shadow(0 6px 16px rgba(0, 0, 0, 0.45))',
                }}
                className="pointer-events-none h-auto w-auto object-contain"
              />
            ) : (
              <div
                className="flex items-center gap-2 rounded-lg border border-dashed px-4 py-2 text-xs font-semibold"
                style={{
                  borderColor: event.accentColor,
                  color: event.textColor,
                  backgroundColor: 'rgba(15, 14, 12, 0.72)',
                }}
              >
                Area Logo Event
              </div>
            )}
          </div>
        )}

        {/* 2. NAMA EVENT */}
        {event.layout.eventName.visible && (event.name.trim() !== '' || editable) && (
          <div
            style={getPlacementStyle('eventName')}
            onPointerDown={(e) => handlePointerDown('eventName', e)}
            onPointerMove={(e) => handlePointerMove('eventName', e)}
            onPointerUp={(e) => clearDragState('eventName', e)}
            onPointerCancel={(e) => clearDragState('eventName', e)}
            onLostPointerCapture={(e) => clearDragState('eventName', e)}
            className={`${!editable ? 'stage-mobile-stack' : ''} max-w-[86cqw] text-center ${editableRingClass('eventName')}`}
          >
            {event.name.trim() !== '' ? (
              <h1
                className="px-3 py-1 font-extrabold tracking-tight"
                style={{
                  color: event.textColor,
                  fontSize: 'calc(clamp(1.45rem, 5.4cqmin, 5.25rem) * var(--stage-font-scale, 1))',
                  lineHeight: 1.12,
                  textShadow: '0 4px 20px rgba(0, 0, 0, 0.65)',
                }}
              >
                {event.name}
              </h1>
            ) : (
              <div
                className="rounded-lg border border-dashed px-4 py-1.5 text-xs font-semibold"
                style={{
                  borderColor: event.accentColor,
                  color: event.textColor,
                  backgroundColor: 'rgba(15, 14, 12, 0.65)',
                }}
              >
                Area Nama Event (Dikosongkan)
              </div>
            )}
          </div>
        )}

        {/* 3. GAMBAR & NAMA HADIAH (TANPA BORDER KOTAK) */}
        {event.layout.prize.visible && (
          <div
            style={getPlacementStyle('prize')}
            onPointerDown={(e) => handlePointerDown('prize', e)}
            onPointerMove={(e) => handlePointerMove('prize', e)}
            onPointerUp={(e) => clearDragState('prize', e)}
            onPointerCancel={(e) => clearDragState('prize', e)}
            onLostPointerCapture={(e) => clearDragState('prize', e)}
            className={`${!editable ? 'stage-mobile-stack' : ''} ${editableRingClass('prize')}`}
          >
            <div
              className="flex flex-col items-center text-center"
              style={{
                width: 'clamp(210px, 29cqw, 520px)',
                padding: 'clamp(6px, 1cqmin, 14px)',
              }}
            >
              {activePrize?.gambarDataUrl ? (
                <div
                  className="flex w-full items-center justify-center"
                  style={{ height: 'clamp(120px, 26cqmin, 330px)' }}
                >
                  <img
                    src={activePrize.gambarDataUrl}
                    alt={activePrize.namaHadiah}
                    draggable={false}
                    style={{
                      filter: 'drop-shadow(0 14px 28px rgba(0, 0, 0, 0.55))',
                    }}
                    className="pointer-events-none max-h-full max-w-full object-contain"
                  />
                </div>
              ) : (
                <div
                  className="flex w-full flex-col items-center justify-center"
                  style={{
                    height: 'clamp(96px, 18cqmin, 220px)',
                    color: event.accentColor,
                    filter: 'drop-shadow(0 8px 18px rgba(0, 0, 0, 0.55))',
                  }}
                >
                  <Gift
                    style={{ width: '8cqmin', height: '8cqmin', minWidth: 38, minHeight: 38 }}
                    strokeWidth={1.5}
                  />
                </div>
              )}

              <h2
                className="mt-2.5 font-extrabold"
                style={{
                  color: event.textColor,
                  fontSize: 'calc(clamp(1.3rem, 3.8cqmin, 3.25rem) * var(--stage-font-scale, 1))',
                  lineHeight: 1.2,
                  textShadow: '0 3px 16px rgba(0, 0, 0, 0.85)',
                }}
              >
                {activePrize ? activePrize.namaHadiah : 'Menunggu Pemilihan Hadiah'}
              </h2>

              {activePrize && (
                <p
                  className="tabular-nums mt-1 font-semibold"
                  style={{
                    color: event.accentColor,
                    fontSize: 'calc(clamp(0.95rem, 2.25cqmin, 1.65rem) * var(--stage-font-scale, 1))',
                    textShadow: '0 2px 10px rgba(0, 0, 0, 0.85)',
                  }}
                >
                  Kuota {Math.min(activePrize.wonCount, activePrize.jumlah)} / {activePrize.jumlah} Terundi
                </p>
              )}
            </div>
          </div>
        )}

        {/* 4. LOTRE UNDIAN */}
        {event.layout.lottery.visible && (
          <div
            style={getPlacementStyle('lottery')}
            onPointerDown={(e) => handlePointerDown('lottery', e)}
            onPointerMove={(e) => handlePointerMove('lottery', e)}
            onPointerUp={(e) => clearDragState('lottery', e)}
            onPointerCancel={(e) => clearDragState('lottery', e)}
            onLostPointerCapture={(e) => clearDragState('lottery', e)}
            className={`${!editable ? 'stage-mobile-stack' : ''} ${editableRingClass('lottery')}`}
          >
            {renderLotteryDesign()}
          </div>
        )}
      </div>
    </div>
  );
};
