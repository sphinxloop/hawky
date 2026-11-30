"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { getDismissed, getServerDismissed, markDismissed, subscribeDismissed } from "./dismissStore";
import { placeCard, SPOT_PAD, type Rect } from "./placement";
import { buildSteps, type TourStats } from "./steps";

const FIND_TIMEOUT_MS = 6000;

/** Path plus search, with the default overview view dropped so "/" and "/?view=today" are the same place. */
function normalizeUrl(url: string) {
  const u = new URL(url, "http://local");
  if (u.searchParams.get("view") === "today") u.searchParams.delete("view");
  const q = u.searchParams.toString();
  return u.pathname + (q ? `?${q}` : "");
}
const TOP_OFFSET = 72;

type View = { step: number; rect: Rect | null; vw: number; vh: number };

function sameView(a: View | null, b: View) {
  if (!a || a.step !== b.step || a.vw !== b.vw || a.vh !== b.vh) return false;
  if (!a.rect || !b.rect) return a.rect === b.rect;
  return (
    Math.abs(a.rect.top - b.rect.top) < 0.5 &&
    Math.abs(a.rect.left - b.rect.left) < 0.5 &&
    Math.abs(a.rect.width - b.rect.width) < 0.5 &&
    Math.abs(a.rect.height - b.rect.height) < 0.5
  );
}

