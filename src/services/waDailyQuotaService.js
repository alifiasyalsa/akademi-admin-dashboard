/**
 * Kuota pengiriman WA harian per akun login.
 * Sumber data: activity_logs (action reminder.sent) milik user yang sedang login.
 * Batas peringatan: 22 target unik / hari (timezone Asia/Jakarta).
 */
import { SUPABASE_URL, supabaseAuth, supabaseHeaders } from "./supabaseAuth.js";

const TABLE_URL = `${SUPABASE_URL}/rest/v1/activity_logs`;

/** Batas target unik per hari sebelum warning. */
export const DAILY_WA_TARGET_LIMIT = 22;

/**
 * Awal hari ini di zona waktu Asia/Jakarta (ISO dengan offset +07:00).
 */
export function getJakartaDayStartIso(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type) => parts.find((p) => p.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}T00:00:00+07:00`;
}

export function emptyWaDailyQuota() {
  return {
    sendCount: 0,
    targetCount: 0,
    limit: DAILY_WA_TARGET_LIMIT,
    remaining: DAILY_WA_TARGET_LIMIT,
    atLimit: false,
    dayStartIso: getJakartaDayStartIso(),
  };
}

export const waDailyQuotaService = {
  /**
   * Hitung kiriman WA hari ini untuk akun yang login.
   * - sendCount: total kali tombol WA diklik/dicatat
   * - targetCount: jumlah member unik yang dihubungi
   */
  async fetchTodayQuota() {
    const user = supabaseAuth.getUser();
    if (!user?.id || !SUPABASE_URL) return emptyWaDailyQuota();

    const dayStartIso = getJakartaDayStartIso();
    const url = new URL(TABLE_URL);
    url.searchParams.set("select", "member_id,created_at");
    url.searchParams.set("action", "eq.reminder.sent");
    url.searchParams.set("user_id", `eq.${user.id}`);
    url.searchParams.set("created_at", `gte.${dayStartIso}`);
    url.searchParams.set("order", "created_at.asc");
    url.searchParams.set("limit", "2000");

    const res = await fetch(url.toString(), { method: "GET", headers: supabaseHeaders() });
    if (!res.ok) {
      throw new Error(`Gagal memuat kuota WA harian (HTTP ${res.status})`);
    }

    const rows = await res.json();
    const list = Array.isArray(rows) ? rows : [];
    const targets = new Set();
    for (const row of list) {
      const memberId = String(row?.member_id || "").trim();
      if (memberId) targets.add(memberId);
    }

    const sendCount = list.length;
    const targetCount = targets.size;
    const remaining = Math.max(0, DAILY_WA_TARGET_LIMIT - targetCount);

    return {
      sendCount,
      targetCount,
      limit: DAILY_WA_TARGET_LIMIT,
      remaining,
      atLimit: targetCount >= DAILY_WA_TARGET_LIMIT,
      dayStartIso,
    };
  },
};
