"use client";

import { useEffect, useState } from "react";
import { CoverCanvas } from "./cover-canvas";

export type StackFace = { slug: string; front: string; behind: string; canvas?: string | null };

/**
 * The covers of a stack on /releases. The page is cached, so the server paints the lead or newest cover on
 * top; once in the browser a different album comes to the front each visit (Robert, Dec 2026: "everytime you
 * open not only albums rotate but the stacks rotate as well"). The picker still lists the albums in order.
 */
export function RotatingStack({ faces, alt }: { faces: StackFace[]; alt: string }) {
  const [front, setFront] = useState(0);
  useEffect(() => setFront(Math.floor(Math.random() * faces.length)), [faces.length]);
  const at = (k: number) => faces[(front + k) % faces.length];
  const top = at(0);
  return (
    <span className="stack">
      {[2, 1]
        .filter((k) => k < faces.length)
        .map((k) => (
          <img key={at(k).slug} className="behind" src={at(k).behind} alt="" loading="lazy" />
        ))}
      <img src={top.front} alt={alt} loading="lazy" />
      {top.canvas && <CoverCanvas key={top.slug} src={top.canvas} albumHref={`/releases/${top.slug}`} />}
    </span>
  );
}
