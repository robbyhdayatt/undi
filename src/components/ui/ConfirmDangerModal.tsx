import React, { useEffect, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmDangerModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmWord: string;
  confirmButtonLabel: string;
  extraOption?: {
    label: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
  };
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmDangerModal: React.FC<ConfirmDangerModalProps> = ({
  open,
  title,
  description,
  confirmWord,
  confirmButtonLabel,
  extraOption,
  onCancel,
  onConfirm,
}) => {
  const [typed, setTyped] = useState('');

  useEffect(() => {
    if (!open) return;
    setTyped('');
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  const isMatch = typed.trim().toUpperCase() === confirmWord.toUpperCase();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A1815]/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="danger-modal-title"
    >
      <div
        className="w-full max-w-md rounded-xl border border-[#DDD8CE] bg-white p-6"
        style={{ boxShadow: 'var(--shadow-elevated)' }}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FEE2E2] text-[#B91C1C]">
              <AlertTriangle className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <h3 id="danger-modal-title" className="text-lg font-bold text-[#1A1815]">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg p-1.5 text-[#524D45] transition-colors hover:bg-[#ECE9E1] hover:text-[#1A1815]"
            aria-label="Tutup dialog"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[#524D45]">{description}</p>

        {extraOption && (
          <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#DDD8CE] bg-[#F5F3EE] p-3 text-sm text-[#1A1815]">
            <input
              type="checkbox"
              checked={extraOption.checked}
              onChange={(e) => extraOption.onChange(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#B91C1C]"
            />
            <span>{extraOption.label}</span>
          </label>
        )}

        <div className="mt-4">
          <label htmlFor="confirm-danger-input" className="block text-xs font-semibold text-[#524D45]">
            Ketik <span className="font-mono-tabular font-bold text-[#B91C1C]">{confirmWord}</span> untuk melanjutkan:
          </label>
          <input
            id="confirm-danger-input"
            type="text"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder={confirmWord}
            autoFocus
            className="font-mono-tabular mt-1.5 w-full rounded-lg border border-[#C5BEB0] bg-white px-3 py-2 text-sm font-semibold text-[#1A1815] placeholder:text-[#6E685E]/55 focus:border-[#B91C1C] focus:outline-none"
          />
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-[#C5BEB0] bg-white px-4 py-2 text-sm font-semibold text-[#1A1815] transition-colors hover:bg-[#F5F3EE]"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={!isMatch}
            onClick={() => {
              if (isMatch) onConfirm();
            }}
            className="rounded-lg bg-[#B91C1C] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#991B1B] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {confirmButtonLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
