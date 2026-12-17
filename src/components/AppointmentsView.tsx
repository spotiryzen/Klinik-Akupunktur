import React, { useMemo, useState } from 'react';
import { CalendarPlus, Check, FileText, Receipt, X } from 'lucide-react';
import {
  CONSENT_MODALITIES,
  DOCTOR_PROFILE,
  TODAY_ISO,
} from '../data/seedData';
import {
  Appointment,
  AppointmentStatus,
  Patient,
  PracticeLocation,
} from '../types/clinic';

interface AppointmentsViewProps {
  appointments: Appointment[];
  patients: Patient[];
  preselectedPatientId?: string | null;
  onClearPreselected?: () => void;
  onAddAppointment: (payload: Record<string, unknown>) => Promise<void>;
  onUpdateStatus: (id: string, status: AppointmentStatus) => Promise<void>;
  onOpenEmr: (patientId: string) => void;
  onCreateInvoiceForPatient: (
    patientId: string,
    location: PracticeLocation
  ) => void;
}

const TIME_SLOTS = [
  '08:30',
  '09:30',
  '10:30',
  '11:30',
  '16:00',
  '16:30',
  '17:30',
  '18:30',
];

export const AppointmentsView: React.FC<AppointmentsViewProps> = ({
  appointments,
  patients,
  preselectedPatientId,
  onClearPreselected,
  onAddAppointment,
  onUpdateStatus,
  onOpenEmr,
  onCreateInvoiceForPatient,
}) => {
  const [locationFilter, setLocationFilter] = useState<
    'Semua' | PracticeLocation
  >('Semua');
  const [statusFilter, setStatusFilter] = useState<'Semua' | AppointmentStatus>(
    'Semua'
  );
  const [showModal, setShowModal] = useState(Boolean(preselectedPatientId));
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    patientId: preselectedPatientId || patients[0]?.id || '',
    practiceLocation: 'Lampulo' as PracticeLocation,
    date: TODAY_ISO,
    time: '16:30',
    modality: 'Akupunktur',
    chiefComplaint: '',
    source: 'Resepsionis' as Appointment['source'],
  });

  const resolvedPatientId = form.patientId || preselectedPatientId || patients[0]?.id || '';

  const filtered = useMemo(() => {
    return appointments
      .filter((a) => {
        if (locationFilter !== 'Semua' && a.practiceLocation !== locationFilter)
          return false;
        if (statusFilter !== 'Semua' && a.status !== statusFilter) return false;
        return true;
      })
      .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  }, [appointments, locationFilter, statusFilter]);

  const handleCloseModal = () => {
    setShowModal(false);
    if (onClearPreselected) onClearPreselected();
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvedPatientId) return;
    setSubmitting(true);
    try {
      await onAddAppointment({ ...form, patientId: resolvedPatientId });
      handleCloseModal();
      setForm((prev) => ({ ...prev, chiefComplaint: '' }));
    } finally {
      setSubmitting(false);
    }
  };

  const statusTextClass = (status: AppointmentStatus) => {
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
    <div className="space-y-5">
      {/* Filter Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg">
            {(
              [
                'Semua',
                'Terjadwal',
                'Check-in',
                'Dalam Tindakan',
                'Selesai',
              ] as const
            ).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === s
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <select
            value={locationFilter}
            onChange={(e) =>
              setLocationFilter(e.target.value as 'Semua' | PracticeLocation)
            }
            aria-label="Filter Lokasi Praktek"
            className="px-3 py-2 text-xs font-medium bg-white border border-zinc-200 rounded-lg text-zinc-700"
          >
            <option value="Semua">Semua Lokasi Banda Aceh</option>
            <option value="Lampulo">Jl. Kenanga II Lampulo</option>
            <option value="Peunayong">Apotek Ratu Farma Peunayong</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          disabled={patients.length === 0}
          title={
            patients.length === 0
              ? 'Tambahkan data pasien terlebih dahulu di tab Pasien'
              : 'Buat janji temu baru'
          }
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#881B23] rounded-lg hover:bg-[#6F151C] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <CalendarPlus className="w-4 h-4" />
          Buat Janji Temu
        </button>
      </div>

      {/* Dual Banda Aceh Locations Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 bg-white border border-zinc-200 rounded-lg divide-y md:divide-y-0 md:divide-x divide-zinc-200">
        {DOCTOR_PROFILE.locations.map((loc) => {
          const locApts = appointments.filter(
            (a) => a.practiceLocation === loc.id && a.date === TODAY_ISO
          );
          return (
            <div key={loc.id} className="p-4 flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-zinc-900">
                  {loc.label}
                </div>
                <div className="text-xs text-zinc-500 mt-0.5">{loc.address}</div>
                <div className="text-[11px] text-zinc-500 mt-0.5">{loc.hours}</div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-lg font-mono font-bold text-zinc-900 tabular-nums">
                  {locApts.length}
                </div>
                <div className="text-[11px] text-zinc-500">sesi hari ini</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Schedule Table */}
      <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-zinc-200 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-900">
            Jadwal Janji Temu — {DOCTOR_PROFILE.name}
          </h2>
          <span className="text-xs text-zinc-500 tabular-nums">
            {filtered.length} jadwal
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 bg-[#FAF9F7] text-xs font-medium text-zinc-500">
                <th className="py-2.5 px-5">Waktu</th>
                <th className="py-2.5 px-3">Pasien & Keluhan</th>
                <th className="py-2.5 px-3">Lokasi Praktek</th>
                <th className="py-2.5 px-3">Tindakan</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-sm">
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 px-5 text-center text-xs text-zinc-500"
                  >
                    Belum ada jadwal janji temu di sheet{' '}
                    <span className="font-mono text-zinc-700">Janji_Temu</span>.
                    {patients.length === 0
                      ? ' Tambahkan pasien terlebih dahulu untuk membuat jadwal.'
                      : ' Klik "Buat Janji Temu" untuk menambahkan jadwal baru.'}
                  </td>
                </tr>
              )}
              {filtered.map((apt) => {
                const patient = patients.find((p) => p.id === apt.patientId);
                return (
                  <tr key={apt.id} className="hover:bg-zinc-50/80">
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <div className="font-mono text-xs font-semibold text-zinc-900 tabular-nums">
                        {apt.time}
                      </div>
                      <div className="font-mono text-[11px] text-zinc-500 tabular-nums">
                        {apt.date}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 max-w-xs">
                      <div className="font-medium text-zinc-900">
                        {patient?.fullName}
                      </div>
                      <div className="text-xs text-zinc-500 truncate mt-0.5">
                        {apt.chiefComplaint}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap text-xs">
                      <div className="font-medium text-zinc-800">
                        {apt.practiceLocation}
                      </div>
                      <div className="text-zinc-500">{apt.source}</div>
                    </td>
                    <td className="py-3.5 px-3 text-xs text-zinc-700 whitespace-nowrap">
                      <div>{apt.modality}</div>
                      <div className="text-[11px] text-zinc-500">
                        {apt.waConfirmed
                          ? 'Konfirmasi WA terkirim'
                          : 'Menunggu konfirmasi WA'}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span
                        className={`text-xs font-medium ${statusTextClass(
                          apt.status
                        )}`}
                      >
                        {apt.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {apt.status === 'Terjadwal' && (
                          <button
                            type="button"
                            onClick={() => onUpdateStatus(apt.id, 'Check-in')}
                            className="px-2.5 py-1 text-xs font-medium text-zinc-700 border border-zinc-200 rounded-md hover:bg-zinc-50 cursor-pointer"
                          >
                            Check-in
                          </button>
                        )}
                        {apt.status === 'Check-in' && (
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateStatus(apt.id, 'Dalam Tindakan');
                              onOpenEmr(apt.patientId);
                            }}
                            className="px-2.5 py-1 text-xs font-medium text-white bg-[#881B23] rounded-md hover:bg-[#6F151C] cursor-pointer"
                          >
                            Mulai Terapi
                          </button>
                        )}
                        {apt.status === 'Dalam Tindakan' && (
                          <>
                            <button
                              type="button"
                              onClick={() => onOpenEmr(apt.patientId)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#881B23] border border-[#881B23]/30 rounded-md hover:bg-[#FDF2F3] cursor-pointer"
                            >
                              <FileText className="w-3 h-3" />
                              RME
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateStatus(apt.id, 'Selesai')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-700 border border-emerald-200 rounded-md hover:bg-emerald-50 cursor-pointer"
                            >
                              <Check className="w-3 h-3" />
                              Selesai
                            </button>
                          </>
                        )}
                        {apt.status === 'Selesai' && (
                          <button
                            type="button"
                            onClick={() =>
                              onCreateInvoiceForPatient(
                                apt.patientId,
                                apt.practiceLocation
                              )
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-zinc-700 border border-zinc-200 rounded-md hover:bg-zinc-50 cursor-pointer"
                          >
                            <Receipt className="w-3 h-3" />
                            Kasir
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Appointment Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/40 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Buat Janji Temu"
        >
          <div className="bg-white border border-zinc-200 rounded-lg w-full max-w-lg">
            <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
              <h3 className="text-base font-semibold text-zinc-900">
                Jadwalkan Janji Temu
              </h3>
              <button
                type="button"
                onClick={handleCloseModal}
                className="p-1 text-zinc-400 hover:text-zinc-800 cursor-pointer"
                aria-label="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Pasien
                  </label>
                  <select
                    value={resolvedPatientId}
                    onChange={(e) =>
                      setForm({ ...form, patientId: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-white"
                  >
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.fullName} ({p.rmNumber})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Lokasi Praktek
                  </label>
                  <select
                    value={form.practiceLocation}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        practiceLocation: e.target.value as PracticeLocation,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-white"
                  >
                    <option value="Lampulo">Jl. Kenanga II Lampulo</option>
                    <option value="Peunayong">Apotek Ratu Farma Peunayong</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Modalitas Tindakan
                  </label>
                  <select
                    value={form.modality}
                    onChange={(e) =>
                      setForm({ ...form, modality: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-white"
                  >
                    {CONSENT_MODALITIES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Tanggal
                  </label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Jam (WIB)
                  </label>
                  <select
                    value={form.time}
                    onChange={(e) => setForm({ ...form, time: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-zinc-200 rounded-lg bg-white"
                  >
                    {TIME_SLOTS.map((t) => (
                      <option key={t} value={t}>
                        {t} WIB
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Keluhan Utama
                  </label>
                  <textarea
                    rows={2}
                    value={form.chiefComplaint}
                    onChange={(e) =>
                      setForm({ ...form, chiefComplaint: e.target.value })
                    }
                    placeholder="Keluhan singkat pasien..."
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-zinc-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 text-xs font-medium text-zinc-600 border border-zinc-200 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#881B23] rounded-lg hover:bg-[#6F151C] disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Jadwal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
