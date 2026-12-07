"use client";

import { type ReactNode, useState } from "react";
import { FrshWall, type WallRecord } from "./frsh-wall";

export type RoomTab = { key: string; label: string; eyebrow: string; title: ReactNode; blurb: ReactNode; records: WallRecord[] };

/**
 * The home listening room with a tab per series line (FRSH, Square…): the tabs at the top swap the heading,
 * the wall and the shelf. Each wall is its own instance, so its songs load only once its tab is opened.
 */
export function SeriesRoom({ tabs }: { tabs: RoomTab[] }) {
  const [on, setOn] = useState(tabs[0]?.key);
  const t = tabs.find((x) => x.key === on) ?? tabs[0];
  if (!t) return null;
  return (
    <>
      <div className="wrap fw-head">
        <div className="fw-tabs" role="tablist" aria-label="Series">
          {tabs.map((x) => (
            <button key={x.key} role="tab" aria-selected={x.key === t.key} className={x.key === t.key ? "is-on" : ""} onClick={() => setOn(x.key)}>
              {x.label}
              <span>{new Set(x.records.map((r) => r.series)).size}</span>
            </button>
          ))}
        </div>
        <div className="sec-head fw-swap" key={`h${t.key}`}>
          <div>
            <div className="eyebrow mono">{t.eyebrow}</div>
            <h2 className="display">{t.title}</h2>
          </div>
          <p>{t.blurb}</p>
        </div>
      </div>
      <FrshWall key={t.key} records={t.records} />
    </>
  );
}
