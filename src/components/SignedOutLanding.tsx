import React from 'react';
import {
  CalendarClock,
  FileSpreadsheet,
  FileText,
  MapPin,
  MessageSquare,
} from 'lucide-react';
import {
  DOCTOR_PROFILE,
  MANUAL_BOOK_REFERENCE_SCANS,
} from '../data/seedData';
import { ClinicEmblem } from './ClinicEmblem';

interface SignedOutLandingProps {
  onSignIn: () => void;
  isSigningIn: boolean;
  notice: string | null;
}

export const SignedOutLanding: React.FC<SignedOutLandingProps> = ({
  onSignIn,
  isSigningIn,
  notice,
}) => {
  return (
    <div className="min-h-screen bg-[#F7F6F4] text-zinc-900 flex flex-col">
      {/* Clean 3-zone top bar */}
      <header className="bg-white border-b border-zinc-200 px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <ClinicEmblem className="w-8 h-8 shrink-0" />
          <span className="font-display text-sm font-bold tracking-tight text-zinc-900">
            dr. Putri Ade Meuratana, Sp.Ak
          </span>
        </div>
        <div className="hidden md:flex items-center gap-6 text-xs text-zinc-500">
          <span className="whitespace-nowrap">Spesialis Akupunktur Medik</span>
          <span aria-hidden="true">·</span>
          <span className="whitespace-nowrap">Banda Aceh</span>
        </div>
        <div className="shrink-0">
          <button
            type="button"
            onClick={onSignIn}
            disabled={isSigningIn}
            className="px-4 py-2 text-xs font-medium text-white bg-[#881B23] rounded-lg hover:bg-[#6F151C] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isSigningIn ? 'Menghubungkan...' : 'Masuk Google'}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-10 lg:py-14 space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left 7 cols: Auth Connect Card */}
          <section className="lg:col-span-7 bg-white border border-zinc-200 rounded-lg p-7 sm:p-9 flex flex-col justify-between gap-8">
            <div className="space-y-4">
              <div className="text-xs font-medium text-[#881B23]">
                Praktek Spesialis Akupunktur Medik · Database Google Sheets
              </div>
              <h1
                className="text-2xl sm:text-3xl font-display font-bold text-zinc-900 tracking-tight leading-tight"
                style={{ textWrap: 'balance' }}
              >
                Backup Buku Rekam Medis Manual &amp; Manajemen Klinik di Google Sheets
              </h1>
              <p className="text-sm text-zinc-600 leading-relaxed max-w-xl">
                Hubungkan akun Google Anda untuk membaca dan menyimpan langsung data pasien, transkrip 3 kolom <em>Status Rawat Jalan</em>, <em>Persetujuan Tindakan Medis</em>, jadwal janji temu, antrian WhatsApp n8n, serta catatan pembayaran di <strong>Google Sheets</strong> milik klinik Anda sendiri.
              </p>

              <div className="pt-2 space-y-3">
                {/* Official-style Sign in with Google button */}
                <button
                  type="button"
                  onClick={onSignIn}
                  disabled={isSigningIn}
                  className="inline-flex items-center justify-center gap-3 px-5 py-2.5 bg-white border border-zinc-300 rounded-lg text-sm font-medium text-zinc-800 hover:bg-zinc-50 hover:border-zinc-400 active:bg-zinc-100 disabled:opacity-60 transition-colors shadow-xs cursor-pointer"
                >
                  <svg
                    version="1.1"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 48 48"
                    className="w-5 h-5 shrink-0 block"
                    aria-hidden="true"
                  >
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                    <path fill="none" d="M0 0h48v48H0z" />
                  </svg>
                  <span>
                    {isSigningIn
                      ? 'Menghubungkan ke Google...'
                      : 'Sign in with Google'}
                  </span>
                </button>

                {notice && (
                  <p className="text-xs text-[#881B23] font-medium">{notice}</p>
                )}

                <p className="text-xs text-zinc-500">
                  Mengakses layanan <strong>Google Sheets</strong> sesuai izin Anda. Setiap penyimpanan atau perubahan baris akan selalu meminta konfirmasi sebelum ditulis ke spreadsheet.
                </p>
              </div>
            </div>

            <div className="pt-5 border-t border-zinc-200 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-zinc-600">
              {DOCTOR_PROFILE.locations.map((loc) => (
                <div key={loc.id} className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#881B23] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-zinc-900">{loc.label}</div>
                    <div>{loc.address}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Right 5 cols: What connecting unlocks */}
          <aside className="lg:col-span-5 bg-white border border-zinc-200 rounded-lg p-6 flex flex-col justify-between gap-6">
            <div>
              <h2 className="text-sm font-semibold text-zinc-900">
                Modul yang Terhubung ke Google Sheets
              </h2>
              <p className="text-xs text-zinc-500 mt-1">
                Semua data disimpan rapi dalam 6 tab Google Spreadsheet yang dapat Anda buka dan kelola kapan saja.
              </p>

              <div className="mt-5 divide-y divide-zinc-100 text-xs">
                <div className="py-3 flex items-start gap-3">
                  <FileText className="w-4 h-4 text-[#881B23] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-zinc-900">
                      Identitas, Rawat Jalan &amp; Persetujuan Tindakan
                    </div>
                    <div className="text-zinc-500 mt-0.5">
                      Format persis buku fisik + lampiran foto catatan manual.
                    </div>
                  </div>
                </div>
                <div className="py-3 flex items-start gap-3">
                  <CalendarClock className="w-4 h-4 text-[#881B23] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-zinc-900">
                      Jadwal Lampulo &amp; Peunayong
                    </div>
                    <div className="text-zinc-500 mt-0.5">
                      Pengaturan sesi terapi dan status tindakan per lokasi.
                    </div>
                  </div>
                </div>
                <div className="py-3 flex items-start gap-3">
                  <MessageSquare className="w-4 h-4 text-[#881B23] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-zinc-900">
                      Antrian WhatsApp Business &amp; n8n
                    </div>
                    <div className="text-zinc-500 mt-0.5">
                      Sinkron langsung dengan tab Antrian di Google Sheets.
                    </div>
                  </div>
                </div>
                <div className="py-3 flex items-start gap-3">
                  <FileSpreadsheet className="w-4 h-4 text-[#881B23] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-zinc-900">
                      Kasir QRIS / VA &amp; Arsip Spreadsheet
                    </div>
                    <div className="text-zinc-500 mt-0.5">
                      Pembukuan pembayaran digital otomatis tersimpan di tab Pembayaran.
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Reference Booklet Thumbnails */}
            <div className="pt-4 border-t border-zinc-200">
              <div className="text-[11px] font-medium text-zinc-500 mb-2.5">
                Format digital mengikuti 4 lembar buku rekam medis praktek:
              </div>
              <div className="grid grid-cols-4 gap-2">
                {MANUAL_BOOK_REFERENCE_SCANS.map((scan) => (
                  <div
                    key={scan.id}
                    className="aspect-[3/4] rounded border border-zinc-200 overflow-hidden bg-zinc-100"
                    title={scan.title}
                  >
                    <img
                      src={scan.path}
                      alt={scan.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};
