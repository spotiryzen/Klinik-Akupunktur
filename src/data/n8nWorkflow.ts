export const N8N_WORKFLOW_BLUEPRINT = {
  name: 'dr. Putri Ade Meuratana Sp.Ak - Antrian WA langsung ke Google Sheets',
  nodes: [
    {
      id: 'node-wa-trigger',
      name: 'WhatsApp Business Cloud Trigger',
      type: 'n8n-nodes-base.whatsAppTrigger',
      typeVersion: 1,
      position: [180, 260],
      parameters: {
        updates: ['messages'],
      },
    },
    {
      id: 'node-read-sheet',
      name: 'Google Sheets - Hitung Antrian Hari Ini',
      type: 'n8n-nodes-base.googleSheets',
      typeVersion: 4.5,
      position: [430, 260],
      parameters: {
        operation: 'read',
        documentId: '={{ $env.GOOGLE_SPREADSHEET_ID }}',
        sheetName: 'Antrian',
      },
    },
    {
      id: 'node-generate-code',
      name: 'Code - Buat Nomor A-00X / B-00X',
      type: 'n8n-nodes-base.code',
      typeVersion: 2,
      position: [690, 260],
      parameters: {
        jsCode:
          'const msg = ($input.first().json.messages?.[0]?.text?.body || "").toUpperCase();\nconst prefix = msg.includes("PEUNAYONG") ? "B" : "A";\nconst count = $input.all().filter(i => i.json.Prefix === prefix).length + 1;\nreturn [{ json: { id: "q-" + Date.now(), No_Antrian: `${prefix}-${String(count).padStart(3, "0")}`, Prefix: prefix, Lokasi_Praktek: prefix === "B" ? "Peunayong" : "Lampulo", Status: "Menunggu" } }];',
      },
    },
    {
      id: 'node-append-sheet',
      name: 'Google Sheets - Append Tab Antrian',
      type: 'n8n-nodes-base.googleSheets',
      typeVersion: 4.5,
      position: [950, 180],
      parameters: {
        operation: 'append',
        documentId: '={{ $env.GOOGLE_SPREADSHEET_ID }}',
        sheetName: 'Antrian',
      },
    },
    {
      id: 'node-wa-reply',
      name: 'WhatsApp Kirim Nomor Antrian',
      type: 'n8n-nodes-base.whatsApp',
      typeVersion: 1,
      position: [1210, 180],
      parameters: {
        operation: 'send',
        recipientPhoneNumber: '={{ $json.WhatsApp }}',
        textBody:
          'Assalamualaikum {{ $json.Nama_Pasien }}, nomor antrian Anda di Praktek dr. Putri Ade Meuratana, Sp.Ak ({{ $json.Lokasi_Praktek }}) adalah *{{ $json.No_Antrian }}*.',
      },
    },
  ],
  connections: {
    'WhatsApp Business Cloud Trigger': {
      main: [[{ node: 'Google Sheets - Hitung Antrian Hari Ini', type: 'main', index: 0 }]],
    },
    'Google Sheets - Hitung Antrian Hari Ini': {
      main: [[{ node: 'Code - Buat Nomor A-00X / B-00X', type: 'main', index: 0 }]],
    },
    'Code - Buat Nomor A-00X / B-00X': {
      main: [[{ node: 'Google Sheets - Append Tab Antrian', type: 'main', index: 0 }]],
    },
    'Google Sheets - Append Tab Antrian': {
      main: [[{ node: 'WhatsApp Kirim Nomor Antrian', type: 'main', index: 0 }]],
    },
  },
};
