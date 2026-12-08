/**
 * Service Pencatatan & Tracking Pengingat Santri (Supabase Realtime Database)
 * QuranBest Akademi Admin Dashboard
 *
 * Mengelola status siklus pengingat untuk:
 * 1. Presensi (Kehadiran pekan berjalan)
 * 2. Infaq Komitmen (Tunggakan komitmen pekanan)
 * 3. Registrasi (Santri wait belum memilih kelas)
 */

import { SUPABASE_URL, SUPABASE_KEY, supabaseHeaders as getHeaders } from "./supabaseAuth.js";
import { activityLogService } from "./activityLogService.js";

/**
 * Format selisih waktu ke teks relatif yang mudah dibaca
 */
export function formatRelativeDays(dateString) {
  if (!dateString) return "";
  const diffMs = Date.now() - new Date(dateString).getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffHours / 24);

  if (diffHours < 1) return "Baru saja";
  if (diffHours < 24) return "Hari ini";
  if (diffDays === 1) return "1 hr lalu";
  return `${diffDays} hr lalu`;
}

/**
 * Buat kunci unik pelacakan per santri, domain, dan konteks
 * Contoh: 'registrasi:14947:batch_38' atau 'infaq:14947:batch_38'
 */
export function makeTrackingKey(domain, memberId, contextId = "") {
  const cleanContext = contextId ? `:${contextId}` : "";
  return `${domain}:${String(memberId ?? "").trim()}${cleanContext}`;
}

/** Ambil baris log paling “baru” bila ada duplikat tracking_key. */
function isFresherReminderLog(candidate, current) {
  const candidateCount = Number(candidate?.reminder_count) || 0;
  const currentCount = Number(current?.reminder_count) || 0;
  if (candidateCount !== currentCount) return candidateCount > currentCount;
  const candidateAt = new Date(candidate?.last_reminded_at || 0).getTime();
  const currentAt = new Date(current?.last_reminded_at || 0).getTime();
  return candidateAt >= currentAt;
}

