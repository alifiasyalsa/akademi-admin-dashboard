import { formatWaPhone } from "./formatters.js";

/**
 * Service Template Pesan WhatsApp Resmi Akademi QuranBest
 */

/**
 * Label batch bersih untuk isi pesan, karena template menulis "Batch {batch}" sendiri.
 * Contoh: "Batch 16 (Aktif)" -> "16", "Telkom MDI #7" -> "Telkom MDI #7".
 */
export function cleanBatchLabel(batchName, fallback = "16") {
  return (
    String(batchName || "")
      .replace(/^Batch\s*/i, "")
      .replace(/\s*\(.*\)$/, "")
      .trim() || fallback
  );
}

export function buildWaMessage({ waType, student, batchName, regUrl }) {
  const cleanBatch = cleanBatchLabel(batchName);

  const greeting = student?.name ? `Assalamualaikum Kak ${student.name} 📖✨` : "Assalamualaikum Kak 📖✨";
  const targetRegUrl = regUrl || "https://qbest.id/Pilih-Kelas";

  const regLevelLabel =
    student?.level && student.level !== "-" ? student.level : "Belum ditentukan";

  // Template 1a: Pengingat Pembayaran (status pending)
  if (waType === "registrasi_pending" || (waType === "registrasi" && student?.regStatus === "pending")) {
    return `${greeting}

Mimin izin menginfokan bahwa pendaftaran Akademi QuranBest Batch ${cleanBatch} masih menunggu penyelesaian pembayaran yaa 😊
Level kelas Sahabat: *${regLevelLabel}*
Yuk segera selesaikan pembayarannya agar kuota kursi belajar Sahabat aman dan tidak terisi oleh pendaftar lain ✨

Klik di sini untuk info tagihan & cara pembayaran 👇
👉 ${regUrl || "https://qbest.id/Pembayaran"}

> Kalau ada kendala transfer/pembayaran, hubungi Admin Nasrul 🤝
> 👉 wa.me/628976408712`;
  }

  // Template 1b: Konfirmasi Kelanjutan Pendaftaran (status not confirm)
  if (waType === "registrasi_not_confirm" || (waType === "registrasi" && (student?.regStatus === "not confirm" || student?.regStatus === "not_confirm"))) {
    return `${greeting}

Mimin izin konfirmasi terkait pendaftaran Akademi QuranBest Batch ${cleanBatch} 🤲
Level kelas Sahabat: *${regLevelLabel}*
Masa konfirmasi pemilihan kelas Sahabat tercatat telah melewati batas waktu. Apakah Sahabat masih berminat melanjutkan belajar di batch ini?

Mohon konfirmasinya yaa agar kursi belajar Sahabat dapat kami bantu amankan sebelum dialihkan ke pendaftar lain 😊✨

> Konfirmasi kelanjutan bisa langsung balas pesan ini atau hubungi Admin Nasrul 🤝
> 👉 wa.me/628976408712`;
  }

  // Template 1c: Ingatkan Pilih Kelas Promoted / Registrasi (status wait / default)
  if (waType === "kelas" || waType === "registrasi") {
    const levelLabel =
      student?.level && student.level !== "-" ? student.level : "Belum ditentukan";
    const kelasLabel =
      student?.kelas && student.kelas !== "none" ? student.kelas : "Belum ditentukan";
    return `${greeting}

Batch ${cleanBatch} sudah mau dimulai nih 🤲
Semoga Sahabat dimudahkan istiqamah belajar Qur’an 🌱

Mimin izin ingatkan untuk segera memilih kelas lanjutan di batch ini yaa 😊
Level kelas Sahabat: *${levelLabel}*
Rekomendasi kelas Sahabat: *${kelasLabel}*
Yuk pilih kelas dan tentukan jadwal yang paling cocok sebelum kuota kelas penuh! ✨

Klik di sini untuk pilih kelas 👇
👉 ${targetRegUrl}

> Kalau ada kendala, bisa hubungi Admin Nasrul 🤝
> 👉 wa.me/628976408712`;
  }

  // Template 2: Pengingat Kehadiran / Presensi Pekan Aktif
  if (waType === "presensi") {
    const levelLabel =
      student?.classLevel && student.classLevel !== "Tanpa Level"
        ? student.classLevel
        : "Belum ditentukan";
    return `${greeting}

Semoga Sahabat selalu dalam lindungan Allah Ta'ala 🌱

Mimin izin konfirmasi kehadiran di kelas Akademi QuranBest Batch ${cleanBatch} (Level *${levelLabel}*). Mimin perhatikan Kak ${student?.name || "Sahabat"} belum sempat hadir di sesi pertemuan pekan ini 🤲

Apakah ada kendala yang dihadapi? Jika membutuhkan rekaman materi atau ingin konsultasi jadwal, silakan kabari Mimin yaa 😊

> Konfirmasi kendala atau izin bisa hubungi Admin Nasrul 🤝
> 👉 wa.me/628976408712`;
  }

  // Template 3: Infaq Komitmen (Default & Follow-Up)
  const levelLabel =
    student?.classLevel && student.classLevel !== "Tanpa Level"
      ? student.classLevel
      : "Belum ditentukan";
  return `${greeting}

Batch ${cleanBatch} sudah mulai berjalan nih 🤲
Level kelas Sahabat: *${levelLabel}*
Semoga Sahabat dimudahkan istiqamah belajar Qur’an 🌱

Mimin izin ingatkan untuk infaq komitmen batch ini yaa 😊
Infaqnya bersifat pekanan, namun boleh juga dibayarkan sekaligus di awal atau di akhir (jangan lupa masukan kode unik bagi yang memilih pembayaran transfer manual)✨

Klik di sini 👇
👉 https://qbest.id/AmanahInfaqTahsin

> Kalau ada kendala, bisa hubungi Admin Nasrul 🤝
> 👉 wa.me/628976408712`;
}

/**
 * Membuat tautan kirim WhatsApp lengkap dengan query text yang di-encode.
 * Sengaja tidak memakai wa.me: redirect wa.me → api.whatsapp.com meng-encode ulang teks
 * dan merusak emoji 4-byte (📖 🤲 😊 👉) menjadi "�" di WhatsApp Web/Desktop.
 */
export function buildWaUrl({ phone, message }) {
  const cleanPhone = formatWaPhone(phone);
  if (!cleanPhone) return "";
  const params = new URLSearchParams({ phone: cleanPhone, text: message.normalize("NFC") });
  return `https://api.whatsapp.com/send?${params.toString().replace(/\+/g, "%20")}`;
}

/**
 * Membuka WhatsApp langsung ke wa.me di jendela/tab baru
 */
export function openWhatsAppDirectly({ phone, message }) {
  const url = buildWaUrl({ phone, message });
  if (!url) return false;
  window.open(url, "_blank", "noopener,noreferrer");
  return true;
}
