import type { Insight, Kit } from "@/lib/kit";
import { fmtInt } from "./format";

const GROUPS = [
  { key: "praised", title: "Övülen", bar: "bg-praise", text: "text-praise", unit: "yorum" },
  { key: "complaints", title: "Şikâyet", bar: "bg-complaint", text: "text-complaint", unit: "yorum" },
  { key: "questions", title: "Sorulan", bar: "bg-question", text: "text-question", unit: "kez" },
] as const;

export function VoiceBars({ voice }: { voice: NonNullable<Kit["voice"]> }) {
  const all: Insight[] = [...voice.praised, ...voice.complaints, ...voice.questions];
  const max = Math.max(1, ...all.map((i) => i.mentions));
  if (!all.length) return null;
  return (
    <section aria-labelledby="voice-bars-title" className="rounded-[14px] border border-rule bg-sheet px-4 py-4 sm:px-6">
      <h3 id="voice-bars-title" className="text-[1rem] font-bold">
        Hangi konu kaç kez geçti
      </h3>
      <p className="mt-0.5 text-[0.8rem] text-ink-2">Çubuklar aynı ölçekte. En uzun çubuk {fmtInt(max)} metinde geçen konu.</p>
      <div className="mt-3 grid gap-x-8 gap-y-5 md:grid-cols-3">
        {GROUPS.map((g) => {
          const items = [...voice[g.key]].sort((a, b) => b.mentions - a.mentions);
          return (
            <div key={g.key}>
              <h4 className={`text-[0.85rem] font-bold ${g.text}`}>{g.title}</h4>
              {items.length === 0 ? (
                <p className="mt-1 text-[0.82rem] text-ink-3">Bu grupta konu çıkmadı.</p>
              ) : (
                <ul className="mt-1.5 space-y-2">
                  {items.map((i) => (
                    <li key={i.title}>
                      <span className="flex items-baseline justify-between gap-3 text-[0.84rem]">
                        <span className="min-w-0 truncate font-medium">{i.title}</span>
                        <span className="num text-[0.76rem] whitespace-nowrap text-ink-2">
                          {fmtInt(i.mentions)} {g.unit}
                        </span>
                      </span>
                      <span className="mt-1 block h-[7px] rounded-full bg-paper" aria-hidden>
                        <span className={`block h-full rounded-full ${g.bar}`} style={{ width: `${Math.max(3, (i.mentions / max) * 100)}%` }} />
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