export const reminderTrackingService = {
  /**
   * Ambil 1 log pengingat by tracking_key (count paling tinggi bila duplikat).
   * @returns {Promise<Object|null>}
   */
  async fetchByTrackingKey(trackingKey) {
    if (!trackingKey || !SUPABASE_URL || !SUPABASE_KEY) return null;
    try {
      const url = new URL(`${SUPABASE_URL}/rest/v1/reminder_logs`);
      url.searchParams.set("select", "*");
      url.searchParams.set("tracking_key", `eq.${trackingKey}`);
      url.searchParams.set("order", "reminder_count.desc,last_reminded_at.desc");
      url.searchParams.set("limit", "1");

      const res = await fetch(url.toString(), { method: "GET", headers: getHeaders() });
      if (!res.ok) return null;
      const data = await res.json();
      return Array.isArray(data) && data[0] ? data[0] : null;
    } catch (err) {
      console.error("[reminderTracking] Gagal fetch by tracking_key:", err);
      return null;
    }
  },

  /**
   * Mengambil seluruh log pengingat pada batch tertentu
   * @param {number|string} batchId
   * @param {string} [domain] - Opsional: 'presensi' | 'infaq' | 'registrasi'
   * @returns {Promise<Map<string, Object>>} Map indeks dengan key tracking_key
   */
  async fetchBatchReminders(batchId, domain = null) {
    if (!SUPABASE_URL || !SUPABASE_KEY) {
      console.warn("[reminderTracking] Supabase credentials belum dikonfigurasi.");
      return new Map();
    }

    try {
      const url = new URL(`${SUPABASE_URL}/rest/v1/reminder_logs`);
      url.searchParams.set("select", "*");
      if (batchId) {
        url.searchParams.set("batch_id", `eq.${batchId}`);
      }
      if (domain) {
        url.searchParams.set("domain", `eq.${domain}`);
      }

      const res = await fetch(url.toString(), {
        method: "GET",
        headers: getHeaders(),
      });

      if (!res.ok) {
        console.error("[reminderTracking] Gagal mengambil log pengingat:", res.statusText);
        return new Map();
      }

      const data = await res.json();
      const map = new Map();
      if (Array.isArray(data)) {
        for (const item of data) {
          if (!item.tracking_key) continue;
          const prev = map.get(item.tracking_key);
          // Jika ada baris duplikat (belum unique), ambil yang count/terbaru paling tinggi
          if (!prev || isFresherReminderLog(item, prev)) {
            map.set(item.tracking_key, item);
          }
        }
      }
      return map;
    } catch (err) {
      console.error("[reminderTracking] Error koneksi Supabase:", err);
      return new Map();
    }
  },

  /**
   * Mencatat / memperbarui histori pengiriman pengingat santri.
   * Count selalu dihitung ulang dari DB (bukan mengandalkan currentCount di UI)
   * supaya tidak macet di 1x saat kirim ulang.
   */
  async recordReminder({
    domain,
    memberId,
    contextId = "",
    memberName = "",
    memberPhone = "",
    batchId = null,
    classId = null,
    notes = "",
    currentCount = 0,
  }) {
    if (!SUPABASE_URL || !SUPABASE_KEY) {
      console.warn("[reminderTracking] Supabase belum aktif.");
      return null;
    }

    const cleanMemberId = String(memberId ?? "").trim();
    if (!cleanMemberId) {
      console.error("[reminderTracking] memberId kosong, reminder tidak dicatat.");
      return null;
    }

    const trackingKey = makeTrackingKey(domain, cleanMemberId, contextId);
    const nowIso = new Date().toISOString();

    try {
      // Sumber kebenaran count = DB, fallback ke currentCount UI bila fetch gagal
      const existing = await this.fetchByTrackingKey(trackingKey);
      const dbCount = Number(existing?.reminder_count) || 0;
      const uiCount = Number(currentCount) || 0;
      const newCount = Math.max(dbCount, uiCount) + 1;

      const payload = {
        tracking_key: trackingKey,
        member_id: Number(cleanMemberId) || null,
        member_name: memberName || null,
        member_phone: memberPhone || null,
        domain: domain,
        batch_id: batchId ? Number(batchId) : null,
        class_id: classId ? Number(classId) : null,
        status: "reminded",
        reminder_count: newCount,
        last_reminded_at: nowIso,
        notes: notes || null,
        updated_at: nowIso,
      };

      let result = null;

      if (existing?.tracking_key) {
        // Update baris yang sudah ada (hindari duplikat + pastikan count naik)
        const patchUrl = new URL(`${SUPABASE_URL}/rest/v1/reminder_logs`);
        patchUrl.searchParams.set("tracking_key", `eq.${trackingKey}`);
        const res = await fetch(patchUrl.toString(), {
          method: "PATCH",
          headers: getHeaders("return=representation"),
          body: JSON.stringify({
            member_name: payload.member_name,
            member_phone: payload.member_phone,
            batch_id: payload.batch_id,
            class_id: payload.class_id,
            status: payload.status,
            reminder_count: payload.reminder_count,
            last_reminded_at: payload.last_reminded_at,
            notes: payload.notes,
            updated_at: payload.updated_at,
          }),
        });
        if (!res.ok) {
          const errorText = await res.text();
          console.error("[reminderTracking] Gagal update log reminder:", errorText);
          return null;
        }
        const patched = await res.json();
        result = Array.isArray(patched) ? patched[0] : patched;
      } else {
        const res = await fetch(`${SUPABASE_URL}/rest/v1/reminder_logs`, {
          method: "POST",
          headers: getHeaders("resolution=merge-duplicates,return=representation"),
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const errorText = await res.text();
          console.error("[reminderTracking] Gagal menyimpan log reminder:", errorText);
          return null;
        }
        const created = await res.json();
        result = Array.isArray(created) ? created[0] : created;
      }

      await activityLogService.log({
        action: "reminder.sent",
        entityType: "reminder_logs",
        entityId: trackingKey,
        memberId: cleanMemberId,
        memberName,
        batchId,
        classId,
        details: { domain, context: contextId || null, reminder_count: newCount, template: notes || null },
      });
      return result;
    } catch (err) {
      console.error("[reminderTracking] Error saat upsert reminder:", err);
      return null;
    }
  },

  /**
   * Menghitung status siklus pengingat secara dinamis
   * @param {Object} params
   * @param {boolean} params.isResolved - Apakah kondisi santri sudah tuntas di CMS
   * @param {Object|null} params.logRecord - Record dari Supabase jika pernah diingatkan
   * @returns {{
   *   status: 'resolved' | 'unreminded' | 'reminded' | 'followup_needed',
   *   label: string,
   *   relativeTime: string,
   *   count: number,
   *   isStagnant: boolean,
   *   badgeColor: string
   * }}
   */
  computeReminderState({ isResolved, logRecord }) {
    // 1. Jika kondisi di CMS sudah tuntas (sudah hadir, infaq lunas, atau sudah pilih kelas)
    if (isResolved) {
      return {
        status: "resolved",
        label: "Tuntas",
        relativeTime: "",
        count: logRecord?.reminder_count || 0,
        isStagnant: false,
        badgeColor: "bg-emerald-50 text-emerald-700 border-emerald-200",
      };
    }

    // 2. Jika belum pernah ada log pengingat
    if (!logRecord || !logRecord.last_reminded_at) {
      return {
        status: "unreminded",
        label: "Belum Diingatkan",
        relativeTime: "",
        count: 0,
        isStagnant: false,
        badgeColor: "bg-slate-100 text-slate-700 border-slate-200",
      };
    }

    // 3. Jika sudah pernah diingatkan: hitung apakah sudah > 3 hari (72 jam)
    const lastDate = new Date(logRecord.last_reminded_at);
    const diffMs = Date.now() - lastDate.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);
    const relativeTime = formatRelativeDays(logRecord.last_reminded_at);
    const count = logRecord.reminder_count || 1;

    // Ambang batas stagnan: 72 jam (3 hari)
    if (diffHours >= 72) {
      return {
        status: "followup_needed",
        label: `Follow-up Mendesak (>3 hr)`,
        relativeTime,
        count,
        isStagnant: true,
        badgeColor: "bg-amber-50 text-amber-800 border-amber-300",
      };
    }

    return {
      status: "reminded",
      label: `Diingatkan (${relativeTime})`,
      relativeTime,
      count,
      isStagnant: false,
      badgeColor: "bg-brand-50 text-brand-800 border-brand-200",
    };
  },
};
