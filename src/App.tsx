import React, { useCallback, useEffect, useState } from 'react';
import {
  ExternalLink,
  FileBarChart2,
  Gift,
  type LucideIcon,
  Sliders,
  Sparkles,
  Users,
} from 'lucide-react';
import { createDefaultEvent, db, ensureSeedEvent } from './db/storage';
import { stageSync } from './services/sync';
import type { DrawRecord, EventConfig, Participant, Prize } from './types/domain';
import { StageDisplay } from './features/display/StageDisplay';
import { ParticipantsPanel } from './features/participants/ParticipantsPanel';
import { PrizesPanel } from './features/prizes/PrizesPanel';
import { EventsPanel } from './features/events/EventsPanel';
import { ReportsPanel } from './features/reports/ReportsPanel';
import { DrawControlPanel } from './features/draw/DrawControlPanel';
import { useLotteryController } from './features/draw/useLotteryController';

type OperatorTab = 'control' | 'participants' | 'prizes' | 'events' | 'reports';

export const App: React.FC = () => {
  const [isDisplayRoute, setIsDisplayRoute] = useState(
    () => window.location.hash === '#display'
  );

  useEffect(() => {
    const onHashChange = () => {
      setIsDisplayRoute(window.location.hash === '#display');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  if (isDisplayRoute) {
    return <StageDisplay />;
  }

  return <OperatorShell />;
};

const OperatorShell: React.FC = () => {
  const [activeTab, setActiveTab] = useState<OperatorTab>('control');
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [prizes, setPrizes] = useState<Prize[]>([]);
  const [events, setEvents] = useState<EventConfig[]>([]);
  const [activeEvent, setActiveEvent] = useState<EventConfig>(() => createDefaultEvent());
  const [records, setRecords] = useState<DrawRecord[]>([]);
  const [displayConnected, setDisplayConnected] = useState(false);
  const [popupWarning, setPopupWarning] = useState(false);

  const loadAllData = useCallback(async () => {
    const ensuredActive = await ensureSeedEvent();
    const [allParticipants, allPrizes, allEvents, allRecords] = await Promise.all([
      db.participants.orderBy('createdAt').toArray(),
      db.prizes.orderBy('urutan').toArray(),
      db.events.toArray(),
      db.records.toArray(),
    ]);

    setParticipants(allParticipants);
    setPrizes(allPrizes);
    setEvents(allEvents);
    setActiveEvent(allEvents.find((e) => e.isActive) ?? ensuredActive);
    setRecords(allRecords);
  }, []);

  useEffect(() => {
    document.title = 'Panel Operator — Sistem Undian Live';
    void loadAllData();
    return stageSync.onConnectionChange(setDisplayConnected);
  }, [loadAllData]);

  const lottery = useLotteryController({
    participants,
    prizes,
    records,
    activeEvent,
    onRefreshData: loadAllData,
  });

  const isDrawingActive = lottery.phase === 'rolling' || lottery.phase === 'stopping';

  const handleOpenDisplay = () => {
    const ok = stageSync.openDisplayWindow();
    setPopupWarning(!ok);
  };

  const navItems: {
    id: OperatorTab;
    label: string;
    icon: LucideIcon;
    badge?: string;
  }[] = [
    {
      id: 'control',
      label: 'Kontrol Undian',
      icon: Sparkles,
      badge: isDrawingActive ? 'LIVE' : undefined,
    },
    {
      id: 'participants',
      label: 'Peserta',
      icon: Users,
      badge: String(participants.length),
    },
    {
      id: 'prizes',
      label: 'Hadiah',
      icon: Gift,
      badge: String(prizes.length),
    },
    {
      id: 'events',
      label: 'Event',
      icon: Sliders,
    },
    {
      id: 'reports',
      label: 'Report',
      icon: FileBarChart2,
      badge: String(records.filter((r) => r.status === 'won').length),
    },
  ];

  return (
    <div className="min-h-dvh bg-[#F5F3EE] text-[#1A1815]">
      {/* Studio Control Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#DDD8CE] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1A1815] text-[#D4AF37]">
              <Sparkles className="h-4 w-4" strokeWidth={2} />
            </div>
            <div>
              <h1 className="text-base font-extrabold leading-tight text-[#1A1815]">
                {activeEvent.name}
              </h1>
              <p className="text-xs font-medium text-[#524D45]">
                Panel Operator · Mode Offline Mandiri
              </p>
            </div>
          </div>

          {/* Button Buka Tampilan Utama (New Window) */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleOpenDisplay}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold transition-colors ${
                displayConnected
                  ? 'border border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46] hover:bg-[#D1FAE5]'
                  : 'bg-[#1A1815] text-white hover:bg-[#332F2A]'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  displayConnected ? 'bg-[#136F4A]' : 'bg-[#D4AF37]'
                }`}
              />
              <span>
                {displayConnected ? 'Tampilan Utama Terbuka' : 'Buka Tampilan Utama'}
              </span>
              <ExternalLink className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <nav className="-mb-px flex gap-1 overflow-x-auto" aria-label="Menu operator">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'border-[#1A1815] text-[#1A1815]'
                      : 'border-transparent text-[#524D45] hover:border-[#C5BEB0] hover:text-[#1A1815]'
                  }`}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.75} />
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span
                      className={`font-mono-tabular rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        item.badge === 'LIVE'
                          ? 'bg-[#B91C1C] text-white'
                          : isActive
                            ? 'bg-[#1A1815] text-white'
                            : 'bg-[#ECE9E1] text-[#524D45]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Popup Blocker Notice */}
      {popupWarning && (
        <div className="mx-auto mt-4 max-w-7xl px-4 sm:px-6">
          <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#991B1B]">
            Browser memblokir pembukaan jendela baru (Pop-up). Izinkan pop-up pada ikon di sebelah kanan bilah alamat browser, lalu klik kembali tombol <strong>Buka Tampilan Utama</strong>.
          </div>
        </div>
      )}

      {/* Main Operator Workspace */}
      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6">
        {activeTab === 'control' && (
          <DrawControlPanel
            sortedPrizes={lottery.sortedPrizes}
            selectedPrize={lottery.selectedPrize}
            activePrizeSnapshot={lottery.activePrizeSnapshot}
            records={records}
            eligibleCount={lottery.eligibleParticipants.length}
            totalParticipantsCount={participants.length}
            phase={lottery.phase}
            rollingNomorRangka={lottery.rollingNomorRangka}
            winner={lottery.winner}
            nextPrize={lottery.nextPrize}
            canStartDraw={lottery.canStartDraw}
            stopDelayMs={lottery.stopDelayMs}
            onChangeStopDelayMs={lottery.setStopDelayMs}
            displayConnected={displayConnected}
            onOpenDisplay={handleOpenDisplay}
            onSelectPrize={lottery.selectPrize}
            onStartDraw={lottery.startDraw}
            onStopDraw={lottery.stopDraw}
            onResetWinner={lottery.resetSpecificWinner}
            onStandby={lottery.setStageStandby}
            onShowRecap={lottery.showPrizeRecap}
            onNextPrize={lottery.goToNextPrize}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'participants' && (
          <ParticipantsPanel
            participants={participants}
            isDrawingActive={isDrawingActive}
            onRefresh={loadAllData}
          />
        )}

        {activeTab === 'prizes' && (
          <PrizesPanel
            prizes={prizes}
            records={records}
            isDrawingActive={isDrawingActive}
            onRefresh={loadAllData}
          />
        )}

        {activeTab === 'events' && (
          <EventsPanel
            events={events}
            activeEvent={activeEvent}
            previewPrize={lottery.activePrizeSnapshot}
            onRefresh={loadAllData}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsPanel
            records={records}
            participants={participants}
            prizes={prizes}
            activeEvent={activeEvent}
            isDrawingActive={isDrawingActive}
            onAfterResetOrRestore={async () => {
              lottery.setStageStandby();
              await loadAllData();
            }}
          />
        )}
      </main>
    </div>
  );
};
