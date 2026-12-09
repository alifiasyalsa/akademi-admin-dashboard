import { MaterialIcon } from "../MaterialIcon.jsx";

function CategoryCard({ row }) {
  const levels = row.levels || [];
  return (
    <article className="rounded-xl border border-slate-200 bg-surface p-4 sm:p-5 shadow-sm flex flex-col min-h-[12rem]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm sm:text-base font-bold text-slate-900">{row.level}</h3>
          <p className="text-[11px] text-slate-500 mt-0.5">{row.levelsHint}</p>
        </div>
        <div className="text-right shrink-0">
          <p className="text-xl sm:text-2xl font-extrabold tabular-nums text-brand-700 leading-none">{row.rate}</p>
          <p className="text-[10px] text-slate-400 mt-1">kehadiran kategori</p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-600 tabular-nums">
        <span className="font-semibold text-slate-800">{row.students} anggota ({row.share})</span>
        <span>{row.hadir} Hadir</span>
        <span>{row.tidakHadir} Tidak Hadir</span>
        {row.belumDiisi > 0 ? <span>{row.belumDiisi} Belum Diisi</span> : null}
        {row.belumBerjalan > 0 ? <span>{row.belumBerjalan} Belum Berjalan</span> : null}
      </div>

      <div className="mt-3 w-full h-2 rounded-full overflow-hidden bg-slate-100 flex">
        {row.students > 0 && (
          <>
            <div
              className="h-full bg-brand-600"
              style={{ width: `${(row.hadir / row.students) * 100}%` }}
              title={`Hadir: ${row.hadir}`}
            />
            <div
              className="h-full bg-amber-300"
              style={{ width: `${(row.tidakHadir / row.students) * 100}%` }}
              title={`Tidak Hadir: ${row.tidakHadir}`}
            />
            <div
              className="h-full bg-slate-300"
              style={{ width: `${(row.belumDiisi / row.students) * 100}%` }}
              title={`Belum Diisi: ${row.belumDiisi}`}
            />
            <div
              className="h-full bg-slate-100"
              style={{ width: `${(row.belumBerjalan / row.students) * 100}%` }}
              title={`Belum Berjalan: ${row.belumBerjalan}`}
            />
          </>
        )}
      </div>

      <div className="mt-4 flex-1">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
          % Kehadiran per Level
        </p>
        {levels.length === 0 ? (
          <p className="text-xs text-slate-400 italic">Belum ada santri di kategori ini.</p>
        ) : (
          <ul className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden">
            {levels.map((lvl) => (
              <li
                key={`${row.id}-${lvl.name}`}
                className="flex items-center justify-between gap-3 px-3 py-2.5 bg-slate-50/70"
                title={`${lvl.name}: ${lvl.hadir} hadir / ${lvl.tidakHadir} tidak hadir dari ${lvl.students} anggota`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-800 truncate">{lvl.name}</p>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    {lvl.students} org · {lvl.hadir}H / {lvl.tidakHadir}A
                    {lvl.belumDiisi > 0 ? ` · ${lvl.belumDiisi} belum diisi` : ""}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-base font-extrabold tabular-nums text-brand-700">{lvl.rate}</p>
                  <p className="text-[10px] text-slate-400">kehadiran</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}

export function PresensiMonitoringView({ attendance }) {
  const byLevel = attendance?.byLevel || [];
  const bar = attendance?.bar || [];
  const legend = attendance?.legend || [];

  return (
    <section className="space-y-4 sm:space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-surface shadow-sm p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-600 border border-brand-200 flex items-center justify-center">
                <MaterialIcon name="event_available" className="text-[20px]" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900">Monitoring Presensi</h2>
                <p className="text-xs text-slate-500">
                  Partisipasi &amp; kehadiran per kategori kelas (pekan terpilih)
                </p>
              </div>
            </div>
          </div>
          <span className="self-start px-2.5 py-1 rounded-full text-xs font-semibold bg-brand-50 text-brand-700 border border-brand-200">
            {attendance?.weekBadge || "Pekan -"}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className="text-3xl sm:text-4xl font-extrabold tabular-nums text-slate-900 tracking-tight">
                {attendance?.rate || "-"}
              </span>
              <span className="text-sm text-slate-500 font-medium">tingkat kehadiran keseluruhan</span>
            </div>
            <div className="mt-3 w-full h-3 rounded-full flex overflow-hidden bg-slate-100">
              {bar.map((segment) => (
                <div
                  key={segment.key}
                  className={`h-full transition-all duration-500 ${segment.className}`}
                  style={{ width: segment.width }}
                  title={segment.title}
                />
              ))}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
              {legend.map((item) => (
                <span key={item.label} className={`inline-flex items-center gap-1 ${item.textClass}`}>
                  <span className={`w-2 h-2 rounded-full ${item.dotClass}`} />
                  {item.label}
                </span>
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 flex flex-col justify-center">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Total Anggota</p>
            <p className="text-3xl font-extrabold tabular-nums text-slate-900 mt-1">
              {attendance?.studentCount ?? 0}
            </p>
            <p className="text-xs text-slate-500 mt-1">di filter batch/kelas/pekan aktif</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
        {byLevel.map((row) => (
          <CategoryCard key={row.id || row.level} row={row} />
        ))}
      </div>
    </section>
  );
}
