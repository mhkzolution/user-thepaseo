// components/ProfileSection/page.tsx
// Presentational building blocks for the Profile page (section heading + grouped menu list).
// UI only: no data fetching, no business logic.
import type { ReactNode } from "react";
import Link from "next/link";
import { MdChevronRight } from "react-icons/md";

export function ProfileSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const headingId = `profile-section-${title}`;
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h2 id={headingId} className="px-1 text-sm font-bold text-black">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** One bordered card that holds a group of ProfileMenuItem rows. */
export function ProfileMenuList({ children }: { children: ReactNode }) {
  return (
    <div className="w-full overflow-hidden rounded-xl border border-gray-200 bg-gray-50 divide-y divide-gray-200">
      {children}
    </div>
  );
}

export function ProfileMenuItem({
  href,
  icon,
  title,
  subtitle,
}: {
  href: string;
  icon: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="flex min-h-14 items-center gap-3 px-4 py-3 transition-colors hover:bg-paseo-hover active:bg-paseo-hover focus-visible:outline-none focus-visible:bg-paseo-hover"
    >
      <span
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-paseo border border-gray-200"
        aria-hidden="true"
      >
        {icon}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm text-black break-words">{title}</span>
        {subtitle ? (
          <span className="text-[11px] leading-snug text-gray-500 break-words">{subtitle}</span>
        ) : null}
      </span>
      <MdChevronRight className="shrink-0 text-gray-400" size={22} aria-hidden="true" />
    </Link>
  );
}
