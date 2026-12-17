import React from 'react';
import { FileSpreadsheet, X } from 'lucide-react';

export interface SheetConfirmRequest {
  title: string;
  description: string;
  targetTab: string;
  summaryLines: string[];
  confirmLabel?: string;
}

interface ConfirmSheetModalProps {
  request: SheetConfirmRequest | null;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmSheetModal: React.FC<ConfirmSheetModalProps> = ({
  request,
  busy,
  onConfirm,
  onCancel,
}) => {
  if (!request) return null;

  return (
    <div
      className="fixed inset-0 z-[60] bg-zinc-950/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={request.title}
    >
      <div className="bg-white border border-zinc-200 rounded-lg w-full max-w-md overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <FileSpreadsheet className="w-4 h-4 text-[#881B23] shrink-0" />
            <h3 className="text-sm font-semibold text-zinc-900 truncate">
              {request.title}
            </h3>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="p-1 text-zinc-400 hover:text-zinc-800 cursor-pointer"
            aria-label="Batal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          <p className="text-zinc-600 leading-relaxed">{request.description}</p>

          <div className="bg-[#FAF9F7] border border-zinc-200 rounded-lg p-3.5 space-y-1.5">
            <div className="font-mono text-[11px] font-semibold text-[#881B23]">
              Target Google Sheets · Tab: {request.targetTab}
            </div>
            <ul className="space-y-1 text-zinc-800">
              {request.summaryLines.map((line, i) => (
                <li key={i} className="leading-snug">
                  {line}
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={onCancel}
              className="px-4 py-2 text-xs font-medium text-zinc-600 border border-zinc-200 rounded-lg hover:bg-zinc-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={onConfirm}
              className="px-4 py-2 text-xs font-medium text-white bg-[#881B23] rounded-lg hover:bg-[#6F151C] disabled:opacity-50 cursor-pointer"
            >
              {busy
                ? 'Menyimpan ke Google Sheets...'
                : request.confirmLabel || 'Konfirmasi & Simpan'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
