import React, { useRef, useState } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  ImagePlus,
  LayoutTemplate,
  Move,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import {
  CENTERED_STAGE_LAYOUT,
  createDefaultEvent,
  createId,
  db,
  DEFAULT_STAGE_LAYOUT,
  setActiveEventById,
} from '../../db/storage';
import { optimizeImageFile } from '../../services/image';
import type {
  ActivePrizeSnapshot,
  CardTheme,
  EventConfig,
  LotteryDesign,
  StageFontStyle,
} from '../../types/domain';
import { StageCanvasView, type LayoutKey } from '../../components/stage/StageCanvasView';

interface EventsPanelProps {
  events: EventConfig[];
  activeEvent: EventConfig;
  previewPrize: ActivePrizeSnapshot | null;
  onRefresh: () => Promise<void>;
}

const ELEMENT_LABELS: Record<LayoutKey, string> = {
  logo: 'Logo Event',
  eventName: 'Nama Event',
  prize: 'Gambar & Nama Hadiah',
  lottery: 'Lotre Undian',
};

const CARD_THEME_OPTIONS: { value: CardTheme; label: string }[] = [
  { value: 'obsidian-gold', label: 'Obsidian & Gold (Gelap Elegan)' },
  { value: 'pearl-light', label: 'Pearl Light (Terang Bersih)' },
  { value: 'crimson-gala', label: 'Crimson Gala (Merah Perayaan)' },
  { value: 'minimal-clear', label: 'Minimal Frosted (Transparan)' },
];

const LOTTERY_DESIGN_OPTIONS: { value: LotteryDesign; label: string }[] = [
  { value: 'split-flap', label: 'Papan Mekanik (Kotak Karakter Individual)' },
  { value: 'gala-card', label: 'Klasik Gala (Slot Bingkai Tunggal)' },
  { value: 'spotlight-minimal', label: 'Panggung Minimalis (Tanpa Kotak Berat)' },
  { value: 'marquee-banner', label: 'Pita Horizontal (Banner Lebar)' },
];

const FONT_STYLE_OPTIONS: { value: StageFontStyle; label: string }[] = [
  { value: 'ibm-modern', label: 'Modern Presisi (IBM Plex Sans)' },
  { value: 'playfair-gala', label: 'Editorial Mewah (Playfair Display)' },
  { value: 'outfit-stage', label: 'Kontemporer Tegas (Outfit)' },
  { value: 'cinzel-prestige', label: 'Seremonial Klasik (Cinzel)' },
];

