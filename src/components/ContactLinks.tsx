import { Github, Instagram, Linkedin, Mail } from "lucide-react";

function TikTok({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07z" />
    </svg>
  );
}

const CONTACTS = [
  { label: "LinkedIn", href: "https://www.linkedin.com/in/marco-pontello-40383047", Icon: Linkedin },
  { label: "Email", href: "mailto:marco.pontello@gmail.com", Icon: Mail },
  { label: "Instagram", href: "https://www.instagram.com/markkko22/", Icon: Instagram },
  { label: "TikTok", href: "https://www.tiktok.com/@markkko2289", Icon: TikTok },
  { label: "GitHub", href: "https://github.com/Markko22/", Icon: Github },
];

/** Icons only in the top bar, icon and label in the hero. */
export default function ContactLinks({ compact = false }: { compact?: boolean }) {
  return (
    <ul className={compact ? "flex" : "flex flex-wrap gap-2"}>
      {CONTACTS.map(({ label, href, Icon }, index) => (
        <li key={label}>
          <a
            href={href}
            {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            aria-label={compact ? label : undefined}
            title={compact ? label : undefined}
            className={
              compact
                ? "flex h-11 w-[34px] items-center justify-center text-[var(--muted-foreground)] transition-colors hover:text-[var(--accent)] md:w-11"
                : `inline-flex min-h-[44px] items-center gap-2 border px-4 text-[15px] transition-colors ${
                    index === 0
                      ? "border-[var(--accent)] bg-[var(--accent)] font-bold text-[#0b0c17]"
                      : "border-[#343a66] bg-[var(--card)] hover:border-[var(--accent)]"
                  }`
            }
          >
            <Icon className="h-[18px] w-[18px]" aria-hidden />
            {!compact && label}
          </a>
        </li>
      ))}
    </ul>
  );
}
