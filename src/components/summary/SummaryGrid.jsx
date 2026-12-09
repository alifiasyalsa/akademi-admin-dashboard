import { InfaqCard } from "./InfaqCard.jsx";
import { PromotedCard } from "./PromotedCard.jsx";

/** Ringkasan tab Monitoring Kelas & Infaq (presensi dipindah ke tab Monitoring Presensi). */
export function SummaryGrid({ infaq, promoted }) {
  return (
    <section className={`grid grid-cols-1 ${promoted ? "sm:grid-cols-2" : ""} gap-3 sm:gap-space-lg`}>
      <InfaqCard infaq={infaq} />
      {promoted && <PromotedCard promoted={promoted} />}
    </section>
  );
}
