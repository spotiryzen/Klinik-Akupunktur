import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  CalendarClock,
  FileSpreadsheet,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Receipt,
  RefreshCw,
  Users,
  X,
} from 'lucide-react';
import { DOCTOR_PROFILE } from './data/seedData';
import {
  clearAccessToken,
  googleSignIn,
  initAuth,
  logout,
} from './lib/googleAuth';
import {
  AuthExpiredError,
  CLINIC_SHEETS,
  appendSheetRow,
  createClinicSpreadsheet,
  ensureMissingClinicTabs,
  extractSpreadsheetId,
  loadClinicDataFromSheets,
  updateSheetRow,
} from './lib/sheetsDb';
import {
  ActiveTab,
  AppointmentStatus,
  ClinicStatePayload,
  Invoice,
  PracticeLocation,
  QueueStatus,
  QueueTicket,
} from './types/clinic';
import { AppointmentsView } from './components/AppointmentsView';
import { BillingView } from './components/BillingView';
import { ClinicEmblem } from './components/ClinicEmblem';
import {
  ConfirmSheetModal,
  SheetConfirmRequest,
} from './components/ConfirmSheetModal';
import { DashboardView } from './components/DashboardView';
import { EmrView } from './components/EmrView';
import { GoogleSheetsView } from './components/GoogleSheetsView';
import { PatientsView } from './components/PatientsView';
import { QueueN8nView } from './components/QueueN8nView';
import { SignedOutLanding } from './components/SignedOutLanding';

const SPREADSHEET_PREF_KEY = 'klinik_spak_spreadsheet_id';

const NAV_ITEMS: {
  id: ActiveTab;
  label: string;
  sectionTitle: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'dashboard',
    label: 'Ringkasan',
    sectionTitle: 'Ringkasan Operasional Praktek',
    icon: LayoutDashboard,
  },
  {
    id: 'patients',
    label: 'Manajemen Pasien',
    sectionTitle: 'Indeks & Identitas Pasien',
    icon: Users,
  },
  {
    id: 'appointments',
    label: 'Janji Temu',
    sectionTitle: 'Jadwal Janji Temu (Lampulo & Peunayong)',
    icon: CalendarClock,
  },
  {
    id: 'emr',
    label: 'Rekam Medis (RME)',
    sectionTitle: 'Buku Rekam Medis & Backup Catatan Manual',
    icon: FileText,
  },
  {
    id: 'queue',
    label: 'Antrian WA & n8n',
    sectionTitle: 'Antrian WhatsApp Business & n8n',
    icon: MessageSquare,
  },
  {
    id: 'billing',
    label: 'Pembayaran Digital',
    sectionTitle: 'Kasir & Pembayaran Digital',
    icon: Receipt,
  },
  {
    id: 'sheets',
    label: 'Google Sheets',
    sectionTitle: 'Database Google Sheets & Referensi Buku Manual',
    icon: FileSpreadsheet,
  },
];

