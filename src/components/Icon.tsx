const PATHS = {
  search: "M10.5 17a6.5 6.5 0 1 1 0-13 6.5 6.5 0 0 1 0 13Zm4.7-1.8L20.5 20.5",
  heart: "M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z",
  menu: "M4 8h16M4 16h16",
  close: "m6 6 12 12M18 6 6 18",
  left: "m14.5 5-7 7 7 7",
  right: "m9.5 5 7 7-7 7",
  grid: "M4.5 4.5h6v6h-6zM13.5 4.5h6v6h-6zM4.5 13.5h6v6h-6zM13.5 13.5h6v6h-6z",
  list: "M4 7h16M4 12h16M4 17h16",
  up: "M6 17 17 6M9 6h8v8",
  down: "M6 7l11 11M17 10v8H9",
  steady: "M4 12h15M14 7l5 5-5 5",
  unknown: "M9 9a3 3 0 1 1 4.5 2.600c-1 .6-1.5 1.2-1.5 2.400M12 17.5v.1",
  dice: "M4 7h3.5c5 0 5.5 10 10.5 10h2M4 17h3.5c1.7 0 2.9-1.2 3.8-2.700M13.5 9.700C14.5 8.2 15.8 7 18 7h2M17.5 4.5 20 7l-2.5 2.500M17.5 14.5 20 17l-2.5 2.5",
  share: "M12 15V4M8 7.5 12 3.5l4 4M5 12.500V20h14v-7.5",
  compare: "M8 4v16M16 4v16M3.5 9 8 4.5 12.5 9M11.5 15l4.5 4.5 4.5-4.5",
  chevron: "m6 9 6 6 6-6",
  check: "m5 12.500 4.500 4.500L19 7.500",
  top: "M12 19V5M5.5 11.5 12 5l6.5 6.5",
  pause: "M9 6v12M15 6v12",
  play: "M8 5.5v13l10-6.5Z",
};
export type IconName = keyof typeof PATHS;
export const Icon = ({ name }: { name: IconName }) => (
  <svg className={`icon icon-${name}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PATHS[name]} /></svg>
);
