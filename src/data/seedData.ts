import {
  AcupuncturePoint,
  PracticeLocation,
  ServiceCatalogItem,
  TherapyModality,
} from '../types/clinic';

export const DOCTOR_PROFILE = {
  name: 'dr. Putri Ade Meuratana, Sp. Ak',
  shortName: 'dr. Putri Ade Meuratana, Sp.Ak',
  specialty: 'Spesialis Akupunktur Medik',
  city: 'Banda Aceh',
  phone: '0851 5700 6184',
  whatsapp: '6285157006184',
  avatar: '/src/assets/images/doctor_nadia_avatar_1797482063554.jpg',
  locations: [
    {
      id: 'Lampulo' as PracticeLocation,
      label: 'Praktek Lampulo',
      address: 'Jl. Kenanga II No. 4, Lampulo — Banda Aceh',
      phone: '0851 5700 6184',
      hours: 'Senin – Sabtu · 08:30 – 13:00 WIB',
    },
    {
      id: 'Peunayong' as PracticeLocation,
      label: 'Apotek Ratu Farma Peunayong',
      address: 'Jl. Sri Ratu Safiatuddin No. 62-64-66, Peunayong — Banda Aceh',
      phone: '0851 5700 6184',
      hours: 'Senin – Jumat · 16:00 – 20:00 WIB',
    },
  ],
};

export const MANUAL_BOOK_REFERENCE_SCANS = [
  {
    id: 'cover',
    title: 'Sampul Buku Praktek',
    subtitle: 'dr. Putri Ade Meuratana, Sp. Ak — 2 Alamat Praktek Banda Aceh',
    path: '/assets/aistudio/praktek1_b55e1598.jpg',
    mappedModule: 'Identitas & Kop Klinik',
  },
  {
    id: 'identity',
    title: 'Halaman 1 — Identitas Pasien',
    subtitle: 'NO. RM, Nama Pasien, Pekerjaan, TTL, Telp/Hp, Alamat, Alergi, Jenis Kelamin',
    path: '/assets/aistudio/praktek2_d2847fa5.jpg',
    mappedModule: 'Manajemen Pasien & Lembar Identitas RME',
  },
  {
    id: 'consent',
    title: 'Halaman 2 — Persetujuan Tindakan Medis',
    subtitle: '7 Modalitas (Akupunktur, Aquapunktur, Tanam Benang, Elektropunktur, TDP, Sonopunktur, Laserpunktur)',
    path: '/assets/aistudio/praktek3_7f02b911.jpg',
    mappedModule: 'Tab Persetujuan Tindakan RME',
  },
  {
    id: 'outpatient',
    title: 'Halaman 3 — Status Rawat Jalan',
    subtitle: 'Tabel 3 kolom: Tgl · Anamnesis/Pemeriksaan/Diagnosa · Tata laksana',
    path: '/assets/aistudio/praktek4_5379cd98.jpg',
    mappedModule: 'Tab Status Rawat Jalan & Arsip Foto Manual',
  },
];

export const CONSENT_MODALITIES: TherapyModality[] = [
  'Akupunktur',
  'Aquapunktur',
  'Tanam Benang',
  'Elektropunktur',
  'TDP',
  'Sonopunktur',
  'Laserpunktur',
];

export const TODAY_ISO = '2026-12-16';

