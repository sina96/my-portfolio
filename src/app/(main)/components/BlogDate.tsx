const POST_DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
});

interface BlogDateProps {
  date: string;
  className?: string;
}

/** A post date such as "21 Nov 2026", rendered the same on server and client. */
export function BlogDate({ date, className = "xp-meta" }: Readonly<BlogDateProps>) {
  return <time className={className} dateTime={date}>{POST_DATE.format(new Date(`${date}T00:00:00Z`))}</time>;
}
