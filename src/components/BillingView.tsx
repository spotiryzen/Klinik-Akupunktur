import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Plus,
  Printer,
  QrCode,
  Trash2,
  X,
} from 'lucide-react';
import {
  DOCTOR_PROFILE,
  SERVICE_CATALOG,
  TODAY_ISO,
  formatRupiah,
} from '../data/seedData';
import {
  Invoice,
  InvoiceItem,
  Patient,
  PaymentMethod,
  PaymentStatus,
  PracticeLocation,
} from '../types/clinic';

interface BillingViewProps {
  invoices: Invoice[];
  patients: Patient[];
  preselectedDraft?: {
    patientId: string;
    practiceLocation: PracticeLocation;
  } | null;
  onClearDraft?: () => void;
  onCreateInvoice: (payload: Record<string, unknown>) => Promise<string | undefined>;
  onUpdateInvoice: (id: string, patch: Record<string, unknown>) => Promise<void>;
}

const PAYMENT_METHODS: {
  id: PaymentMethod;
  group: string;
  desc: string;
}[] = [
  { id: 'QRIS', group: 'QRIS Dinamis', desc: 'Scan via BSI Mobile, Bank Aceh, GoPay, OVO, DANA' },
  { id: 'VA BSI', group: 'Virtual Account', desc: 'Bank Syariah Indonesia (BSI Mobile)' },
  { id: 'VA Bank Aceh', group: 'Virtual Account', desc: 'Action Mobile Bank Aceh Syariah' },
  { id: 'VA Mandiri', group: 'Virtual Account', desc: 'Livin’ by Mandiri Multipayment' },
  { id: 'VA BCA', group: 'Virtual Account', desc: 'BCA Mobile / KlikBCA' },
  { id: 'GoPay', group: 'E-Wallet', desc: 'Deep link aplikasi GoPay' },
  { id: 'Tunai / EDC', group: 'Loket Praktek', desc: 'Pembayaran langsung di meja resepsionis' },
];

const QrisCodeSvg: React.FC<{ seed: string }> = ({ seed }) => {
  const size = 21;
  const hash = seed.split('').reduce((acc, c) => acc + c.charCodeAt(0) * 31, 7);
  const cells: { x: number; y: number }[] = [];

  const isFinder = (r: number, c: number) =>
    (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (isFinder(r, c)) continue;
      if ((r * 17 + c * 31 + hash) % 7 < 3) {
        cells.push({ x: c, y: r });
      }
    }
  }

  const Finder = ({ ox, oy }: { ox: number; oy: number }) => (
    <g transform={`translate(${ox}, ${oy})`}>
      <rect width="7" height="7" fill="#18181B" />
      <rect x="1" y="1" width="5" height="5" fill="#FFFFFF" />
      <rect x="2" y="2" width="3" height="3" fill="#18181B" />
    </g>
  );

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="w-44 h-44 mx-auto bg-white p-2 border border-zinc-200 rounded-lg"
      role="img"
      aria-label="Kode QRIS Dinamis Praktek dr. Putri Ade Meuratana Sp.Ak"
    >
      <Finder ox={0} oy={0} />
      <Finder ox={size - 7} oy={0} />
      <Finder ox={0} oy={size - 7} />
      {cells.map((cell, i) => (
        <rect
          key={i}
          x={cell.x}
          y={cell.y}
          width="1"
          height="1"
          fill="#18181B"
        />
      ))}
    </svg>
  );
};

