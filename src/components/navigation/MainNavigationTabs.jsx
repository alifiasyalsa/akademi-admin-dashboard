import { MaterialIcon } from "../MaterialIcon.jsx";

export function MainNavigationTabs({
  activeTab,
  onTabChange,
  pendingCount = 0,
}) {
  const displayCount = Number(pendingCount) || 0;

  const tabs = [
    {
      id: "monitoring",
      icon: "monitoring",
      short: "Kelas & Infaq",
      long: "Monitoring Kelas & Infaq",
    },
    {
      id: "presensi",
      icon: "event_available",
      short: "Presensi",
      long: "Monitoring Presensi",
    },
    {
      id: "registrasi",
      icon: "how_to_reg",
      short: "Registrasi",
      long: "Registrasi",
      badge: displayCount,
    },
  ];

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-space-md border-b border-slate-200 pb-space-sm pt-space-xs">
      <div className="grid grid-cols-3 sm:inline-flex p-1 sm:p-1.5 bg-slate-100 rounded-xl border border-slate-200 gap-1 sm:gap-1.5 w-full sm:w-auto">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`flex items-center justify-center gap-1 sm:gap-2 px-2 sm:px-4 py-2 rounded-lg text-[11px] sm:text-xs sm:font-label-md sm:text-label-md font-semibold transition-all cursor-pointer min-w-0 ${
                isActive
                  ? "bg-brand-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-200"
              }`}
            >
              <MaterialIcon name={tab.icon} className="text-[16px] sm:text-[18px] shrink-0" />
              <span className="sm:hidden truncate">{tab.short}</span>
              <span className="hidden sm:inline whitespace-nowrap">{tab.long}</span>
              {typeof tab.badge === "number" && (
                <span
                  className={`px-1.5 sm:px-2 py-0.5 rounded-full font-bold text-[11px] leading-none shrink-0 ${
                    isActive ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700"
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-space-sm text-slate-500 font-label-sm text-label-sm">
        <span
          className={`w-2 h-2 rounded-full shrink-0 ${
            displayCount > 0 ? "bg-amber-500" : "bg-emerald-500"
          }`}
        />
        <span className="font-medium leading-snug">
          <span className="sm:hidden">{displayCount} perlu pilih kelas</span>
          <span className="hidden sm:inline">
            {displayCount} Santri perlu penanganan pemilihan kelas
          </span>
        </span>
      </div>
    </div>
  );
}
