import { useEffect, useState } from "react";

type RotatingHintProps = {
  /** Text lines to roll through, in order. */
  hints: string[];
  /** Delay between rolls, in milliseconds. */
  intervalMs: number;
  /** When true the rotation stops and hides (e.g. the user typed something). */
  visible?: boolean;
  /** Key prefix for the rolling spans, unique per field. */
  keyPrefix: string;
  outClassName: string;
  inClassName: string;
  /** Optional text placed before each hint (e.g. "Title — "). */
  prefix?: string;
  /** Optional text placed after each hint (e.g. "…"). */
  suffix?: string;
};

/**
 * Rotating input placeholder text. Owns its own timer and index, so the large
 * page around it does not re-render every couple of seconds just to roll the
 * hint text. DOM, classes, keys, timing and pause/resume behaviour match the
 * previous in-page implementation exactly.
 */
export function RotatingHint({
  hints,
  intervalMs,
  visible = true,
  keyPrefix,
  outClassName,
  inClassName,
  prefix = "",
  suffix = "",
}: RotatingHintProps) {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (!visible || hints.length === 0) return;
    const t = setInterval(() => setIdx((i) => i + 1), intervalMs);
    return () => clearInterval(t);
  }, [visible, intervalMs, hints.length]);

  if (!visible || hints.length === 0) return null;

  const text = (i: number) => `${prefix}${hints[i]}${suffix}`;

  return (
    <>
      {idx > 0 && (
        <span key={`${keyPrefix}-out-${idx}`} className={outClassName}>
          {text((idx - 1 + hints.length) % hints.length)}
        </span>
      )}
      <span key={`${keyPrefix}-in-${idx}`} className={inClassName}>
        {text(idx % hints.length)}
      </span>
    </>
  );
}

export default RotatingHint;
