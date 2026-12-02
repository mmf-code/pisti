const PATHS: Record<string, React.ReactNode> = {
  up: <path d="M7 10.5V20H4v-9.5h3zm0 0 3.8-7c1.6 0 2.7 1.1 2.7 2.7V9.5h5a2 2 0 0 1 2 2.3l-1.2 6.5A2 2 0 0 1 17.3 20H7" />,
  down: <path d="M17 13.5V4h3v9.5h-3zm0 0-3.8 7c-1.6 0-2.7-1.1-2.7-2.7V14.5h-5a2 2 0 0 1-2-2.3l1.2-6.5A2 2 0 0 1 6.7 4H17" />,
  ask: (
    <>
      <path d="M4 5h16v11H10l-5 4v-4H4z" />
      <path d="M10 9.2a2 2 0 1 1 2.9 1.8c-.6.3-.9.7-.9 1.3M12 14.2h.01" />
    </>
  ),
  sound: (
    <>
      <path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" />
      <path d="M15.5 9.2a4 4 0 0 1 0 5.6M18 6.8a7.5 7.5 0 0 1 0 10.4" />
    </>
  ),
  drop: <path d="M12 3.5s5.8 6.2 5.8 10.7a5.8 5.8 0 0 1-11.6 0C6.2 9.7 12 3.5 12 3.5z" />,
  battery: (
    <>
      <rect x="3" y="8" width="15" height="8" rx="2" />
      <path d="M21 11v2M6.5 11v2M9.5 11v2" />
    </>
  ),
  bolt: <path d="M13 3 5.5 13.5H11L10 21l7.5-10.5H12z" />,
  link: <path d="M10 14a4 4 0 0 0 5.7 0l2.8-2.8a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-2.8 2.8a4 4 0 0 0 5.7 5.7l1-1" />,
  tag: (
    <>
      <path d="M3.5 12V4h8l9 9-8 8z" />
      <path d="M7.8 7.8h.01" />
    </>
  ),
  truck: (
    <>
      <path d="M3 6.5h11V16H3zM14 10h3.8l3.2 3.2V16H14" />
      <circle cx="7" cy="17.5" r="1.6" />
      <circle cx="17.5" cy="17.5" r="1.6" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3.5 18.5 6v5.6c0 4.2-2.7 7.1-6.5 8.9-3.8-1.8-6.5-4.7-6.5-8.9V6z" />
      <path d="m9.3 12 1.9 1.9 3.6-3.7" />
    </>
  ),
  bag: <path d="M5.5 8.5h13L17.5 20h-11zM9 8.5V7a3 3 0 0 1 6 0v1.5" />,
  box: (
    <>
      <path d="M3.5 7.5 12 3.8l8.5 3.7v9L12 20.2l-8.5-3.7z" />
      <path d="m3.5 7.5 8.5 3.8 8.5-3.8M12 11.3v8.9" />
    </>
  ),
  app: (
    <>
      <rect x="7" y="3" width="10" height="18" rx="2.2" />
      <path d="M11 17.5h2" />
    </>
  ),
  store: <path d="M4.5 9h15l-1.2-4.5H5.7zM5.5 9v11h13V9M10 20v-5h4v5" />,
  ruler: <path d="M4 15.5 15.5 4l4.5 4.5L8.5 20zM8 11.5l1.5 1.5M10.5 9l1.5 1.5M13 6.5l1.5 1.5" />,
  clean: <path d="M5 20h14M7 20l1.5-9h7L17 20M9.5 11V5.5a2.5 2.5 0 0 1 5 0V11" />,
  dot: <circle cx="12" cy="12" r="3" fill="currentColor" stroke="none" />,
  copy: (
    <>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2" />
      <path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  download: <path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 19.5h14" />,
  chat: <path d="M4.5 5.5h15v10h-8l-4.5 3.5v-3.5H4.5z" />,
  expand: <path d="M14 4.5h5.5V10M10 19.5H4.5V14M19.5 4.5 13.5 10.5M4.5 19.5l6-6" />,
  return: <path d="M9 8.5 5 12.5l4 4M5.5 12.5H15a4 4 0 0 0 0-8h-1.5" />,
  alert: (
    <>
      <path d="M12 4 21 19.5H3z" />
      <path d="M12 10v4.2M12 17h.01" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  list: <path d="M9 7h11M9 12h11M9 17h11M4.5 7h.01M4.5 12h.01M4.5 17h.01" />,
  edit: <path d="M4.5 19.5h4l10-10-4-4-10 10zM13 7l4 4" />,
  plus: <path d="M12 5v14M5 12h14" />,
};

export const REASON_ICON: Record<string, string> = { iade: "return", ariza: "alert", beklenti: "eye", olcu: "ruler", kargo: "truck", fiyat: "tag" };

export function iconFor(topic: string): string {
  const t = topic.toLocaleLowerCase("tr-TR");
  const map: [RegExp, string][] = [
    [/mağaza/, "store"],
    [/garanti|orijinal|fatura|sahte/, "shield"],
    [/uygulama|wifi|bağlant/, "app"],
    [/paket|kutu|hasar/, "box"],
    [/kargo|teslim|gecik/, "truck"],
    [/fiyat|ucuz|pahal/, "tag"],
    [/eşle|birlikte|kurulum/, "link"],
    [/şarj|adaptör|güç|emiş/, "bolt"],
    [/pil|batarya/, "battery"],
    [/suya|su |havuz|nem/, "drop"],
    [/ses|bas\b|gürültü|sessiz/, "sound"],
    [/taşı|hafif|ağır/, "bag"],
    [/ölçü|beden|boyut|kalınlık/, "ruler"],
    [/temiz|süpür|paspas/, "clean"],
  ];
  for (const [r, k] of map) if (r.test(t)) return k;
  return "dot";
}

export function Icon({ name, className = "h-[18px] w-[18px]" }: { name: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" aria-hidden>
      {PATHS[name] ?? PATHS.dot}
    </svg>
  );
}

export function SiteLogo({ logo, mono, size = 22 }: { logo: string | null; mono: string; size?: number }) {
  return (
    <span
      className="grid shrink-0 place-items-center overflow-hidden rounded-full border border-rule bg-white"
      style={{ width: size, height: size }}
      aria-hidden
    >
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt="" className="h-[68%] w-[68%] object-contain" />
      ) : (
        <span className="text-[10px] font-bold text-ink-2">{mono}</span>
      )}
    </span>
  );
}
