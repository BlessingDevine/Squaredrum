/**
 * The hero arrows as a drawn icon. Text ← → come from different fallback fonts on Android (different sizes and
 * heights, Robert's screenshot Dec 2026), so every hero uses this instead.
 */
export function Arrow({ dir }: { dir: "left" | "right" }) {
  return (
    <svg className="arw" viewBox="0 0 24 24" aria-hidden="true">
      {dir === "left" ? <path d="M20 12H4m6-6-6 6 6 6" /> : <path d="M4 12h16m-6-6 6 6-6 6" />}
    </svg>
  );
}
