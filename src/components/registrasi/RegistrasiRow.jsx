import { MaterialIcon } from "../MaterialIcon.jsx";

export function RegistrasiRow({ participant, onActionClick, onWithdrawClick }) {
  const {
    id,
    name,
    initials,
    phone,
    email,
    tipe,
    level,
    kelas,
    regStatus,
    regStatusLabel,
    regStatusTone,
    cancelReason,
    status,
    statusLabel,
    statusDetail,
    actionType,
    actionLabel,
    reminderCount = 0,
    canWithdraw = false,
  } = participant;
  const contactCount = Number(reminderCount) || 0;

  // Badge Tipe Registrasi styling
  let tipeBadgeClass = "bg-slate-100 text-slate-700 border-slate-200";
  if (tipe === "Promoted") {
    tipeBadgeClass = "bg-brand-50 text-brand-600 border-brand-200";
  } else if (tipe === "New") {
    tipeBadgeClass = "bg-teal-50 text-teal-700 border-teal-200";
  } else if (tipe === "Stay") {
    tipeBadgeClass = "bg-violet-50 text-violet-700 border-violet-200";
  }

  // Styling badge status registrasi CMS
  let regBadgeStyle = "bg-brand-50 text-brand-800 border-brand-200";
  let regDotStyle = "bg-brand-500";
  if (regStatusTone === "amber") {
    regBadgeStyle = "bg-amber-50 text-amber-800 border-amber-300";
    regDotStyle = "bg-amber-500";
  } else if (regStatusTone === "rose") {
    regBadgeStyle = "bg-rose-50 text-rose-800 border-rose-300";
    regDotStyle = "bg-rose-500";
  } else if (regStatusTone === "teal") {
    regBadgeStyle = "bg-teal-50 text-teal-800 border-teal-300";
    regDotStyle = "bg-teal-500";
  } else if (regStatusTone === "slate") {
    regBadgeStyle = "bg-slate-100 text-slate-600 border-slate-200";
    regDotStyle = "bg-slate-400";
  }

  const isFollowup = status === "followup" || actionType === "followup";

  return (
    <tr className="hover:bg-slate-50 transition-colors duration-150 group border-b border-slate-100">
      {/* 1. Nama & Kontak */}
      <td className="py-space-md px-space-lg">
        <div className="flex items-center gap-space-sm">
          <div className="w-8 h-8 rounded-full font-label-md text-label-md font-bold flex items-center justify-center bg-slate-100 text-slate-600 border border-slate-200">
            {initials || name.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <p className="font-headline-sm text-headline-sm font-semibold leading-tight text-slate-900">
              {name}
            </p>
            <p className="font-body-sm text-body-sm font-mono text-slate-500">
              {phone}
            </p>
            {email ? (
              <p className="font-label-sm text-label-sm text-slate-400 truncate max-w-[14rem]" title={email}>
                {email}
              </p>
            ) : null}
          </div>
        </div>
      </td>

      {/* 2. Status Pendaftaran CMS */}
      <td className="py-space-md px-space-md">
        <span
          className={`inline-flex items-center gap-1.5 font-label-sm text-label-sm font-semibold px-2.5 py-0.5 rounded-full border ${regBadgeStyle}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${regDotStyle}`} />
          {regStatusLabel || "Belum Pilih Kelas"}
        </span>
      </td>

      {/* 3. Tipe Registrasi */}
      <td className="py-space-md px-space-md">
        <span
          className={`inline-flex items-center font-label-sm text-label-sm font-semibold px-2.5 py-0.5 rounded-full border ${tipeBadgeClass}`}
        >
          {tipe}
        </span>
      </td>

      {/* 4. Level (class_type_name) */}
      <td className="py-space-md px-space-md">
        {level && level !== "-" ? (
          <span
            className="inline-flex items-center font-label-sm text-label-sm font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200"
            title={level}
          >
            {level}
          </span>
        ) : (
          <span className="font-body-sm text-body-sm text-slate-400 italic">-</span>
        )}
      </td>

      {/* 5. Kelas Rekomendasi */}
      <td className="py-space-md px-space-md">
        {kelas && kelas !== "none" ? (
          <span className="inline-flex items-center gap-1 font-label-sm text-label-sm font-semibold px-2.5 py-1 rounded bg-slate-100 text-slate-700 border border-slate-200">
            <MaterialIcon name="school" className="text-[14px] text-brand-600" />
            {kelas}
          </span>
        ) : (
          <span className="font-body-sm text-body-sm text-slate-400 italic">
            Belum ada rekomendasi
          </span>
        )}
      </td>

      {/* 6. Status Reminder Supabase */}
      <td className="py-space-md px-space-md">
        <div>
          {status === "followup" ? (
            <span className="inline-flex items-center gap-1.5 font-label-sm text-label-sm font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-300">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
              {statusLabel || "Perlu follow-up (>3 hr)"}
            </span>
          ) : status === "reminded" ? (
            <span className="inline-flex items-center gap-1.5 font-label-sm text-label-sm font-semibold px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-800 border border-brand-200">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-600" />
              {statusLabel || "Sudah diingatkan"}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 font-label-sm text-label-sm font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
              {statusLabel || "Belum diingatkan"}
            </span>
          )}

          {statusDetail && (
            <p className="font-body-sm text-body-sm text-slate-500 mt-1">
              {statusDetail}
            </p>
          )}
        </div>
      </td>

      {/* 7. Aksi */}
      <td className="py-space-md px-space-lg text-right">
        <div className="inline-flex flex-col items-end gap-1">
          {regStatus === "cancel" || regStatus === "delete" ? (
            <span
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-label-md text-label-md font-semibold bg-violet-50 text-violet-700 border border-violet-200"
              title={cancelReason || (regStatus === "delete" ? "Dibatalkan admin" : "Sudah mengundurkan diri")}
            >
              <MaterialIcon name="person_off" className="text-[16px]" />
              <span>{regStatus === "delete" ? "Dibatalkan" : "Sudah Mundur"}</span>
            </span>
          ) : (
            <>
              {status === "followup" ? (
                <button
                  type="button"
                  onClick={() => onActionClick(participant)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-label-md text-label-md font-semibold transition-all active:scale-95 bg-amber-700 hover:bg-amber-800 text-white shadow-sm shadow-amber-200 cursor-pointer"
                >
                  <MaterialIcon name="priority_high" className="text-[16px]" />
                  <span>Follow-up Mendesak</span>
                </button>
              ) : status === "reminded" ? (
                <button
                  type="button"
                  onClick={() => onActionClick(participant)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-label-md text-label-md font-medium transition-all active:scale-95 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 shadow-sm cursor-pointer"
                >
                  <MaterialIcon name="history" className="text-[16px] text-slate-500" />
                  <span>Kirim Ulang WA</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onActionClick(participant)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-label-md text-label-md font-semibold shadow-sm transition-all active:scale-95 bg-brand-600 hover:bg-brand-700 text-white shadow-brand-200 cursor-pointer"
                >
                  <MaterialIcon name="chat" className="text-[16px]" />
                  <span>Kirim WA</span>
                </button>
              )}
              {canWithdraw && onWithdrawClick ? (
                <button
                  type="button"
                  onClick={() => onWithdrawClick(participant)}
                  title="Tandai mengundurkan diri di CMS"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-violet-700 bg-violet-50 hover:bg-violet-100 border border-violet-200 transition-colors cursor-pointer"
                >
                  <MaterialIcon name="person_off" className="text-[14px]" />
                  <span>Mengundurkan Diri</span>
                </button>
              ) : null}
            </>
          )}
          {(regStatus === "cancel" || regStatus === "delete") && cancelReason ? (
            <p className="text-[11px] text-violet-600 max-w-[12rem] text-right leading-snug" title={cancelReason}>
              {cancelReason}
            </p>
          ) : (
            <p
              className={`text-[11px] font-semibold tabular-nums leading-none ${
                contactCount === 0
                  ? "text-slate-400"
                  : contactCount >= 3
                  ? "text-amber-700"
                  : "text-slate-500"
              }`}
              title={`Total pengingat WA registrasi: ${contactCount}x`}
            >
              {contactCount === 0 ? "Belum dihubungi" : `Sudah dihubungi ${contactCount}x`}
            </p>
          )}
        </div>
      </td>
    </tr>
  );
}
