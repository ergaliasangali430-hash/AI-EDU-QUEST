"use client";
import { createContext, useContext } from "react";
import type { View } from "../lib/school";
import type { Lang } from "../lib/lessons";
export const paths: Record<string, string> = {
  map: "m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2z M9 3v15 M15 6v15",
  book: "M3 4c4-1 6-1 9 2 3-3 6-3 9-2v15c-3-1-6-1-9 1-3-2-6-2-9-1z M12 6v14",
  cup: "M8 3h8v5c0 4-2 6-4 6s-4-2-4-6z M8 5H4v2c0 3 2 4 5 4 M16 5h4v2c0 3-2 4-5 4 M12 14v5 M8 21h8",
  grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  chev: "m9 5 7 7-7 7",
  down: "m6 9 6 6 6-6",
  play: "m7 4 13 8-13 8z",
  star: "m12 2 3 6.4 7 .9-5.1 5 1.2 7-6.1-3.4-6.2 3.4 1.2-7-5-5 7-.9z",
  flag: "M5 21V4c5-5 9 4 15-1v11c-6 5-10-4-15 1",
  globe:
    "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M3 12h18 M12 3c5 5 5 13 0 18-5-5-5-13 0-18z",
  user: "M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21c0-8 16-8 16 0",
  logout: "M11 3H4v18h7 M10 12h11m-4-4 4 4-4 4",
  bot: "M4 8h16v12H4z M12 8V4 M10 3h4 M8 12v2 M16 12v2 M9 17h6",
  spark:
    "m12 2 2.5 6.5L21 11l-6.5 2.5L12 20l-2.5-6.5L3 11l6.5-2.5z M20 2v4m-2-2h4",
  lock: "M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3",
  check: "m4 12 5 5L20 6",
  circle: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0",
  chart: "M3 3v18h18 M7 16v-4 M12 16V7 M17 16v-6",
  search: "M16 10a6 6 0 1 1-12 0 6 6 0 1 1 12 0 M15 15l6 6",
  settings: "M3 7h18 M3 17h18 M8 4v6 M15 14v6",
  help: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M9 9a3 3 0 1 1 4 3c-1 1-1 1-1 2 M12 17h.01",
  menu: "M3 5h18 M3 12h18 M3 19h18",
  close: "m5 5 14 14 M19 5 5 19",
  code: "m8 7-5 5 5 5 M16 7l5 5-5 5 M14 3l-4 18",
  game: "M6 7h12c3 0 5 12 2 12l-5-4H9l-5 4C1 19 3 7 6 7z M8 9v5 M5.5 11.5h5 M16 10h.01 M18 12h.01",
  slides: "M3 3h18v13H3z M12 16v5 M7 21l5-4 5 4",
  photo: "M3 4h18v16H3z M3 16l6-6 5 5 3-3 4 4 M16 8h.01",
  layers: "m12 3 10 5-10 5L2 8z M3 12l9 5 9-5 M3 16l9 5 9-5",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 6v6l4 2",
  pencil: "m3 16 12-12 5 5L8 21H3z M13 6l5 5",
  plus: "M12 4v16 M4 12h16",
  minus: "M4 12h16",
  repeat: "M4 10a8 8 0 1 1 1 8 M4 4v6h6",
  bulb: "M8 15c-6-6-2-12 4-12s10 6 4 12l-1 3H9z M10 21h4",
  school: "m2 8 10-5 10 5-10 5z M6 10v6l6 4 6-4v-6",
  volume: "M3 9h4l5-5v16l-5-5H3z M16 9q3 3 0 6",
  list: "M8 6h13 M8 12h13 M8 18h13 M3 6h.01 M3 12h.01 M3 18h.01",
  route: "M5 4v12a3 3 0 0 0 6 0V8a3 3 0 0 1 6 0v12",
  back: "m13 5-7 7 7 7",
  info: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 11v6 M12 7h.01",
};
export function Icon({ n, size = 20 }: { n: string; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[n] || paths.book} />
    </svg>
  );
}
export type Context = {
  s: View;
  lang: Lang;
  L: (ru: string, kk: string) => string;
  go: (p: string) => void;
  act: (a: string, b?: any) => Promise<any>;
  notice: (m: string) => void;
  busy: boolean;
  reload: () => Promise<void>;
};
export const AppCtx = createContext<Context>(null!);
export const useApp = () => useContext(AppCtx);
export function Empty({
  title,
  text,
  icon = "book",
}: {
  title: string;
  text?: string;
  icon?: string;
}) {
  return (
    <div className="empty">
      <span className="emptyicon">
        <Icon n={icon} size={28} />
      </span>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
    </div>
  );
}
export function Head({
  label,
  title,
  text,
}: {
  label?: string;
  title: string;
  text?: string;
}) {
  return (
    <div className="pagehead">
      {label && <span className="eyebrow">{label}</span>}
      <h1>{title}</h1>
      {text && <p>{text}</p>}
    </div>
  );
}
