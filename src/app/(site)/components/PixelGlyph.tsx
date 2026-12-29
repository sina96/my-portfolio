export type PixelGlyphName = keyof typeof GLYPHS;

const OUTLINE = "#18305b";
const ROUND = "M5 1h6v1h2v2h1v2h1v4h-1v2h-1v2h-2v1H5v-1H3v-2H2v-2H1V6h1V4h1V2h2z";
const ROUND_FILL = "M5 2h6v1h2v2h1v6h-1v2h-2v1H5v-1H3v-2H2V5h1V3h2z";

/** Original 16×16 icons: generic shapes, no product logos except for the profile links. */
const GLYPHS = {
  inbox: <>
    <path fill="#18305b" d="M4 1h8v6h2v2h2v6H0V9h2V7h2z" />
    <path fill="#fff3cd" d="M5 2h6v6H5z" />
    <path fill="#6280ae" d="M6 3h4v1H6zm0 2h4v1H6z" />
    <path fill="#5ca9e5" d="M1 10h5v2h4v-2h5v4H1z" />
  </>,
  home: <>
    <path fill="#263b64" d="M7 1h2v1h1v1h1v1h1v1h1v1h1v1h1v2h-2v6H3V9H1V7h1V6h1V5h1V4h1V3h1V2h1z" />
    <path fill="#d96545" d="M8 2l6 6H2z" />
    <path fill="#fff1c1" d="M4 9h8v5H4z" />
    <path fill="#427ec7" d="M7 10h3v4H7z" />
  </>,
  linkedin: <>
    <path fill="#143667" d="M1 0h14v1h1v14h-1v1H1v-1H0V1h1z" />
    <path fill="#337dc5" d="M1 1h14v14H1z" />
    <path fill="#f5faff" d="M3 3h2v2H3zm0 4h2v6H3zm4 0h5v1h1v5h-2V9H9v4H7z" />
  </>,
  github: <>
    <path fill="#222643" d="M3 1h10v1h2v2h1v8h-1v2h-2v1H3v-1H1v-2H0V4h1V2h2z" />
    <path fill="#f2f1f8" d="M3 4h2v1h6V4h2v6h-1v1h-2v3H6v-3H4v-1H3z" />
    <path fill="#222643" d="M5 7h1v2H5zm5 0h1v2h-1z" />
  </>,
  films: <>
    <path fill="#18305b" d="M0 2h16v12H0z" />
    <path fill="#fff3cd" d="M3 4h10v8H3z" />
    <path fill="#c7dbef" d="M1 3h1v2H1zm0 4h1v2H1zm0 4h1v2H1zm13-8h1v2h-1zm0 4h1v2h-1zm0 4h1v2h-1z" />
    <path fill="#d96545" d="M6 5h1v1h2v1h2v2H9v1H7v1H6z" />
  </>,
  music: <>
    <path fill="#18305b" d="M5 1h10v11h-1v2h-5v-1H8v-3h1V9h2V5H8v8H7v2H2v-1H1v-3h1v-1h3z" />
    <path fill="#5ca9e5" d="M6 2h8v2H7v7H6zM2 12h4v2H2zm8-2h3v3H9v-2h1z" />
    <path fill="#c7e3ff" d="M7 2h6v1H7zM3 12h1v1H3z" />
  </>,
  instagram: <>
    <path fill="#733456" d="M2 0h12v1h1v1h1v12h-1v1h-1v1H2v-1H1v-1H0V2h1V1h1z" />
    <path fill="#c95d7d" d="M1 3h14v10H1z" />
    <path fill="#ffc885" d="M3 4h10v1h1v7h-1v1H3v-1H2V5h1z" />
    <path fill="#733456" d="M6 6h4v1h1v3h-1v1H6v-1H5V7h1zm6-1h1v1h-1z" />
    <path fill="#fff4d8" d="M7 7h2v3H7z" />
  </>,
  desktop: <>
    <path fill="#14204a" d="M1 1h14v11H9v2h3v2H4v-2h3v-2H1z" />
    <path fill="#ece9d8" d="M2 2h12v9H2zm3 12h6v1H5z" />
    <path fill="#387ad4" d="M3 3h10v7H3z" />
    <path fill="#94c946" d="M3 8h3V7h4v1h3v2H3z" />
  </>,
  system: <>
    <path fill="#18305b" d="M1 1h14v1h1v9h-1v1h-5v1h3v2H3v-2h3v-1H1v-1H0V2h1z" />
    <path fill="#d7e0ec" d="M1 2h14v9H1zm3 12h8v1H4z" />
    <path fill="#376dad" d="M2 3h12v6H2z" />
    <path fill="#99cef8" d="M4 5h4v1H4zm0 2h6v1H4z" />
    <path fill="#7fa240" d="M12 10h2v1h-2z" />
  </>,
  contact: <>
    <path fill="#172f62" d="M0 3h16v11H0z" />
    <path fill="#9bc4fa" d="M1 4h14v9H1z" />
    <path fill="#fff9dc" d="M2 12h12L9 8H7zM2 4h12v1h-1v1h-1v1h-1v1h-1v1H6V8H5V7H4V6H3V5H2z" />
    <path fill="#376dad" d="M1 5h1v1h1v1h1v1h1v1h1v1H5V9H4V8H3V7H2V6H1zm14 0h-1v1h-1v1h-1v1h-1v1h-1v1h1V9h1V8h1V7h1V6h1z" />
  </>,
  blog: <>
    <path fill="#172f62" d="M1 1h11v14H1z" />
    <path fill="#fff9dc" d="M3 4h8v10H3z" />
    <path fill="#6ba7ee" d="M2 2h9v2H2zm2 4h5v1H4zm0 2h5v1H4zm0 2h3v1H4z" />
    <path fill="#172f62" d="M13 3h2v1h1v2h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1H7V9h1V8h1V7h1V6h1V5h1V4h1z" />
    <path fill="#ffc65b" d="M13 4h1v1h1v1h-1v1h-1v1h-1v1h-1v1h-1v1H8v-1h1V9h1V8h1V7h1V6h1z" />
  </>,
  globe: <>
    <path fill={OUTLINE} d={ROUND} />
    <path fill="#5ca9e5" d={ROUND_FILL} />
    <path fill="#7fb446" d="M5 3h3v2H7v2H5v2H4V5h1zm5 4h3v3h-1v2h-2z" />
  </>,
  cloud: <>
    <path fill="#8a4513" d="M5 3h4v1h1v1h2v1h1v1h1v1h1v5h-1v1H1v-1H0v-3h1V8h2V6h1V4h1z" />
    <path fill="#f7a64b" d="M5 4h4v1h1v1h2v1h1v1h1v5H1v-3h1V9h2V7h1z" />
    <path fill="#ffd9a3" d="M5 5h3v1H6v2H5zm-2 4h2v1H3z" />
  </>,
  shield: <>
    <path fill={OUTLINE} d="M2 1h12v8h-1v2h-1v1h-1v1H9v1H7v-1H5v-1H4v-1H3V9H2z" />
    <path fill="#4f8a3c" d="M3 2h10v7h-1v2h-1v1H9v1H7v-1H5v-1H4V9H3z" />
    <path fill="#fff9dc" d="M10 5h1v1h-1v1H9v1H8v1H7V8H6V7H5V6h1v1h1v1h1V7h1V6h1z" />
  </>,
  gear: <>
    <path fill="#4a5a78" d="M6 0h4v2h2v1h1v2h3v6h-3v2h-1v1h-2v2H6v-2H4v-1H3v-2H0V5h3V3h1V2h2z" />
    <path fill="#c9d3e3" d="M6 3h4v1h1v1h1v6h-1v1h-1v1H6v-1H5v-1H4V5h1V4h1z" />
    <path fill="#4a5a78" d="M7 6h2v4H7z" />
  </>,
  clock: <>
    <path fill={OUTLINE} d={ROUND} />
    <path fill="#fff9dc" d={ROUND_FILL} />
    <path fill={OUTLINE} d="M7 4h2v4h3v2H7z" />
  </>,
  key: <>
    <path fill={OUTLINE} d="M1 4h6v2h1v1h7v3h-2v2h-2v-2H8v1H7v2H1v-1H0V5h1z" />
    <path fill="#f2c14e" d="M1 5h5v2h1v1h7v1h-2v2h-1V9H7v1H6v2H1z" />
    <path fill={OUTLINE} d="M2 7h2v2H2z" />
  </>,
  box: <>
    <path fill="#794b22" d="M2 1h12v3h1v11H1V4h1z" />
    <path fill="#f0b860" d="M3 2h10v2h1v10H2V4h1z" />
    <path fill="#ffd98a" d="M2 4h12v2H2z" />
    <path fill="#c98a3a" d="M7 2h2v6H7z" />
  </>,
};

/** Draw one of the icons at the requested display size. */
export function PixelGlyph({ icon, size }: Readonly<{ icon: PixelGlyphName; size: number }>) {
  return <svg viewBox="0 0 16 16" width={size} height={size} shapeRendering="crispEdges" aria-hidden="true">
    {GLYPHS[icon]}
  </svg>;
}
