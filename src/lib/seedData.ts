import { KbArticle, Ticket } from "@/types/care";

export const INTENT_OPTIONS = [
  "Pelacakan Pengiriman",
  "Klaim Garansi",
  "Bantuan Teknis",
  "Komplain & Refund",
  "Informasi Produk",
] as const;

export const SEED_KB: KbArticle[] = [
  {
    id: "kb1",
    title: "Cara Melacak Status Pengiriman Pesanan",
    category: "Pelacakan Pengiriman",
    keywords: "resi, kirim, pengiriman, lacak, paket, status, pesanan",
    answer:
      "Masukkan nomor pesanan (contoh: #MG-8821) di portal Lacak Pesanan PT Magnum Sentosa. Pengiriman reguler Jabodetabek 1–2 hari kerja dan luar kota 2–4 hari kerja.",
  },
  {
    id: "kb2",
    title: "Syarat & Prosedur Klaim Garansi Resmi 2 Tahun",
    category: "Klaim Garansi",
    keywords: "garansi, klaim, service, servis, tukar, kartu garansi",
    answer:
      "Seluruh produk elektronik PT Magnum Sentosa dilindungi Garansi Resmi 2 Tahun. Siapkan foto invoice & nomor seri (S/N) di belakang unit untuk layanan penjemputan gratis.",
  },
  {
    id: "kb3",
    title: "Panduan Reset Smart AC Magnum (Kode Error E4)",
    category: "Bantuan Teknis",
    keywords: "ac, error, e4, reset, dingin, remote, teknis, panduan",
    answer:
      "Kode error E4 menandakan sensor suhu indoor perlu kalibrasi ulang. Cabut listrik 3 menit, bersihkan filter udara, sambungkan kembali, lalu tekan ECO + MODE selama 5 detik.",
  },
  {
    id: "kb4",
    title: "Jam Operasional Service Center & Cabang Resmi",
    category: "Informasi Produk",
    keywords: "jam, buka, alamat, cabang, lokasi, showroom",
    answer:
      "MagnumAI Care aktif 24/7. Service Center & Showroom PT Magnum Sentosa (Jakarta, Bandung, Surabaya, Medan) buka Senin–Sabtu pukul 08.30–17.30 WIB.",
  },
];

export const SEED_TICKETS: Ticket[] = [
  {
    id: "t1",
    ticketCode: "TKT-2041",
    customerName: "Andi Wijaya",
    channel: "WhatsApp",
    subject:
      "Pesanan Smart TV #MG-8790 datang layar retak, minta penggantian cepat!",
    intent: "Komplain & Refund",
    sentiment: "Negatif",
    priority: "Tinggi",
    status: "Eskalasi",
    handler: "Antrean Agen Prioritas",
    reply:
      "Dieskalasi otomatis oleh AI (Sentimen Negatif + Klaim Kerusakan).",
    createdAt: "2026-12-02T08:15:00Z",
  },
  {
    id: "t2",
    ticketCode: "TKT-2040",
    customerName: "Siti Rahmawati",
    channel: "Web Chat",
    subject: "Cara reset kode error E4 di Smart AC Magnum tipe Pro",
    intent: "Bantuan Teknis",
    sentiment: "Netral",
    priority: "Rendah",
    status: "Selesai AI",
    handler: "MagnumAI Bot",
    reply: "Dijawab otomatis dari KB: Panduan Reset Smart AC (Confidence 94%).",
    createdAt: "2026-12-02T07:50:00Z",
  },
  {
    id: "t3",
    ticketCode: "TKT-2039",
    customerName: "Darmawan Putra",
    channel: "Web Chat",
    subject: "Cek status pengiriman paket Air Purifier #MG-8812",
    intent: "Pelacakan Pengiriman",
    sentiment: "Positif",
    priority: "Rendah",
    status: "Selesai AI",
    handler: "MagnumAI Bot",
    reply:
      "Dijawab otomatis dari KB: Cara Melacak Pengiriman (Confidence 96%).",
    createdAt: "2026-12-02T07:12:00Z",
  },
  {
    id: "t4",
    ticketCode: "TKT-2038",
    customerName: "Melisa Kusuma",
    channel: "Email",
    subject: "Pengajuan klaim garansi mesin kopi Magnum seri M2",
    intent: "Klaim Garansi",
    sentiment: "Netral",
    priority: "Sedang",
    status: "Diproses",
    handler: "CS Agent - Dimas",
    reply: "Menunggu foto nomor seri (S/N) dan invoice pembelian.",
    createdAt: "2026-12-01T16:40:00Z",
  },
  {
    id: "t5",
    ticketCode: "TKT-2037",
    customerName: "Hendra Gunawan",
    channel: "WhatsApp",
    subject: "Terima kasih, servis cepat dan produk berfungsi normal lagi",
    intent: "Klaim Garansi",
    sentiment: "Positif",
    priority: "Rendah",
    status: "Selesai Agen",
    handler: "CS Agent - Rina",
    reply: "Tiket ditutup dengan rating kepuasan 5/5.",
    createdAt: "2026-12-01T14:20:00Z",
  },
];

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "Mei",
    "Jun",
    "Jul",
    "Agu",
    "Sep",
    "Okt",
    "Nov",
    "Des",
  ];
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())} ${months[d.getMonth()]} ${d.getFullYear()}, ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function downloadCSV(
  filename: string,
  headers: string[],
  rows: (string | number)[][]
) {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const csv = [
    headers.map(esc).join(","),
    ...rows.map((r) => r.map(esc).join(",")),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function analyzeCustomerMessage(text: string, kbList: KbArticle[]) {
  const low = text.toLowerCase();
  const negWords = [
    "marah",
    "kecewa",
    "rusak",
    "penyok",
    "refund",
    "pecah",
    "komplain",
    "parah",
    "telat",
    "uang kembali",
  ];
  const posWords = ["terima kasih", "makasih", "bagus", "puas", "cepat"];

  const isNeg = negWords.some((w) => low.includes(w));
  const isPos = posWords.some((w) => low.includes(w));
  const sentiment: "Positif" | "Netral" | "Negatif" = isNeg
    ? "Negatif"
    : isPos
    ? "Positif"
    : "Netral";

  let bestKb: KbArticle | null = null;
  let bestScore = 0;
  for (const article of kbList) {
    const hits = article.keywords
      .split(",")
      .map((k) => k.trim().toLowerCase())
      .filter((k) => k && low.includes(k)).length;
    if (hits > bestScore) {
      bestScore = hits;
      bestKb = article;
    }
  }

  const confidence = isNeg
    ? 64
    : bestKb
    ? Math.min(98, 78 + bestScore * 8)
    : 52;
  const intent = isNeg
    ? "Komplain & Refund"
    : bestKb
    ? bestKb.category
    : "Informasi Produk";
  const shouldEscalate = isNeg || confidence < 75;

  return { sentiment, intent, bestKb, confidence, shouldEscalate };
}
