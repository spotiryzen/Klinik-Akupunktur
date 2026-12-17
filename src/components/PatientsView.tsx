import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  FileText,
  Plus,
  Search,
  UserPlus,
  X,
} from 'lucide-react';
import { Patient, PracticeLocation, VisitRecord } from '../types/clinic';

interface PatientsViewProps {
  patients: Patient[];
  visitRecords: VisitRecord[];
  onAddPatient: (payload: Record<string, unknown>) => Promise<string | undefined>;
  onOpenEmr: (patientId: string) => void;
  onScheduleForPatient: (patientId: string) => void;
}

export const PatientsView: React.FC<PatientsViewProps> = ({
  patients,
  visitRecords,
  onAddPatient,
  onOpenEmr,
  onScheduleForPatient,
}) => {
  const [search, setSearch] = useState('');
  const [locationFilter, setLocationFilter] = useState<
    'Semua' | PracticeLocation
  >('Semua');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(
    patients[0]?.id ?? null
  );
  const [showAddModal, setShowAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Exact fields from physical booklet Page 1 (praktek2_d2847fa5.jpg)
  const [form, setForm] = useState({
    rmNumber: '',
    fullName: '',
    occupation: '',
    ttl: '',
    whatsapp: '628',
    address: '',
    allergies: 'Tidak ada',
    gender: 'Perempuan' as 'Laki-laki' | 'Perempuan',
    practiceLocation: 'Lampulo' as PracticeLocation,
    contraindicationText: '',
    medicalHistory: '',
  });

  const filteredPatients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return patients.filter((p) => {
      if (locationFilter !== 'Semua' && p.practiceLocation !== locationFilter)
        return false;
      if (!q) return true;
      return (
        p.fullName.toLowerCase().includes(q) ||
        p.rmNumber.toLowerCase().includes(q) ||
        p.whatsapp.includes(q) ||
        p.occupation.toLowerCase().includes(q)
      );
    });
  }, [patients, search, locationFilter]);

  const selectedPatient =
    patients.find((p) => p.id === selectedPatientId) ??
    filteredPatients[0] ??
    null;

  const selectedVisits = useMemo(() => {
    if (!selectedPatient) return [];
    return visitRecords
      .filter((r) => r.patientId === selectedPatient.id)
      .sort((a, b) => b.visitDate.localeCompare(a.visitDate));
  }, [visitRecords, selectedPatient]);

  const handleCreatePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim()) return;
    setSubmitting(true);
    try {
      const createdId = await onAddPatient({
        rmNumber: form.rmNumber.trim(),
        fullName: form.fullName.trim(),
        occupation: form.occupation.trim(),
        ttl: form.ttl.trim(),
        whatsapp: form.whatsapp,
        address: form.address.trim(),
        allergies: form.allergies.trim() || 'Tidak ada',
        gender: form.gender,
        practiceLocation: form.practiceLocation,
        contraindications: form.contraindicationText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        medicalHistory: form.medicalHistory.trim(),
      });
      if (createdId) setSelectedPatientId(createdId);
      setShowAddModal(false);
      setForm({
        rmNumber: '',
        fullName: '',
        occupation: '',
        ttl: '',
        whatsapp: '628',
        address: '',
        allergies: 'Tidak ada',
        gender: 'Perempuan',
        practiceLocation: 'Lampulo',
        contraindicationText: '',
        medicalHistory: '',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari Nama Pasien, NO. RM, Pekerjaan, atau Telp/Hp..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#881B23]"
            />
          </div>
          <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg shrink-0">
            {(['Semua', 'Lampulo', 'Peunayong'] as const).map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => setLocationFilter(loc)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  locationFilter === loc
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {loc}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#881B23] rounded-lg hover:bg-[#6F151C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          Registrasi Pasien Baru
        </button>
      </div>

      {/* Master-Detail Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-zinc-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-900">
              Indeks Pasien Rekam Medis (Google Sheets)
            </h2>
            <span className="text-xs text-zinc-500 tabular-nums">
              {filteredPatients.length} dari {patients.length} pasien
            </span>
          </div>

          {filteredPatients.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="text-xs font-medium text-zinc-700">
                {patients.length === 0
                  ? 'Belum ada data pasien di tab Pasien Google Sheets.'
                  : 'Tidak ada pasien sesuai kata kunci pencarian.'}
              </p>
              {patients.length === 0 && (
                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#881B23] rounded-lg hover:bg-[#6F151C] cursor-pointer"
                >
                  Registrasi Pasien Pertama
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 bg-[#FAF9F7] text-xs font-medium text-zinc-500">
                    <th className="py-2.5 px-5">NO. RM & Nama Pasien</th>
                    <th className="py-2.5 px-3">Pekerjaan / JK</th>
                    <th className="py-2.5 px-3">Telp/Hp</th>
                    <th className="py-2.5 px-5 text-right">Sesi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 text-sm">
                  {filteredPatients.map((p) => {
                    const isSelected = selectedPatient?.id === p.id;
                    return (
                      <tr
                        key={p.id}
                        onClick={() => setSelectedPatientId(p.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-[#FDF2F3]/70' : 'hover:bg-zinc-50'
                        }`}
                      >
                        <td className="py-3 px-5">
                          <div className="font-medium text-zinc-900">
                            {p.fullName}
                          </div>
                          <div className="text-xs text-zinc-500 mt-0.5">
                            <span className="font-mono">{p.rmNumber}</span>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span>{p.practiceLocation}</span>
                            {p.contraindications.length > 0 && (
                              <>
                                <span className="mx-1.5" aria-hidden="true">·</span>
                                <span className="text-amber-700 font-medium">
                                  Kewaspadaan
                                </span>
                              </>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-xs text-zinc-600">
                          <div>{p.occupation || '-'}</div>
                          <div className="text-zinc-500">{p.gender}</div>
                        </td>
                        <td className="py-3 px-3 font-mono text-xs text-zinc-600 tabular-nums whitespace-nowrap">
                          +{p.whatsapp}
                        </td>
                        <td className="py-3 px-5 text-right font-mono text-xs font-semibold text-zinc-900 tabular-nums">
                          {p.totalSessions}x
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Detail Card matching booklet identity */}
        <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-lg p-5">
          {selectedPatient ? (
            <div className="space-y-5">
              <div className="pb-4 border-b border-zinc-200">
                <div className="font-mono text-xs text-[#881B23] font-semibold">
                  NO. RM : {selectedPatient.rmNumber}
                </div>
                <h3 className="text-lg font-display font-bold text-zinc-900 mt-0.5">
                  {selectedPatient.fullName}
                </h3>
                <div className="text-xs text-zinc-500 mt-1">
                  {selectedPatient.gender} · {selectedPatient.occupation || '-'} ·{' '}
                  Praktek {selectedPatient.practiceLocation}
                </div>
              </div>

              {selectedPatient.contraindications.length > 0 && (
                <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">
                      Kewaspadaan / Kontraindikasi Tindakan
                    </div>
                    <div className="mt-0.5">
                      {selectedPatient.contraindications.join(' · ')}
                    </div>
                  </div>
                </div>
              )}

              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                <div className="col-span-2">
                  <dt className="text-zinc-500">TTL (Tempat, Tanggal Lahir)</dt>
                  <dd className="text-zinc-900 mt-0.5">
                    {selectedPatient.ttl || '-'}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Telp / Hp (WhatsApp)</dt>
                  <dd className="font-mono text-zinc-900 mt-0.5 tabular-nums">
                    +{selectedPatient.whatsapp}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Alergi</dt>
                  <dd className="text-zinc-900 mt-0.5">
                    {selectedPatient.allergies}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-zinc-500">Alamat</dt>
                  <dd className="text-zinc-900 mt-0.5">
                    {selectedPatient.address || '-'}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-zinc-500">Ringkasan Riwayat Klinis</dt>
                  <dd className="text-zinc-800 mt-0.5 leading-relaxed">
                    {selectedPatient.medicalHistory || '-'}
                  </dd>
                </div>
              </dl>

              <div className="pt-4 border-t border-zinc-200">
                <h4 className="text-xs font-semibold text-zinc-900 mb-2">
                  Status Rawat Jalan Terakhir ({selectedVisits.length})
                </h4>
                {selectedVisits.length === 0 ? (
                  <p className="text-xs text-zinc-500">
                    Belum ada catatan backup buku manual untuk pasien ini.
                  </p>
                ) : (
                  <div className="divide-y divide-zinc-100">
                    {selectedVisits.slice(0, 3).map((rec) => (
                      <div key={rec.id} className="py-2.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-zinc-900">
                            Sesi #{rec.sessionNumber} · {rec.modality}
                          </span>
                          <span className="font-mono text-zinc-500 tabular-nums">
                            {rec.visitDate}
                          </span>
                        </div>
                        <div className="text-zinc-600 mt-0.5 line-clamp-2">
                          {rec.anamnesisExamDiagnosis}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-zinc-200 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onOpenEmr(selectedPatient.id)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[#881B23] rounded-lg hover:bg-[#6F151C] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Buka Buku RME
                </button>
                <button
                  type="button"
                  onClick={() => onScheduleForPatient(selectedPatient.id)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-700 border border-zinc-200 rounded-lg hover:bg-zinc-50 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Buat Janji Temu
                </button>
              </div>
            </div>
          ) : (
            <div className="py-10 text-center text-xs text-zinc-500">
              Pilih pasien dari daftar untuk melihat identitas buku rekam medis.
            </div>
          )}
        </div>
      </div>

      {/* Add Patient Modal matching booklet fields */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/40 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Registrasi Pasien Baru"
        >
          <div className="bg-white border border-zinc-200 rounded-lg w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
              <h3 className="text-base font-semibold text-zinc-900">
                Registrasi Identitas Pasien (Format Buku RME)
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 text-zinc-400 hover:text-zinc-800 cursor-pointer"
                aria-label="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreatePatient} className="p-5 space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    NO. RM (kosongkan untuk otomatis)
                  </label>
                  <input
                    type="text"
                    value={form.rmNumber}
                    onChange={(e) =>
                      setForm({ ...form, rmNumber: e.target.value })
                    }
                    placeholder="RM-2026-0225"
                    className="w-full px-3 py-2 text-xs font-mono border border-zinc-200 rounded-lg"
                  />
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
                    className="w-full px-3 py-2 text-xs border border-zinc-200 rounded-lg bg-white"
                  >
                    <option value="Lampulo">Jl. Kenanga II Lampulo</option>
                    <option value="Peunayong">Apotek Ratu Farma Peunayong</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Nama Pasien *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.fullName}
                    onChange={(e) =>
                      setForm({ ...form, fullName: e.target.value })
                    }
                    placeholder="Contoh: Cut Meutia Sari"
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Pekerjaan
                  </label>
                  <input
                    type="text"
                    value={form.occupation}
                    onChange={(e) =>
                      setForm({ ...form, occupation: e.target.value })
                    }
                    placeholder="ASN / Wiraswasta / IRT"
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    TTL (Tempat, Tanggal Lahir)
                  </label>
                  <input
                    type="text"
                    value={form.ttl}
                    onChange={(e) => setForm({ ...form, ttl: e.target.value })}
                    placeholder="Banda Aceh, 12 Mei 1986"
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Telp / Hp (WhatsApp) *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.whatsapp}
                    onChange={(e) =>
                      setForm({ ...form, whatsapp: e.target.value })
                    }
                    placeholder="62852..."
                    className="w-full px-3 py-2 text-sm font-mono border border-zinc-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Jenis Kelamin
                  </label>
                  <select
                    value={form.gender}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        gender: e.target.value as 'Laki-laki' | 'Perempuan',
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-white"
                  >
                    <option value="Perempuan">Perempuan</option>
                    <option value="Laki-laki">Laki-laki</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Alamat
                  </label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) =>
                      setForm({ ...form, address: e.target.value })
                    }
                    placeholder="Jl. ... Banda Aceh"
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Alergi
                  </label>
                  <input
                    type="text"
                    value={form.allergies}
                    onChange={(e) =>
                      setForm({ ...form, allergies: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Kewaspadaan (pisahkan koma)
                  </label>
                  <input
                    type="text"
                    value={form.contraindicationText}
                    onChange={(e) =>
                      setForm({ ...form, contraindicationText: e.target.value })
                    }
                    placeholder="Antikoagulan, Kehamilan..."
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Riwayat Medis Singkat
                  </label>
                  <textarea
                    rows={2}
                    value={form.medicalHistory}
                    onChange={(e) =>
                      setForm({ ...form, medicalHistory: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-zinc-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-medium text-zinc-600 border border-zinc-200 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#881B23] rounded-lg hover:bg-[#6F151C] disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan ke Google Sheets'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