export function TourProvider({ stats }: { stats: TourStats }) {
  const router = useRouter();
  const pathname = usePathname();
  // Auto-open only when the visit started on the overview; a deep link is never redirected.
  const [startedOnHome] = useState(pathname === "/");
  const steps = useMemo(() => buildSteps(stats), [stats]);
  const dismissed = useSyncExternalStore(subscribeDismissed, getDismissed, getServerDismissed);
  const [active, setActive] = useState<boolean | null>(null);
  const [step, setStep] = useState(0);
  const [view, setView] = useState<View | null>(null);
  const [cardSize, setCardSize] = useState({ w: 340, h: 220 });
  const cardRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  const open = active ?? (!dismissed && startedOnHome);
  const current = steps[step];
  const ready = open && view?.step === step;

  const close = useCallback(() => {
    markDismissed();
    setActive(false);
    setView(null);
  }, []);

  // Replay from anywhere.
  useEffect(() => {
    const replay = () => {
      setStep(0);
      setView(null);
      setActive(true);
    };
    window.addEventListener("hawky:replay-tour", replay);
    return () => window.removeEventListener("hawky:replay-tour", replay);
  }, []);

  // Navigate to the page the step lives on.
  useEffect(() => {
    if (!open) return;
    const here = normalizeUrl(window.location.pathname + window.location.search);
    if (here !== normalizeUrl(current.url)) router.push(current.url);
  }, [open, current.url, router]);

  // Wait for the target, scroll to it, then keep its rectangle fresh.
  useEffect(() => {
    if (!open) return;
    const selector = `[data-tour="${current.target}"]`;
    const stepIndex = step;
    const deadline = Date.now() + FIND_TIMEOUT_MS;
    let el: Element | null = null;
    let raf = 0;
    let interval: ReturnType<typeof setInterval> | undefined;
    let ro: ResizeObserver | undefined;

    const measure = () => {
      if (el && !el.isConnected) el = document.querySelector(selector);
      if (!el) return;
      const r = el.getBoundingClientRect();
      const next: View = {
        step: stepIndex,
        rect: { top: r.top, left: r.left, width: r.width, height: r.height },
        vw: window.innerWidth,
        vh: window.innerHeight,
      };
      setView((prev) => (sameView(prev, next) ? prev : next));
    };
    const onChange = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    };

    const attach = (found: Element) => {
      el = found;
      const r = found.getBoundingClientRect();
      const vh = window.innerHeight;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const tall = r.height > vh * 0.6;
      const delta = tall ? r.top - TOP_OFFSET : r.top + r.height / 2 - vh / 2;
      if (Math.abs(delta) > 1) window.scrollBy({ top: delta, behavior: reduce ? "auto" : "smooth" });
      measure();
      window.addEventListener("resize", onChange);
      window.addEventListener("scroll", onChange, true);
      ro = new ResizeObserver(onChange);
      ro.observe(found);
      ro.observe(document.body);
    };

    interval = setInterval(() => {
      const found = document.querySelector(selector);
      if (found && found.getBoundingClientRect().width > 0) {
        clearInterval(interval);
        interval = undefined;
        attach(found);
      } else if (Date.now() > deadline) {
        clearInterval(interval);
        interval = undefined;
        setView({ step: stepIndex, rect: null, vw: window.innerWidth, vh: window.innerHeight });
      }
    }, 100);

    return () => {
      if (interval) clearInterval(interval);
      cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener("resize", onChange);
      window.removeEventListener("scroll", onChange, true);
    };
  }, [open, step, current.target]);

  // Escape closes.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  // Remember where focus was, and give it back on close.
  useEffect(() => {
    if (!open) return;
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    return () => {
      const target = returnFocus.current;
      if (target && target.isConnected) target.focus({ preventScroll: true });
    };
  }, [open]);

  // Move focus to the card whenever a step becomes ready.
  useEffect(() => {
    if (ready) cardRef.current?.focus({ preventScroll: true });
  }, [ready, step]);

  // Track the card size so placement stays inside the viewport.
  useEffect(() => {
    const node = cardRef.current;
    if (!ready || !node) return;
    const ro = new ResizeObserver(() => {
      const r = node.getBoundingClientRect();
      setCardSize((prev) => (prev.w === r.width && prev.h === r.height ? prev : { w: r.width, h: r.height }));
    });
    ro.observe(node);
    return () => ro.disconnect();
  }, [ready, step]);

  if (!open) return null;

  const last = step === steps.length - 1;
  const rect = view?.step === step ? view.rect : null;
  const vw = view?.vw ?? 0;
  const vh = view?.vh ?? 0;

  let cardStyle: React.CSSProperties;
  const cardWidth = Math.min(360, Math.max(240, vw - 24));
  if (!rect) {
    cardStyle = { left: "50%", top: "50%", transform: "translate(-50%, -50%)", width: Math.min(360, Math.max(240, vw - 24)) };
  } else {
    const placement = placeCard(rect, vw, vh, cardWidth, cardSize.h, current.prefer);
    cardStyle =
      placement.kind === "pos"
        ? { left: placement.left, top: placement.top, width: cardWidth }
        : // Same width as undocked: a wider card is shorter, would then "fit", and the two states would alternate.
          { left: Math.max(12, Math.min(rect.left, vw - cardWidth - 12)), bottom: 12, width: cardWidth };
  }

  const onCardKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab") return;
    const nodes = cardRef.current?.querySelectorAll<HTMLElement>("button:not([disabled])");
    if (!nodes || nodes.length === 0) return;
    const first = nodes[0];
    const lastNode = nodes[nodes.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === cardRef.current)) {
      e.preventDefault();
      lastNode.focus();
    } else if (!e.shiftKey && document.activeElement === lastNode) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-[70]" data-tour-layer>
      {ready && rect ? (
        <div
          aria-hidden="true"
          className="fixed rounded-xl ring-2 ring-primary transition-[top,left,width,height] duration-200 motion-reduce:transition-none"
          style={{
            top: rect.top - SPOT_PAD,
            left: rect.left - SPOT_PAD,
            width: rect.width + SPOT_PAD * 2,
            height: rect.height + SPOT_PAD * 2,
            boxShadow: "0 0 0 9999px rgba(15, 23, 42, 0.55)",
          }}
        />
      ) : (
        <div aria-hidden="true" className="fixed inset-0 bg-slate-900/55" />
      )}
      {ready ? (
        <div
          ref={cardRef}
          role="dialog"
          aria-modal="true"
          aria-label={`Guided tour, step ${step + 1} of ${steps.length}: ${current.title}`}
          tabIndex={-1}
          onKeyDown={onCardKey}
          className="pointer-events-auto fixed rounded-2xl border border-border/60 bg-card shadow-sm p-4 text-card-foreground shadow-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
          style={cardStyle}
        >
          <p className="text-sm font-medium text-muted-foreground">
            Step {step + 1} of {steps.length}
          </p>
          <h2 className="mt-1 text-base font-semibold tracking-tight">{current.title}</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">{current.body}</p>
          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={close}
              className="rounded-lg px-2.5 py-1.5 text-sm text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              Skip
            </button>
            <span className="flex-1" />
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:bg-muted disabled:text-muted-foreground"
            >
              Back
            </button>
            <button
              type="button"
              onClick={() => (last ? close() : setStep((s) => s + 1))}
              className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              {last ? "Finish" : "Next"}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
