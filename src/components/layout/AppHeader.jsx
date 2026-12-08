import { MaterialIcon } from "../MaterialIcon.jsx";
import { ThemeToggle } from "./ThemeToggle.jsx";
import { DAILY_WA_TARGET_LIMIT } from "../../services/waDailyQuotaService.js";

export function AppHeader({ header, waDailyQuota = null, onOpenActivity, onOpenRoles, onSignOut }) {
  const targetCount = Number(waDailyQuota?.targetCount) || 0;
  const sendCount = Number(waDailyQuota?.sendCount) || 0;
  const limit = Number(waDailyQuota?.limit) || DAILY_WA_TARGET_LIMIT;
  const atLimit = Boolean(waDailyQuota?.atLimit) || targetCount >= limit;
  const nearLimit = !atLimit && targetCount >= Math.max(1, limit - 2);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-surface/95 backdrop-blur-xl border-b border-slate-200/80 shadow-[0_1px_4px_rgba(15,23,42,0.04)] pt-[env(safe-area-inset-top)]">
      <div className="h-14 sm:h-16 w-full px-3 sm:px-margin-tablet lg:px-margin-desktop flex items-center justify-between gap-2 sm:gap-space-lg">
        <div className="flex items-center gap-2 sm:gap-space-md min-w-0">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-brand-600 flex items-center justify-center text-white shadow-[0_2px_8px_rgba(148,82,118,0.28)] shrink-0">
            <MaterialIcon name="menu_book" className="text-[18px] sm:text-[20px]" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-space-sm">
              <span className="font-headline-sm text-headline-sm text-slate-900 font-bold tracking-tight truncate">
                QuranBest
              </span>
              <span className="font-label-sm text-label-sm text-brand-600 uppercase bg-brand-50 px-space-xs py-0.5 rounded border border-brand-200 font-semibold shrink-0">
                Akademi
              </span>
            </div>
            <p className="hidden sm:block font-label-sm text-label-sm text-slate-500 font-medium">
              Monitoring Kelas Terpadu
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 sm:gap-space-md shrink-0">
          {waDailyQuota && (
            <div
              title={`Kuota WA akun ini hari ini: ${targetCount}/${limit} target unik • ${sendCount}x kirim (data per akun login, reset tiap hari WIB)`}
              className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-full border text-[11px] sm:text-xs font-bold tabular-nums ${
                atLimit
                  ? "bg-rose-50 text-rose-700 border-rose-300"
                  : nearLimit
                  ? "bg-amber-50 text-amber-800 border-amber-300"
                  : "bg-slate-50 text-slate-700 border-slate-200"
              }`}
            >
              <MaterialIcon
                name={atLimit ? "warning" : "chat"}
                className={`text-[14px] sm:text-[16px] ${atLimit ? "text-rose-600" : nearLimit ? "text-amber-600" : "text-slate-500"}`}
              />
              <span className="sm:hidden">{targetCount}/{limit}</span>
              <span className="hidden sm:inline">WA {targetCount}/{limit} target</span>
            </div>
          )}
          <div className="hidden md:flex items-center gap-space-xs px-space-md py-1 rounded-full bg-brand-50 border border-brand-200">
            <span className={`w-2 h-2 rounded-full ${header.isLive ? "bg-teal-500" : "bg-brand-600"} animate-pulse`} />
            <span className="font-label-sm text-label-sm text-brand-700 font-semibold">{header.syncLabel}</span>
          </div>
          <div className="h-5 w-[1px] bg-slate-200 hidden sm:block" />
          <div className="flex items-center gap-1.5 sm:gap-space-sm">
            <div className="text-right hidden md:block">
              <p className="font-label-md text-label-md font-semibold text-slate-900 leading-tight flex items-center justify-end gap-1.5">
                {header.roleBadge && (
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide border ${
                      header.roleBadge === "Super Admin"
                        ? "bg-violet-50 text-violet-700 border-violet-200"
                        : "bg-slate-50 text-slate-500 border-slate-200"
                    }`}
                  >
                    {header.roleBadge}
                  </span>
                )}
                {header.adminName}
              </p>
              <p className="font-label-sm text-label-sm text-slate-500 font-medium truncate max-w-[12rem]">
                {header.adminRole}
              </p>
            </div>
            <div className="w-8 h-8 rounded-full bg-brand-100 flex items-center justify-center text-brand-600 border border-brand-300 font-semibold">
              <MaterialIcon name="person" className="text-brand-600 text-[18px]" />
            </div>
          </div>
          <ThemeToggle />
          {onOpenActivity && (
            <button
              type="button"
              onClick={onOpenActivity}
              title="Log aktivitas akun"
              className="inline-flex items-center gap-1 p-2 sm:px-2.5 sm:py-1.5 rounded-lg text-xs font-semibold text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
            >
              <MaterialIcon name="history" className="text-[16px]" />
              <span className="hidden lg:inline">Aktivitas</span>
            </button>
          )}
          {onOpenRoles && (
            <button
              type="button"
              onClick={onOpenRoles}
              title="Kelola peran akun (Super Admin)"
              className="inline-flex items-center gap-1 p-2 sm:px-2.5 sm:py-1.5 rounded-lg text-xs font-semibold text-violet-700 bg-violet-50 hover:bg-violet-100 border border-violet-200 transition-colors cursor-pointer"
            >
              <MaterialIcon name="admin_panel_settings" className="text-[16px]" />
              <span className="hidden lg:inline">Kelola Akun</span>
            </button>
          )}
          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              title="Keluar dari akun"
              className="inline-flex items-center gap-1 p-2 sm:px-2.5 sm:py-1.5 rounded-lg text-xs font-semibold text-rose-600 bg-surface hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer"
            >
              <MaterialIcon name="logout" className="text-[16px]" />
              <span className="hidden lg:inline">Keluar</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
