import React, { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  Image as ImageIcon,
  Link2,
  Plus,
  RefreshCw,
  X,
} from 'lucide-react';
import { MANUAL_BOOK_REFERENCE_SCANS } from '../data/seedData';
import { CLINIC_SHEETS } from '../lib/sheetsDb';
import { SheetTabSummary } from '../types/clinic';

interface GoogleSheetsViewProps {
  sheetSummary: SheetTabSummary | null;
  loading: boolean;
  onRefresh: () => void;
  onConnectSpreadsheet: (urlOrId: string) => Promise<void>;
  onCreateNewSpreadsheet: (title: string) => Promise<void>;
  onEnsureMissingTabs: () => Promise<void>;
}

export const GoogleSheetsView: React.FC<GoogleSheetsViewProps> = ({
  sheetSummary,
  loading,
  onRefresh,
  onConnectSpreadsheet,
  onCreateNewSpreadsheet,
  onEnsureMissingTabs,
}) => {
  const [urlInput, setUrlInput] = useState('');
  const [newTitle, setNewTitle] = useState(
    'Buku Rekam Medis — dr. Putri Ade Meuratana, Sp.Ak'
  );
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [lightbox, setLightbox] = useState<{
    src: string;
    title: string;
    subtitle: string;
  } | null>(null);

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    setErrorMsg(null);
    setStatusMsg(null);
    setBusy(true);
    try {
      await onConnectSpreadsheet(urlInput.trim());
      setUrlInput('');
      setStatusMsg('Google Spreadsheet berhasil terhubung dan dimuat.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Gagal menghubungkan Google Spreadsheet.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setErrorMsg(null);
    setStatusMsg(null);
    setBusy(true);
    try {
      await onCreateNewSpreadsheet(newTitle.trim());
      setStatusMsg(
        'Spreadsheet klinik baru dengan 6 tab resmi berhasil dibuat di akun Google Anda.'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal membuat Spreadsheet baru.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Connected Spreadsheet Status Card */}
      {sheetSummary && (
        <section className="bg-white border border-zinc-200 rounded-lg p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-200">
            <div className="min-w-0">
              <div className="text-xs font-medium text-emerald-700">
                Terhubung ke Google Sheets
              </div>
              <h2 className="text-lg font-display font-bold text-zinc-900 mt-0.5 truncate">
                {sheetSummary.title}
              </h2>
              <div className="text-xs font-mono text-zinc-500 mt-0.5 truncate">
                ID: {sheetSummary.spreadsheetId}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onRefresh}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-700 border border-zinc-200 rounded-lg hover:bg-zinc-50 whitespace-nowrap cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
                />
                Sinkronkan
              </button>
              <a
                href={sheetSummary.spreadsheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#881B23] rounded-lg hover:bg-[#6F151C] whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Buka di Google Sheets
              </a>
            </div>
          </div>

          {sheetSummary.missingTabs.length > 0 && (
            <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-900">
              <div>
                <strong>Tab klinik belum lengkap:</strong>{' '}
                <span className="font-mono">
                  {sheetSummary.missingTabs.join(', ')}
                </span>
              </div>
              <button
                type="button"
                onClick={onEnsureMissingTabs}
                className="px-3 py-1.5 font-medium text-white bg-[#881B23] rounded-md hover:bg-[#6F151C] whitespace-nowrap cursor-pointer"
              >
                Buat Tab Otomatis
              </button>
            </div>
          )}

          {/* 6 Live Tab Counts */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { tab: CLINIC_SHEETS.patients.name, label: 'Pasien', count: sheetSummary.counts.patients },
              { tab: CLINIC_SHEETS.visitRecords.name, label: 'Rawat Jalan', count: sheetSummary.counts.visitRecords },
              { tab: CLINIC_SHEETS.consents.name, label: 'Persetujuan', count: sheetSummary.counts.consents },
              { tab: CLINIC_SHEETS.appointments.name, label: 'Janji Temu', count: sheetSummary.counts.appointments },
              { tab: CLINIC_SHEETS.queue.name, label: 'Antrian WA', count: sheetSummary.counts.queue },
              { tab: CLINIC_SHEETS.invoices.name, label: 'Pembayaran', count: sheetSummary.counts.invoices },
            ].map((item) => (
              <div
                key={item.tab}
                className="p-3.5 border border-zinc-200 rounded-lg bg-[#FAF9F7]"
              >
                <div className="font-mono text-[11px] text-zinc-500 truncate">
                  {item.tab}
                </div>
                <div className="mt-1 text-xl font-mono font-bold text-zinc-900 tabular-nums">
                  {item.count}
                </div>
                <div className="text-[11px] text-zinc-500">{item.label}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {statusMsg && (
        <div className="px-4 py-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
          {errorMsg}
        </div>
      )}

      {/* Setup / Switch Google Spreadsheet */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleCreate}
          className="bg-white border border-zinc-200 rounded-lg p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
            <FileSpreadsheet className="w-4 h-4 text-[#881B23]" />
            Buat Google Spreadsheet Klinik Baru
          </div>
          <p className="text-xs text-zinc-600 leading-relaxed">
            Membuat 1 file Google Spreadsheet baru langsung di akun Google Anda berisi 6 tab standar (<code>Pasien</code>, <code>Status_Rawat_Jalan</code>, <code>Persetujuan_Tindakan</code>, <code>Janji_Temu</code>, <code>Antrian</code>, <code>Pembayaran</code>) lengkap dengan kolom header buku rekam medis fisik.
          </p>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">
              Nama File Spreadsheet
            </label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:border-[#881B23]"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#881B23] rounded-lg hover:bg-[#6F151C] disabled:opacity-50 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Buat Spreadsheet di Google Sheets
          </button>
        </form>

        <form
          onSubmit={handleConnect}
          className="bg-white border border-zinc-200 rounded-lg p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
            <Link2 className="w-4 h-4 text-[#881B23]" />
            Hubungkan Spreadsheet yang Sudah Ada
          </div>
          <p className="text-xs text-zinc-600 leading-relaxed">
            Tempel tautan penuh Google Spreadsheet (<code>https://docs.google.com/spreadsheets/d/...</code>) atau Spreadsheet ID milik klinik Anda. Sistem akan membaca tab yang sudah ada secara otomatis.
          </p>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">
              URL atau Spreadsheet ID
            </label>
            <input
              type="text"
              required
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://docs.google.com/spreadsheets/d/1BxiMVs0..."
              className="w-full px-3 py-2 text-sm font-mono border border-zinc-200 rounded-lg focus:outline-none focus:border-[#881B23]"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-zinc-800 border border-zinc-300 rounded-lg hover:bg-zinc-50 disabled:opacity-50 cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5 text-[#881B23]" />
            Hubungkan Spreadsheet
          </button>
        </form>
      </div>

      {/* Reference Gallery of the 4 Physical Booklet Photos */}
      <section className="bg-white border border-zinc-200 rounded-lg p-6 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900">
            Pemetaan Buku Rekam Medis Manual ke Tab Google Sheets
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Catatan manual pada buku fisik di-backup ke Google Sheets melalui formulir digital dan lampiran foto halaman di menu Rekam Medis (RME).
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {MANUAL_BOOK_REFERENCE_SCANS.map((scan) => (
            <button
              key={scan.id}
              type="button"
              onClick={() =>
                setLightbox({
                  src: scan.path,
                  title: scan.title,
                  subtitle: scan.subtitle,
                })
              }
              className="text-left border border-zinc-200 rounded-lg overflow-hidden hover:border-[#881B23] transition-colors flex flex-col cursor-pointer bg-white"
            >
              <div className="aspect-[3/4] bg-zinc-100 overflow-hidden border-b border-zinc-200">
                <img
                  src={scan.path}
                  alt={scan.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-zinc-900">
                    {scan.title}
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-1 leading-snug">
                    {scan.subtitle}
                  </p>
                </div>
                <div className="text-[11px] font-medium text-[#881B23] inline-flex items-center gap-1">
                  <ImageIcon className="w-3 h-3" />
                  {scan.mappedModule}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/75 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightbox(null)}
        >
          <div
            className="bg-white rounded-lg max-w-2xl w-full overflow-hidden border border-zinc-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-zinc-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-zinc-900 truncate">
                  {lightbox.title}
                </div>
                <div className="text-[11px] text-zinc-500 truncate">
                  {lightbox.subtitle}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                className="p-1 text-zinc-500 hover:text-zinc-900 cursor-pointer"
                aria-label="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-zinc-100 flex justify-center max-h-[80vh] overflow-auto">
              <img
                src={lightbox.src}
                alt={lightbox.title}
                className="max-h-[72vh] w-auto object-contain rounded bg-white"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