export default function App() {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [spreadsheetId, setSpreadsheetId] = useState<string>(
    () => localStorage.getItem(SPREADSHEET_PREF_KEY) || ''
  );
  const [data, setData] = useState<ClinicStatePayload | null>(null);
  const [loadingSheet, setLoadingSheet] = useState(false);
  const [sheetError, setSheetError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [emrPatientId, setEmrPatientId] = useState<string>('');
  const [schedulePatientId, setSchedulePatientId] = useState<string | null>(
    null
  );
  const [billingDraft, setBillingDraft] = useState<{
    patientId: string;
    practiceLocation: PracticeLocation;
  } | null>(null);

  // Explicit Confirmation Modal state for every Google Sheets write/update
  const [confirmState, setConfirmState] = useState<{
    request: SheetConfirmRequest;
    onConfirmExec: () => Promise<void>;
    resolve: (confirmed: boolean) => void;
  } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const requestSheetConfirmation = (
    request: SheetConfirmRequest,
    action: () => Promise<void>
  ): Promise<boolean> => {
    return new Promise((resolve) => {
      setConfirmState({
        request,
        onConfirmExec: action,
        resolve,
      });
    });
  };

  const handleConfirmExecute = async () => {
    if (!confirmState) return;
    setConfirmBusy(true);
    setSheetError(null);
    try {
      await confirmState.onConfirmExec();
      confirmState.resolve(true);
      setConfirmState(null);
    } catch (err) {
      handleWorkspaceError(err);
      confirmState.resolve(false);
      setConfirmState(null);
    } finally {
      setConfirmBusy(false);
    }
  };

  const handleConfirmCancel = () => {
    if (!confirmState || confirmBusy) return;
    confirmState.resolve(false);
    setConfirmState(null);
  };

  const handleWorkspaceError = (err: unknown) => {
    if (err instanceof AuthExpiredError) {
      clearAccessToken();
      setToken(null);
      setNeedsAuth(true);
      setAuthNotice(err.message);
      return;
    }
    setSheetError(
      err instanceof Error
        ? err.message
        : 'Gagal mengakses Google Sheets. Silakan coba lagi.'
    );
  };

  const syncFromSheets = async (targetId: string, accessToken: string) => {
    if (!targetId || !accessToken) return;
    setLoadingSheet(true);
    setSheetError(null);
    try {
      const payload = await loadClinicDataFromSheets(targetId, accessToken);
      setData(payload);
      if (payload.patients.length > 0) {
        setEmrPatientId((prev) =>
          payload.patients.some((p) => p.id === prev)
            ? prev
            : payload.patients[0].id
        );
      }
    } catch (err) {
      handleWorkspaceError(err);
    } finally {
      setLoadingSheet(false);
    }
  };

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!needsAuth && token && spreadsheetId) {
      syncFromSheets(spreadsheetId, token);
    }
  }, [needsAuth, token, spreadsheetId]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setToken(result.accessToken);
        setUser(result.user);
        setNeedsAuth(false);
        if (spreadsheetId) {
          await syncFromSheets(spreadsheetId, result.accessToken);
        }
      }
    } catch {
      setAuthNotice(
        'Proses masuk Google dibatalkan atau pop-up diblokir. Izinkan pop-up lalu coba kembali.'
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setToken(null);
    setData(null);
    setNeedsAuth(true);
  };

  const handleConnectSpreadsheet = async (urlOrId: string) => {
    if (!token) return;
    const cleanId = extractSpreadsheetId(urlOrId);
    const payload = await loadClinicDataFromSheets(cleanId, token);
    localStorage.setItem(SPREADSHEET_PREF_KEY, payload.sheetSummary.spreadsheetId);
    setSpreadsheetId(payload.sheetSummary.spreadsheetId);
    setData(payload);
    setActiveTab('dashboard');
  };

  const handleCreateNewSpreadsheet = async (title: string) => {
    if (!token) return;
    await requestSheetConfirmation(
      {
        title: 'Buat Google Spreadsheet Klinik Baru?',
        description:
          'Aplikasi akan membuat 1 file Google Spreadsheet baru di akun Google Anda dengan 6 tab resmi klinik.',
        targetTab: 'Pasien, Status_Rawat_Jalan, Persetujuan_Tindakan, Janji_Temu, Antrian, Pembayaran',
        summaryLines: [
          `Nama File: ${title}`,
          'Format: Identitas Pasien, Status Rawat Jalan 3 kolom, & Persetujuan Tindakan 7 modalitas.',
        ],
        confirmLabel: 'Buat Spreadsheet',
      },
      async () => {
        const created = await createClinicSpreadsheet(title, token);
        localStorage.setItem(SPREADSHEET_PREF_KEY, created.spreadsheetId);
        setSpreadsheetId(created.spreadsheetId);
        await syncFromSheets(created.spreadsheetId, token);
        setActiveTab('dashboard');
      }
    );
  };

  const handleEnsureMissingTabs = async () => {
    if (!token || !data || data.sheetSummary.missingTabs.length === 0) return;
    const missing = data.sheetSummary.missingTabs;
    await requestSheetConfirmation(
      {
        title: 'Tambahkan Tab Klinik ke Google Spreadsheet?',
        description:
          'Tab klinik yang belum ada akan ditambahkan beserta baris header kolomnya.',
        targetTab: missing.join(', '),
        summaryLines: [
          `Spreadsheet: ${data.sheetSummary.title}`,
          `Tab baru (${missing.length}): ${missing.join(', ')}`,
        ],
        confirmLabel: 'Buat Tab Sekarang',
      },
      async () => {
        await ensureMissingClinicTabs(
          data.sheetSummary.spreadsheetId,
          missing,
          token
        );
        await syncFromSheets(data.sheetSummary.spreadsheetId, token);
      }
    );
  };

  // --- Confirmed Google Sheets Mutations ---

  const handleAddPatient = async (payload: Record<string, unknown>) => {
    if (!token || !data) return undefined;
    const fullName = String(payload.fullName ?? '').trim();
    const rmNumber =
      String(payload.rmNumber ?? '').trim() ||
      `RM-2026-${String(data.patients.length + 1).padStart(4, '0')}`;
    const id = `pat-${Date.now()}`;
    const today = new Date().toISOString().slice(0, 10);
    const loc = payload.practiceLocation === 'Peunayong' ? 'Peunayong' : 'Lampulo';
    const gender = payload.gender === 'Laki-laki' ? 'Laki-laki' : 'Perempuan';
    const whatsapp = String(payload.whatsapp ?? '').replace(/\D/g, '') || '628';
    const contraindications = Array.isArray(payload.contraindications)
      ? payload.contraindications.join('; ')
      : '';

    const ok = await requestSheetConfirmation(
      {
        title: 'Simpan Pasien Baru ke Google Sheets?',
        description:
          'Satu baris identitas pasien baru akan ditambahkan ke spreadsheet klinik Anda.',
        targetTab: CLINIC_SHEETS.patients.name,
        summaryLines: [
          `NO. RM: ${rmNumber} · Nama: ${fullName}`,
          `TTL: ${String(payload.ttl || '-')} · Lokasi: ${loc}`,
          `Telp/Hp: +${whatsapp}`,
        ],
      },
      async () => {
        await appendSheetRow(
          data.sheetSummary.spreadsheetId,
          CLINIC_SHEETS.patients.name,
          [
            id,
            rmNumber,
            fullName,
            String(payload.occupation ?? ''),
            String(payload.ttl ?? ''),
            gender,
            whatsapp,
            String(payload.address ?? ''),
            String(payload.allergies ?? 'Tidak ada'),
            contraindications,
            String(payload.medicalHistory ?? ''),
            loc,
            today,
            today,
            0,
          ],
          token
        );
        await syncFromSheets(data.sheetSummary.spreadsheetId, token);
      }
    );
    return ok ? id : undefined;
  };

  const handleSaveVisitRecord = async (payload: {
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
  }): Promise<boolean> => {
    if (!token || !data) return false;
    const patient = data.patients.find((p) => p.id === payload.patientId);
    const sessionNum =
      data.visitRecords.filter((v) => v.patientId === payload.patientId).length + 1;
    const id = `rec-${Date.now()}`;
    const createdAt = `${payload.visitDate} ${new Date().toTimeString().slice(0, 5)}`;

    return requestSheetConfirmation(
      {
        title: 'Simpan Catatan Status Rawat Jalan ke Google Sheets?',
        description:
          'Baris kunjungan baru akan ditambahkan ke tab Status_Rawat_Jalan dan jumlah sesi pasien diperbarui.',
        targetTab: `${CLINIC_SHEETS.visitRecords.name} & ${CLINIC_SHEETS.patients.name}`,
        summaryLines: [
          `Pasien: ${patient?.fullName ?? payload.patientId} (${patient?.rmNumber ?? ''})`,
          `Tanggal: ${payload.visitDate} · Sesi #${sessionNum} · ${payload.modality}`,
          `Sumber: ${payload.backupSource}${payload.manualBookPhoto ? ' (+ lampiran foto)' : ''}`,
        ],
      },
      async () => {
        await appendSheetRow(
          data.sheetSummary.spreadsheetId,
          CLINIC_SHEETS.visitRecords.name,
          [
            id,
            payload.patientId,
            payload.visitDate,
            sessionNum,
            payload.practiceLocation,
            payload.anamnesisExamDiagnosis,
            payload.tataLaksana,
            payload.modality,
            payload.icd10Code,
            payload.vasScore,
            payload.selectedPoints.join(', '),
            payload.manualBookPhoto || '',
            payload.backupSource,
            createdAt,
          ],
          token
        );
        if (patient?.rowIndex) {
          await updateSheetRow(
            data.sheetSummary.spreadsheetId,
            CLINIC_SHEETS.patients.name,
            patient.rowIndex,
            [
              patient.id,
              patient.rmNumber,
              patient.fullName,
              patient.occupation,
              patient.ttl,
              patient.gender,
              patient.whatsapp,
              patient.address,
              patient.allergies,
              patient.contraindications.join('; '),
              patient.medicalHistory,
              patient.practiceLocation,
              patient.registeredAt,
              payload.visitDate,
              patient.totalSessions + 1,
            ],
            token
          );
        }
        await syncFromSheets(data.sheetSummary.spreadsheetId, token);
      }
    );
  };

  const handleSaveConsent = async (payload: {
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
  }): Promise<boolean> => {
    if (!token || !data) return false;
    const id = `cons-${Date.now()}`;
    const createdAt = `${payload.signedDate} ${new Date().toTimeString().slice(0, 5)}`;

    return requestSheetConfirmation(
      {
        title: 'Simpan Persetujuan Tindakan Medis ke Google Sheets?',
        description:
          'Dokumen persetujuan tindakan medis akan dicatat pada tab Persetujuan_Tindakan.',
        targetTab: CLINIC_SHEETS.consents.name,
        summaryLines: [
          `Pembuat Pernyataan: ${payload.signerName} (${payload.targetType})`,
          `Tindakan: ${payload.modalities.join(', ') || '-'}`,
          `Tanggal Banda Aceh: ${payload.signedDate}`,
        ],
      },
      async () => {
        await appendSheetRow(
          data.sheetSummary.spreadsheetId,
          CLINIC_SHEETS.consents.name,
          [
            id,
            payload.patientId,
            payload.signedDate,
            payload.signerName,
            payload.signerAge,
            payload.signerGender,
            payload.signerAddress,
            payload.targetType,
            payload.patientTargetName,
            payload.patientTargetAge,
            payload.patientTargetGender,
            payload.patientTargetAddress,
            JSON.stringify(payload.modalities),
            payload.otherModality,
            payload.signatureDataUrl || '',
            payload.manualScanPhoto || '',
            payload.practiceLocation,
            createdAt,
          ],
          token
        );
        await syncFromSheets(data.sheetSummary.spreadsheetId, token);
      }
    );
  };

  const handleAddAppointment = async (payload: Record<string, unknown>) => {
    if (!token || !data) return;
    const patient = data.patients.find((p) => p.id === payload.patientId);
    const id = `apt-${Date.now()}`;
    const loc = payload.practiceLocation === 'Peunayong' ? 'Peunayong' : 'Lampulo';

    await requestSheetConfirmation(
      {
        title: 'Simpan Jadwal Janji Temu ke Google Sheets?',
        description: 'Jadwal kunjungan baru akan ditambahkan ke tab Janji_Temu.',
        targetTab: CLINIC_SHEETS.appointments.name,
        summaryLines: [
          `Pasien: ${patient?.fullName ?? String(payload.patientId)}`,
          `Waktu: ${String(payload.date)} ${String(payload.time)} WIB · ${loc}`,
          `Modalitas: ${String(payload.modality)}`,
        ],
      },
      async () => {
        await appendSheetRow(
          data.sheetSummary.spreadsheetId,
          CLINIC_SHEETS.appointments.name,
          [
            id,
            String(payload.patientId),
            loc,
            String(payload.date),
            String(payload.time),
            String(payload.modality),
            String(payload.chiefComplaint || 'Konsultasi & terapi akupunktur medik'),
            'Terjadwal',
            String(payload.source || 'Resepsionis'),
            'TRUE',
          ],
          token
        );
        await syncFromSheets(data.sheetSummary.spreadsheetId, token);
      }
    );
  };

  const handleUpdateAppointmentStatus = async (
    id: string,
    status: AppointmentStatus
  ) => {
    if (!token || !data) return;
    const apt = data.appointments.find((a) => a.id === id);
    if (!apt || !apt.rowIndex) return;
    const patient = data.patients.find((p) => p.id === apt.patientId);

    await requestSheetConfirmation(
      {
        title: 'Perbarui Status Janji Temu di Google Sheets?',
        description: `Status jadwal pasien akan diubah menjadi "${status}".`,
        targetTab: CLINIC_SHEETS.appointments.name,
        summaryLines: [
          `Pasien: ${patient?.fullName ?? apt.patientId}`,
          `Jadwal: ${apt.date} ${apt.time} (${apt.practiceLocation})`,
          `Perubahan: ${apt.status} → ${status}`,
        ],
        confirmLabel: 'Perbarui Status',
      },
      async () => {
        await updateSheetRow(
          data.sheetSummary.spreadsheetId,
          CLINIC_SHEETS.appointments.name,
          apt.rowIndex!,
          [
            apt.id,
            apt.patientId,
            apt.practiceLocation,
            apt.date,
            apt.time,
            apt.modality,
            apt.chiefComplaint,
            status,
            apt.source,
            apt.waConfirmed ? 'TRUE' : 'FALSE',
          ],
          token
        );
        await syncFromSheets(data.sheetSummary.spreadsheetId, token);
      }
    );
  };

  const handleCreateQueueTicket = async (payload: {
    patientName: string;
    whatsapp: string;
    servicePrefix: 'A' | 'B';
    source: 'WhatsApp n8n' | 'Walk-in';
    n8nExecutionId?: string;
  }): Promise<QueueTicket | null> => {
    if (!token || !data) return null;
    const count =
      data.queue.filter((q) => q.servicePrefix === payload.servicePrefix)
        .length + 1;
    const waiting = data.queue.filter((q) => q.status === 'Menunggu').length;
    const queueCode = `${payload.servicePrefix}-${String(count).padStart(3, '0')}`;
    const practiceLocation: PracticeLocation =
      payload.servicePrefix === 'B' ? 'Peunayong' : 'Lampulo';
    const serviceLabel =
      payload.servicePrefix === 'A'
        ? 'Praktek Lampulo — Konsultasi & Terapi'
        : 'Apotek Ratu Farma Peunayong';
    const ticket: QueueTicket = {
      id: `q-${Date.now()}`,
      queueCode,
      servicePrefix: payload.servicePrefix,
      serviceLabel,
      practiceLocation,
      patientName: payload.patientName,
      whatsapp: payload.whatsapp.replace(/\D/g, '') || '628',
      createdAt: new Date().toTimeString().slice(0, 5),
      estimatedWaitMin: (waiting + 1) * 15,
      source: payload.source,
      status: 'Menunggu',
      n8nExecutionId: payload.n8nExecutionId,
      notifiedViaWa: payload.source === 'WhatsApp n8n',
    };

    const ok = await requestSheetConfirmation(
      {
        title: `Tambahkan Antrian ${queueCode} ke Google Sheets?`,
        description:
          'Tiket antrian baru akan ditulis ke tab Antrian di Google Spreadsheet klinik.',
        targetTab: CLINIC_SHEETS.queue.name,
        summaryLines: [
          `Nomor: ${queueCode} · Lokasi: ${practiceLocation}`,
          `Pasien: ${ticket.patientName} (+${ticket.whatsapp})`,
          `Sumber: ${ticket.source}`,
        ],
      },
      async () => {
        await appendSheetRow(
          data.sheetSummary.spreadsheetId,
          CLINIC_SHEETS.queue.name,
          [
            ticket.id,
            ticket.queueCode,
            ticket.servicePrefix,
            ticket.serviceLabel,
            ticket.practiceLocation,
            ticket.patientName,
            ticket.patientId || '',
            ticket.whatsapp,
            ticket.createdAt,
            ticket.estimatedWaitMin,
            ticket.source,
            ticket.status,
            ticket.n8nExecutionId || '',
            ticket.notifiedViaWa ? 'TRUE' : 'FALSE',
          ],
          token
        );
        await syncFromSheets(data.sheetSummary.spreadsheetId, token);
      }
    );
    return ok ? ticket : null;
  };

  const handleUpdateQueueTicket = async (
    ticket: QueueTicket,
    patch: Partial<QueueTicket>,
    label: string
  ) => {
    if (!token || !data || !ticket.rowIndex) return;
    const merged: QueueTicket = {
      ...ticket,
      ...patch,
      notifiedViaWa:
        patch.status === 'Dipanggil'
          ? true
          : patch.notifiedViaWa ?? ticket.notifiedViaWa,
    };
    await requestSheetConfirmation(
      {
        title: `Perbarui Antrian ${ticket.queueCode} di Google Sheets?`,
        description: label,
        targetTab: CLINIC_SHEETS.queue.name,
        summaryLines: [
          `Nomor: ${ticket.queueCode} — ${ticket.patientName}`,
          `Status: ${ticket.status} → ${merged.status}`,
        ],
        confirmLabel: 'Perbarui Antrian',
      },
      async () => {
        await updateSheetRow(
          data.sheetSummary.spreadsheetId,
          CLINIC_SHEETS.queue.name,
          ticket.rowIndex!,
          [
            merged.id,
            merged.queueCode,
            merged.servicePrefix,
            merged.serviceLabel,
            merged.practiceLocation,
            merged.patientName,
            merged.patientId || '',
            merged.whatsapp,
            merged.createdAt,
            merged.estimatedWaitMin,
            merged.source,
            merged.status,
            merged.n8nExecutionId || '',
            merged.notifiedViaWa ? 'TRUE' : 'FALSE',
          ],
          token
        );
        await syncFromSheets(data.sheetSummary.spreadsheetId, token);
      }
    );
  };

  const handleCallNextQueue = async () => {
    if (!token || !data) return;
    const nextWaiting = data.queue.find((q) => q.status === 'Menunggu');
    if (!nextWaiting || !nextWaiting.rowIndex) return;
    const currentCalled = data.queue.find((q) => q.status === 'Dipanggil');

    await requestSheetConfirmation(
      {
        title: `Panggil Antrian ${nextWaiting.queueCode} di Google Sheets?`,
        description:
          'Status antrian berikutnya akan diubah menjadi Dipanggil pada tab Antrian.',
        targetTab: CLINIC_SHEETS.queue.name,
        summaryLines: [
          `Dipanggil: ${nextWaiting.queueCode} — ${nextWaiting.patientName} (${nextWaiting.practiceLocation})`,
          ...(currentCalled
            ? [
                `Sebelumnya (${currentCalled.queueCode}) → Dalam Tindakan`,
              ]
            : []),
        ],
        confirmLabel: 'Panggil Sekarang',
      },
      async () => {
        if (currentCalled?.rowIndex) {
          await updateSheetRow(
            data.sheetSummary.spreadsheetId,
            CLINIC_SHEETS.queue.name,
            currentCalled.rowIndex,
            [
              currentCalled.id,
              currentCalled.queueCode,
              currentCalled.servicePrefix,
              currentCalled.serviceLabel,
              currentCalled.practiceLocation,
              currentCalled.patientName,
              currentCalled.patientId || '',
              currentCalled.whatsapp,
              currentCalled.createdAt,
              currentCalled.estimatedWaitMin,
              currentCalled.source,
              'Dalam Tindakan',
              currentCalled.n8nExecutionId || '',
              currentCalled.notifiedViaWa ? 'TRUE' : 'FALSE',
            ],
            token
          );
        }
        await updateSheetRow(
          data.sheetSummary.spreadsheetId,
          CLINIC_SHEETS.queue.name,
          nextWaiting.rowIndex!,
          [
            nextWaiting.id,
            nextWaiting.queueCode,
            nextWaiting.servicePrefix,
            nextWaiting.serviceLabel,
            nextWaiting.practiceLocation,
            nextWaiting.patientName,
            nextWaiting.patientId || '',
            nextWaiting.whatsapp,
            nextWaiting.createdAt,
            nextWaiting.estimatedWaitMin,
            nextWaiting.source,
            'Dipanggil',
            nextWaiting.n8nExecutionId || '',
            'TRUE',
          ],
          token
        );
        await syncFromSheets(data.sheetSummary.spreadsheetId, token);
      }
    );
  };

  const handleCreateInvoice = async (payload: Record<string, unknown>) => {
    if (!token || !data) return undefined;
    const items = Array.isArray(payload.items) ? payload.items : [];
    const discount = Math.max(0, Number(payload.discount ?? 0));
    const subtotal = items.reduce(
      (sum: number, it: { qty?: number; unitPrice?: number }) =>
        sum + Number(it.qty ?? 1) * Number(it.unitPrice ?? 0),
      0
    );
    const totalAmount = Math.max(0, subtotal - discount);
    const today = new Date().toISOString().slice(0, 10);
    const seq = String(data.invoices.length + 1).padStart(3, '0');
    const invoiceNumber = `INV/${today.replace(/-/g, '')}/${seq}`;
    const id = `inv-${Date.now()}`;
    const createdAt = `${today} ${new Date().toTimeString().slice(0, 5)}`;
    const loc = payload.practiceLocation === 'Peunayong' ? 'Peunayong' : 'Lampulo';
    const patient = data.patients.find((p) => p.id === payload.patientId);

    const ok = await requestSheetConfirmation(
      {
        title: `Simpan Tagihan ${invoiceNumber} ke Google Sheets?`,
        description: 'Baris tagihan baru akan ditambahkan ke tab Pembayaran.',
        targetTab: CLINIC_SHEETS.invoices.name,
        summaryLines: [
          `Pasien: ${patient?.fullName ?? String(payload.patientId)}`,
          `Total Tagihan: Rp ${totalAmount.toLocaleString('id-ID')} (${items.length} item)`,
        ],
      },
      async () => {
        await appendSheetRow(
          data.sheetSummary.spreadsheetId,
          CLINIC_SHEETS.invoices.name,
          [
            id,
            invoiceNumber,
            String(payload.patientId),
            loc,
            createdAt,
            '',
            JSON.stringify(items),
            discount,
            totalAmount,
            '',
            'Belum Bayar',
            '',
            '',
            'FALSE',
          ],
          token
        );
        await syncFromSheets(data.sheetSummary.spreadsheetId, token);
      }
    );
    return ok ? id : undefined;
  };

  const handleUpdateInvoice = async (
    id: string,
    patch: Record<string, unknown>
  ) => {
    if (!token || !data) return;
    const inv = data.invoices.find((i) => i.id === id);
    if (!inv || !inv.rowIndex) return;
    const merged: Invoice = {
      ...inv,
      ...(patch as Partial<Invoice>),
    };

    await requestSheetConfirmation(
      {
        title: `Perbarui Transaksi ${inv.invoiceNumber} di Google Sheets?`,
        description:
          'Status atau metode pembayaran pada baris invoice ini akan diperbarui di tab Pembayaran.',
        targetTab: CLINIC_SHEETS.invoices.name,
        summaryLines: [
          `Invoice: ${inv.invoiceNumber} · Total Rp ${inv.totalAmount.toLocaleString('id-ID')}`,
          `Metode: ${merged.paymentMethod || '-'} · Status: ${merged.paymentStatus}`,
        ],
        confirmLabel: 'Simpan Pembaruan',
      },
      async () => {
        await updateSheetRow(
          data.sheetSummary.spreadsheetId,
          CLINIC_SHEETS.invoices.name,
          inv.rowIndex!,
          [
            merged.id,
            merged.invoiceNumber,
            merged.patientId,
            merged.practiceLocation,
            merged.createdAt,
            merged.paidAt || '',
            JSON.stringify(merged.items),
            merged.discount,
            merged.totalAmount,
            merged.paymentMethod || '',
            merged.paymentStatus,
            merged.gatewayReference || '',
            merged.vaNumber || '',
            merged.waReceiptSent ? 'TRUE' : 'FALSE',
          ],
          token
        );
        await syncFromSheets(data.sheetSummary.spreadsheetId, token);
      }
    );
  };

  // --- Gate 1: Auth Checking ---
  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-[#F7F6F4] flex items-center justify-center p-6">
        <div className="bg-white border border-zinc-200 rounded-lg px-8 py-6 text-center space-y-2">
          <ClinicEmblem className="w-10 h-10 mx-auto" />
          <div className="text-sm font-medium text-zinc-800">
            Memeriksa sesi Google Sheets...
          </div>
        </div>
      </div>
    );
  }

  // --- Gate 2: Signed-Out Landing ---
  if (needsAuth) {
    return (
      <SignedOutLanding
        onSignIn={handleLogin}
        isSigningIn={isLoggingIn}
        notice={authNotice}
      />
    );
  }

  const activeNav = NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];
  const waitingCount =
    data?.queue.filter((q) => q.status === 'Menunggu').length ?? 0;
  const unpaidCount =
    data?.invoices.filter((i) => i.paymentStatus !== 'Lunas').length ?? 0;

  return (
    <div className="min-h-screen bg-[#F7F6F4] text-zinc-900 flex">
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 bg-zinc-950/30 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-[252px] bg-white border-r border-zinc-200 flex flex-col justify-between transition-transform duration-150 lg:translate-x-0 no-print ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="h-16 px-4 border-b border-zinc-200 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveTab('dashboard');
                setMobileNavOpen(false);
              }}
              className="flex items-center gap-2.5 text-left min-w-0 cursor-pointer"
            >
              <ClinicEmblem className="w-8 h-8 shrink-0" />
              <span className="font-display text-sm font-bold tracking-tight text-zinc-900 truncate">
                dr. Putri Ade, Sp.Ak
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="lg:hidden p-1 text-zinc-500 hover:text-zinc-900"
              aria-label="Tutup navigasi"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav aria-label="Navigasi utama praktek" className="p-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              const counter =
                item.id === 'queue' && waitingCount > 0
                  ? waitingCount
                  : item.id === 'billing' && unpaidCount > 0
                  ? unpaidCount
                  : null;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-[#FDF2F3] text-[#881B23]'
                      : 'text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-[#881B23]' : 'text-zinc-400'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {counter !== null && (
                    <span className="font-mono text-xs text-zinc-500 tabular-nums">
                      {counter}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Account & Sign Out */}
        <div className="p-4 border-t border-zinc-200 space-y-3 text-xs">
          <div className="min-w-0">
            <div className="font-semibold text-zinc-900 truncate">
              {user?.displayName || DOCTOR_PROFILE.shortName}
            </div>
            <div className="text-[11px] text-zinc-500 truncate">
              {user?.email || 'Akun Google terhubung'}
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-600 border border-zinc-200 rounded-lg hover:bg-zinc-50 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar Akun Google
          </button>
        </div>
      </aside>

      {/* Main Viewport */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-zinc-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 -ml-2 text-zinc-600 hover:text-zinc-900"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-zinc-400 hidden sm:inline whitespace-nowrap">
                Google Sheets
              </span>
              <span className="text-zinc-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-display font-semibold text-zinc-900 truncate">
                {activeNav.sectionTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {spreadsheetId && token && (
              <button
                type="button"
                onClick={() => syncFromSheets(spreadsheetId, token)}
                disabled={loadingSheet}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-700 border border-zinc-200 rounded-lg hover:bg-zinc-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${loadingSheet ? 'animate-spin' : ''}`}
                />
                Sinkronkan
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('emr')}
              className="px-4 py-2 text-xs font-medium text-white bg-[#881B23] rounded-lg hover:bg-[#6F151C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Backup Buku RME
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1280px] w-full mx-auto space-y-5">
          {sheetError && (
            <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 flex items-center justify-between gap-3">
              <span>{sheetError}</span>
              {spreadsheetId && token && (
                <button
                  type="button"
                  onClick={() => syncFromSheets(spreadsheetId, token)}
                  className="font-medium underline whitespace-nowrap cursor-pointer"
                >
                  Coba Lagi
                </button>
              )}
            </div>
          )}

          {/* If signed in but no Spreadsheet connected yet, show the Google Sheets Setup View */}
          {!spreadsheetId || (!data && !loadingSheet) ? (
            <GoogleSheetsView
              sheetSummary={data?.sheetSummary ?? null}
              loading={loadingSheet}
              onRefresh={() =>
                spreadsheetId && token && syncFromSheets(spreadsheetId, token)
              }
              onConnectSpreadsheet={handleConnectSpreadsheet}
              onCreateNewSpreadsheet={handleCreateNewSpreadsheet}
              onEnsureMissingTabs={handleEnsureMissingTabs}
            />
          ) : loadingSheet && !data ? (
            <div className="bg-white border border-zinc-200 rounded-lg p-8 space-y-4 animate-pulse">
              <div className="h-5 bg-zinc-100 rounded w-1/3" />
              <div className="h-24 bg-zinc-100 rounded" />
              <div className="h-48 bg-zinc-100 rounded" />
            </div>
          ) : data ? (
            <>
              {activeTab === 'dashboard' && (
                <DashboardView
                  patients={data.patients}
                  visitRecords={data.visitRecords}
                  appointments={data.appointments}
                  queue={data.queue}
                  invoices={data.invoices}
                  sheetSummary={data.sheetSummary}
                  onNavigate={setActiveTab}
                  onOpenEmrForPatient={(pid) => {
                    setEmrPatientId(pid);
                    setActiveTab('emr');
                  }}
                  onCallNextQueue={handleCallNextQueue}
                  onCompleteCurrentQueue={(ticket) =>
                    handleUpdateQueueTicket(
                      ticket,
                      { status: 'Selesai' },
                      'Tandai nomor antrian ini telah selesai dilayani.'
                    )
                  }
                />
              )}

              {activeTab === 'patients' && (
                <PatientsView
                  patients={data.patients}
                  visitRecords={data.visitRecords}
                  onAddPatient={handleAddPatient}
                  onOpenEmr={(pid) => {
                    setEmrPatientId(pid);
                    setActiveTab('emr');
                  }}
                  onScheduleForPatient={(pid) => {
                    setSchedulePatientId(pid);
                    setActiveTab('appointments');
                  }}
                />
              )}

              {activeTab === 'appointments' && (
                <AppointmentsView
                  appointments={data.appointments}
                  patients={data.patients}
                  preselectedPatientId={schedulePatientId}
                  onClearPreselected={() => setSchedulePatientId(null)}
                  onAddAppointment={handleAddAppointment}
                  onUpdateStatus={handleUpdateAppointmentStatus}
                  onOpenEmr={(pid) => {
                    setEmrPatientId(pid);
                    setActiveTab('emr');
                  }}
                  onCreateInvoiceForPatient={(pid, loc) => {
                    setBillingDraft({ patientId: pid, practiceLocation: loc });
                    setActiveTab('billing');
                  }}
                />
              )}

              {activeTab === 'emr' && (
                <EmrView
                  patients={data.patients}
                  visitRecords={data.visitRecords}
                  consents={data.consents}
                  selectedPatientId={emrPatientId}
                  onSelectPatient={setEmrPatientId}
                  onNavigatePatients={() => setActiveTab('patients')}
                  onSaveVisitRecord={handleSaveVisitRecord}
                  onSaveConsent={handleSaveConsent}
                />
              )}

              {activeTab === 'queue' && (
                <QueueN8nView
                  queue={data.queue}
                  onCreateQueueTicket={handleCreateQueueTicket}
                  onUpdateQueueStatus={(ticket, status) =>
                    handleUpdateQueueTicket(
                      ticket,
                      { status },
                      `Ubah status antrian menjadi "${status}".`
                    )
                  }
                  onNotifyWa={(ticket) =>
                    handleUpdateQueueTicket(
                      ticket,
                      { notifiedViaWa: true },
                      'Tandai notifikasi WhatsApp telah dikirim ke pasien.'
                    )
                  }
                  onCallNext={handleCallNextQueue}
                />
              )}

              {activeTab === 'billing' && (
                <BillingView
                  invoices={data.invoices}
                  patients={data.patients}
                  preselectedDraft={billingDraft}
                  onClearDraft={() => setBillingDraft(null)}
                  onCreateInvoice={handleCreateInvoice}
                  onUpdateInvoice={handleUpdateInvoice}
                />
              )}

              {activeTab === 'sheets' && (
                <GoogleSheetsView
                  sheetSummary={data.sheetSummary}
                  loading={loadingSheet}
                  onRefresh={() =>
                    spreadsheetId && token && syncFromSheets(spreadsheetId, token)
                  }
                  onConnectSpreadsheet={handleConnectSpreadsheet}
                  onCreateNewSpreadsheet={handleCreateNewSpreadsheet}
                  onEnsureMissingTabs={handleEnsureMissingTabs}
                />
              )}
            </>
          ) : null}
        </main>
      </div>

      {/* Mandatory User Confirmation Dialog before every Google Sheets mutation */}
      <ConfirmSheetModal
        request={confirmState?.request ?? null}
        busy={confirmBusy}
        onConfirm={handleConfirmExecute}
        onCancel={handleConfirmCancel}
      />
    </div>
  );
}
