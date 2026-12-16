"use client";

import { Arrow } from "./arrow-icon";
import { useState } from "react";
import type { Article } from "@/lib/news";
import "./news-stage.css";
import { useSwipe } from "./use-swipe";

const day = (d: string) =>
  d
    ? new Date(d).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      })
    : "";
const longDay = (d: string) =>
  d
    ? new Date(d).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "";

/** The cover line: the headline up to its first colon or dash, at most seven words. */
function coverLine(title: string) {
  const head = title.split(/:\s|\s[–—-]\s/)[0];
  const words = head.split(/\s+/);
  return words.length > 7 ? `${words.slice(0, 7).join(" ")}…` : head;
}

/** Off the Square hero, after the reference: the top stories as magazine covers, flipped with arrows. */
export function NewsStage({
  stories,
  backs = [],
}: {
  stories: Article[];
  backs?: string[];
}) {
  const [i, setI] = useState(0);
  const [broken, setBroken] = useState<Record<string, true>>({});
  const n = stories.length;
  const swipe = useSwipe(
    () => setI((v) => (v - 1 + n) % n),
    () => setI((v) => (v + 1) % n),
  );
  const a = stories[i];
  if (!a) return null;
  const go = (d: number) => setI((v) => (v + d + n) % n);
  return (
    <header className="ns-hero">
      <div className="ns-copy">
        <h1 className="ns-title">
          Off the
          <br />
          <span>Square.</span>
        </h1>
        <p className="ns-meta">
          {a.source}
          {a.date && ` · ${day(a.date)}`}
        </p>
        <p className="ns-head">{a.title}</p>
        <div className="ns-actions">
          <a
            className="ns-btn gold"
            href={a.link}
            target="_blank"
            rel="noopener noreferrer"
          >
            Read story ↗
          </a>
          <a className="ns-btn" href="#stories">
            All stories ↓
          </a>
        </div>
      </div>

      <div className="ns-feature">
        <div className="ns-book" {...swipe}>
          {[0, 1].map((k) => (
            <div
              key={k}
              className={`ns-back ns-back-${k + 1}`}
              aria-hidden="true"
            >
              {backs[k] && <img src={backs[k]} alt="" loading="lazy" />}
              <span>Off the Square.</span>
            </div>
          ))}
          <a
            key={a.link}
            className="ns-cover"
            href={a.link}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Read “${a.title}” on ${a.source}`}
          >
            {a.image && !broken[a.link] && (
              <img
                src={a.image}
                alt=""
                referrerPolicy="no-referrer"
                onError={() => setBroken((b) => ({ ...b, [a.link]: true }))}
              />
            )}
            <span className="ns-brand">
              <img src="/brand/squaredrum-horizontal-dark.svg" alt="" />
              <span>{longDay(a.date)}</span>
            </span>
            <span className="ns-mast">Off the Square.</span>
            <span className="ns-story">
              <small>Cover story</small>
              <b>{coverLine(a.title)}</b>
            </span>
            <span className="ns-src">{a.source}</span>
            <span className="ns-code" aria-hidden="true" />
            <span className="ns-gloss" aria-hidden="true" />
          </a>
        </div>
        {n > 1 && (
          <div className="ns-chooser">
            <button
              type="button"
              className="ns-round"
              onClick={() => go(-1)}
              aria-label="Previous story"
            >
              <Arrow dir="left" />
            </button>
            <button
              type="button"
              className="ns-round"
              onClick={() => go(1)}
              aria-label="Next story"
            >
              <Arrow dir="right" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
