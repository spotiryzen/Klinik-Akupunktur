import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Code2,
  Copy,
  Download,
  MessageSquare,
  PhoneCall,
  Plus,
  Send,
  X,
} from 'lucide-react';
import { N8N_WORKFLOW_BLUEPRINT } from '../data/n8nWorkflow';
import { DOCTOR_PROFILE } from '../data/seedData';
import { QueueStatus, QueueTicket, WaChatMessage } from '../types/clinic';

interface QueueN8nViewProps {
  queue: QueueTicket[];
  onCreateQueueTicket: (payload: {
    patientName: string;
    whatsapp: string;
    servicePrefix: 'A' | 'B';
    source: 'WhatsApp n8n' | 'Walk-in';
    n8nExecutionId?: string;
  }) => Promise<QueueTicket | null>;
  onUpdateQueueStatus: (ticket: QueueTicket, status: QueueStatus) => Promise<void>;
  onNotifyWa: (ticket: QueueTicket) => Promise<void>;
  onCallNext: () => Promise<void>;
}

export const QueueN8nView: React.FC<QueueN8nViewProps> = ({
  queue,
  onCreateQueueTicket,
  onUpdateQueueStatus,
  onNotifyWa,
  onCallNext,
}) => {
  const [subTab, setSubTab] = useState<'desk' | 'blueprint'>('desk');
  const [simName, setSimName] = useState('Cut Mawar Sari');
  const [simWa, setSimWa] = useState('6285260448812');
  const [chatInput, setChatInput] = useState('');
  const [copiedJson, setCopiedJson] = useState(false);
  const [showWalkInModal, setShowWalkInModal] = useState(false);
  const [walkInForm, setWalkInForm] = useState({
    patientName: '',
    whatsapp: '628',
    servicePrefix: 'A' as 'A' | 'B',
  });

  const [messages, setMessages] = useState<WaChatMessage[]>([
    {
      id: 'msg-init-1',
      sender: 'bot',
      text: `Assalamualaikum, selamat datang di layanan WhatsApp ${DOCTOR_PROFILE.name}.\n\nKetik perintah berikut untuk antrian otomatis via n8n ke Google Sheets:\n• LAMPULO — Antrian Praktek Jl. Kenanga II Lampulo (Pagi)\n• PEUNAYONG — Antrian Apotek Ratu Farma Peunayong (Sore)\n• JADWAL — Cek alamat & jam praktek\n• CEK — Cek nomor antrian aktif`,
      timestamp: '09:00',
    },
  ]);

  const nowTime = () => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(
      d.getMinutes()
    ).padStart(2, '0')}`;
  };

  const activeTicket =
    queue.find((q) => q.status === 'Dipanggil') ||
    queue.find((q) => q.status === 'Dalam Tindakan');
  const waitingTickets = queue.filter((q) => q.status === 'Menunggu');

  const processWhatsAppCommand = async (rawText: string) => {
    const text = rawText.trim();
    if (!text) return;
    const upper = text.toUpperCase();
    const ts = nowTime();

    setMessages((prev) => [
      ...prev,
      { id: `msg-p-${Date.now()}`, sender: 'patient', text, timestamp: ts },
    ]);
    setChatInput('');

    let botReplyText = '';
    let webhookPayload: Record<string, unknown> | undefined;

    if (
      upper.includes('LAMPULO') ||
      upper.includes('PEUNAYONG') ||
      upper.includes('ANTRIAN')
    ) {
      const prefix: 'A' | 'B' = upper.includes('PEUNAYONG') ? 'B' : 'A';
      const execId = `exec_${Math.floor(10000 + Math.random() * 89999)}`;
      const ticket = await onCreateQueueTicket({
        patientName: simName.trim() || 'Pasien WhatsApp',
        whatsapp: simWa,
        servicePrefix: prefix,
        source: 'WhatsApp n8n',
        n8nExecutionId: execId,
      });

      if (!ticket) return;

      webhookPayload = {
        target: 'Google Sheets (Tab: Antrian)',
        n8nExecutionId: execId,
        ticket,
      };

      botReplyText = `Nomor antrian Anda berhasil dicatat di Google Sheets.\n\nNo. Antrian: ${ticket.queueCode}\nLokasi: ${ticket.serviceLabel}\nEstimasi Tunggu: ±${ticket.estimatedWaitMin} menit\n\nSilakan hadir 15 menit sebelum giliran Anda.`;
    } else if (upper.includes('JADWAL')) {
      botReplyText = `Lokasi Praktek ${DOCTOR_PROFILE.name}:\n\n1. ${DOCTOR_PROFILE.locations[0].address}\n   ${DOCTOR_PROFILE.locations[0].hours}\n\n2. ${DOCTOR_PROFILE.locations[1].address}\n   ${DOCTOR_PROFILE.locations[1].hours}\n\nHP: ${DOCTOR_PROFILE.phone}`;
    } else if (upper.includes('CEK')) {
      botReplyText = `Status Antrian Saat Ini:\n• Nomor aktif: ${
        activeTicket ? activeTicket.queueCode : 'Belum ada'
      }\n• Antrian menunggu: ${waitingTickets.length} pasien`;
    } else {
      botReplyText =
        'Perintah belum dikenali n8n. Silakan ketik LAMPULO, PEUNAYONG, JADWAL, atau CEK.';
    }

    setMessages((prev) => [
      ...prev,
      {
        id: `msg-b-${Date.now() + 1}`,
        sender: 'bot',
        text: botReplyText,
        timestamp: nowTime(),
        webhookPayload,
      },
    ]);
  };

  const handleWalkInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!walkInForm.patientName.trim()) return;
    const created = await onCreateQueueTicket({
      patientName: walkInForm.patientName.trim(),
      whatsapp: walkInForm.whatsapp,
      servicePrefix: walkInForm.servicePrefix,
      source: 'Walk-in',
    });
    if (created) {
      setShowWalkInModal(false);
      setWalkInForm({ patientName: '', whatsapp: '628', servicePrefix: 'A' });
    }
  };

  const workflowJsonString = JSON.stringify(N8N_WORKFLOW_BLUEPRINT, null, 2);

  const handleCopyJson = () => {
    navigator.clipboard?.writeText(workflowJsonString);
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 2000);
  };

  const handleDownloadJson = () => {
    const blob = new Blob([workflowJsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dr-putri-spak-n8n-whatsapp-sheets.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const statusColor = (status: QueueStatus) => {
    switch (status) {
      case 'Selesai':
        return 'text-emerald-700';
      case 'Dalam Tindakan':
        return 'text-[#881B23]';
      case 'Dipanggil':
        return 'text-amber-700';
      case 'Dilewati':
        return 'text-red-700';
      default:
        return 'text-zinc-600';
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg">
          <button
            type="button"
            onClick={() => setSubTab('desk')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'desk'
                ? 'bg-white text-zinc-900 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            Loket Antrian &amp; Simulator WA
          </button>
          <button
            type="button"
            onClick={() => setSubTab('blueprint')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'blueprint'
                ? 'bg-white text-zinc-900 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            Blueprint n8n → Google Sheets
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowWalkInModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Antrian Walk-in
          </button>
          <button
            type="button"
            onClick={onCallNext}
            disabled={waitingTickets.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#881B23] rounded-lg hover:bg-[#6F151C] disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <PhoneCall className="w-3.5 h-3.5" />
            Panggil Nomor Berikutnya
          </button>
        </div>
      </div>

      {subTab === 'desk' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-7 space-y-4">
            <div className="bg-white border border-zinc-200 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 divide-y sm:divide-y-0 sm:divide-x divide-zinc-200">
              <div>
                <div className="text-xs text-zinc-500">Nomor Aktif</div>
                <div className="mt-1 text-2xl font-mono font-bold text-[#881B23] tabular-nums">
                  {activeTicket ? activeTicket.queueCode : '—'}
                </div>
                <div className="text-xs text-zinc-600 mt-0.5 truncate">
                  {activeTicket ? activeTicket.patientName : 'Belum ada aktif'}
                </div>
              </div>
              <div className="pt-3 sm:pt-0 sm:pl-4">
                <div className="text-xs text-zinc-500">Menunggu</div>
                <div className="mt-1 text-2xl font-mono font-bold text-zinc-900 tabular-nums">
                  {waitingTickets.length}
                </div>
                <div className="text-xs text-zinc-500 mt-0.5">
                  Tab Antrian Google Sheets
                </div>
              </div>
              <div className="pt-3 sm:pt-0 sm:pl-4">
                <div className="text-xs text-zinc-500">Dari WhatsApp n8n</div>
                <div className="mt-1 text-2xl font-mono font-bold text-zinc-900 tabular-nums">
                  {queue.filter((q) => q.source === 'WhatsApp n8n').length}
                </div>
                <div className="text-xs text-zinc-500 mt-0.5">
                  Lampulo (A) · Peunayong (B)
                </div>
              </div>
            </div>

            <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-zinc-200 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-zinc-900">
                  Daftar Antrian (Tab Antrian Google Sheets)
                </h2>
                <span className="text-xs text-zinc-500 tabular-nums">
                  {queue.length} tiket
                </span>
              </div>
              {queue.length === 0 ? (
                <div className="p-10 text-center text-xs text-zinc-500">
                  Belum ada antrian hari ini. Gunakan Simulator WA di sebelah kanan atau tombol &ldquo;Antrian Walk-in&rdquo; untuk menambah tiket pertama ke Google Sheets.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-zinc-200 bg-[#FAF9F7] text-xs font-medium text-zinc-500">
                        <th className="py-2.5 px-5">Nomor</th>
                        <th className="py-2.5 px-3">Pasien &amp; Lokasi</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-5 text-right">Kontrol</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 text-sm">
                      {queue.map((q) => (
                        <tr key={q.id} className="hover:bg-zinc-50/80">
                          <td className="py-3 px-5 whitespace-nowrap">
                            <div className="font-mono text-sm font-bold text-zinc-900 tabular-nums">
                              {q.queueCode}
                            </div>
                            <div className="font-mono text-[11px] text-zinc-500 tabular-nums">
                              {q.createdAt}
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-medium text-zinc-900 text-sm">
                              {q.patientName}
                            </div>
                            <div className="text-xs text-zinc-500">
                              <span>{q.practiceLocation}</span>
                              <span className="mx-1.5" aria-hidden="true">·</span>
                              <span>{q.source}</span>
                              <span className="mx-1.5" aria-hidden="true">·</span>
                              <span className="font-mono">+{q.whatsapp}</span>
                            </div>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <div
                              className={`text-xs font-medium ${statusColor(
                                q.status
                              )}`}
                            >
                              {q.status}
                            </div>
                            <div className="text-[11px] text-zinc-500">
                              {q.notifiedViaWa ? 'WA terkirim' : 'Belum WA'}
                            </div>
                          </td>
                          <td className="py-3 px-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              {q.status === 'Menunggu' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateQueueStatus(q, 'Dipanggil')
                                  }
                                  className="px-2.5 py-1 text-xs font-medium text-[#881B23] border border-[#881B23]/30 rounded-md hover:bg-[#FDF2F3] cursor-pointer"
                                >
                                  Panggil
                                </button>
                              )}
                              {q.status === 'Dipanggil' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateQueueStatus(q, 'Dalam Tindakan')
                                  }
                                  className="px-2.5 py-1 text-xs font-medium text-white bg-[#881B23] rounded-md hover:bg-[#6F151C] cursor-pointer"
                                >
                                  Masuk Ruang
                                </button>
                              )}
                              {q.status === 'Dalam Tindakan' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateQueueStatus(q, 'Selesai')
                                  }
                                  className="px-2.5 py-1 text-xs font-medium text-emerald-700 border border-emerald-200 rounded-md hover:bg-emerald-50 cursor-pointer"
                                >
                                  Selesai
                                </button>
                              )}
                              {!q.notifiedViaWa && q.status !== 'Selesai' && (
                                <button
                                  type="button"
                                  onClick={() => onNotifyWa(q)}
                                  className="px-2.5 py-1 text-xs font-medium text-zinc-700 border border-zinc-200 rounded-md hover:bg-zinc-50 cursor-pointer"
                                >
                                  Kirim WA
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>

          <section className="lg:col-span-5 bg-white border border-zinc-200 rounded-lg overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 border-b border-zinc-200 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#881B23]" />
              <div>
                <h3 className="text-sm font-semibold text-zinc-900">
                  Simulator WhatsApp Business + Google Sheets
                </h3>
                <p className="text-[11px] text-zinc-500">
                  Menulis langsung baris tiket ke tab Antrian Google Sheets
                </p>
              </div>
            </div>

            <div className="px-4 py-3 bg-[#FAF9F7] border-b border-zinc-200 grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="block text-[11px] text-zinc-500 mb-1">
                  Nama Profil WA Pasien
                </label>
                <input
                  type="text"
                  value={simName}
                  onChange={(e) => setSimName(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-zinc-200 rounded-md text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-500 mb-1">
                  Nomor WA Pengirim
                </label>
                <input
                  type="text"
                  value={simWa}
                  onChange={(e) => setSimWa(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-zinc-200 rounded-md font-mono text-xs"
                />
              </div>
            </div>

            <div className="p-4 space-y-3 h-[350px] overflow-y-auto bg-[#FAF9F7]/60">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${
                    m.sender === 'patient' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-lg px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                      m.sender === 'patient'
                        ? 'bg-[#881B23] text-white'
                        : 'bg-white border border-zinc-200 text-zinc-800'
                    }`}
                  >
                    {m.text}
                    <div
                      className={`text-[10px] font-mono mt-1 text-right ${
                        m.sender === 'patient'
                          ? 'text-rose-100'
                          : 'text-zinc-400'
                      }`}
                    >
                      {m.timestamp}
                    </div>
                  </div>
                  {m.webhookPayload && (
                    <details className="mt-1.5 max-w-[92%] text-[11px] text-zinc-600">
                      <summary className="cursor-pointer font-mono text-[#881B23] hover:underline">
                        Lihat log penulisan Google Sheets
                      </summary>
                      <pre className="mt-1 p-2.5 rounded-md bg-zinc-900 text-zinc-100 font-mono text-[10px] overflow-x-auto">
                        {JSON.stringify(m.webhookPayload, null, 2)}
                      </pre>
                    </details>
                  )}
                </div>
              ))}
            </div>

            <div className="px-4 py-2.5 border-t border-zinc-200 bg-white flex flex-wrap items-center gap-1.5">
              {['LAMPULO', 'PEUNAYONG', 'JADWAL', 'CEK'].map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => processWhatsAppCommand(cmd)}
                  className="px-2.5 py-1 text-xs font-mono font-medium text-[#881B23] bg-[#FDF2F3] hover:bg-rose-100 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  {cmd}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                processWhatsAppCommand(chatInput);
              }}
              className="p-3 border-t border-zinc-200 bg-white flex items-center gap-2"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ketik LAMPULO atau PEUNAYONG..."
                className="flex-1 px-3 py-2 text-xs border border-zinc-200 rounded-lg focus:outline-none focus:border-[#881B23]"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-medium text-white bg-[#881B23] rounded-lg hover:bg-[#6F151C] cursor-pointer whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                Kirim
              </button>
            </form>
          </section>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="bg-white border border-zinc-200 rounded-lg p-6">
            <h2 className="text-base font-semibold text-zinc-900">
              Alur n8n Tanpa Server DB: WhatsApp Business → Google Sheets
            </h2>
            <p className="text-xs text-zinc-500 mt-1">
              n8n membaca dan menulis langsung ke tab <code>Antrian</code> pada Google Spreadsheet yang sama dengan aplikasi web ini.
            </p>

            <div className="mt-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-stretch">
              {[
                {
                  step: '01. Trigger',
                  title: 'WhatsApp Cloud API',
                  desc: 'Menerima pesan LAMPULO / PEUNAYONG dari pasien.',
                },
                {
                  step: '02. Read Sheet',
                  title: 'Google Sheets Read',
                  desc: 'Membaca jumlah antrian hari ini di tab Antrian.',
                },
                {
                  step: '03. Append Row',
                  title: 'Google Sheets Append',
                  desc: 'Menambahkan tiket A-00X / B-00X ke tab Antrian.',
                },
                {
                  step: '04. Reply',
                  title: 'WhatsApp Balasan',
                  desc: 'Mengirim nomor antrian otomatis ke pasien.',
                },
              ].map((node, idx) => (
                <div
                  key={node.step}
                  className="relative p-4 rounded-lg border border-zinc-200 bg-[#FAF9F7] flex flex-col justify-between"
                >
                  <div>
                    <div className="font-mono text-[11px] font-semibold text-[#881B23]">
                      {node.step}
                    </div>
                    <div className="text-sm font-semibold text-zinc-900 mt-1">
                      {node.title}
                    </div>
                    <p className="text-xs text-zinc-600 mt-1.5 leading-relaxed">
                      {node.desc}
                    </p>
                  </div>
                  {idx < 3 && (
                    <ArrowRight className="hidden md:block w-4 h-4 text-zinc-400 absolute -right-3.5 top-1/2 -translate-y-1/2 z-10 bg-white rounded-full" />
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-zinc-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Code2 className="w-4 h-4 text-[#881B23]" />
                <span className="text-sm font-semibold text-zinc-900">
                  n8n Workflow JSON (WhatsApp Business → Google Sheets)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyJson}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 border border-zinc-200 rounded-lg hover:bg-zinc-50 cursor-pointer whitespace-nowrap"
                >
                  {copiedJson ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Salin JSON
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadJson}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#881B23] rounded-lg hover:bg-[#6F151C] cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Unduh .json
                </button>
              </div>
            </div>
            <pre className="p-5 bg-zinc-950 text-zinc-100 font-mono text-xs overflow-x-auto max-h-[420px]">
              {workflowJsonString}
            </pre>
          </div>
        </div>
      )}

      {showWalkInModal && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/40 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Tambah Antrian Walk-in"
        >
          <div className="bg-white border border-zinc-200 rounded-lg w-full max-w-md">
            <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
              <h3 className="text-base font-semibold text-zinc-900">
                Terbitkan Antrian Walk-in
              </h3>
              <button
                type="button"
                onClick={() => setShowWalkInModal(false)}
                className="p-1 text-zinc-400 hover:text-zinc-800 cursor-pointer"
                aria-label="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleWalkInSubmit} className="p-5 space-y-4 text-sm">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Nama Pasien *
                </label>
                <input
                  required
                  type="text"
                  value={walkInForm.patientName}
                  onChange={(e) =>
                    setWalkInForm({ ...walkInForm, patientName: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Nomor WhatsApp
                </label>
                <input
                  type="text"
                  value={walkInForm.whatsapp}
                  onChange={(e) =>
                    setWalkInForm({ ...walkInForm, whatsapp: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm font-mono border border-zinc-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Lokasi Praktek
                </label>
                <select
                  value={walkInForm.servicePrefix}
                  onChange={(e) =>
                    setWalkInForm({
                      ...walkInForm,
                      servicePrefix: e.target.value as 'A' | 'B',
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-white"
                >
                  <option value="A">Loket A — Praktek Lampulo (Pagi)</option>
                  <option value="B">
                    Loket B — Apotek Ratu Farma Peunayong (Sore)
                  </option>
                </select>
              </div>
              <div className="pt-3 border-t border-zinc-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowWalkInModal(false)}
                  className="px-4 py-2 text-xs font-medium text-zinc-600 border border-zinc-200 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-[#881B23] rounded-lg hover:bg-[#6F151C] cursor-pointer"
                >
                  Simpan ke Google Sheets
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
