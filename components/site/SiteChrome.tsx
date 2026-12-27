"use client";

// Redeploy note: trigger a fresh preview build and deployment of the verified version.

import { usePathname } from "next/navigation";
import { AccountArea } from "@/components/AccountArea";
import { SiteEvents } from "@/components/SiteEvents";
import { siteConfig, type SiteConfig } from "@/lib/site-config";

function normalizePath(path: string | null | undefined): string {
  const clean = (path || "/").split("?")[0].split("#")[0].replace(/\/+$/, "");
  return clean || "/";
}

export function SiteHeader({ config = siteConfig }: { config?: SiteConfig }) {
  const pathname = usePathname();
  const currentPath = normalizePath(pathname);

  return (
    <header className="ss-header ss-lines" data-chrome="site">
      <SiteEvents />
      <div className="ss-header-row">
        <a href="/" className="site-brand" aria-label={config.brandName}>
          <img
            src={config.brandLogo || "/brand/logo.svg"}
            alt={`${config.brandName} logo`}
            width={32}
            height={32}
            className="brand-logo"
            style={{ width: 32, height: 32, display: "inline-block", verticalAlign: "middle" }}
          />
          <span className="site-brand-name">{config.brandName}</span>
        </a>
        <nav className="ss-header-nav" aria-label="Primary">
          {config.nav.map((item: { label: string; href: string }) => {
            const isCurrent = normalizePath(item.href) === currentPath;
            return (
              <a
                key={item.href}
                href={item.href}
                aria-current={isCurrent ? "page" : undefined}
                className={isCurrent ? "is-active" : undefined}
              >
                {item.label}
              </a>
            );
          })}
        </nav>
        <div className="ss-header-actions" style={{ marginLeft: "auto" }}>
          <AccountArea />
        </div>
      </div>
    </header>
  );
}

export function SiteFooter({ config = siteConfig }: { config?: SiteConfig }) {
  const pathname = usePathname();
  const currentPath = normalizePath(pathname);
  const groups = config.footerGroups ?? [
    {
      title: "Legal",
      links: [
        { label: "Privacy Policy", href: "/privacy/" },
        { label: "Terms of Use", href: "/terms/" },
        { label: "Cookies Policy", href: "/cookies/" },
      ],
    },
  ];

  return (
    <footer className="ss-footer ss-lines" data-chrome="site">
      <div className="ss-container">
        <div className="ss-footer-columns">
          {groups.map((group) => (
            <div className="ss-footer-col" key={group.title}>
              <h2 className="ss-footer-heading">{group.title}</h2>
              <ul>
                {group.links.map((link) => {
                  const isCurrent = normalizePath(link.href) === currentPath;
                  return (
                    <li key={link.href}>
                      <a href={link.href} aria-current={isCurrent ? "page" : undefined}>
                        {link.label}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
        <div className="ss-footer-small">
          <p>© {new Date().getFullYear()} {config.brandName}. Microphone audio is processed in your browser and never uploaded.</p>
        </div>
      </div>
    </footer>
  );
}

export default SiteHeader;