export const WHO_ACUPUNCTURE_POINTS: AcupuncturePoint[] = [
  { code: 'GV20', name: 'Baihui', meridian: 'Governor Vessel', view: 'anterior', x: 110, y: 22, indication: 'Sefalgia, vertigo, insomnia, regulasi otonom' },
  { code: 'EX-HN3', name: 'Yintang', meridian: 'Extra Head/Neck', view: 'anterior', x: 110, y: 41, indication: 'Ansietas, insomnia, sinusitis, nyeri frontal' },
  { code: 'ST4', name: 'Dicang', meridian: 'Stomach', view: 'anterior', x: 120, y: 59, indication: 'Bell’s Palsy, parese nervus fasialis' },
  { code: 'CV12', name: 'Zhongwan', meridian: 'Conception Vessel', view: 'anterior', x: 110, y: 162, indication: 'Dispepsia fungsional, GERD, mual' },
  { code: 'ST25', name: 'Tianshu', meridian: 'Stomach', view: 'anterior', x: 127, y: 186, indication: 'Konstipasi, IBS, obesitas sentral' },
  { code: 'CV4', name: 'Guanyuan', meridian: 'Conception Vessel', view: 'anterior', x: 110, y: 207, indication: 'Dismenore, subfertilitas, kelelahan kronis' },
  { code: 'LI11', name: 'Quchi', meridian: 'Large Intestine', view: 'anterior', x: 57, y: 158, indication: 'Epikondilitis lateral, hipertensi, dermatitis' },
  { code: 'PC6', name: 'Neiguan', meridian: 'Pericardium', view: 'anterior', x: 43, y: 196, indication: 'Mual muntah, carpal tunnel, palpitasi, ansietas' },
  { code: 'HT7', name: 'Shenmen', meridian: 'Heart', view: 'anterior', x: 175, y: 207, indication: 'Insomnia, gangguan tidur, stres kronis' },
  { code: 'LI4', name: 'Hegu', meridian: 'Large Intestine', view: 'anterior', x: 36, y: 222, indication: 'Analgesia umum, migrain, nyeri wajah, rinitis' },
  { code: 'ST36', name: 'Zusanli', meridian: 'Stomach', view: 'anterior', x: 91, y: 315, indication: 'Osteoartritis genu, imunomodulasi, dispepsia' },
  { code: 'GB34', name: 'Yanglingquan', meridian: 'Gallbladder', view: 'anterior', x: 135, y: 312, indication: 'Nyeri tendon/otot, skiatika, OA lutut' },
  { code: 'SP6', name: 'Sanyinjiao', meridian: 'Spleen', view: 'anterior', x: 98, y: 360, indication: 'Insomnia, regulasi hormonal, nyeri panggul' },
  { code: 'LR3', name: 'Taichong', meridian: 'Liver', view: 'anterior', x: 127, y: 393, indication: 'Migrain, hipertensi, ketegangan otot, stres' },
  { code: 'GB20', name: 'Fengchi', meridian: 'Gallbladder', view: 'posterior', x: 99, y: 66, indication: 'Cervicalgia, tension headache, vertigo' },
  { code: 'GB21', name: 'Jianjing', meridian: 'Gallbladder', view: 'posterior', x: 79, y: 95, indication: 'Myofascial pain bahu, frozen shoulder' },
  { code: 'SI11', name: 'Tianzong', meridian: 'Small Intestine', view: 'posterior', x: 132, y: 123, indication: 'Nyeri skapula, frozen shoulder, nyeri lengan' },
  { code: 'BL23', name: 'Shenshu', meridian: 'Bladder', view: 'posterior', x: 97, y: 185, indication: 'Low back pain kronis, HNP lumbal, tinitus' },
  { code: 'BL25', name: 'Dachangshu', meridian: 'Bladder', view: 'posterior', x: 123, y: 204, indication: 'Nyeri punggung bawah, ischialgia' },
  { code: 'GB30', name: 'Huantiao', meridian: 'Gallbladder', view: 'posterior', x: 84, y: 229, indication: 'Sciatica, nyeri panggul & piriformis syndrome' },
  { code: 'BL40', name: 'Weizhong', meridian: 'Bladder', view: 'posterior', x: 93, y: 300, indication: 'Low back pain akut/kronis, nyeri lutut posterior' },
  { code: 'BL60', name: 'Kunlun', meridian: 'Bladder', view: 'posterior', x: 132, y: 378, indication: 'Nyeri servikal, lumbal, tendinitis Achilles' },
];

export const ICD10_PRESETS = [
  { code: 'M54.5', label: 'Low Back Pain (Nyeri Punggung Bawah)' },
  { code: 'G43.9', label: 'Migraine, unspecified' },
  { code: 'G51.0', label: "Bell's Palsy (Parese N. VII)" },
  { code: 'M17.9', label: 'Osteoarthritis of Knee (OA Genu)' },
  { code: 'M75.0', label: 'Frozen Shoulder (Adhesive Capsulitis)' },
  { code: 'G47.0', label: 'Insomnia Primer / Gangguan Tidur' },
  { code: 'J30.4', label: 'Allergic Rhinitis' },
  { code: 'K30', label: 'Functional Dyspepsia' },
];

export const SERVICE_CATALOG: ServiceCatalogItem[] = [
  { id: 'srv-01', code: 'KONS-SPAK', name: 'Konsultasi Dokter Spesialis Akupunktur Medik (Sp.Ak)', category: 'Konsultasi', price: 200000 },
  { id: 'srv-02', code: 'AKU-MAN', name: 'Tindakan Akupunktur Medik Manual', category: 'Tindakan', price: 300000 },
  { id: 'srv-03', code: 'AKU-ELEK', name: 'Tindakan Elektropunktur + TDP Lamp', category: 'Tindakan', price: 350000 },
  { id: 'srv-04', code: 'AKU-LASER', name: 'Terapi Laserpunktur Medik', category: 'Tindakan', price: 375000 },
  { id: 'srv-05', code: 'AKU-AQUA', name: 'Tindakan Aquapunktur Medik', category: 'Tindakan', price: 325000 },
  { id: 'srv-06', code: 'AKU-SONO', name: 'Terapi Sonopunktur Medik', category: 'Tindakan', price: 325000 },
  { id: 'srv-07', code: 'AKU-PDO', name: 'Tanam Benang Akupunktur (Thread Embedding)', category: 'Tindakan', price: 750000 },
  { id: 'srv-08', code: 'BHP-JRM', name: 'BHP Jarum Akupunktur Steril Sekali Pakai', category: 'BHP', price: 35000 },
];

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}
