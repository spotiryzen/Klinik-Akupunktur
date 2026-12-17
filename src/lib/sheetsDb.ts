import {
  Appointment,
  AppointmentStatus,
  ClinicStatePayload,
  InformedConsent,
  Invoice,
  Patient,
  PracticeLocation,
  QueueStatus,
  QueueTicket,
  SheetTabSummary,
  VisitRecord,
} from '../types/clinic';

const SHEETS_API = 'https://sheets.googleapis.com/v4/spreadsheets';

export const CLINIC_SHEETS = {
  patients: {
    name: 'Pasien',
    headers: [
      'id',
      'NO_RM',
      'Nama_Pasien',
      'Pekerjaan',
      'TTL',
      'Jenis_Kelamin',
      'Telp_HP',
      'Alamat',
      'Alergi',
      'Kontraindikasi',
      'Riwayat_Medis',
      'Lokasi_Praktek',
      'Tgl_Daftar',
      'Kunjungan_Terakhir',
      'Total_Sesi',
    ],
  },
  visitRecords: {
    name: 'Status_Rawat_Jalan',
    headers: [
      'id',
      'patient_id',
      'Tgl',
      'Sesi',
      'Lokasi_Praktek',
      'Anamnesis_Pemeriksaan_Diagnosa',
      'Tata_Laksana',
      'Modalitas',
      'ICD10',
      'VAS',
      'Titik_Akupunktur',
      'Foto_Atau_Link_Manual',
      'Sumber_Backup',
      'Dicatat_Pada',
    ],
  },
  consents: {
    name: 'Persetujuan_Tindakan',
    headers: [
      'id',
      'patient_id',
      'Tgl_Persetujuan',
      'Nama_Penandatangan',
      'Umur',
      'Jenis_Kelamin',
      'Alamat',
      'Terhadap',
      'Nama_Pasien_Wali',
      'Umur_Pasien_Wali',
      'JK_Pasien_Wali',
      'Alamat_Pasien_Wali',
      'Modalitas_JSON',
      'Modalitas_Lain',
      'Tanda_Tangan',
      'Foto_Manual',
      'Lokasi_Praktek',
      'Dicatat_Pada',
    ],
  },
  appointments: {
    name: 'Janji_Temu',
    headers: [
      'id',
      'patient_id',
      'Lokasi_Praktek',
      'Tanggal',
      'Jam',
      'Modalitas',
      'Keluhan_Utama',
      'Status',
      'Sumber',
      'WA_Terkonfirmasi',
    ],
  },
  queue: {
    name: 'Antrian',
    headers: [
      'id',
      'No_Antrian',
      'Prefix',
      'Layanan',
      'Lokasi_Praktek',
      'Nama_Pasien',
      'patient_id',
      'WhatsApp',
      'Jam_Daftar',
      'Estimasi_Menit',
      'Sumber',
      'Status',
      'n8n_Execution_Id',
      'WA_Notifikasi',
    ],
  },
  invoices: {
    name: 'Pembayaran',
    headers: [
      'id',
      'No_Invoice',
      'patient_id',
      'Lokasi_Praktek',
      'Tgl_Buat',
      'Tgl_Lunas',
      'Item_JSON',
      'Diskon',
      'Total_IDR',
      'Metode',
      'Status',
      'Ref_Gateway',
      'No_VA',
      'Kwitansi_WA',
    ],
  },
} as const;

export class AuthExpiredError extends Error {
  constructor() {
    super('Sesi Google Anda telah berakhir. Silakan masuk kembali dengan Google.');
    this.name = 'AuthExpiredError';
  }
}

export function extractSpreadsheetId(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match?.[1]) return match[1];
  return trimmed;
}

export function sanitizeCellImageOrUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('https://')) return trimmed;
  if (
    /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed) &&
    trimmed.length <= 48000
  ) {
    return trimmed;
  }
  return null;
}

/**
 * Compresses an uploaded image file to a compact JPEG data URL (< 42KB)
 * so it can be stored safely inside a Google Sheets cell (50,000 char limit).
 */