export const BillingView: React.FC<BillingViewProps> = ({
  invoices,
  patients,
  preselectedDraft,
  onClearDraft,
  onCreateInvoice,
  onUpdateInvoice,
}) => {
  const [statusFilter, setStatusFilter] = useState<'Semua' | PaymentStatus>(
    'Semua'
  );
  const [showCreateModal, setShowCreateModal] = useState(
    Boolean(preselectedDraft)
  );
  const [checkoutInvoiceId, setCheckoutInvoiceId] = useState<string | null>(
    null
  );
  const [receiptInvoiceId, setReceiptInvoiceId] = useState<string | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('QRIS');
  const [copiedVa, setCopiedVa] = useState(false);

  const [draftPatientId, setDraftPatientId] = useState(
    preselectedDraft?.patientId || patients[0]?.id || ''
  );
  const [draftLocation, setDraftLocation] = useState<PracticeLocation>(
    preselectedDraft?.practiceLocation || 'Lampulo'
  );
  const [draftItems, setDraftItems] = useState<InvoiceItem[]>([
    {
      serviceId: SERVICE_CATALOG[0].id,
      name: SERVICE_CATALOG[0].name,
      qty: 1,
      unitPrice: SERVICE_CATALOG[0].price,
    },
    {
      serviceId: SERVICE_CATALOG[1].id,
      name: SERVICE_CATALOG[1].name,
      qty: 1,
      unitPrice: SERVICE_CATALOG[1].price,
    },
    {
      serviceId: SERVICE_CATALOG[7].id,
      name: SERVICE_CATALOG[7].name,
      qty: 1,
      unitPrice: SERVICE_CATALOG[7].price,
    },
  ]);
  const [draftDiscount, setDraftDiscount] = useState(0);
  const [catalogChoice, setCatalogChoice] = useState(SERVICE_CATALOG[2].id);

  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) =>
      statusFilter === 'Semua' ? true : inv.paymentStatus === statusFilter
    );
  }, [invoices, statusFilter]);

  const totalPaid = invoices
    .filter((i) => i.paymentStatus === 'Lunas')
    .reduce((sum, i) => sum + i.totalAmount, 0);
  const totalPending = invoices
    .filter((i) => i.paymentStatus !== 'Lunas')
    .reduce((sum, i) => sum + i.totalAmount, 0);

  const checkoutInvoice = invoices.find((i) => i.id === checkoutInvoiceId);
  const receiptInvoice = invoices.find((i) => i.id === receiptInvoiceId);

  const draftSubtotal = draftItems.reduce(
    (sum, item) => sum + item.qty * item.unitPrice,
    0
  );
  const draftTotal = Math.max(0, draftSubtotal - draftDiscount);

  const addCatalogItem = () => {
    const srv = SERVICE_CATALOG.find((s) => s.id === catalogChoice);
    if (!srv) return;
    setDraftItems((prev) => {
      const existing = prev.find((i) => i.serviceId === srv.id);
      if (existing) {
        return prev.map((i) =>
          i.serviceId === srv.id ? { ...i, qty: i.qty + 1 } : i
        );
      }
      return [
        ...prev,
        {
          serviceId: srv.id,
          name: srv.name,
          qty: 1,
          unitPrice: srv.price,
        },
      ];
    });
  };

  const handleCloseCreate = () => {
    setShowCreateModal(false);
    if (onClearDraft) onClearDraft();
  };

  const handleSubmitInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftPatientId || draftItems.length === 0) return;
    const createdId = await onCreateInvoice({
      patientId: draftPatientId,
      practiceLocation: draftLocation,
      items: draftItems,
      discount: draftDiscount,
    });
    handleCloseCreate();
    if (createdId) {
      setCheckoutInvoiceId(createdId);
      setSelectedMethod('QRIS');
    }
  };

  const handleInitiateGateway = async (inv: Invoice, method: PaymentMethod) => {
    const patient = patients.find((p) => p.id === inv.patientId);
    const vaPrefix =
      method === 'VA BSI'
        ? '90014'
        : method === 'VA Bank Aceh'
        ? '11608'
        : method === 'VA Mandiri'
        ? '89021'
        : '88012';
    const vaNum = method.startsWith('VA ')
      ? `${vaPrefix}${patient?.whatsapp.slice(-10) ?? '8515700618'}`
      : undefined;
    await onUpdateInvoice(inv.id, {
      paymentMethod: method,
      paymentStatus: 'Menunggu Pembayaran',
      vaNumber: vaNum,
      gatewayReference: `PG-${method.replace(/\s+/g, '')}-${Date.now()
        .toString()
        .slice(-6)}`,
    });
  };

  const handleSimulateWebhookPaid = async (inv: Invoice) => {
    const now = new Date();
    const hm = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    const method = inv.paymentMethod || selectedMethod;
    await onUpdateInvoice(inv.id, {
      paymentMethod: method,
      paymentStatus: 'Lunas',
      paidAt: `${TODAY_ISO} ${hm}`,
      gatewayReference:
        inv.gatewayReference ||
        `PAY-${method.replace(/\s+/g, '')}-${Date.now().toString().slice(-6)}`,
    });
    setCheckoutInvoiceId(null);
    setReceiptInvoiceId(inv.id);
  };

  const statusColor = (status: PaymentStatus) => {
    switch (status) {
      case 'Lunas':
        return 'text-emerald-700';
      case 'Menunggu Pembayaran':
        return 'text-amber-700';
      default:
        return 'text-red-700';
    }
  };

  return (
    <div className="space-y-5">
      <section className="grid grid-cols-1 sm:grid-cols-3 bg-white border border-zinc-200 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-zinc-200">
        <div className="p-5">
          <div className="text-xs font-medium text-zinc-500">
            Total Pembayaran Lunas
          </div>
          <div className="mt-1.5 text-2xl font-mono font-bold text-zinc-900 tabular-nums">
            {formatRupiah(totalPaid)}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-zinc-500">
            Tagihan Belum Lunas
          </div>
          <div className="mt-1.5 text-2xl font-mono font-bold text-amber-700 tabular-nums">
            {formatRupiah(totalPending)}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-zinc-500">
            Kanal Digital Banda Aceh
          </div>
          <div className="mt-1.5 text-sm font-medium text-zinc-900">
            QRIS · VA BSI · VA Bank Aceh · Mandiri · GoPay
          </div>
          <div className="text-xs text-zinc-500 mt-0.5">
            Tercatat otomatis di tab Pembayaran Google Sheets
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg">
          {(
            ['Semua', 'Belum Bayar', 'Menunggu Pembayaran', 'Lunas'] as const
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

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          disabled={patients.length === 0}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#881B23] rounded-lg hover:bg-[#6F151C] disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Buat Tagihan Baru
        </button>
      </div>

      <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-zinc-200 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-900">
            Daftar Tagihan &amp; Pembayaran Digital (Google Sheets)
          </h2>
          <span className="text-xs text-zinc-500 tabular-nums">
            {filteredInvoices.length} transaksi
          </span>
        </div>

        {filteredInvoices.length === 0 ? (
          <div className="p-10 text-center text-xs text-zinc-500">
            {patients.length === 0
              ? 'Daftarkan pasien terlebih dahulu sebelum membuat tagihan.'
              : 'Belum ada tagihan tercatat di tab Pembayaran Google Sheets.'}
          </div>
        ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 bg-[#FAF9F7] text-xs font-medium text-zinc-500">
                <th className="py-2.5 px-5">No. Invoice</th>
                <th className="py-2.5 px-3">Pasien & Tindakan</th>
                <th className="py-2.5 px-3">Metode</th>
                <th className="py-2.5 px-3 text-right">Total Tagihan</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-sm">
              {filteredInvoices.map((inv) => {
                const patient = patients.find((p) => p.id === inv.patientId);
                return (
                  <tr key={inv.id} className="hover:bg-zinc-50/80">
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <div className="font-mono text-xs font-semibold text-zinc-900">
                        {inv.invoiceNumber}
                      </div>
                      <div className="font-mono text-[11px] text-zinc-500 tabular-nums">
                        {inv.createdAt} · {inv.practiceLocation}
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="font-medium text-zinc-900">
                        {patient?.fullName}
                      </div>
                      <div className="text-xs text-zinc-500 truncate max-w-xs">
                        {inv.items.map((it) => it.name).join(' · ')}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-xs text-zinc-700 whitespace-nowrap">
                      {inv.paymentMethod || 'Belum dipilih'}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-xs font-semibold text-zinc-900 tabular-nums whitespace-nowrap">
                      {formatRupiah(inv.totalAmount)}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span
                        className={`text-xs font-medium ${statusColor(
                          inv.paymentStatus
                        )}`}
                      >
                        {inv.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      {inv.paymentStatus === 'Lunas' ? (
                        <button
                          type="button"
                          onClick={() => setReceiptInvoiceId(inv.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-zinc-700 border border-zinc-200 rounded-md hover:bg-zinc-50 cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          Kwitansi
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setCheckoutInvoiceId(inv.id);
                            setSelectedMethod(inv.paymentMethod || 'QRIS');
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium text-white bg-[#881B23] rounded-md hover:bg-[#6F151C] cursor-pointer"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          Bayar Digital
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        )}
      </div>

      {/* Create Invoice Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/40 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Buat Tagihan Baru"
        >
          <div className="bg-white border border-zinc-200 rounded-lg w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
              <h3 className="text-base font-semibold text-zinc-900">
                Kasir — Buat Tagihan Tindakan Sp.Ak
              </h3>
              <button
                type="button"
                onClick={handleCloseCreate}
                className="p-1 text-zinc-400 hover:text-zinc-800 cursor-pointer"
                aria-label="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitInvoice} className="p-5 space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Pasien
                  </label>
                  <select
                    value={draftPatientId}
                    onChange={(e) => setDraftPatientId(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-zinc-200 rounded-lg bg-white"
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
                    value={draftLocation}
                    onChange={(e) =>
                      setDraftLocation(e.target.value as PracticeLocation)
                    }
                    className="w-full px-3 py-2 text-xs border border-zinc-200 rounded-lg bg-white"
                  >
                    <option value="Lampulo">Jl. Kenanga II Lampulo</option>
                    <option value="Peunayong">Apotek Ratu Farma Peunayong</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 border-t border-zinc-100">
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Tambah Item Tarif
                </label>
                <div className="flex items-center gap-2">
                  <select
                    value={catalogChoice}
                    onChange={(e) => setCatalogChoice(e.target.value)}
                    className="flex-1 px-3 py-2 text-xs border border-zinc-200 rounded-lg bg-white"
                  >
                    {SERVICE_CATALOG.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} — {formatRupiah(s.price)}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={addCatalogItem}
                    className="px-3 py-2 text-xs font-medium text-[#881B23] border border-[#881B23]/30 rounded-lg hover:bg-[#FDF2F3] whitespace-nowrap cursor-pointer"
                  >
                    + Tambah
                  </button>
                </div>
              </div>

              <div className="border border-zinc-200 rounded-lg divide-y divide-zinc-100">
                {draftItems.map((item) => (
                  <div
                    key={item.serviceId}
                    className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-zinc-900 truncate">
                        {item.name}
                      </div>
                      <div className="font-mono text-zinc-500 tabular-nums">
                        {item.qty} × {formatRupiah(item.unitPrice)}
                      </div>
                    </div>
                    <div className="font-mono font-semibold text-zinc-900 tabular-nums">
                      {formatRupiah(item.qty * item.unitPrice)}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setDraftItems((prev) =>
                          prev.filter((i) => i.serviceId !== item.serviceId)
                        )
                      }
                      className="text-zinc-400 hover:text-red-600 cursor-pointer"
                      aria-label="Hapus item"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-4 items-center pt-2">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Diskon (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={10000}
                    value={draftDiscount}
                    onChange={(e) => setDraftDiscount(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs font-mono border border-zinc-200 rounded-lg"
                  />
                </div>
                <div className="text-right">
                  <div className="text-xs text-zinc-500">Total Tagihan</div>
                  <div className="text-xl font-mono font-bold text-[#881B23] tabular-nums">
                    {formatRupiah(draftTotal)}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-zinc-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCloseCreate}
                  className="px-4 py-2 text-xs font-medium text-zinc-600 border border-zinc-200 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-[#881B23] rounded-lg hover:bg-[#6F151C] cursor-pointer"
                >
                  Terbitkan & Bayar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {checkoutInvoice && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/40 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Checkout Pembayaran Digital"
        >
          <div className="bg-white border border-zinc-200 rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-zinc-900">
                  Pembayaran Digital — {checkoutInvoice.invoiceNumber}
                </h3>
                <p className="text-xs text-zinc-500">
                  {
                    patients.find((p) => p.id === checkoutInvoice.patientId)
                      ?.fullName
                  }{' '}
                  · Total{' '}
                  <strong className="font-mono text-zinc-900">
                    {formatRupiah(checkoutInvoice.totalAmount)}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutInvoiceId(null)}
                className="p-1 text-zinc-400 hover:text-zinc-800 cursor-pointer"
                aria-label="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 grid grid-cols-1 md:grid-cols-12 gap-5">
              <div className="md:col-span-6 space-y-2">
                <div className="text-xs font-semibold text-zinc-700 mb-2">
                  Pilih Kanal Pembayaran
                </div>
                {PAYMENT_METHODS.map((pm) => {
                  const active = selectedMethod === pm.id;
                  return (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => {
                        setSelectedMethod(pm.id);
                        handleInitiateGateway(checkoutInvoice, pm.id);
                      }}
                      className={`w-full text-left px-3.5 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'border-[#881B23] bg-[#FDF2F3]/70'
                          : 'border-zinc-200 hover:bg-zinc-50'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-zinc-900">
                          {pm.id}
                        </span>
                        <span className="text-[11px] text-zinc-500">
                          {pm.group}
                        </span>
                      </div>
                      <div className="text-[11px] text-zinc-500 mt-0.5">
                        {pm.desc}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="md:col-span-6 bg-[#FAF9F7] border border-zinc-200 rounded-lg p-4 flex flex-col justify-between gap-4">
                {selectedMethod === 'QRIS' ? (
                  <div className="text-center space-y-3">
                    <div className="text-xs font-semibold text-zinc-900">
                      DR. PUTRI ADE MEURATANA SP.AK
                    </div>
                    <div className="text-[11px] font-mono text-zinc-500">
                      NMID: ID1026110481920 · BANDA ACEH
                    </div>
                    <QrisCodeSvg seed={checkoutInvoice.invoiceNumber} />
                    <div className="text-lg font-mono font-bold text-zinc-900 tabular-nums">
                      {formatRupiah(checkoutInvoice.totalAmount)}
                    </div>
                    <p className="text-[11px] text-zinc-500">
                      Scan via BSI Mobile, Bank Aceh, atau e-Wallet.
                    </p>
                  </div>
                ) : selectedMethod.startsWith('VA ') ? (
                  <div className="space-y-3">
                    <div className="text-xs font-semibold text-zinc-900">
                      Instruksi {selectedMethod}
                    </div>
                    <div className="p-3 bg-white border border-zinc-200 rounded-lg">
                      <div className="text-[11px] text-zinc-500">
                        Nomor Virtual Account
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <span className="font-mono text-base font-bold text-zinc-900 tabular-nums">
                          {checkoutInvoice.vaNumber || '90014085157006184'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(
                              checkoutInvoice.vaNumber || '90014085157006184'
                            );
                            setCopiedVa(true);
                            setTimeout(() => setCopiedVa(false), 1800);
                          }}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#881B23] cursor-pointer"
                        >
                          {copiedVa ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          {copiedVa ? 'Tersalin' : 'Salin'}
                        </button>
                      </div>
                    </div>
                    <div className="text-xs text-zinc-600">
                      Total:{' '}
                      <strong className="font-mono text-zinc-900">
                        {formatRupiah(checkoutInvoice.totalAmount)}
                      </strong>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900">
                      <CreditCard className="w-4 h-4 text-[#881B23]" />
                      {selectedMethod}
                    </div>
                    <div className="text-lg font-mono font-bold text-zinc-900 tabular-nums">
                      {formatRupiah(checkoutInvoice.totalAmount)}
                    </div>
                  </div>
                )}

                <div className="pt-3 border-t border-zinc-200">
                  <button
                    type="button"
                    onClick={() => handleSimulateWebhookPaid(checkoutInvoice)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-medium text-white bg-[#881B23] rounded-lg hover:bg-[#6F151C] transition-colors cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Konfirmasi Lunas (Simulasi Webhook)
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Printable Digital Receipt */}
      {receiptInvoice && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/40 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Kwitansi Digital"
        >
          <div className="bg-white border border-zinc-200 rounded-lg w-full max-w-md">
            <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between no-print">
              <h3 className="text-sm font-semibold text-zinc-900">
                Kwitansi Digital
              </h3>
              <button
                type="button"
                onClick={() => setReceiptInvoiceId(null)}
                className="p-1 text-zinc-400 hover:text-zinc-800 cursor-pointer"
                aria-label="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="text-center pb-4 border-b border-zinc-200">
                <div className="text-base font-display font-bold text-zinc-900">
                  {DOCTOR_PROFILE.name}
                </div>
                <div className="text-zinc-500 mt-0.5">
                  {DOCTOR_PROFILE.specialty} · Banda Aceh
                </div>
                <div className="mt-2 font-mono text-emerald-700 font-semibold">
                  LUNAS · {receiptInvoice.paymentMethod}
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-y-2">
                <dt className="text-zinc-500">No. Invoice</dt>
                <dd className="text-right font-mono text-zinc-900">
                  {receiptInvoice.invoiceNumber}
                </dd>
                <dt className="text-zinc-500">Pasien</dt>
                <dd className="text-right font-medium text-zinc-900">
                  {
                    patients.find((p) => p.id === receiptInvoice.patientId)
                      ?.fullName
                  }
                </dd>
                <dt className="text-zinc-500">Lokasi</dt>
                <dd className="text-right text-zinc-900">
                  {receiptInvoice.practiceLocation}
                </dd>
                <dt className="text-zinc-500">Waktu Bayar</dt>
                <dd className="text-right font-mono text-zinc-900 tabular-nums">
                  {receiptInvoice.paidAt || receiptInvoice.createdAt}
                </dd>
              </dl>

              <div className="border-y border-zinc-200 py-3 space-y-2">
                {receiptInvoice.items.map((item) => (
                  <div
                    key={item.serviceId}
                    className="flex justify-between gap-3"
                  >
                    <span className="text-zinc-700">
                      {item.name} ({item.qty}×)
                    </span>
                    <span className="font-mono text-zinc-900 tabular-nums shrink-0">
                      {formatRupiah(item.qty * item.unitPrice)}
                    </span>
                  </div>
                ))}
                {receiptInvoice.discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Diskon</span>
                    <span className="font-mono tabular-nums">
                      -{formatRupiah(receiptInvoice.discount)}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex justify-between items-baseline text-sm font-bold text-zinc-900">
                <span>Total Dibayar</span>
                <span className="font-mono tabular-nums">
                  {formatRupiah(receiptInvoice.totalAmount)}
                </span>
              </div>

              <div className="pt-3 border-t border-zinc-200 flex items-center gap-2 no-print">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-700 border border-zinc-200 rounded-lg hover:bg-zinc-50 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Cetak Kwitansi
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateInvoice(receiptInvoice.id, { waReceiptSent: true })
                  }
                  disabled={receiptInvoice.waReceiptSent}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[#881B23] rounded-lg hover:bg-[#6F151C] disabled:bg-emerald-700 cursor-pointer"
                >
                  {receiptInvoice.waReceiptSent
                    ? 'Terkirim ke WA Pasien'
                    : 'Kirim Kwitansi via WA'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
