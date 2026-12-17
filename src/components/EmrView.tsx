import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Eraser,
  ExternalLink,
  Image as ImageIcon,
  Plus,
  Printer,
  Save,
  X,
} from 'lucide-react';
import {
  CONSENT_MODALITIES,
  DOCTOR_PROFILE,
  ICD10_PRESETS,
} from '../data/seedData';
import { compressImageForSheetCell } from '../lib/sheetsDb';
import {
  InformedConsent,
  Patient,
  PracticeLocation,
  VisitRecord,
} from '../types/clinic';
import { AcupunctureDiagram } from './AcupunctureDiagram';
import { ClinicEmblem } from './ClinicEmblem';

interface EmrViewProps {
  patients: Patient[];
  visitRecords: VisitRecord[];
  consents: InformedConsent[];
  selectedPatientId: string;
  onSelectPatient: (id: string) => void;
  onNavigatePatients: () => void;
  onSaveVisitRecord: (payload: {
    patientId: string;
    visitDate: string;
    practiceLocation: PracticeLocation;
    anamnesisExamDiagnosis: string;
    tataLaksana: string;
    modality: string;
    icd10Code: string;
    vasScore: number;
    selectedPoints: string[];
    manualBookPhoto: string | null;
    backupSource: 'Backup Buku Manual' | 'Input Digital';
  }) => Promise<boolean>;
  onSaveConsent: (payload: {
    patientId: string;
    signedDate: string;
    signerName: string;
    signerAge: string;
    signerGender: string;
    signerAddress: string;
    targetType: 'Diri Sendiri' | 'Wali';
    patientTargetName: string;
    patientTargetAge: string;
    patientTargetGender: string;
    patientTargetAddress: string;
    modalities: string[];
    otherModality: string;
    signatureDataUrl: string | null;
    manualScanPhoto: string | null;
    practiceLocation: PracticeLocation;
  }) => Promise<boolean>;
}

type BookletSheet = 'outpatient' | 'identity' | 'consent';

