"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { RADIO_URL, SOCIAL } from "@/lib/config";
import { AccountLink } from "./account";

const LINKS = [
  { href: "/releases", label: "Releases" },
  { href: "/artists", label: "Artists" },
  { href: "/imprints", label: "Imprints" },
  { href: "/about", label: "About" },
];

const MENU = [
  ...LINKS,
  { href: "/news", label: "Off the Square" },
  { href: "/work-with-us", label: "Work with us" },
  { href: "/contact", label: "Contact" },
  { href: "/search", label: "Search" },
];

/** The black bar at the top of every page, the home page included (since the Swiss poster hero, Dec 2026). */
export function SiteNav() {
  // When the server rebuilds the home page in the background (revalidate), Next.js
  // reports its path as "/index"; read it as "/" so that copy matches the browser.
  const raw = usePathname();
  const path = raw === "/index" ? "/" : raw;
  // The menu remembers the page it was opened on, so navigating closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path;
  const setOpen = (v: boolean) => setOpenOn(v ? path : null);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);
  // Desktop: the logo hangs over the bar's bottom line at the top of a page and tucks back in once you scroll.
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const here = (href: string) => (path === href || path.startsWith(`${href}/`) ? "page" : undefined);

  const menu = open && (
    <div className="menu" role="dialog" aria-modal="true" aria-label="Menu">
      <div className="menu-top">
        <Link href="/">
          <img className="sd-logo" src="/brand/squaredrum-horizontal-dark.svg" alt="SQUAREDRUM" />
        </Link>
        <button className="menu-close" onClick={() => setOpen(false)} aria-label="Close menu">
          ✕
        </button>
      </div>
      <nav className="menu-links">
        {MENU.map((l) => (
          <Link key={l.href} href={l.href} aria-current={here(l.href)}>
            {l.label}
          </Link>
        ))}
        <Link href="/account" aria-current={here("/account")}>
          Your account
        </Link>
      </nav>
      <div className="menu-foot mono">
        <a href={RADIO_URL}>
          <span className="live-dot" />
          Musicsquare Radio
        </a>
        <a href={SOCIAL.instagram}>Instagram</a>
        <a href={SOCIAL.youtube}>YouTube</a>
        <a href={SOCIAL.tiktok}>TikTok</a>
      </div>
    </div>
  );

  return (
    <>
      <header className={scrolled ? "topbar is-scrolled" : "topbar"}>
        <div className="topbar-in wrap">
          <Link href="/" className="sd-brand" aria-label="SQUAREDRUM home">
            <img className="sd-icon" src="/brand/squaredrum-icon-flat.svg" alt="" />
            <img className="sd-word" src="/brand/squaredrum-wordmark-light.svg" alt="SQUAREDRUM" />
          </Link>
          <nav className="topbar-links mono" aria-label="Main">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} aria-current={here(l.href)}>
                {l.label}
              </Link>
            ))}
            <Link href="/news" className="hide-t" aria-current={here("/news")}>
              Off the Square
            </Link>
            <Link href="/work-with-us" className="hide-t" aria-current={here("/work-with-us")}>
              Work with us
            </Link>
            <Link href="/search" className="topbar-search" aria-label="Search" aria-current={here("/search")}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-4-4" />
              </svg>
            </Link>
            <AccountLink className="acct-nav mono" />
            <button className="menu-btn" onClick={() => setOpen(true)} aria-label="Open menu">
              <span />
            </button>
          </nav>
        </div>
      </header>
      {menu}
    </>
  );
}