export async function compressImageForSheetCell(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
      img.onload = () => {
        const maxSide = 480;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Kanvas kompresi tidak tersedia.'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        let quality = 0.65;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > 44000 && quality > 0.2) {
          quality -= 0.1;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        if (dataUrl.length > 48000) {
          reject(
            new Error(
              'Foto terlalu kompleks untuk sel Google Sheets. Gunakan foto lebih ringkas atau masukkan tautan Google Drive (https://...).'
            )
          );
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

async function sheetsFetch<T>(
  url: string,
  token: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
  });
  if (res.status === 401) {
    throw new AuthExpiredError();
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      json?.error?.message ||
      `Permintaan Google Sheets gagal (HTTP ${res.status}).`;
    throw new Error(msg);
  }
  return json as T;
}

export interface SpreadsheetMetadata {
  spreadsheetId: string;
  title: string;
  spreadsheetUrl: string;
  existingTabs: string[];
  missingTabs: string[];
}

export async function inspectSpreadsheet(
  spreadsheetId: string,
  token: string
): Promise<SpreadsheetMetadata> {
  const cleanId = extractSpreadsheetId(spreadsheetId);
  const meta = await sheetsFetch<{
    spreadsheetId: string;
    spreadsheetUrl: string;
    properties?: { title?: string };
    sheets?: { properties?: { title?: string } }[];
  }>(
    `${SHEETS_API}/${encodeURIComponent(cleanId)}?fields=spreadsheetId,spreadsheetUrl,properties.title,sheets.properties.title`,
    token
  );

  const existingTabs = (meta.sheets ?? [])
    .map((s) => s.properties?.title ?? '')
    .filter(Boolean);

  const requiredNames = Object.values(CLINIC_SHEETS).map((s) => s.name);
  const missingTabs = requiredNames.filter((n) => !existingTabs.includes(n));

  return {
    spreadsheetId: meta.spreadsheetId,
    title: meta.properties?.title || 'Google Spreadsheet Klinik',
    spreadsheetUrl:
      meta.spreadsheetUrl ||
      `https://docs.google.com/spreadsheets/d/${meta.spreadsheetId}/edit`,
    existingTabs,
    missingTabs,
  };
}

export async function createClinicSpreadsheet(
  title: string,
  token: string
): Promise<SpreadsheetMetadata> {
  const sheetDefs = Object.values(CLINIC_SHEETS);
  const created = await sheetsFetch<{
    spreadsheetId: string;
    spreadsheetUrl: string;
    properties?: { title?: string };
  }>(SHEETS_API, token, {
    method: 'POST',
    body: JSON.stringify({
      properties: { title, locale: 'id_ID', timeZone: 'Asia/Jakarta' },
      sheets: sheetDefs.map((s, index) => ({
        properties: { title: s.name, index },
      })),
    }),
  });

  // Write headers to all 6 clinic tabs in one batchUpdate
  await sheetsFetch(
    `${SHEETS_API}/${encodeURIComponent(created.spreadsheetId)}/values:batchUpdate`,
    token,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'RAW',
        data: sheetDefs.map((s) => ({
          range: `'${s.name}'!A1`,
          values: [Array.from(s.headers)],
        })),
      }),
    }
  );

  return {
    spreadsheetId: created.spreadsheetId,
    title: created.properties?.title || title,
    spreadsheetUrl:
      created.spreadsheetUrl ||
      `https://docs.google.com/spreadsheets/d/${created.spreadsheetId}/edit`,
    existingTabs: sheetDefs.map((s) => s.name),
    missingTabs: [],
  };
}

