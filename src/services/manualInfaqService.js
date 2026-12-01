/**
 * Service Transaksi Infaq Manual (Supabase Backend)
 * QuranBest Akademi Admin Dashboard
 *
 * Tabel: manual_infaq_transactions (lihat supabase/manual_infaq_transactions.sql)
 * Kolom: id, member_id, member_name, batch_id, class_id, amount, transaction_date, notes,
 *        proof_path, proof_url, created_by, created_by_id, created_at
 * Storage bucket: manual-infaq-proofs
 */
import { SUPABASE_URL, SUPABASE_KEY, supabaseAuth, supabaseHeaders as getHeaders } from "./supabaseAuth.js";
import { activityLogService } from "./activityLogService.js";

const TABLE_URL = `${SUPABASE_URL}/rest/v1/manual_infaq_transactions`;
const PROOF_BUCKET = "manual-infaq-proofs";
const MAX_PROOF_BYTES = 5 * 1024 * 1024;
const ALLOWED_PROOF_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

function authHeaders(contentType) {
  const session = supabaseAuth.getSession();
  const headers = {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${session?.access_token || SUPABASE_KEY}`,
  };
  if (contentType) headers["Content-Type"] = contentType;
  return headers;
}

function extensionForMime(mime, fileName = "") {
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  if (mime === "image/gif") return "gif";
  if (mime === "image/jpeg") return "jpg";
  const fromName = String(fileName).split(".").pop()?.toLowerCase();
  if (fromName && ["jpg", "jpeg", "png", "webp", "gif"].includes(fromName)) {
    return fromName === "jpeg" ? "jpg" : fromName;
  }
  return "jpg";
}

export function getManualInfaqProofUrl(pathOrUrl) {
  if (!pathOrUrl) return "";
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${SUPABASE_URL}/storage/v1/object/public/${PROOF_BUCKET}/${String(pathOrUrl).replace(/^\/+/, "")}`;
}

export const manualInfaqService = {
  /**
   * Seluruh transaksi manual pada satu batch, terbaru di atas.
   * @returns {Promise<Array<Object>>}
   */
  async fetchByBatch(batchId) {
    const url = new URL(TABLE_URL);
    url.searchParams.set("select", "*");
    url.searchParams.set("batch_id", `eq.${batchId}`);
    url.searchParams.set("order", "transaction_date.desc,created_at.desc");

    const res = await fetch(url.toString(), { method: "GET", headers: getHeaders() });
    if (!res.ok) {
      throw new Error(`Gagal mengambil infaq manual (HTTP ${res.status})`);
    }
    const rows = await res.json();
    return Array.isArray(rows) ? rows : [];
  },

  /**
   * Riwayat transaksi manual (lintas santri). Filter opsional per batch.
   * @param {{ batchIds?: Array<string|number>, limit?: number }} [opts]
   * @returns {Promise<Array<Object>>}
   */
  async fetchRecent({ batchIds = [], limit = 500 } = {}) {
    const url = new URL(TABLE_URL);
    url.searchParams.set("select", "*");
    url.searchParams.set("order", "transaction_date.desc,created_at.desc");
    url.searchParams.set("limit", String(Math.max(1, Math.min(Number(limit) || 500, 1000))));

    const ids = (batchIds || []).map((id) => Number(id)).filter((n) => Number.isFinite(n));
    if (ids.length === 1) {
      url.searchParams.set("batch_id", `eq.${ids[0]}`);
    } else if (ids.length > 1) {
      url.searchParams.set("batch_id", `in.(${ids.join(",")})`);
    }

    const res = await fetch(url.toString(), { method: "GET", headers: getHeaders() });
    if (!res.ok) {
      throw new Error(`Gagal mengambil riwayat infaq manual (HTTP ${res.status})`);
    }
    const rows = await res.json();
    return Array.isArray(rows) ? rows : [];
  },

  /**
   * Upload foto bukti ke Storage. Opsional.
   * @returns {Promise<{ path: string, url: string }|null>}
   */
  async uploadProof(file, { memberId, batchId } = {}) {
    if (!file) return null;

    const mime = String(file.type || "").toLowerCase();
    if (!ALLOWED_PROOF_TYPES.has(mime)) {
      throw new Error("Format bukti harus JPG, PNG, WEBP, atau GIF.");
    }
    if (Number(file.size) > MAX_PROOF_BYTES) {
      throw new Error("Ukuran foto bukti maksimal 5 MB.");
    }

    const ext = extensionForMime(mime, file.name);
    const safeMember = String(memberId || "unknown").replace(/[^\w-]/g, "");
    const safeBatch = String(batchId || "unknown").replace(/[^\w-]/g, "");
    const path = `${safeBatch}/${safeMember}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const res = await fetch(`${SUPABASE_URL}/storage/v1/object/${PROOF_BUCKET}/${path}`, {
      method: "POST",
      headers: {
        ...authHeaders(mime),
        "x-upsert": "false",
      },
      body: file,
    });
    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`Gagal mengunggah foto bukti (HTTP ${res.status}): ${errorText}`);
    }

    return { path, url: getManualInfaqProofUrl(path) };
  },

  async deleteProof(path) {
    if (!path) return false;
    const res = await fetch(`${SUPABASE_URL}/storage/v1/object/${PROOF_BUCKET}`, {
      method: "DELETE",
      headers: authHeaders("application/json"),
      body: JSON.stringify([String(path).replace(/^\/+/, "")]),
    });
    return res.ok;
  },

  async create({ memberId, memberName, batchId, classId, amount, transactionDate, notes, proofFile }) {
    const user = supabaseAuth.getUser();
    let proof = null;
    if (proofFile) {
      proof = await this.uploadProof(proofFile, { memberId, batchId });
    }

    const payload = {
      member_id: Number(memberId),
      member_name: memberName || null,
      batch_id: Number(batchId),
      class_id: classId ? Number(classId) : null,
      amount: Number(amount),
      transaction_date: transactionDate,
      notes: notes || null,
      proof_path: proof?.path || null,
      proof_url: proof?.url || null,
      created_by: user?.email || null,
      created_by_id: user?.id || null,
    };

    const res = await fetch(TABLE_URL, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      // Rollback file jika insert gagal (mis. kolom proof belum dijalankan di SQL)
      if (proof?.path) {
        await this.deleteProof(proof.path).catch(() => {});
      }
      const errorText = await res.text();
      throw new Error(`Gagal menyimpan infaq manual (HTTP ${res.status}): ${errorText}`);
    }
    const created = await res.json();
    const row = Array.isArray(created) ? created[0] : created;
    activityLogService.log({
      action: "manual_infaq.create",
      entityType: "manual_infaq_transactions",
      entityId: row?.id,
      memberId,
      memberName,
      batchId,
      classId,
      details: {
        amount: payload.amount,
        transaction_date: transactionDate,
        notes: payload.notes,
        has_proof: Boolean(proof?.path),
      },
    });
    return row;
  },

  /**
   * Edit transaksi manual + opsional reupload / hapus bukti TF.
   * @param {Object} entry - baris lama
   * @param {{ amount: number, transactionDate: string, notes?: string, proofFile?: File|null, removeProof?: boolean }} patch
   */
  async update(entry, { amount, transactionDate, notes, proofFile, removeProof = false } = {}) {
    if (!entry?.id) throw new Error("ID transaksi tidak valid.");
    const nextAmount = Number(amount);
    if (!(nextAmount > 0)) throw new Error("Nominal harus lebih dari 0.");
    if (!transactionDate) throw new Error("Tanggal transaksi wajib diisi.");

    const oldPath = entry.proof_path || null;
    let proof = null;
    if (proofFile) {
      proof = await this.uploadProof(proofFile, {
        memberId: entry.member_id,
        batchId: entry.batch_id,
      });
    }

    const payload = {
      amount: nextAmount,
      transaction_date: transactionDate,
      notes: notes || null,
    };

    if (proof) {
      payload.proof_path = proof.path;
      payload.proof_url = proof.url;
    } else if (removeProof) {
      payload.proof_path = null;
      payload.proof_url = null;
    }

    const res = await fetch(`${TABLE_URL}?id=eq.${encodeURIComponent(entry.id)}`, {
      method: "PATCH",
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      if (proof?.path) await this.deleteProof(proof.path).catch(() => {});
      const errorText = await res.text();
      throw new Error(`Gagal mengedit infaq manual (HTTP ${res.status}): ${errorText}`);
    }

    const updated = await res.json().catch(() => []);
    const row = Array.isArray(updated) ? updated[0] : updated;
    if (!row) {
      if (proof?.path) await this.deleteProof(proof.path).catch(() => {});
      throw new Error("Tidak punya izin mengedit transaksi ini (hanya super admin).");
    }

    // Hapus bukti lama setelah ganti / clear berhasil
    if ((proof || removeProof) && oldPath && oldPath !== proof?.path) {
      await this.deleteProof(oldPath).catch(() => {});
    }

    activityLogService.log({
      action: "manual_infaq.update",
      entityType: "manual_infaq_transactions",
      entityId: entry.id,
      memberId: entry.member_id,
      memberName: entry.member_name,
      batchId: entry.batch_id,
      classId: entry.class_id,
      details: {
        amount: nextAmount,
        transaction_date: transactionDate,
        notes: notes || null,
        proof_changed: Boolean(proof) || Boolean(removeProof),
        has_proof: Boolean(row.proof_path || row.proof_url),
      },
    });
    return row;
  },

  /** @param {Object} entry - baris manual_infaq_transactions yang akan dihapus */
  async remove(entry) {
    const res = await fetch(`${TABLE_URL}?id=eq.${encodeURIComponent(entry.id)}`, {
      method: "DELETE",
      headers: getHeaders(),
    });
    if (!res.ok) {
      throw new Error(`Gagal menghapus infaq manual (HTTP ${res.status})`);
    }
    // RLS menolak DELETE secara diam-diam (0 baris), bukan dengan error HTTP
    const deleted = await res.json().catch(() => []);
    if (!Array.isArray(deleted) || deleted.length === 0) {
      throw new Error("Tidak punya izin menghapus transaksi ini (hanya pembuatnya atau super admin).");
    }
    if (entry.proof_path) {
      await this.deleteProof(entry.proof_path).catch(() => {});
    }
    activityLogService.log({
      action: "manual_infaq.delete",
      entityType: "manual_infaq_transactions",
      entityId: entry.id,
      memberId: entry.member_id,
      memberName: entry.member_name,
      batchId: entry.batch_id,
      classId: entry.class_id,
      details: {
        amount: Number(entry.amount) || 0,
        transaction_date: entry.transaction_date,
        notes: entry.notes || null,
        has_proof: Boolean(entry.proof_path || entry.proof_url),
      },
    });
    return true;
  },
};