export const EventsPanel: React.FC<EventsPanelProps> = ({
  events,
  activeEvent,
  previewPrize,
  onRefresh,
}) => {
  const bgInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedElement, setSelectedElement] = useState<LayoutKey>('lottery');
  const [previewWinnerMode, setPreviewWinnerMode] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const updateActiveEvent = async (patch: Partial<EventConfig>) => {
    const updated: EventConfig = {
      ...activeEvent,
      ...patch,
      updatedAt: Date.now(),
    };
    await db.events.put(updated);
    await onRefresh();
  };

  const handleCreateEvent = async () => {
    const base = createDefaultEvent();
    const newEvent: EventConfig = {
      ...base,
      id: createId('evt'),
      name: `Event Undian #${events.length + 1}`,
      isActive: true,
      updatedAt: Date.now(),
    };
    await db.transaction('rw', db.events, async () => {
      const all = await db.events.toArray();
      await Promise.all(all.map((ev) => db.events.update(ev.id, { isActive: false })));
      await db.events.put(newEvent);
    });
    await onRefresh();
  };

  const handleSwitchEvent = async (eventId: string) => {
    await setActiveEventById(eventId);
    await onRefresh();
  };

  const handleDeleteEvent = async (ev: EventConfig) => {
    if (events.length <= 1) {
      setErrorMsg('Minimal harus terdapat 1 event aktif.');
      return;
    }
    if (!window.confirm(`Hapus konfigurasi event "${ev.name}"?`)) return;
    await db.events.delete(ev.id);
    if (ev.isActive) {
      const remaining = events.find((item) => item.id !== ev.id);
      if (remaining) await setActiveEventById(remaining.id);
    }
    await onRefresh();
  };

  const handleUploadImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'background' | 'logo'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/jpg'].includes(file.type)) {
      setErrorMsg('Format file harus berupa JPG, JPEG, atau PNG.');
      return;
    }

    try {
      const dataUrl = await optimizeImageFile(
        file,
        kind === 'background'
          ? { maxWidth: 1920, maxHeight: 1080, quality: 0.88 }
          : { maxWidth: 800, maxHeight: 400, quality: 0.9 }
      );
      if (kind === 'background') {
        await updateActiveEvent({ backgroundDataUrl: dataUrl });
      } else {
        await updateActiveEvent({ logoDataUrl: dataUrl });
      }
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat gambar.');
    }
  };

  const handleUpdateElementPlacement = async (
    key: LayoutKey,
    patch: Partial<EventConfig['layout'][LayoutKey]>
  ) => {
    await updateActiveEvent({
      layout: {
        ...activeEvent.layout,
        [key]: {
          ...activeEvent.layout[key],
          ...patch,
        },
      },
    });
  };

  const currentPlacement = activeEvent.layout[selectedElement];

  return (
    <div className="space-y-6">
      {/* Header & Event Switcher */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#DDD8CE] pb-5 lg:flex-row lg:items-end">
        <div>
          <h2 className="text-2xl font-bold text-[#1A1815]">Pengaturan Event & Tata Letak Layar Utama</h2>
          <p className="mt-1 max-w-[70ch] text-sm text-[#524D45]">
            Kelola daftar event, gambar background (JPG/JPEG/PNG), logo, serta geser langsung posisi elemen pada pratinjau layar utama. Semua posisi disimpan dalam persentase agar responsif di seluruh ukuran layar.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCreateEvent}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#1A1815] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#332F2A]"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          <span>Buat Event Baru</span>
        </button>
      </div>

      {errorMsg && (
        <div className="flex items-center justify-between rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#991B1B]">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)} aria-label="Tutup pesan">
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      )}

      {/* Event Selector Strip */}
      <div className="flex flex-wrap items-center gap-2">
        {events.map((ev) => (
          <div
            key={ev.id}
            className={`inline-flex items-center rounded-lg border text-sm transition-colors ${
              ev.isActive
                ? 'border-[#1A1815] bg-[#1A1815] font-semibold text-white'
                : 'border-[#C5BEB0] bg-white font-medium text-[#1A1815] hover:bg-[#ECE9E1]'
            }`}
          >
            <button
              type="button"
              onClick={() => handleSwitchEvent(ev.id)}
              className="inline-flex items-center gap-2 px-3.5 py-2"
            >
              {ev.isActive && <Check className="h-3.5 w-3.5 text-[#D4AF37]" strokeWidth={2.5} />}
              <span>{ev.name}</span>
            </button>
            {events.length > 1 && (
              <button
                type="button"
                onClick={() => handleDeleteEvent(ev)}
                className={`mr-1.5 rounded p-1 ${
                  ev.isActive
                    ? 'text-white/75 hover:bg-white/15 hover:text-white'
                    : 'text-[#B91C1C] hover:bg-[#FEE2E2]'
                }`}
                aria-label={`Hapus event ${ev.name}`}
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        {/* Left Column: Event Identity, Background, Logo & Visual Style */}
        <div
          className="space-y-5 rounded-xl border border-[#DDD8CE] bg-white p-5 xl:col-span-4"
          style={{ boxShadow: 'var(--shadow-panel)' }}
        >
          <h3 className="text-base font-bold text-[#1A1815]">Identitas & Visual Event Aktif</h3>

          <div>
            <label htmlFor="evt-name" className="block text-xs font-semibold text-[#524D45]">
              Nama Event
            </label>
            <input
              id="evt-name"
              type="text"
              value={activeEvent.name}
              onChange={(e) => updateActiveEvent({ name: e.target.value })}
              placeholder="Masukkan nama event..."
              className="mt-1 w-full rounded-lg border border-[#C5BEB0] bg-white px-3 py-2 text-sm font-medium text-[#1A1815]"
            />
          </div>

          {/* Background Upload */}
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#524D45]">
                Background Event (JPG / JPEG / PNG)
              </span>
              {activeEvent.backgroundDataUrl && (
                <button
                  type="button"
                  onClick={() => updateActiveEvent({ backgroundDataUrl: '' })}
                  className="text-xs font-semibold text-[#B91C1C] hover:underline"
                >
                  Hapus Background
                </button>
              )}
            </div>
            <input
              ref={bgInputRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png"
              onChange={(e) => handleUploadImage(e, 'background')}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => bgInputRef.current?.click()}
              className="mt-1.5 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-[#C5BEB0] bg-[#F5F3EE]/70 px-3 py-3 text-xs font-semibold text-[#1A1815] transition-colors hover:border-[#1A1815] hover:bg-[#F5F3EE]"
            >
              <ImagePlus className="h-4 w-4" strokeWidth={1.75} />
              <span>
                {activeEvent.backgroundDataUrl ? 'Ganti Gambar Background' : 'Upload Gambar Background'}
              </span>
            </button>

            {activeEvent.backgroundDataUrl && (
              <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => updateActiveEvent({ backgroundFit: 'cover' })}
                  className={`rounded-md border px-2 py-1.5 text-xs font-semibold ${
                    activeEvent.backgroundFit === 'cover'
                      ? 'border-[#1A1815] bg-[#1A1815] text-white'
                      : 'border-[#C5BEB0] bg-white text-[#1A1815]'
                  }`}
                >
                  Potong (Cover)
                </button>
                <button
                  type="button"
                  onClick={() => updateActiveEvent({ backgroundFit: 'contain' })}
                  className={`rounded-md border px-2 py-1.5 text-xs font-semibold ${
                    activeEvent.backgroundFit === 'contain'
                      ? 'border-[#1A1815] bg-[#1A1815] text-white'
                      : 'border-[#C5BEB0] bg-white text-[#1A1815]'
                  }`}
                >
                  Utuh (Contain)
                </button>
                <button
                  type="button"
                  onClick={() => updateActiveEvent({ backgroundFit: 'fill' })}
                  className={`rounded-md border px-2 py-1.5 text-xs font-semibold ${
                    activeEvent.backgroundFit === 'fill'
                      ? 'border-[#1A1815] bg-[#1A1815] text-white'
                      : 'border-[#C5BEB0] bg-white text-[#1A1815]'
                  }`}
                >
                  Pas Layar (Fill)
                </button>
              </div>
            )}
          </div>

          {/* Logo Upload */}
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#524D45]">
                Logo Event (PNG Transparan / JPG)
              </span>
              {activeEvent.logoDataUrl && (
                <button
                  type="button"
                  onClick={() => updateActiveEvent({ logoDataUrl: '' })}
                  className="text-xs font-semibold text-[#B91C1C] hover:underline"
                >
                  Hapus Logo
                </button>
              )}
            </div>
            <input
              ref={logoInputRef}
              type="file"
              accept="image/png,image/jpeg,image/jpg"
              onChange={(e) => handleUploadImage(e, 'logo')}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => logoInputRef.current?.click()}
              className="mt-1.5 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-[#C5BEB0] bg-[#F5F3EE]/70 px-3 py-3 text-xs font-semibold text-[#1A1815] transition-colors hover:border-[#1A1815] hover:bg-[#F5F3EE]"
            >
              <ImagePlus className="h-4 w-4" strokeWidth={1.75} />
              <span>{activeEvent.logoDataUrl ? 'Ganti Logo Event' : 'Upload Logo Event'}</span>
            </button>
          </div>

          {/* Theme & Contrast Controls */}
          <div className="space-y-3 border-t border-[#ECE9E1] pt-4">
            <div>
              <label htmlFor="evt-lottery-design" className="block text-xs font-semibold text-[#524D45]">
                Desain Lotre Undian
              </label>
              <select
                id="evt-lottery-design"
                value={activeEvent.lotteryDesign ?? 'split-flap'}
                onChange={(e) =>
                  updateActiveEvent({ lotteryDesign: e.target.value as LotteryDesign })
                }
                className="mt-1 w-full rounded-lg border border-[#C5BEB0] bg-white px-3 py-2 text-sm font-medium text-[#1A1815]"
              >
                {LOTTERY_DESIGN_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="evt-font-style" className="block text-xs font-semibold text-[#524D45]">
                Gaya Font Layar Utama
              </label>
              <select
                id="evt-font-style"
                value={activeEvent.fontStyle ?? 'ibm-modern'}
                onChange={(e) =>
                  updateActiveEvent({ fontStyle: e.target.value as StageFontStyle })
                }
                className="mt-1 w-full rounded-lg border border-[#C5BEB0] bg-white px-3 py-2 text-sm font-medium text-[#1A1815]"
              >
                {FONT_STYLE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-[#524D45]">
                <label htmlFor="evt-font-scale">Ukuran Font Layar Utama</label>
                <div className="flex items-center gap-2">
                  {(activeEvent.fontScale ?? 1) !== 1 && (
                    <button
                      type="button"
                      onClick={() => updateActiveEvent({ fontScale: 1 })}
                      className="text-[11px] font-semibold text-[#9A7213] hover:underline"
                    >
                      Reset 100%
                    </button>
                  )}
                  <span className="font-mono-tabular text-[#1A1815]">
                    {Math.round((activeEvent.fontScale ?? 1) * 100)}%
                  </span>
                </div>
              </div>
              <input
                id="evt-font-scale"
                type="range"
                min={0.7}
                max={1.5}
                step={0.05}
                value={activeEvent.fontScale ?? 1}
                onChange={(e) => updateActiveEvent({ fontScale: Number(e.target.value) })}
                className="mt-1.5 w-full accent-[#1A1815]"
              />
            </div>

            <div>
              <label htmlFor="evt-theme" className="block text-xs font-semibold text-[#524D45]">
                Gaya Bingkai Lotre
              </label>
              <select
                id="evt-theme"
                value={activeEvent.cardTheme}
                onChange={(e) => updateActiveEvent({ cardTheme: e.target.value as CardTheme })}
                className="mt-1 w-full rounded-lg border border-[#C5BEB0] bg-white px-3 py-2 text-sm font-medium text-[#1A1815]"
              >
                {CARD_THEME_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="evt-accent" className="block text-xs font-semibold text-[#524D45]">
                  Warna Aksen
                </label>
                <div className="mt-1 flex items-center gap-2 rounded-lg border border-[#C5BEB0] px-2.5 py-1.5">
                  <input
                    id="evt-accent"
                    type="color"
                    value={activeEvent.accentColor}
                    onChange={(e) => updateActiveEvent({ accentColor: e.target.value })}
                    className="h-6 w-8 cursor-pointer border-0 bg-transparent p-0"
                  />
                  <span className="font-mono-tabular text-xs font-semibold uppercase text-[#1A1815]">
                    {activeEvent.accentColor}
                  </span>
                </div>
              </div>

              <div>
                <label htmlFor="evt-textcolor" className="block text-xs font-semibold text-[#524D45]">
                  Warna Judul Event
                </label>
                <div className="mt-1 flex items-center gap-2 rounded-lg border border-[#C5BEB0] px-2.5 py-1.5">
                  <input
                    id="evt-textcolor"
                    type="color"
                    value={activeEvent.textColor}
                    onChange={(e) => updateActiveEvent({ textColor: e.target.value })}
                    className="h-6 w-8 cursor-pointer border-0 bg-transparent p-0"
                  />
                  <span className="font-mono-tabular text-xs font-semibold uppercase text-[#1A1815]">
                    {activeEvent.textColor}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-[#524D45]">
                <label htmlFor="evt-overlay">Redupkan Background (Kontras Teks)</label>
                <span className="font-mono-tabular">{activeEvent.backgroundOverlay}%</span>
              </div>
              <input
                id="evt-overlay"
                type="range"
                min={0}
                max={75}
                value={activeEvent.backgroundOverlay}
                onChange={(e) => updateActiveEvent({ backgroundOverlay: Number(e.target.value) })}
                className="mt-1.5 w-full accent-[#1A1815]"
              />
            </div>
          </div>
        </div>

        {/* Right Column: Interactive Drag & Drop Stage Layout Editor */}
        <div
          className="space-y-4 rounded-xl border border-[#DDD8CE] bg-white p-5 xl:col-span-8"
          style={{ boxShadow: 'var(--shadow-panel)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Move className="h-4 w-4 text-[#9A7213]" strokeWidth={2} />
              <h3 className="text-base font-bold text-[#1A1815]">
                Editor Posisi Dinamis (Klik & Geser Elemen)
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewWinnerMode((v) => !v)}
                className="rounded-lg border border-[#C5BEB0] bg-[#F5F3EE] px-3 py-1.5 text-xs font-semibold text-[#1A1815] hover:bg-[#ECE9E1]"
              >
                {previewWinnerMode ? 'Mode Pratinjau: Pemenang' : 'Mode Pratinjau: Standby'}
              </button>

              <button
                type="button"
                onClick={() =>
                  updateActiveEvent({ layout: structuredClone(CENTERED_STAGE_LAYOUT) })
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#C5BEB0] bg-white px-3 py-1.5 text-xs font-semibold text-[#1A1815] hover:bg-[#F5F3EE]"
              >
                <LayoutTemplate className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Susun Tengah</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  updateActiveEvent({ layout: structuredClone(DEFAULT_STAGE_LAYOUT) })
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#C5BEB0] bg-white px-3 py-1.5 text-xs font-semibold text-[#1A1815] hover:bg-[#F5F3EE]"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Reset Default</span>
              </button>
            </div>
          </div>

          {/* Live 16:9 Drag-and-Drop Stage Canvas */}
          <div className="aspect-video w-full overflow-hidden rounded-xl border border-[#1A1815]/20">
            <StageCanvasView
              event={activeEvent}
              phase={previewWinnerMode ? 'revealed' : 'idle'}
              rollingNomorRangka="MH1JM5118PK102938"
              winner={
                previewWinnerMode
                  ? {
                      participantId: 'preview',
                      recordId: 'preview-rec',
                      nomorRangka: 'MH1JM5118PK102938',
                      nama: 'Budi Santoso',
                      nomorHp: '081234567890',
                    }
                  : null
              }
              activePrize={
                previewPrize ?? {
                  id: 'preview-prz',
                  namaHadiah: 'Contoh Hadiah Utama',
                  gambarDataUrl: '',
                  jumlah: 1,
                  wonCount: 0,
                  urutan: 1,
                }
              }
              editable
              selectedKey={selectedElement}
              onSelectKey={setSelectedElement}
              onUpdatePosition={(key, x, y) =>
                handleUpdateElementPlacement(key, { x, y })
              }
            />
          </div>

          {/* Element Tabs & Precision Sliders */}
          <div className="rounded-xl border border-[#DDD8CE] bg-[#F5F3EE] p-4">
            <div className="flex flex-wrap items-center gap-2">
              {(Object.keys(ELEMENT_LABELS) as LayoutKey[]).map((key) => {
                const isSelected = selectedElement === key;
                const isVis = activeEvent.layout[key].visible;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedElement(key)}
                    className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      isSelected
                        ? 'border-[#1A1815] bg-[#1A1815] text-white'
                        : 'border-[#C5BEB0] bg-white text-[#1A1815] hover:bg-[#ECE9E1]'
                    }`}
                  >
                    <span>{ELEMENT_LABELS[key]}</span>
                    {!isVis && <EyeOff className="h-3.5 w-3.5 opacity-70" strokeWidth={1.75} />}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() =>
                  handleUpdateElementPlacement(selectedElement, {
                    visible: !currentPlacement.visible,
                  })
                }
                className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-[#C5BEB0] bg-white px-3 py-1.5 text-xs font-semibold text-[#1A1815] hover:bg-[#ECE9E1]"
              >
                {currentPlacement.visible ? (
                  <>
                    <Eye className="h-3.5 w-3.5 text-[#136F4A]" strokeWidth={1.75} />
                    <span>Ditampilkan</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3.5 w-3.5 text-[#B91C1C]" strokeWidth={1.75} />
                    <span>Disembunyikan</span>
                  </>
                )}
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <div className="flex justify-between text-xs font-semibold text-[#524D45]">
                  <label htmlFor="pos-x">Posisi Horizontal (X)</label>
                  <span className="font-mono-tabular">{currentPlacement.x}%</span>
                </div>
                <input
                  id="pos-x"
                  type="range"
                  min={6}
                  max={94}
                  step={0.5}
                  value={currentPlacement.x}
                  onChange={(e) =>
                    handleUpdateElementPlacement(selectedElement, { x: Number(e.target.value) })
                  }
                  className="mt-1.5 w-full accent-[#1A1815]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-[#524D45]">
                  <label htmlFor="pos-y">Posisi Vertikal (Y)</label>
                  <span className="font-mono-tabular">{currentPlacement.y}%</span>
                </div>
                <input
                  id="pos-y"
                  type="range"
                  min={6}
                  max={94}
                  step={0.5}
                  value={currentPlacement.y}
                  onChange={(e) =>
                    handleUpdateElementPlacement(selectedElement, { y: Number(e.target.value) })
                  }
                  className="mt-1.5 w-full accent-[#1A1815]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-[#524D45]">
                  <label htmlFor="pos-scale">Ukuran Elemen</label>
                  <span className="font-mono-tabular">{Math.round(currentPlacement.scale * 100)}%</span>
                </div>
                <input
                  id="pos-scale"
                  type="range"
                  min={0.55}
                  max={1.65}
                  step={0.05}
                  value={currentPlacement.scale}
                  onChange={(e) =>
                    handleUpdateElementPlacement(selectedElement, {
                      scale: Number(e.target.value),
                    })
                  }
                  className="mt-1.5 w-full accent-[#1A1815]"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
