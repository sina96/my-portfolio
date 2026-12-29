/** The RSS icon beside a page title. */
export function FeedLink({ href, label }: Readonly<{ href: string; label: string }>) {
  return (
    <a href={href} aria-label={label} title={label}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="3.5" cy="12.5" r="1.8" fill="currentColor" />
        <path fill="none" stroke="currentColor" strokeWidth="2.2" d="M1.7 6.9a7.4 7.4 0 0 1 7.4 7.4M1.7 2.3a12 12 0 0 1 12 12" />
      </svg>
    </a>
  );
}
