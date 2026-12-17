export type ActiveTab =
  | 'dashboard'
  | 'patients'
  | 'appointments'
  | 'emr'
  | 'queue'
  | 'billing'
  | 'sheets';

export type PracticeLocation = 'Lampulo' | 'Peunayong';

export type TherapyModality =
  | 'Akupunktur'
  | 'Aquapunktur'
  | 'Tanam Benang'
  | 'Elektropunktur'
  | 'TDP'
  | 'Sonopunktur'
  | 'Laserpunktur';

export interface Patient {
  rowIndex?: number;
  id: string;
  rmNumber: string;
  fullName: string;
  occupation: string;
  ttl: string;
  gender: 'Laki-laki' | 'Perempuan';
  whatsapp: string;
  address: string;
  allergies: string;
  contraindications: string[];
  medicalHistory: string;
  practiceLocation: PracticeLocation;
  registeredAt: string;
  lastVisit: string;
  totalSessions: number;
}

export interface VisitRecord {
  rowIndex?: number;
  id: string;
  patientId: string;
  visitDate: string;
  sessionNumber: number;
  practiceLocation: PracticeLocation;
  anamnesisExamDiagnosis: string;
  tataLaksana: string;
  modality: string;
  icd10Code: string;
  vasScore: number;
  selectedPoints: string[];
  manualBookPhoto: string | null;
  backupSource: 'Backup Buku Manual' | 'Input Digital';
  createdAt: string;
}

export interface InformedConsent {
  rowIndex?: number;
  id: string;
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
  createdAt: string;
}

export type AppointmentStatus =
  | 'Terjadwal'
  | 'Check-in'
  | 'Dalam Tindakan'
  | 'Selesai'
  | 'Dibatalkan';

export interface Appointment {
  rowIndex?: number;
  id: string;
  patientId: string;
  practiceLocation: PracticeLocation;
  date: string;
  time: string;
  modality: string;
  chiefComplaint: string;
  status: AppointmentStatus;
  source: 'WhatsApp n8n' | 'Resepsionis' | 'Portal Web';
  waConfirmed: boolean;
}

export interface AcupuncturePoint {
  code: string;
  name: string;
  meridian: string;
  view: 'anterior' | 'posterior';
  x: number;
  y: number;
  indication: string;
}

export type QueueStatus =
  | 'Menunggu'
  | 'Dipanggil'
  | 'Dalam Tindakan'
  | 'Selesai'
  | 'Dilewati';

export interface QueueTicket {
  rowIndex?: number;
  id: string;
  queueCode: string;
  servicePrefix: 'A' | 'B';
  serviceLabel: string;
  practiceLocation: PracticeLocation;
  patientName: string;
  patientId?: string;
  whatsapp: string;
  createdAt: string;
  estimatedWaitMin: number;
  source: 'WhatsApp n8n' | 'Walk-in';
  status: QueueStatus;
  n8nExecutionId?: string;
  notifiedViaWa: boolean;
}

export interface WaChatMessage {
  id: string;
  sender: 'patient' | 'bot';
  text: string;
  timestamp: string;
  webhookPayload?: Record<string, unknown>;
}

export interface ServiceCatalogItem {
  id: string;
  code: string;
  name: string;
  category: 'Konsultasi' | 'Tindakan' | 'Paket' | 'BHP';
  price: number;
}

export interface InvoiceItem {
  serviceId: string;
  name: string;
  qty: number;
  unitPrice: number;
}

export type PaymentMethod =
  | 'QRIS'
  | 'VA BSI'
  | 'VA Bank Aceh'
  | 'VA Mandiri'
  | 'VA BCA'
  | 'GoPay'
  | 'Tunai / EDC';

export type PaymentStatus = 'Belum Bayar' | 'Menunggu Pembayaran' | 'Lunas';

export interface Invoice {
  rowIndex?: number;
  id: string;
  invoiceNumber: string;
  patientId: string;
  practiceLocation: PracticeLocation;
  createdAt: string;
  paidAt?: string;
  items: InvoiceItem[];
  discount: number;
  totalAmount: number;
  paymentMethod?: PaymentMethod;
  paymentStatus: PaymentStatus;
  gatewayReference?: string;
  vaNumber?: string;
  waReceiptSent?: boolean;
}

export interface SheetTabSummary {
  spreadsheetId: string;
  title: string;
  spreadsheetUrl: string;
  missingTabs: string[];
  counts: {
    patients: number;
    visitRecords: number;
    consents: number;
    appointments: number;
    queue: number;
    invoices: number;
  };
  manualScanBackups: number;
}

export interface ClinicStatePayload {
  patients: Patient[];
  visitRecords: VisitRecord[];
  consents: InformedConsent[];
  appointments: Appointment[];
  queue: QueueTicket[];
  invoices: Invoice[];
  sheetSummary: SheetTabSummary;
}
