import { useEffect, useState } from "react";
import { MaterialIcon } from "../MaterialIcon.jsx";
import { formatRupiah, formatDateDisplay } from "../../services/formatters.js";
import { getManualInfaqProofUrl } from "../../services/manualInfaqService.js";
import { ManualInfaqEditForm } from "./ManualInfaqEditForm.jsx";

function todayIso() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const PROOF_ACCEPT = "image/jpeg,image/png,image/webp,image/gif";
const PROOF_MAX_BYTES = 5 * 1024 * 1024;

function BreakdownLine({ label, amount, strong = false }) {
  return (
    <div className={`flex items-center justify-between ${strong ? "pt-1.5 border-t border-slate-200 font-bold text-slate-900" : "text-slate-600"}`}>
      <span>{label}</span>
      <span className="tabular-nums">{formatRupiah(amount)}</span>
    </div>
  );
}

export function ManualInfaqModal({
  isOpen,
  student,
  batchLabel,
  onClose,
  onSubmit,
  onDelete,
  onUpdate,
  canEditEntry = () => true,
  canDeleteEntry = () => true,
}) {
  const [amount, setAmount] = useState("");
  const [transactionDate, setTransactionDate] = useState(todayIso);
  const [notes, setNotes] = useState("");
  const [proofFile, setProofFile] = useState(null);
  const [proofPreviewUrl, setProofPreviewUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (isOpen) {
      setAmount("");
      setTransactionDate(todayIso());
      setNotes("");
      setProofFile(null);
      setProofPreviewUrl("");
      setEditingId(null);
      setErrorMessage("");
    }
  }, [isOpen, student?.rowKey]);

  useEffect(() => {
    if (!proofFile) {
      setProofPreviewUrl("");
      return undefined;
    }
    const url = URL.createObjectURL(proofFile);
    setProofPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [proofFile]);

  if (!isOpen || !student) return null;

  const breakdown = student.validBreakdown || { commitment: 0, classBanner: 0, manual: 0, manualEntries: [] };
  const total = breakdown.commitment + breakdown.classBanner + breakdown.manual;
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
      await onSubmit({
        amount: amountNumber,
        transactionDate,
        notes: notes.trim(),
        proofFile,
      });
      setAmount("");
      setNotes("");
      setProofFile(null);
    } catch (err) {
      setErrorMessage(err?.message || "Gagal menyimpan transaksi.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(entry) {
    if (!window.confirm(`Hapus infaq manual ${formatRupiah(entry.amount)} (${formatDateDisplay(entry.transaction_date)})?`)) {
      return;
    }
    setDeletingId(entry.id);
    setErrorMessage("");
    try {
      await onDelete(entry);
      if (editingId === entry.id) setEditingId(null);
    } catch (err) {
      setErrorMessage(err?.message || "Gagal menghapus transaksi.");
    } finally {
      setDeletingId(null);
    }
  }

  async function handleSaveEdit(entry, patch) {
    if (!onUpdate) return;
    setErrorMessage("");
    await onUpdate(entry, patch);
    setEditingId(null);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-surface rounded-t-2xl sm:rounded-2xl max-w-lg w-full p-4 sm:p-6 shadow-2xl border border-slate-200 max-h-[92vh] sm:max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 border border-brand-200 flex items-center justify-center">
              <MaterialIcon name="add_card" className="text-[22px]" />
            </div>
            <div>
              <h3 className="font-headline-sm text-headline-sm font-bold text-slate-900">Input Manual Infaq</h3>
              <p className="font-body-sm text-body-sm text-slate-500">
                {student.name}
                {batchLabel ? ` • ${batchLabel}` : ""}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <MaterialIcon name="close" className="text-[20px]" />
          </button>
        </div>

        {/* Rincian Valid Masuk */}
        <div className="py-4 space-y-4">
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 font-body-sm text-body-sm space-y-1.5">
            <div className="flex items-center gap-1.5 font-label-sm text-label-sm font-semibold text-brand-600">
              <MaterialIcon name="receipt_long" className="text-[16px]" />
              <span>Rincian Valid Masuk</span>
            </div>
            <BreakdownLine label="Infaq Komitmen (CMS)" amount={breakdown.commitment} />
            <BreakdownLine label="Transaksi Class Banner" amount={breakdown.classBanner} />
            <BreakdownLine label="Input Manual" amount={breakdown.manual} />
            <BreakdownLine label="Total Valid Masuk" amount={total} strong />
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="font-label-sm text-label-sm font-semibold text-slate-600">Nominal (Rp)</span>
                <input
                  type="text"
                  inputMode="numeric"
                  autoFocus
                  value={amount ? amountNumber.toLocaleString("id-ID") : ""}
                  onChange={(event) => setAmount(event.target.value.replace(/\D/g, ""))}
                  placeholder="15.000"
                  className="mt-1 w-full text-sm px-3 py-2 rounded-lg border border-slate-200 bg-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-brand-600"
                />
              </label>
              <label className="block">
                <span className="font-label-sm text-label-sm font-semibold text-slate-600">Tanggal Transaksi</span>
                <input
                  type="date"
                  value={transactionDate}
                  max={todayIso()}
                  onChange={(event) => setTransactionDate(event.target.value)}
                  className="mt-1 w-full text-sm px-3 py-2 rounded-lg border border-slate-200 bg-surface focus:outline-none focus:ring-2 focus:ring-brand-600"
                />
              </label>
            </div>
            <label className="block">
              <span className="font-label-sm text-label-sm font-semibold text-slate-600">Catatan (opsional)</span>
              <input
                type="text"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Mis. transfer ke rekening BSI"
                className="mt-1 w-full text-sm px-3 py-2 rounded-lg border border-slate-200 bg-surface focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </label>

            <div className="block">
              <span className="font-label-sm text-label-sm font-semibold text-slate-600">
                Foto Bukti Transfer <span className="font-normal text-slate-400">(opsional)</span>
              </span>
              <div className="mt-1 flex flex-col gap-2">
                <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 text-sm text-slate-700 cursor-pointer transition-colors w-fit">
                  <MaterialIcon name="add_photo_alternate" className="text-[18px] text-brand-600" />
                  <span className="font-semibold">{proofFile ? "Ganti foto" : "Pilih foto bukti"}</span>
                  <input
                    type="file"
                    accept={PROOF_ACCEPT}
                    className="sr-only"
                    onChange={handleProofChange}
                  />
                </label>
                {proofFile ? (
                  <div className="flex items-start gap-3 p-2 rounded-xl border border-slate-200 bg-surface">
                    {proofPreviewUrl ? (
                      <a href={proofPreviewUrl} target="_blank" rel="noopener noreferrer" className="shrink-0">
                        <img
                          src={proofPreviewUrl}
                          alt="Pratinjau bukti transfer"
                          className="w-16 h-16 rounded-lg object-cover border border-slate-200"
                        />
                      </a>
                    ) : null}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-800 truncate" title={proofFile.name}>
                        {proofFile.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {(proofFile.size / 1024).toFixed(0)} KB • JPG/PNG/WEBP/GIF, maks. 5 MB
                      </p>
                      <button
                        type="button"
                        onClick={() => setProofFile(null)}
                        className="mt-1 text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                      >
                        Hapus foto
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400">Bisa dilampirkan foto struk/transfer dari galeri atau kamera.</p>
                )}
              </div>
            </div>

            {errorMessage && (
              <p className="flex items-center gap-1.5 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5">
                <MaterialIcon name="error" className="text-[16px]" />
                {errorMessage}
              </p>
            )}

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg font-label-md text-label-md font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                Tutup
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg font-label-md text-label-md font-semibold text-white bg-brand-600 hover:bg-brand-700 shadow-sm transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-60 disabled:cursor-wait"
              >
                <MaterialIcon name={saving ? "hourglass_top" : "save"} className="text-[18px]" />
                <span>{saving ? "Menyimpan..." : "Simpan Transaksi"}</span>
              </button>
            </div>
          </form>

          {/* Riwayat input manual */}
          <div className="pt-3 border-t border-slate-100">
            <p className="font-label-sm text-label-sm font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Riwayat Input Manual ({breakdown.manualEntries.length})
            </p>
            {breakdown.manualEntries.length === 0 ? (
              <p className="text-xs text-slate-400 italic">Belum ada transaksi manual.</p>
            ) : (
              <ul className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                {breakdown.manualEntries.map((entry) => {
                  const proofUrl = getManualInfaqProofUrl(entry.proof_url || entry.proof_path);
                  const isEditing = editingId === entry.id;
                  return (
                  <li key={entry.id} className="px-3 py-2 space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {proofUrl ? (
                          <a
                            href={proofUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Lihat foto bukti"
                            className="shrink-0"
                          >
                            <img
                              src={proofUrl}
                              alt="Bukti transfer"
                              className="w-10 h-10 rounded-lg object-cover border border-slate-200"
                            />
                          </a>
                        ) : null}
                        <div className="min-w-0">
                          <p className="text-sm font-semibold tabular-nums text-slate-900">{formatRupiah(entry.amount)}</p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {formatDateDisplay(entry.transaction_date)}
                            {entry.notes ? ` • ${entry.notes}` : ""}
                            {entry.created_by ? ` • oleh ${entry.created_by}` : ""}
                            {!proofUrl ? " • tanpa bukti" : ""}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        {canEditEntry(entry) && onUpdate ? (
                          <button
                            type="button"
                            title="Edit transaksi / bukti TF"
                            disabled={isEditing}
                            onClick={() => setEditingId(entry.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-brand-600 hover:bg-brand-50 transition-colors cursor-pointer disabled:opacity-40"
                          >
                            <MaterialIcon name="edit" className="text-[18px]" />
                          </button>
                        ) : null}
                        {canDeleteEntry(entry) ? (
                          <button
                            type="button"
                            title="Hapus transaksi"
                            disabled={deletingId === entry.id}
                            onClick={() => handleDelete(entry)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <MaterialIcon name={deletingId === entry.id ? "hourglass_top" : "delete"} className="text-[18px]" />
                          </button>
                        ) : (
                          <span title="Hanya super admin yang bisa menghapus" className="p-1.5 text-slate-300">
                            <MaterialIcon name="lock" className="text-[18px]" />
                          </span>
                        )}
                      </div>
                    </div>
                    {isEditing && (
                      <ManualInfaqEditForm
                        entry={entry}
                        compact
                        onCancel={() => setEditingId(null)}
                        onSave={(patch) => handleSaveEdit(entry, patch)}
                      />
                    )}
                  </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
