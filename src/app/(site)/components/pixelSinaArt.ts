type Shapes = ReadonlyArray<readonly [fill: string, d: string]>;

/** Pixel Sina on a 24x24 grid, for the mascot and the link previews. The face is apart, because it moves on its own. */
export const SINA_FACE: Shapes = [
  ["#262039", "M6 5h1V3h3V2h6v1h2v2h1v10H5V6h1z"],
  ["#f3b883", "M7 7h2V6h7v1h2v3h1v3h-2v3H8v-3H6v-3h1z"],
  ["#242842", "M8 8h3v1h2V8h3v1h1v3h-1v1h-3v-2h-2v2H8v-1H7V9h1z"],
  ["#c9e4ed", "M8 9h2v3H8zm6 0h2v3h-2z"],
  ["#343347", "M9 10h1v1H9zm5 0h1v1h-1z"],
];
export const SINA_LAPTOP: Shapes = [
  ["#34394c", "M3 14h18v7h1v2H2v-2h1z"],
  ["#aeb9c5", "M4 15h16v6H4zm-1 7h18v1H3z"],
  ["#e1e8ed", "M11 17h2v2h-2z"],
];
