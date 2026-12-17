import React from 'react';
import {
  ArrowRight,
  ChevronRight,
  FileSpreadsheet,
  FileText,
  MapPin,
  MessageSquare,
  PhoneCall,
} from 'lucide-react';
import { DOCTOR_PROFILE, formatRupiah } from '../data/seedData';
import {
  ActiveTab,
  Appointment,
  Invoice,
  Patient,
  QueueTicket,
  SheetTabSummary,
  VisitRecord,
} from '../types/clinic';
import { ClinicEmblem } from './ClinicEmblem';

interface DashboardViewProps {
  patients: Patient[];
  visitRecords: VisitRecord[];
  appointments: Appointment[];
  queue: QueueTicket[];
  invoices: Invoice[];
  sheetSummary: SheetTabSummary;
  onNavigate: (tab: ActiveTab) => void;
  onOpenEmrForPatient: (patientId: string) => void;
  onCallNextQueue: () => void;
  onCompleteCurrentQueue: (ticket: QueueTicket) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  patients,
  visitRecords,
  appointments,
  queue,
  invoices,
  sheetSummary,
  onNavigate,
  onOpenEmrForPatient,
  onCallNextQueue,
  onCompleteCurrentQueue,
}) => {
  const waitingQueue = queue.filter((q) => q.status === 'Menunggu');
  const activeQueue =
    queue.find((q) => q.status === 'Dipanggil') ||
    queue.find((q) => q.status === 'Dalam Tindakan');
  const paidTotal = invoices
    .filter((i) => i.paymentStatus === 'Lunas')
    .reduce((acc, inv) => acc + inv.totalAmount, 0);
  const pendingInvoicesCount = invoices.filter(
    (i) => i.paymentStatus !== 'Lunas'
  ).length;
  const manualBackupsCount = visitRecords.filter(
    (v) => v.backupSource === 'Backup Buku Manual'
  ).length;

  const getPatient = (id: string) => patients.find((p) => p.id === id);

  const statusColor = (status: Appointment['status']) => {
    switch (status) {
      case 'Selesai':
        return 'text-emerald-700';
      case 'Dalam Tindakan':
        return 'text-[#881B23]';
      case 'Check-in':
        return 'text-amber-700';
      case 'Dibatalkan':
        return 'text-red-700';
      default:
        return 'text-zinc-600';
    }
  };

  return (
    <div className="space-y-6">
      {/* 4-column flat operational metrics */}
      <section
        aria-label="Ringkasan operasional praktek"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white border border-zinc-200 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-zinc-200"
      >
        <div className="p-5">
          <div className="text-xs font-medium text-zinc-500">
            Pasien di Google Sheets
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-display font-bold text-zinc-900 tabular-nums">
              {patients.length}
            </span>
            <span className="text-xs text-zinc-500 tabular-nums">
              {appointments.length} jadwal
            </span>
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-zinc-500">
            Antrian WhatsApp &amp; Walk-in
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-display font-bold text-zinc-900 tabular-nums">
              {waitingQueue.length} menunggu
            </span>
            <span className="text-xs text-[#881B23] font-medium tabular-nums">
              {queue.filter((q) => q.source === 'WhatsApp n8n').length} via n8n
            </span>
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-zinc-500">
            Backup Rekam Medis
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-display font-bold text-zinc-900 tabular-nums">
              {visitRecords.length} catatan
            </span>
            <span className="text-xs text-zinc-500 tabular-nums">
              {manualBackupsCount} buku manual
            </span>
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-zinc-500">
            Penerimaan Tercatat
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-display font-bold text-zinc-900 font-mono tabular-nums">
              {formatRupiah(paidTotal)}
            </span>
            <span className="text-xs text-amber-700 font-medium tabular-nums">
              {pendingInvoicesCount} tertunda
            </span>
          </div>
        </div>
      </section>

      {/* Main 2-column split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-8 bg-white border border-zinc-200 rounded-lg flex flex-col">
          <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-zinc-900">
                Jadwal Janji Temu Terkini
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Praktek Lampulo (Pagi) · Apotek Ratu Farma Peunayong (Sore)
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('appointments')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#881B23] hover:text-[#6F151C] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Kelola jadwal
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {appointments.length === 0 ? (
            <div className="p-10 text-center flex-1 flex flex-col items-center justify-center gap-3">
              <p className="text-sm font-medium text-zinc-800">
                Belum ada janji temu tercatat di tab Janji_Temu.
              </p>
              <p className="text-xs text-zinc-500 max-w-sm">
                Mulai dengan mendaftarkan pasien pertama atau menambahkan jadwal kunjungan ke Google Sheets.
              </p>
              <div className="flex items-center gap-2 mt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('patients')}
                  className="px-3.5 py-2 text-xs font-medium text-white bg-[#881B23] rounded-lg hover:bg-[#6F151C] cursor-pointer"
                >
                  Registrasi Pasien Pertama
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('appointments')}
                  className="px-3.5 py-2 text-xs font-medium text-zinc-700 border border-zinc-200 rounded-lg hover:bg-zinc-50 cursor-pointer"
                >
                  Buat Jadwal
                </button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 text-xs font-medium text-zinc-500 bg-[#FAF9F7]">
                    <th className="py-2.5 px-5">Waktu</th>
                    <th className="py-2.5 px-3">Pasien</th>
                    <th className="py-2.5 px-3">Lokasi &amp; Tindakan</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-5 text-right">Buku RME</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 text-sm">
                  {appointments.slice(0, 6).map((apt) => {
                    const patient = getPatient(apt.patientId);
                    return (
                      <tr
                        key={apt.id}
                        className="hover:bg-zinc-50/80 transition-colors"
                      >
                        <td className="py-3 px-5 font-mono text-xs font-medium text-zinc-700 tabular-nums whitespace-nowrap">
                          <div>{apt.time}</div>
                          <div className="text-[11px] text-zinc-400">{apt.date}</div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-medium text-zinc-900 text-sm">
                            {patient?.fullName ?? 'Pasien'}
                          </div>
                          <div className="text-xs text-zinc-500">
                            <span className="font-mono">{patient?.rmNumber}</span>
                            {apt.chiefComplaint && (
                              <>
                                <span className="mx-1.5" aria-hidden="true">·</span>
                                <span>{apt.chiefComplaint}</span>
                              </>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="text-xs font-medium text-zinc-800">
                            {apt.modality}
                          </div>
                          <div className="text-xs text-zinc-500">
                            {apt.practiceLocation} · {apt.source}
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`text-xs font-medium ${statusColor(
                              apt.status
                            )}`}
                          >
                            {apt.status}
                          </span>
                        </td>
                        <td className="py-3 px-5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onOpenEmrForPatient(apt.patientId)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#881B23] hover:text-[#6F151C] cursor-pointer whitespace-nowrap"
                          >
                            Buka RME
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="lg:col-span-4 flex flex-col gap-6">
          <div className="bg-white border border-zinc-200 rounded-lg p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-zinc-900">
                Kendali Antrian Aktif
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('queue')}
                className="text-xs font-medium text-[#881B23] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Simulator WA n8n
              </button>
            </div>

            {activeQueue ? (
              <div className="py-3 border-y border-zinc-100">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-3xl font-mono font-bold text-[#881B23] tabular-nums tracking-tight">
                    {activeQueue.queueCode}
                  </span>
                  <span className="text-xs font-medium text-zinc-600">
                    {activeQueue.status} · {activeQueue.practiceLocation}
                  </span>
                </div>
                <div className="mt-2 text-sm font-medium text-zinc-900">
                  {activeQueue.patientName}
                </div>
                <div className="text-xs text-zinc-500 mt-0.5">
                  {activeQueue.serviceLabel}
                </div>
              </div>
            ) : (
              <div className="py-5 border-y border-zinc-100 text-xs text-zinc-500">
                Belum ada antrian aktif di tab Antrian.
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onCallNextQueue}
                disabled={waitingQueue.length === 0}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-[#881B23] text-white hover:bg-[#6F151C] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                Panggil Berikutnya
              </button>
              {activeQueue && (
                <button
                  type="button"
                  onClick={() => onCompleteCurrentQueue(activeQueue)}
                  className="px-3 py-2 text-xs font-medium rounded-lg border border-zinc-200 text-zinc-700 hover:bg-zinc-50 transition-colors whitespace-nowrap cursor-pointer"
                >
                  Selesai
                </button>
              )}
            </div>
          </div>

          <div className="bg-white border border-zinc-200 rounded-lg p-5 flex-1 flex flex-col justify-between gap-4">
            <div className="flex items-center gap-3 pb-3 border-b border-zinc-100">
              <ClinicEmblem className="w-10 h-10 shrink-0" />
              <div className="min-w-0">
                <div className="text-sm font-display font-bold text-zinc-900 truncate">
                  {DOCTOR_PROFILE.name}
                </div>
                <div className="text-xs text-[#881B23] font-medium">
                  {DOCTOR_PROFILE.specialty}
                </div>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              {DOCTOR_PROFILE.locations.map((loc) => (
                <div key={loc.id} className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#881B23] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-zinc-900">{loc.label}</div>
                    <div className="text-zinc-600">{loc.address}</div>
                    <div className="text-zinc-500 mt-0.5">{loc.hours}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-zinc-100 flex items-center justify-between text-xs gap-2">
              <span className="text-zinc-500 font-mono">
                HP: {DOCTOR_PROFILE.phone}
              </span>
              <span className="text-zinc-600 truncate">
                {sheetSummary.title}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Direct Operational Shortcuts */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('emr')}
          className="text-left bg-white border border-zinc-200 rounded-lg p-4 hover:border-[#881B23] transition-colors flex items-start justify-between gap-3 cursor-pointer"
        >
          <div>
            <div className="text-sm font-semibold text-zinc-900">
              Backup Catatan Buku Manual &amp; RME
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              Transkrip Status Rawat Jalan 3 kolom, lampiran foto buku kertas, &amp; Persetujuan Tindakan Medis.
            </p>
          </div>
          <FileText className="w-4 h-4 text-[#881B23] shrink-0 mt-0.5" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('sheets')}
          className="text-left bg-white border border-zinc-200 rounded-lg p-4 hover:border-[#881B23] transition-colors flex items-start justify-between gap-3 cursor-pointer"
        >
          <div>
            <div className="text-sm font-semibold text-zinc-900">
              Pengaturan Google Sheets
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              Buka file Google Spreadsheet, sinkronisasi 6 tab klinik, dan referensi 4 foto buku fisik.
            </p>
          </div>
          <FileSpreadsheet className="w-4 h-4 text-[#881B23] shrink-0 mt-0.5" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('queue')}
          className="text-left bg-white border border-zinc-200 rounded-lg p-4 hover:border-[#881B23] transition-colors flex items-start justify-between gap-3 cursor-pointer"
        >
          <div>
            <div className="text-sm font-semibold text-zinc-900">
              Antrian WhatsApp Business &amp; n8n
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              Simulasi antrian Lampulo &amp; Peunayong langsung ke tab Antrian Google Sheets.
            </p>
          </div>
          <MessageSquare className="w-4 h-4 text-[#881B23] shrink-0 mt-0.5" />
        </button>
      </section>
    </div>
  );
};
