import { useEffect, useState } from "react";
import { MaterialIcon } from "../MaterialIcon.jsx";
import { getManualInfaqProofUrl } from "../../services/manualInfaqService.js";

const PROOF_ACCEPT = "image/jpeg,image/png,image/webp,image/gif";
const PROOF_MAX_BYTES = 5 * 1024 * 1024;

function todayIso() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * Form edit transaksi infaq manual + reupload / hapus bukti TF.
 */
export function ManualInfaqEditForm({ entry, onCancel, onSave, compact = false }) {
  const [amount, setAmount] = useState("");
  const [transactionDate, setTransactionDate] = useState(todayIso());
  const [notes, setNotes] = useState("");
  const [proofFile, setProofFile] = useState(null);
  const [proofPreviewUrl, setProofPreviewUrl] = useState("");
  const [removeProof, setRemoveProof] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const existingProofUrl =
    !removeProof && !proofFile ? getManualInfaqProofUrl(entry?.proof_url || entry?.proof_path) : "";

  useEffect(() => {
    setAmount(String(Number(entry?.amount) || ""));
    setTransactionDate(entry?.transaction_date || todayIso());
    setNotes(entry?.notes || "");
    setProofFile(null);
    setRemoveProof(false);
    setErrorMessage("");
  }, [entry?.id]);

  useEffect(() => {
    if (!proofFile) {
      setProofPreviewUrl("");
      return undefined;
    }
    const url = URL.createObjectURL(proofFile);
    setProofPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [proofFile]);

  const amountNumber = Number(amount) || 0;

  function handleProofChange(event) {
    const file = event.target.files?.[0] || null;
    event.target.value = "";
    if (!file) return;
    if (!PROOF_ACCEPT.split(",").includes(file.type)) {
      setErrorMessage("Format bukti harus JPG, PNG, WEBP, atau GIF.");
      return;
    }
    if (file.size > PROOF_MAX_BYTES) {
      setErrorMessage("Ukuran foto bukti maksimal 5 MB.");
      return;
    }
    setErrorMessage("");
    setRemoveProof(false);
    setProofFile(file);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (amountNumber <= 0) {
      setErrorMessage("Nominal harus lebih dari 0.");
      return;
    }
    if (!transactionDate) {
      setErrorMessage("Tanggal transaksi wajib diisi.");
      return;
    }
    setSaving(true);
    setErrorMessage("");
    try {
      await onSave({
        amount: amountNumber,
        transactionDate,
        notes: notes.trim(),
        proofFile,
        removeProof: removeProof && !proofFile,
      });
    } catch (err) {
      setErrorMessage(err?.message || "Gagal menyimpan perubahan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`rounded-xl border border-brand-200 bg-brand-50/40 space-y-2.5 ${compact ? "p-2.5" : "p-3"}`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold text-brand-700 flex items-center gap-1">
          <MaterialIcon name="edit" className="text-[16px]" />
          Edit Transaksi
        </p>
        <button
          type="button"
          onClick={onCancel}
          className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
        >
          Batal
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="text-[11px] font-semibold text-slate-600">Nominal (Rp)</span>
          <input
            type="text"
            inputMode="numeric"
            value={amount ? amountNumber.toLocaleString("id-ID") : ""}
            onChange={(event) => setAmount(event.target.value.replace(/\D/g, ""))}
            className="mt-0.5 w-full text-sm px-2.5 py-1.5 rounded-lg border border-slate-200 bg-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-brand-600"
          />
        </label>
        <label className="block">
          <span className="text-[11px] font-semibold text-slate-600">Tanggal</span>
          <input
            type="date"
            value={transactionDate}
            max={todayIso()}
            onChange={(event) => setTransactionDate(event.target.value)}
            className="mt-0.5 w-full text-sm px-2.5 py-1.5 rounded-lg border border-slate-200 bg-surface focus:outline-none focus:ring-2 focus:ring-brand-600"
          />
        </label>
      </div>

      <label className="block">
        <span className="text-[11px] font-semibold text-slate-600">Catatan</span>
        <input
          type="text"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Opsional"
          className="mt-0.5 w-full text-sm px-2.5 py-1.5 rounded-lg border border-slate-200 bg-surface focus:outline-none focus:ring-2 focus:ring-brand-600"
        />
      </label>

      <div className="space-y-1.5">
        <span className="text-[11px] font-semibold text-slate-600">Bukti Transfer</span>
        <div className="flex flex-wrap items-center gap-2">
          {(proofPreviewUrl || existingProofUrl) && (
            <a
              href={proofPreviewUrl || existingProofUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0"
              title="Lihat bukti"
            >
              <img
                src={proofPreviewUrl || existingProofUrl}
                alt="Bukti TF"
                className="w-12 h-12 rounded-lg object-cover border border-slate-200"
              />
            </a>
          )}
          <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-dashed border-slate-300 bg-surface hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer">
            <MaterialIcon name="add_photo_alternate" className="text-[16px] text-brand-600" />
            <span>{existingProofUrl || proofFile ? "Ganti foto" : "Upload bukti"}</span>
            <input type="file" accept={PROOF_ACCEPT} className="sr-only" onChange={handleProofChange} />
          </label>
          {(existingProofUrl || proofFile) && (
            <button
              type="button"
              onClick={() => {
                setProofFile(null);
                setRemoveProof(true);
              }}
              className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
            >
              Hapus bukti
            </button>
          )}
          {removeProof && !proofFile && (
            <span className="text-[11px] text-amber-700 font-medium">Bukti akan dihapus saat disimpan</span>
          )}
        </div>
      </div>

      {errorMessage && (
        <p className="flex items-center gap-1 text-[11px] font-semibold text-rose-700">
          <MaterialIcon name="error" className="text-[14px]" />
          {errorMessage}
        </p>
      )}

      <div className="flex justify-end gap-2 pt-0.5">
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 cursor-pointer"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={saving}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 disabled:opacity-60 cursor-pointer flex items-center gap-1"
        >
          <MaterialIcon name={saving ? "hourglass_top" : "save"} className="text-[16px]" />
          {saving ? "Menyimpan..." : "Simpan Perubahan"}
        </button>
      </div>
    </form>
  );
}
