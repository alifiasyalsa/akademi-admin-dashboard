import { useEffect, useState } from "react";
import { MaterialIcon } from "../MaterialIcon.jsx";

export const WITHDRAW_REASONS = [
  { id: "jadwal_tidak_cocok", label: "Jadwal tidak cocok / bentrok" },
  { id: "berhalangan", label: "Berhalangan / kondisi pribadi" },
  { id: "keuangan", label: "Alasan keuangan" },
  { id: "pindah_program", label: "Pindah program / batch lain" },
  { id: "kuota_penuh", label: "Kuota kelas pilihan penuh" },
  { id: "tidak_jadi", label: "Tidak jadi ikut / batal minat" },
  { id: "lainnya", label: "Lainnya" },
];

export function WithdrawConfirmModal({
  isOpen,
  participant,
  submitting = false,
  errorMessage = "",
  onClose,
  onConfirm,
}) {
  const [reasonId, setReasonId] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (isOpen) {
      setReasonId("");
      setNotes("");
    }
  }, [isOpen, participant?.id]);

  if (!isOpen || !participant) return null;

  const selected = WITHDRAW_REASONS.find((r) => r.id === reasonId);
  const needsNotes = reasonId === "lainnya";
  const canSubmit =
    Boolean(reasonId) && (!needsNotes || notes.trim().length > 0) && !submitting;

  function handleSubmit(event) {
    event.preventDefault();
    if (!canSubmit) return;
    const reasonLabel = selected?.label || reasonId;
    onConfirm?.({
      participant,
      reasonId,
      reasonLabel,
      notes: notes.trim(),
      reasonPayload: needsNotes ? notes.trim() : reasonLabel,
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
      <form
        onSubmit={handleSubmit}
        className="bg-surface rounded-t-2xl sm:rounded-2xl max-w-lg w-full p-4 sm:p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between gap-2 pb-3 sm:pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-violet-50 text-violet-700 border border-violet-200 flex items-center justify-center shrink-0">
              <MaterialIcon name="person_off" className="text-[20px] sm:text-[22px]" />
            </div>
            <div className="min-w-0">
              <h3 className="font-headline-sm text-headline-sm font-bold text-slate-900 truncate">
                Mengundurkan Diri
              </h3>
              <p className="font-body-sm text-body-sm text-slate-500 truncate">
                Data pendaftaran di CMS akan ikut diubah
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
          >
            <MaterialIcon name="close" className="text-[20px]" />
          </button>
        </div>

        <div className="py-4 space-y-4">
          <p className="font-body-md text-body-md text-slate-700 leading-relaxed">
            Tandai{" "}
            <strong className="text-slate-900 font-semibold">{participant.name}</strong> sebagai
            mengundurkan diri / tidak jadi ikut. Status di CMS akan berubah (bukan hanya di
            dashboard). Pilih alasan dulu sebelum menyimpan.
          </p>

          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Alasan mengundurkan diri
            </p>
            <div className="space-y-1.5">
              {WITHDRAW_REASONS.map((option) => {
                const active = reasonId === option.id;
                return (
                  <label
                    key={option.id}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border cursor-pointer transition-colors ${
                      active
                        ? "bg-violet-50 border-violet-300 text-violet-900"
                        : "bg-surface border-slate-200 text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="withdraw-reason"
                      value={option.id}
                      checked={active}
                      onChange={() => setReasonId(option.id)}
                      className="accent-violet-700 cursor-pointer"
                      disabled={submitting}
                    />
                    <span className="text-sm font-medium">{option.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Catatan {needsNotes ? "(wajib)" : "(opsional)"}
            </label>
            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={3}
              disabled={submitting}
              placeholder={
                needsNotes
                  ? "Tuliskan alasan lainnya..."
                  : "Tambahan keterangan untuk catatan admin (opsional)"
              }
              className="w-full text-sm px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-brand-600 text-slate-800 placeholder-slate-400 resize-y min-h-[72px]"
            />
          </div>

          {errorMessage ? (
            <p className="flex items-start gap-1.5 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5">
              <MaterialIcon name="error" className="text-[16px] shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </p>
          ) : null}
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-4 py-2 rounded-lg font-label-md text-label-md font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className="px-4 py-2 rounded-lg font-label-md text-label-md font-semibold text-white bg-violet-700 hover:bg-violet-800 shadow-sm transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <MaterialIcon name={submitting ? "hourglass_top" : "person_off"} className="text-[18px]" />
            <span>{submitting ? "Menyimpan ke CMS..." : "Konfirmasi Mundur"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
