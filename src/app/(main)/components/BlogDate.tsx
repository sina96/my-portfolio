const DAY_AND_MONTH = { day: "numeric", month: "short", timeZone: "UTC" } as const;
const POST_DATE = new Intl.DateTimeFormat("en-GB", { ...DAY_AND_MONTH, year: "numeric" });
const POST_DAY = new Intl.DateTimeFormat("en-GB", DAY_AND_MONTH);

interface BlogDateProps {
  date: string;
  className?: string;
  /** For lists that already sit under a year heading. */
  hideYear?: boolean;
}

/** A post date such as "21 Nov 2026", rendered the same on server and client. */
export function BlogDate({ date, className = "xp-meta", hideYear = false }: Readonly<BlogDateProps>) {
  const format = hideYear ? POST_DAY : POST_DATE;
  return <time className={className} dateTime={date}>{format.format(new Date(`${date}T00:00:00Z`))}</time>;
}
