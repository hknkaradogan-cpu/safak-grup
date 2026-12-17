import { FLOW, STATUS_LABEL, fmtDateTime } from "@/lib/labels";

export function Timeline({ status, events }: { status: string; events: { status: string; created_at: string }[] }) {
  if (status === "iptal") return <p className="badge badge-err">İptal edildi</p>;
  const idx = FLOW.indexOf(status as (typeof FLOW)[number]);
  return (
    <ol className="timeline">
      {FLOW.map((s, i) => {
        const ev = [...events].reverse().find((e) => e.status === s);
        const cls = i < idx || (i === idx && s === "tamamlandi") ? "done" : i === idx ? "current" : "";
        return (
          <li key={s} className={cls}>
            <span className="dot">{cls === "done" ? "✓" : ""}</span>
            <b>{STATUS_LABEL[s]}</b>
            <div className="muted" style={{ fontSize: "0.85rem" }}>{ev ? fmtDateTime(ev.created_at) : i > idx ? "Bekleniyor…" : ""}</div>
          </li>
        );
      })}
    </ol>
  );
}