export async function ensureMissingClinicTabs(
  spreadsheetId: string,
  missingTabs: string[],
  token: string
): Promise<void> {
  if (missingTabs.length === 0) return;

  await sheetsFetch(
    `${SHEETS_API}/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
    token,
    {
      method: 'POST',
      body: JSON.stringify({
        requests: missingTabs.map((title) => ({
          addSheet: { properties: { title } },
        })),
      }),
    }
  );

  const defsToWrite = Object.values(CLINIC_SHEETS).filter((s) =>
    missingTabs.includes(s.name)
  );

  await sheetsFetch(
    `${SHEETS_API}/${encodeURIComponent(spreadsheetId)}/values:batchUpdate`,
    token,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'RAW',
        data: defsToWrite.map((s) => ({
          range: `'${s.name}'!A1`,
          values: [Array.from(s.headers)],
        })),
      }),
    }
  );
}

function safeJson<T>(val: string | undefined, fallback: T): T {
  if (!val) return fallback;
  try {
    return JSON.parse(val) as T;
  } catch {
    return fallback;
  }
}

export async function loadClinicDataFromSheets(
  spreadsheetId: string,
  token: string
): Promise<ClinicStatePayload> {
  const meta = await inspectSpreadsheet(spreadsheetId, token);
  const available = Object.values(CLINIC_SHEETS).filter((s) =>
    meta.existingTabs.includes(s.name)
  );

  const rangesQuery = available
    .map((s) => `ranges=${encodeURIComponent(`'${s.name}'!A2:R2000`)}`)
    .join('&');

  const batch =
    available.length > 0
      ? await sheetsFetch<{
          valueRanges?: { range?: string; values?: string[][] }[];
        }>(
          `${SHEETS_API}/${encodeURIComponent(meta.spreadsheetId)}/values:batchGet?${rangesQuery}`,
          token
        )
      : { valueRanges: [] };

  const mapByTab = new Map<string, string[][]>();
  available.forEach((s, idx) => {
    mapByTab.set(s.name, batch.valueRanges?.[idx]?.values ?? []);
  });

  const patientRows = mapByTab.get(CLINIC_SHEETS.patients.name) ?? [];
  const patients: Patient[] = patientRows
    .filter((r) => r[0] && r[2])
    .map((r, idx) => ({
      rowIndex: idx + 2,
      id: r[0],
      rmNumber: r[1] || '',
      fullName: r[2] || '',
      occupation: r[3] || '',
      ttl: r[4] || '',
      gender: r[5] === 'Laki-laki' ? 'Laki-laki' : 'Perempuan',
      whatsapp: r[6] || '',
      address: r[7] || '',
      allergies: r[8] || 'Tidak ada',
      contraindications: (r[9] || '')
        .split(';')
        .map((s) => s.trim())
        .filter(Boolean),
      medicalHistory: r[10] || '',
      practiceLocation: (r[11] === 'Peunayong'
        ? 'Peunayong'
        : 'Lampulo') as PracticeLocation,
      registeredAt: r[12] || '',
      lastVisit: r[13] || '',
      totalSessions: Number(r[14] || 0),
    }));

  const visitRows = mapByTab.get(CLINIC_SHEETS.visitRecords.name) ?? [];
  const visitRecords: VisitRecord[] = visitRows
    .filter((r) => r[0] && r[1])
    .map((r, idx) => ({
      rowIndex: idx + 2,
      id: r[0],
      patientId: r[1],
      visitDate: r[2] || '',
      sessionNumber: Number(r[3] || 1),
      practiceLocation: (r[4] === 'Peunayong'
        ? 'Peunayong'
        : 'Lampulo') as PracticeLocation,
      anamnesisExamDiagnosis: r[5] || '',
      tataLaksana: r[6] || '',
      modality: r[7] || 'Akupunktur',
      icd10Code: r[8] || '',
      vasScore: Number(r[9] || 0),
      selectedPoints: (r[10] || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      manualBookPhoto: sanitizeCellImageOrUrl(r[11]),
      backupSource:
        r[12] === 'Backup Buku Manual' ? 'Backup Buku Manual' : 'Input Digital',
      createdAt: r[13] || '',
    }));

  const consentRows = mapByTab.get(CLINIC_SHEETS.consents.name) ?? [];
  const consents: InformedConsent[] = consentRows
    .filter((r) => r[0] && r[1])
    .map((r, idx) => ({
      rowIndex: idx + 2,
      id: r[0],
      patientId: r[1],
      signedDate: r[2] || '',
      signerName: r[3] || '',
      signerAge: r[4] || '',
      signerGender: r[5] || 'Perempuan',
      signerAddress: r[6] || '',
      targetType: r[7] === 'Wali' ? 'Wali' : 'Diri Sendiri',
      patientTargetName: r[8] || '',
      patientTargetAge: r[9] || '',
      patientTargetGender: r[10] || '',
      patientTargetAddress: r[11] || '',
      modalities: safeJson<string[]>(r[12], []),
      otherModality: r[13] || '',
      signatureDataUrl: sanitizeCellImageOrUrl(r[14]),
      manualScanPhoto: sanitizeCellImageOrUrl(r[15]),
      practiceLocation: (r[16] === 'Peunayong'
        ? 'Peunayong'
        : 'Lampulo') as PracticeLocation,
      createdAt: r[17] || '',
    }));

  const aptRows = mapByTab.get(CLINIC_SHEETS.appointments.name) ?? [];
  const appointments: Appointment[] = aptRows
    .filter((r) => r[0] && r[1])
    .map((r, idx) => ({
      rowIndex: idx + 2,
      id: r[0],
      patientId: r[1],
      practiceLocation: (r[2] === 'Peunayong'
        ? 'Peunayong'
        : 'Lampulo') as PracticeLocation,
      date: r[3] || '',
      time: r[4] || '',
      modality: r[5] || 'Akupunktur',
      chiefComplaint: r[6] || '',
      status: (r[7] || 'Terjadwal') as AppointmentStatus,
      source: (r[8] || 'Resepsionis') as Appointment['source'],
      waConfirmed: r[9] !== 'FALSE',
    }));

  const queueRows = mapByTab.get(CLINIC_SHEETS.queue.name) ?? [];
  const queue: QueueTicket[] = queueRows
    .filter((r) => r[0] && r[1])
    .map((r, idx) => ({
      rowIndex: idx + 2,
      id: r[0],
      queueCode: r[1],
      servicePrefix: r[2] === 'B' ? 'B' : 'A',
      serviceLabel: r[3] || '',
      practiceLocation: (r[4] === 'Peunayong'
        ? 'Peunayong'
        : 'Lampulo') as PracticeLocation,
      patientName: r[5] || '',
      patientId: r[6] || undefined,
      whatsapp: r[7] || '',
      createdAt: r[8] || '',
      estimatedWaitMin: Number(r[9] || 15),
      source: r[10] === 'Walk-in' ? 'Walk-in' : 'WhatsApp n8n',
      status: (r[11] || 'Menunggu') as QueueStatus,
      n8nExecutionId: r[12] || undefined,
      notifiedViaWa: r[13] === 'TRUE',
    }));

  const invoiceRows = mapByTab.get(CLINIC_SHEETS.invoices.name) ?? [];
  const invoices: Invoice[] = invoiceRows
    .filter((r) => r[0] && r[1])
    .map((r, idx) => ({
      rowIndex: idx + 2,
      id: r[0],
      invoiceNumber: r[1],
      patientId: r[2] || '',
      practiceLocation: (r[3] === 'Peunayong'
        ? 'Peunayong'
        : 'Lampulo') as PracticeLocation,
      createdAt: r[4] || '',
      paidAt: r[5] || undefined,
      items: safeJson(r[6], []),
      discount: Number(r[7] || 0),
      totalAmount: Number(r[8] || 0),
      paymentMethod: (r[9] || undefined) as Invoice['paymentMethod'],
      paymentStatus: (r[10] || 'Belum Bayar') as Invoice['paymentStatus'],
      gatewayReference: r[11] || undefined,
      vaNumber: r[12] || undefined,
      waReceiptSent: r[13] === 'TRUE',
    }));

  const sheetSummary: SheetTabSummary = {
    spreadsheetId: meta.spreadsheetId,
    title: meta.title,
    spreadsheetUrl: meta.spreadsheetUrl,
    missingTabs: meta.missingTabs,
    counts: {
      patients: patients.length,
      visitRecords: visitRecords.length,
      consents: consents.length,
      appointments: appointments.length,
      queue: queue.length,
      invoices: invoices.length,
    },
    manualScanBackups:
      visitRecords.filter((v) => Boolean(v.manualBookPhoto)).length +
      consents.filter((c) => Boolean(c.manualScanPhoto)).length,
  };

  return {
    patients,
    visitRecords,
    consents,
    appointments,
    queue,
    invoices,
    sheetSummary,
  };
}

export async function appendSheetRow(
  spreadsheetId: string,
  tabName: string,
  values: (string | number)[],
  token: string
): Promise<void> {
  await sheetsFetch(
    `${SHEETS_API}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(
      `'${tabName}'!A:R`
    )}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    token,
    {
      method: 'POST',
      body: JSON.stringify({ values: [values] }),
    }
  );
}

export async function updateSheetRow(
  spreadsheetId: string,
  tabName: string,
  rowIndex: number,
  values: (string | number)[],
  token: string
): Promise<void> {
  await sheetsFetch(
    `${SHEETS_API}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(
      `'${tabName}'!A${rowIndex}`
    )}?valueInputOption=RAW`,
    token,
    {
      method: 'PUT',
      body: JSON.stringify({ values: [values] }),
    }
  );
}