export const EmrView: React.FC<EmrViewProps> = ({
  patients,
  visitRecords,
  consents,
  selectedPatientId,
  onSelectPatient,
  onNavigatePatients,
  onSaveVisitRecord,
  onSaveConsent,
}) => {
  const todayIso = new Date().toISOString().slice(0, 10);
  const patient =
    patients.find((p) => p.id === selectedPatientId) ?? patients[0] ?? null;

  const [sheet, setSheet] = useState<BookletSheet>('outpatient');
  const [showAddVisit, setShowAddVisit] = useState(false);
  const [showPointPicker, setShowPointPicker] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<{
    src: string;
    caption: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const [visitDate, setVisitDate] = useState(todayIso);
  const [visitLocation, setVisitLocation] = useState<PracticeLocation>('Lampulo');
  const [backupSource, setBackupSource] = useState<
    'Backup Buku Manual' | 'Input Digital'
  >('Backup Buku Manual');
  const [anamnesisText, setAnamnesisText] = useState('');
  const [tataLaksanaText, setTataLaksanaText] = useState('');
  const [modality, setModality] = useState<string>('Akupunktur');
  const [icd10Code, setIcd10Code] = useState(ICD10_PRESETS[0].code);
  const [vasScore, setVasScore] = useState(4);
  const [selectedPoints, setSelectedPoints] = useState<string[]>(['LI4', 'ST36']);
  const [visitPhotoDataUrl, setVisitPhotoDataUrl] = useState<string | null>(null);
  const [visitPhotoLink, setVisitPhotoLink] = useState('');

  const [consentTargetType, setConsentTargetType] = useState<
    'Diri Sendiri' | 'Wali'
  >('Diri Sendiri');
  const [signerName, setSignerName] = useState('');
  const [signerAge, setSignerAge] = useState('');
  const [signerGender, setSignerGender] = useState<'Perempuan' | 'Laki-laki'>(
    'Perempuan'
  );
  const [signerAddress, setSignerAddress] = useState('');
  const [targetName, setTargetName] = useState('');
  const [targetAge, setTargetAge] = useState('');
  const [targetGender, setTargetGender] = useState('Perempuan');
  const [targetAddress, setTargetAddress] = useState('');
  const [consentModalities, setConsentModalities] = useState<string[]>([
    'Akupunktur',
  ]);
  const [otherModality, setOtherModality] = useState('');
  const [consentDate, setConsentDate] = useState(todayIso);
  const [consentPhoto, setConsentPhoto] = useState<string | null>(null);
  const [consentPhotoLink, setConsentPhotoLink] = useState('');
  const [showNewConsentForm, setShowNewConsentForm] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const [hasSigned, setHasSigned] = useState(false);

  const patientVisits = useMemo(() => {
    if (!patient) return [];
    return visitRecords
      .filter((v) => v.patientId === patient.id)
      .sort((a, b) => b.visitDate.localeCompare(a.visitDate));
  }, [visitRecords, patient]);

  const patientConsents = useMemo(() => {
    if (!patient) return [];
    return consents
      .filter((c) => c.patientId === patient.id)
      .sort((a, b) => b.signedDate.localeCompare(a.signedDate));
  }, [consents, patient]);

  useEffect(() => {
    if (!patient) return;
    setVisitLocation(patient.practiceLocation);
    setSignerName(patient.fullName);
    setSignerGender(patient.gender);
    setSignerAddress(patient.address);
    setTargetName(patient.fullName);
    setTargetGender(patient.gender);
    setTargetAddress(patient.address);
    setShowNewConsentForm(patientConsents.length === 0);
  }, [patient?.id]);

  const handleImageFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string | null) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError(null);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setPhotoError('Format foto harus JPG, PNG, atau WebP.');
      return;
    }
    try {
      const compactDataUrl = await compressImageForSheetCell(file);
      setter(compactDataUrl);
    } catch (err) {
      setPhotoError(
        err instanceof Error ? err.message : 'Gagal memproses foto.'
      );
    }
  };

  const togglePoint = (code: string) => {
    setSelectedPoints((prev) =>
      prev.includes(code) ? prev.filter((p) => p !== code) : [...prev, code]
    );
  };

  const handleSubmitVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patient || !anamnesisText.trim()) return;
    setSaving(true);
    try {
      const photoValue =
        visitPhotoLink.trim().startsWith('https://')
          ? visitPhotoLink.trim()
          : visitPhotoDataUrl;
      const saved = await onSaveVisitRecord({
        patientId: patient.id,
        visitDate,
        practiceLocation: visitLocation,
        anamnesisExamDiagnosis: anamnesisText.trim(),
        tataLaksana:
          tataLaksanaText.trim() ||
          `${modality}${selectedPoints.length ? ` · Titik: ${selectedPoints.join(', ')}` : ''}`,
        modality,
        icd10Code,
        vasScore,
        selectedPoints,
        manualBookPhoto: photoValue,
        backupSource,
      });
      if (saved) {
        setAnamnesisText('');
        setTataLaksanaText('');
        setVisitPhotoDataUrl(null);
        setVisitPhotoLink('');
        setShowAddVisit(false);
        setNotice('Catatan Status Rawat Jalan tersimpan ke Google Sheets.');
        setTimeout(() => setNotice(null), 3500);
      }
    } finally {
      setSaving(false);
    }
  };

  const getCanvasCoords = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const startDraw = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;
    isDrawingRef.current = true;
    setHasSigned(true);
    const { x, y } = getCanvasCoords(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCanvasCoords(e);
    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDraw = () => {
    isDrawingRef.current = false;
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSigned(false);
  };

  const toggleConsentModality = (m: string) => {
    setConsentModalities((prev) =>
      prev.includes(m) ? prev.filter((item) => item !== m) : [...prev, m]
    );
  };

  const handleSubmitConsent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patient || !signerName.trim()) return;
    setSaving(true);
    try {
      const sigUrl =
        hasSigned && canvasRef.current
          ? canvasRef.current.toDataURL('image/png')
          : null;
      const scanVal = consentPhotoLink.trim().startsWith('https://')
        ? consentPhotoLink.trim()
        : consentPhoto;

      const saved = await onSaveConsent({
        patientId: patient.id,
        signedDate: consentDate,
        signerName: signerName.trim(),
        signerAge: signerAge.trim() || '-',
        signerGender,
        signerAddress: signerAddress.trim() || patient.address,
        targetType: consentTargetType,
        patientTargetName:
          consentTargetType === 'Wali' ? targetName.trim() : signerName.trim(),
        patientTargetAge:
          consentTargetType === 'Wali' ? targetAge.trim() : signerAge.trim(),
        patientTargetGender:
          consentTargetType === 'Wali' ? targetGender : signerGender,
        patientTargetAddress:
          consentTargetType === 'Wali'
            ? targetAddress.trim()
            : signerAddress.trim(),
        modalities: consentModalities,
        otherModality: otherModality.trim(),
        signatureDataUrl: sigUrl,
        manualScanPhoto: scanVal,
        practiceLocation: patient.practiceLocation,
      });
      if (saved) {
        setShowNewConsentForm(false);
        setConsentPhoto(null);
        setConsentPhotoLink('');
        clearSignature();
        setNotice('Persetujuan Tindakan Medis tersimpan ke Google Sheets.');
        setTimeout(() => setNotice(null), 3500);
      }
    } finally {
      setSaving(false);
    }
  };

  if (!patient) {
    return (
      <div className="bg-white border border-zinc-200 rounded-lg p-10 text-center space-y-3">
        <h2 className="text-base font-semibold text-zinc-900">
          Belum Ada Pasien di Tab Pasien Google Sheets
        </h2>
        <p className="text-xs text-zinc-500 max-w-md mx-auto">
          Daftarkan identitas pasien pertama (NO. RM, Nama, Pekerjaan, TTL, Telp/Hp, Alamat, Alergi) untuk mulai mencatat dan mem-backup Buku Rekam Medis manual.
        </p>
        <button
          type="button"
          onClick={onNavigatePatients}
          className="px-4 py-2 text-xs font-medium text-white bg-[#881B23] rounded-lg hover:bg-[#6F151C] cursor-pointer"
        >
          Ke Manajemen Pasien
        </button>
      </div>
    );
  }

  const activeConsent = patientConsents[0] ?? null;

  return (
    <div className="space-y-5">
      {/* Top Patient Switcher & Booklet Sheet Selector */}
      <div className="bg-white border border-zinc-200 rounded-lg p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-0">
          <select
            value={patient.id}
            onChange={(e) => onSelectPatient(e.target.value)}
            aria-label="Pilih Pasien Rekam Medis"
            className="px-3 py-2 text-sm font-semibold text-zinc-900 border border-zinc-200 rounded-lg bg-white min-w-[260px] focus:outline-none focus:border-[#881B23]"
          >
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.rmNumber} — {p.fullName}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg">
            {(
              [
                { id: 'outpatient', label: 'Status Rawat Jalan' },
                { id: 'identity', label: 'Identitas Pasien' },
                { id: 'consent', label: 'Persetujuan Tindakan' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSheet(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  sheet === tab.id
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-700 border border-zinc-200 rounded-lg hover:bg-zinc-50 whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Cetak Lembar
          </button>
          {sheet === 'outpatient' && (
            <button
              type="button"
              onClick={() => setShowAddVisit((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#881B23] rounded-lg hover:bg-[#6F151C] whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {showAddVisit ? 'Tutup Form' : 'Backup / Catat Kunjungan'}
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className="px-4 py-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900 flex items-center gap-2 no-print">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          {notice}
        </div>
      )}

      {photoError && (
        <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 no-print">
          {photoError}
        </div>
      )}

      {patient.contraindications.length > 0 && (
        <div className="px-4 py-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 flex items-center gap-2.5 no-print">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
          <span>
            <strong>Kewaspadaan Klinis Pasien:</strong>{' '}
            {patient.contraindications.join(' · ')} — Alergi: {patient.allergies}
          </span>
        </div>
      )}

      {/* SHEET 1: STATUS RAWAT JALAN */}
      {sheet === 'outpatient' && (
        <div className="space-y-5">
          {showAddVisit && (
            <form
              onSubmit={handleSubmitVisit}
              className="bg-white border border-zinc-200 rounded-lg p-6 space-y-5 no-print"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-zinc-200">
                <div>
                  <h3 className="text-sm font-semibold text-zinc-900">
                    Input &amp; Backup Catatan Manual ke Google Sheets
                  </h3>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Transkrip catatan buku fisik dokter + lampiran foto ringkas atau tautan foto Google Drive/Photos.
                  </p>
                </div>
                <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg">
                  {(['Backup Buku Manual', 'Input Digital'] as const).map(
                    (src) => (
                      <button
                        key={src}
                        type="button"
                        onClick={() => setBackupSource(src)}
                        className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          backupSource === src
                            ? 'bg-white text-zinc-900 shadow-xs'
                            : 'text-zinc-600'
                        }`}
                      >
                        {src}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <label className="block font-medium text-zinc-700 mb-1">
                    Tanggal Kunjungan (Tgl)
                  </label>
                  <input
                    type="date"
                    value={visitDate}
                    onChange={(e) => setVisitDate(e.target.value)}
                    className="w-full px-3 py-2 font-mono border border-zinc-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-zinc-700 mb-1">
                    Lokasi Praktek
                  </label>
                  <select
                    value={visitLocation}
                    onChange={(e) =>
                      setVisitLocation(e.target.value as PracticeLocation)
                    }
                    className="w-full px-3 py-2 border border-zinc-200 rounded-lg bg-white"
                  >
                    <option value="Lampulo">Jl. Kenanga II Lampulo</option>
                    <option value="Peunayong">Apotek Ratu Farma Peunayong</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-zinc-700 mb-1">
                    Modalitas Utama
                  </label>
                  <select
                    value={modality}
                    onChange={(e) => setModality(e.target.value)}
                    className="w-full px-3 py-2 border border-zinc-200 rounded-lg bg-white"
                  >
                    {CONSENT_MODALITIES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-zinc-700 mb-1">
                    ICD-10 · VAS ({vasScore}/10)
                  </label>
                  <div className="flex items-center gap-2">
                    <select
                      value={icd10Code}
                      onChange={(e) => setIcd10Code(e.target.value)}
                      className="flex-1 px-2 py-2 font-mono border border-zinc-200 rounded-lg bg-white"
                    >
                      {ICD10_PRESETS.map((item) => (
                        <option key={item.code} value={item.code}>
                          {item.code}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      value={vasScore}
                      onChange={(e) => setVasScore(Number(e.target.value))}
                      className="w-14 px-2 py-2 font-mono border border-zinc-200 rounded-lg text-center"
                      aria-label="Skor Nyeri VAS"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-zinc-900 mb-1.5">
                    Kolom 2: Anamnesis / Pemeriksaan / Diagnosa *
                  </label>
                  <textarea
                    required
                    rows={5}
                    value={anamnesisText}
                    onChange={(e) => setAnamnesisText(e.target.value)}
                    placeholder="Salin catatan buku manual dokter:&#10;S: Keluhan utama & progres nyeri&#10;O: TD, palpasi lokal, ROM&#10;A: Diagnosis klinis"
                    className="w-full px-3 py-2.5 border border-zinc-200 rounded-lg focus:outline-none focus:border-[#881B23] leading-relaxed"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-zinc-900 mb-1.5">
                    Kolom 3: Tata laksana
                  </label>
                  <textarea
                    rows={5}
                    value={tataLaksanaText}
                    onChange={(e) => setTataLaksanaText(e.target.value)}
                    placeholder="Jenis tindakan (Akupunktur/Elektropunktur/TDP/Laserpunktur), titik akupunktur, edukasi, dan jadwal kontrol..."
                    className="w-full px-3 py-2.5 border border-zinc-200 rounded-lg focus:outline-none focus:border-[#881B23] leading-relaxed"
                  />
                </div>
              </div>

              {/* Photo Upload (compressed for Sheets cell) or https:// Link */}
              <div className="pt-4 border-t border-zinc-200 grid grid-cols-1 md:grid-cols-2 gap-4 items-start text-xs">
                <div className="space-y-2.5">
                  <label className="block font-medium text-zinc-800">
                    Lampiran Foto Buku Manual (dikompresi otomatis untuk Google Sheets) atau Tautan Drive
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 font-medium text-zinc-700 border border-zinc-200 rounded-lg hover:bg-zinc-50 cursor-pointer">
                      <Camera className="w-3.5 h-3.5 text-[#881B23]" />
                      Unggah Foto Halaman
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) =>
                          handleImageFileChange(e, setVisitPhotoDataUrl)
                        }
                        className="sr-only"
                      />
                    </label>
                    {visitPhotoDataUrl && (
                      <button
                        type="button"
                        onClick={() => setVisitPhotoDataUrl(null)}
                        className="text-red-700 hover:underline cursor-pointer"
                      >
                        Hapus foto
                      </button>
                    )}
                  </div>
                  <input
                    type="url"
                    value={visitPhotoLink}
                    onChange={(e) => setVisitPhotoLink(e.target.value)}
                    placeholder="Atau tempel tautan foto https://drive.google.com/..."
                    className="w-full px-3 py-2 border border-zinc-200 rounded-lg font-mono text-[11px]"
                  />
                  {visitPhotoDataUrl && (
                    <img
                      src={visitPhotoDataUrl}
                      alt="Pratinjau foto halaman buku manual"
                      className="h-24 rounded-md border border-zinc-200 object-cover"
                    />
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-zinc-800">
                      Titik Akupunktur ({selectedPoints.length}):{' '}
                      <span className="font-mono text-[#881B23]">
                        {selectedPoints.join(', ') || '-'}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowPointPicker((v) => !v)}
                      className="font-medium text-[#881B23] hover:underline cursor-pointer"
                    >
                      {showPointPicker ? 'Sembunyikan Peta' : 'Pilih dari Peta WHO'}
                    </button>
                  </div>
                </div>
              </div>

              {showPointPicker && (
                <div className="pt-4 border-t border-zinc-200">
                  <AcupunctureDiagram
                    selectedPoints={selectedPoints}
                    onTogglePoint={togglePoint}
                  />
                </div>
              )}

              <div className="pt-4 border-t border-zinc-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddVisit(false)}
                  className="px-4 py-2 text-xs font-medium text-zinc-600 border border-zinc-200 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#881B23] rounded-lg hover:bg-[#6F151C] disabled:opacity-50 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Menyimpan...' : 'Simpan ke Google Sheets'}
                </button>
              </div>
            </form>
          )}

          {/* Authentic 3-Column Paper Sheet */}
          <article className="bg-white border border-zinc-200 rounded-lg p-6 sm:p-8 print-sheet">
            <div className="text-center pb-5">
              <div className="flex items-center justify-center gap-3">
                <ClinicEmblem className="w-8 h-8" />
                <div className="text-left">
                  <h2 className="text-xl font-display font-bold tracking-tight text-zinc-900">
                    REKAM MEDIS
                  </h2>
                  <div className="text-xs text-zinc-600">
                    Status Rawat Jalan · {DOCTOR_PROFILE.name}
                  </div>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-zinc-200 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-600">
                <span>
                  Nama Pasien:{' '}
                  <strong className="text-zinc-900">{patient.fullName}</strong>
                </span>
                <span className="font-mono">
                  NO. RM:{' '}
                  <strong className="text-zinc-900">{patient.rmNumber}</strong>
                </span>
                <span>
                  Alergi:{' '}
                  <strong className="text-zinc-900">{patient.allergies}</strong>
                </span>
              </div>
            </div>

            <div className="border border-zinc-900 overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-900 bg-zinc-50 text-xs font-display font-bold text-zinc-900">
                    <th className="py-2.5 px-3 border-r border-zinc-900 w-28">
                      Tgl
                    </th>
                    <th className="py-2.5 px-4 border-r border-zinc-900">
                      Anamnesis / Pemeriksaan / Diagnosa
                    </th>
                    <th className="py-2.5 px-4 w-[42%]">Tata laksana</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-300 text-xs align-top">
                  {patientVisits.length === 0 ? (
                    <tr>
                      <td
                        colSpan={3}
                        className="py-12 px-4 text-center text-zinc-500"
                      >
                        Belum ada catatan Status Rawat Jalan di Google Sheets untuk pasien ini. Klik &ldquo;Backup / Catat Kunjungan&rdquo; untuk menambahkan baris pertama.
                      </td>
                    </tr>
                  ) : (
                    patientVisits.map((rec) => (
                      <tr key={rec.id} className="hover:bg-zinc-50/50">
                        <td className="py-4 px-3 border-r border-zinc-900 whitespace-nowrap">
                          <div className="font-mono font-semibold text-zinc-900 tabular-nums">
                            {rec.visitDate}
                          </div>
                          <div className="text-[11px] text-zinc-500 mt-1">
                            Sesi #{rec.sessionNumber}
                          </div>
                          <div className="text-[11px] text-zinc-500">
                            {rec.practiceLocation}
                          </div>
                          <div className="text-[11px] text-[#881B23] mt-1 font-medium">
                            {rec.backupSource}
                          </div>
                        </td>
                        <td className="py-4 px-4 border-r border-zinc-900">
                          <div className="whitespace-pre-line text-zinc-800 leading-relaxed">
                            {rec.anamnesisExamDiagnosis}
                          </div>
                          <div className="mt-2.5 text-[11px] text-zinc-500 font-mono tabular-nums">
                            {rec.icd10Code && `ICD-10: ${rec.icd10Code}`}
                            {rec.icd10Code ? ' · ' : ''}
                            VAS: {rec.vasScore}/10
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <div className="whitespace-pre-line text-zinc-800 leading-relaxed">
                            {rec.tataLaksana}
                          </div>
                          {rec.selectedPoints.length > 0 && (
                            <div className="mt-2 font-mono text-[11px] text-[#881B23]">
                              Titik: {rec.selectedPoints.join(' · ')}
                            </div>
                          )}
                          {rec.manualBookPhoto &&
                            (rec.manualBookPhoto.startsWith('https://') ? (
                              <a
                                href={rec.manualBookPhoto}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-[#881B23] hover:underline no-print"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                Buka tautan foto catatan manual
                              </a>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  setLightboxImage({
                                    src: rec.manualBookPhoto!,
                                    caption: `Arsip Foto Buku Manual — ${patient.fullName} (${rec.visitDate})`,
                                  })
                                }
                                className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-[#881B23] hover:underline cursor-pointer no-print"
                              >
                                <ImageIcon className="w-3.5 h-3.5" />
                                Lihat foto halaman buku manual
                              </button>
                            ))}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </article>
        </div>
      )}

      {/* SHEET 2: IDENTITAS PASIEN */}
      {sheet === 'identity' && (
        <article className="bg-white border border-zinc-200 rounded-lg p-6 sm:p-10 max-w-3xl mx-auto print-sheet">
          <div className="flex items-start justify-between gap-4 pb-4 border-b-2 border-zinc-900">
            <div className="flex items-center gap-3">
              <ClinicEmblem className="w-12 h-12 shrink-0" />
              <div>
                <div className="text-[11px] font-semibold text-[#881B23]">
                  {DOCTOR_PROFILE.specialty}
                </div>
                <div className="text-xs text-zinc-600">{DOCTOR_PROFILE.name}</div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs font-mono text-zinc-700">
                NO. RM :{' '}
                <strong className="text-zinc-900">{patient.rmNumber}</strong>
              </div>
              <h2 className="text-2xl font-display font-bold tracking-tight text-zinc-900 mt-1">
                REKAM MEDIS
              </h2>
            </div>
          </div>

          <dl className="mt-8 space-y-5 text-sm">
            {[
              { label: 'Nama Pasien', value: patient.fullName },
              { label: 'Pekerjaan', value: patient.occupation || '-' },
              { label: 'TTL', value: patient.ttl || '-' },
              { label: 'Telp/Hp', value: `+${patient.whatsapp}`, mono: true },
              { label: 'Alamat', value: patient.address || '-' },
              { label: 'Alergi', value: patient.allergies || 'Tidak ada' },
            ].map((row) => (
              <div
                key={row.label}
                className="grid grid-cols-[140px_16px_1fr] items-baseline border-b border-dotted border-zinc-300 pb-2"
              >
                <dt className="font-semibold text-zinc-900">{row.label}</dt>
                <span className="text-zinc-700">:</span>
                <dd
                  className={`text-zinc-900 ${
                    row.mono ? 'font-mono tabular-nums' : ''
                  }`}
                >
                  {row.value}
                </dd>
              </div>
            ))}

            <div className="grid grid-cols-[140px_16px_1fr] items-center pt-1">
              <dt className="font-semibold text-zinc-900">Jenis Kelamin</dt>
              <span className="text-zinc-700">:</span>
              <dd className="flex items-center gap-6 text-zinc-900">
                <span className="inline-flex items-center gap-2">
                  <span
                    className={`w-4 h-4 border border-zinc-900 inline-flex items-center justify-center text-xs font-bold ${
                      patient.gender === 'Perempuan'
                        ? 'bg-[#881B23] text-white border-[#881B23]'
                        : 'bg-white'
                    }`}
                  >
                    {patient.gender === 'Perempuan' ? '✓' : ''}
                  </span>
                  Perempuan
                </span>
                <span className="inline-flex items-center gap-2">
                  <span
                    className={`w-4 h-4 border border-zinc-900 inline-flex items-center justify-center text-xs font-bold ${
                      patient.gender === 'Laki-laki'
                        ? 'bg-[#881B23] text-white border-[#881B23]'
                        : 'bg-white'
                    }`}
                  >
                    {patient.gender === 'Laki-laki' ? '✓' : ''}
                  </span>
                  Laki-laki
                </span>
              </dd>
            </div>
          </dl>

          <div className="mt-10 pt-5 border-t border-zinc-200 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-zinc-500">
            <div>
              <div className="font-semibold text-zinc-800">Alamat Praktek 1:</div>
              <div>{DOCTOR_PROFILE.locations[0].address}</div>
              <div className="font-mono">HP: {DOCTOR_PROFILE.phone}</div>
            </div>
            <div>
              <div className="font-semibold text-zinc-800">Alamat Praktek 2:</div>
              <div>{DOCTOR_PROFILE.locations[1].address}</div>
            </div>
          </div>
        </article>
      )}

      {/* SHEET 3: PERSETUJUAN TINDAKAN MEDIS */}
      {sheet === 'consent' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between no-print">
            <div className="text-xs text-zinc-600">
              Arsip persetujuan di Google Sheets:{' '}
              <strong className="font-mono text-zinc-900">
                {patientConsents.length} dokumen
              </strong>
            </div>
            <button
              type="button"
              onClick={() => setShowNewConsentForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#881B23] rounded-lg hover:bg-[#6F151C] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {showNewConsentForm
                ? 'Lihat Dokumen Tersimpan'
                : 'Buat / Backup Persetujuan Baru'}
            </button>
          </div>

          {!showNewConsentForm && activeConsent ? (
            <article className="bg-white border border-zinc-200 rounded-lg p-6 sm:p-10 max-w-3xl mx-auto space-y-6 text-sm leading-relaxed print-sheet">
              <div className="text-center border-b border-zinc-200 pb-4">
                <h2 className="text-xl font-display font-bold text-zinc-900">
                  Persetujuan Tindakan Medis
                </h2>
                <div className="text-xs text-zinc-500 mt-1">
                  {DOCTOR_PROFILE.name} · NO. RM {patient.rmNumber}
                </div>
              </div>

              <div className="space-y-3">
                <p>Saya yang bertanda tangan dibawah ini :</p>
                <dl className="pl-4 space-y-1.5 text-sm">
                  <div className="grid grid-cols-[120px_14px_1fr]">
                    <dt>Nama</dt><span>:</span><dd className="font-medium">{activeConsent.signerName}</dd>
                  </div>
                  <div className="grid grid-cols-[120px_14px_1fr]">
                    <dt>Umur</dt><span>:</span><dd>{activeConsent.signerAge}</dd>
                  </div>
                  <div className="grid grid-cols-[120px_14px_1fr]">
                    <dt>Jenis Kelamin</dt><span>:</span><dd>{activeConsent.signerGender}</dd>
                  </div>
                  <div className="grid grid-cols-[120px_14px_1fr]">
                    <dt>Alamat</dt><span>:</span><dd>{activeConsent.signerAddress}</dd>
                  </div>
                </dl>

                <p className="pt-2">
                  Dengan ini menyatakan sesungguhnya telah memberikan{' '}
                  <strong>persetujuan</strong> untuk dilakukan tindakan medis berupa :{' '}
                  <strong className="text-[#881B23]">
                    {activeConsent.modalities.join(' / ')}
                    {activeConsent.otherModality
                      ? ` / ${activeConsent.otherModality}`
                      : ''}
                  </strong>
                </p>

                <p>
                  Terhadap{' '}
                  <strong>
                    {activeConsent.targetType === 'Diri Sendiri'
                      ? 'diri saya sendiri'
                      : `Wali (${activeConsent.patientTargetName})`}
                  </strong>
                </p>

                <p className="pt-2">
                  Yang tujuan sifat, perlunya tindakan medis tersebut diatas, serta resiko yang dapat ditimbulkannya telah cukup dijelaskan oleh dokter dan telah saya mengerti sepenuhnya.
                </p>
                <p>
                  Demikian pernyataan ini saya buat dengan penuh kesadaran dan tanpa paksaan.
                </p>
              </div>

              <div className="pt-8 grid grid-cols-2 gap-8 text-center text-sm">
                <div className="flex flex-col justify-between min-h-[120px]">
                  <div>Dokter</div>
                  <div className="font-medium text-zinc-900">
                    ( {DOCTOR_PROFILE.name} )
                  </div>
                </div>
                <div className="flex flex-col justify-between min-h-[120px]">
                  <div>
                    <div>Banda Aceh, {activeConsent.signedDate}</div>
                    <div>Yang Membuat Pernyataan</div>
                  </div>
                  <div className="flex flex-col items-center">
                    {activeConsent.signatureDataUrl && (
                      <img
                        src={activeConsent.signatureDataUrl}
                        alt="Tanda tangan pasien"
                        className="h-14 object-contain mb-1"
                      />
                    )}
                    <div className="font-medium text-zinc-900">
                      ( {activeConsent.signerName} )
                    </div>
                  </div>
                </div>
              </div>

              {activeConsent.manualScanPhoto && (
                <div className="pt-4 border-t border-zinc-200 flex items-center justify-between text-xs no-print">
                  <span className="text-zinc-500">
                    Lampiran lembar persetujuan bertanda tangan manual
                  </span>
                  {activeConsent.manualScanPhoto.startsWith('https://') ? (
                    <a
                      href={activeConsent.manualScanPhoto}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-medium text-[#881B23] hover:underline"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Buka Tautan Scan Manual
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxImage({
                          src: activeConsent.manualScanPhoto!,
                          caption: `Scan Persetujuan Tindakan Medis — ${patient.fullName} (${activeConsent.signedDate})`,
                        })
                      }
                      className="inline-flex items-center gap-1.5 font-medium text-[#881B23] hover:underline cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      Lihat Foto Arsip Manual
                    </button>
                  )}
                </div>
              )}
            </article>
          ) : (
            <form
              onSubmit={handleSubmitConsent}
              className="bg-white border border-zinc-200 rounded-lg p-6 sm:p-8 max-w-3xl mx-auto space-y-5 text-sm"
            >
              <div className="border-b border-zinc-200 pb-4">
                <h2 className="text-lg font-display font-bold text-zinc-900">
                  Formulir Persetujuan Tindakan Medis
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Tersimpan langsung di tab Persetujuan_Tindakan Google Sheets.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-medium text-zinc-700 mb-1">
                    Nama Pembuat Pernyataan *
                  </label>
                  <input
                    required
                    type="text"
                    value={signerName}
                    onChange={(e) => setSignerName(e.target.value)}
                    className="w-full px-3 py-2 border border-zinc-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-zinc-700 mb-1">
                    Umur
                  </label>
                  <input
                    type="text"
                    value={signerAge}
                    onChange={(e) => setSignerAge(e.target.value)}
                    placeholder="Contoh: 42 tahun"
                    className="w-full px-3 py-2 border border-zinc-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-zinc-700 mb-1">
                    Jenis Kelamin
                  </label>
                  <select
                    value={signerGender}
                    onChange={(e) =>
                      setSignerGender(
                        e.target.value as 'Perempuan' | 'Laki-laki'
                      )
                    }
                    className="w-full px-3 py-2 border border-zinc-200 rounded-lg bg-white"
                  >
                    <option value="Perempuan">Perempuan</option>
                    <option value="Laki-laki">Laki-laki</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-zinc-700 mb-1">
                    Tanggal (Banda Aceh)
                  </label>
                  <input
                    type="date"
                    value={consentDate}
                    onChange={(e) => setConsentDate(e.target.value)}
                    className="w-full px-3 py-2 font-mono border border-zinc-200 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-medium text-zinc-700 mb-1">
                    Alamat
                  </label>
                  <input
                    type="text"
                    value={signerAddress}
                    onChange={(e) => setSignerAddress(e.target.value)}
                    className="w-full px-3 py-2 border border-zinc-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-zinc-200 space-y-2.5">
                <div className="text-xs font-semibold text-zinc-900">
                  Tindakan Medis yang Disetujui:
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  {CONSENT_MODALITIES.map((mod) => {
                    const checked = consentModalities.includes(mod);
                    return (
                      <button
                        key={mod}
                        type="button"
                        onClick={() => toggleConsentModality(mod)}
                        className={`px-3 py-2 rounded-lg border text-left font-medium transition-colors cursor-pointer ${
                          checked
                            ? 'border-[#881B23] bg-[#FDF2F3] text-[#881B23]'
                            : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                        }`}
                      >
                        {checked ? '✓ ' : ''}
                        {mod}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={otherModality}
                  onChange={(e) => setOtherModality(e.target.value)}
                  placeholder="Tindakan tambahan lainnya (opsional)..."
                  className="w-full px-3 py-2 text-xs border border-zinc-200 rounded-lg"
                />
              </div>

              <div className="pt-3 border-t border-zinc-200 space-y-3 text-xs">
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-zinc-900">Terhadap:</span>
                  <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg">
                    {(['Diri Sendiri', 'Wali'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setConsentTargetType(t)}
                        className={`px-3 py-1 rounded-md font-medium cursor-pointer ${
                          consentTargetType === t
                            ? 'bg-white text-zinc-900 shadow-xs'
                            : 'text-zinc-600'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
                {consentTargetType === 'Wali' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={targetName}
                      onChange={(e) => setTargetName(e.target.value)}
                      placeholder="Nama Pasien yang Diwakili"
                      className="px-3 py-2 border border-zinc-200 rounded-lg"
                    />
                    <input
                      type="text"
                      value={targetAge}
                      onChange={(e) => setTargetAge(e.target.value)}
                      placeholder="Umur Pasien"
                      className="px-3 py-2 border border-zinc-200 rounded-lg"
                    />
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-zinc-200 grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-semibold text-zinc-900">
                      Tanda Tangan Digital
                    </span>
                    <button
                      type="button"
                      onClick={clearSignature}
                      className="inline-flex items-center gap-1 text-zinc-500 hover:text-zinc-900 cursor-pointer"
                    >
                      <Eraser className="w-3.5 h-3.5" />
                      Hapus
                    </button>
                  </div>
                  <canvas
                    ref={canvasRef}
                    width={360}
                    height={130}
                    onMouseDown={startDraw}
                    onMouseMove={draw}
                    onMouseUp={stopDraw}
                    onMouseLeave={stopDraw}
                    onTouchStart={startDraw}
                    onTouchMove={draw}
                    onTouchEnd={stopDraw}
                    className="w-full h-[130px] border border-zinc-300 rounded-lg bg-[#FAF9F7] touch-none cursor-crosshair"
                  />
                </div>

                <div className="space-y-2">
                  <div className="font-semibold text-zinc-900">
                    Foto Lembar Persetujuan Manual / Tautan Drive
                  </div>
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 font-medium text-zinc-700 border border-zinc-200 rounded-lg hover:bg-zinc-50 cursor-pointer">
                    <Camera className="w-3.5 h-3.5 text-[#881B23]" />
                    Lampirkan Foto Kertas
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) =>
                        handleImageFileChange(e, setConsentPhoto)
                      }
                      className="sr-only"
                    />
                  </label>
                  <input
                    type="url"
                    value={consentPhotoLink}
                    onChange={(e) => setConsentPhotoLink(e.target.value)}
                    placeholder="Atau tautan https://drive.google.com/..."
                    className="w-full px-3 py-2 border border-zinc-200 rounded-lg font-mono text-[11px]"
                  />
                  {consentPhoto && (
                    <img
                      src={consentPhoto}
                      alt="Pratinjau foto lembar persetujuan"
                      className="h-20 rounded-md border border-zinc-200 object-cover"
                    />
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-zinc-200 flex justify-end gap-2">
                {activeConsent && (
                  <button
                    type="button"
                    onClick={() => setShowNewConsentForm(false)}
                    className="px-4 py-2 text-xs font-medium text-zinc-600 border border-zinc-200 rounded-lg cursor-pointer"
                  >
                    Batal
                  </button>
                )}
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#881B23] rounded-lg hover:bg-[#6F151C] disabled:opacity-50 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  Simpan Persetujuan ke Google Sheets
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/75 flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="bg-white rounded-lg max-w-2xl w-full overflow-hidden border border-zinc-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-zinc-200 flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-zinc-900 truncate">
                {lightboxImage.caption}
              </span>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className="p-1 text-zinc-500 hover:text-zinc-900 cursor-pointer"
                aria-label="Tutup foto"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-zinc-100 flex justify-center max-h-[80vh] overflow-auto">
              <img
                src={lightboxImage.src}
                alt={lightboxImage.caption}
                className="max-h-[72vh] w-auto object-contain rounded border border-zinc-200 bg-white"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
