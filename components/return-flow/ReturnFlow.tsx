"use client";

import { Check, CheckCircle2, Lightbulb, RotateCcw } from "lucide-react";
import { useEffect, useReducer, useRef, useState, type ReactNode } from "react";
import { Swatch } from "@/components/shared/Swatch";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { laptopFit } from "@/lib/fit";
import { inr } from "@/lib/format";
import { REASON_LABEL, type Confidence, type ProductColour } from "@/lib/types";
import type { ReturnFlowData } from "@/lib/data";
import { DataCapturedPanel, type SessionEntry } from "./DataCapturedPanel";
import { initialState, OTHER_MIN_CHARS, OUTCOME_LABEL, reasonReady, reducer, REASON_CHOICES, SAVED, STEP_ORDER, type Outcome } from "./flow";
import { BagIcon, LaptopVideoPlaceholder, PersonWithBag } from "./illustrations";
import { PhoneFrame } from "./PhoneFrame";

interface Props {
  customerName: string;
  order: ReturnFlowData["order"];
  creativeName: string;
  confidence: Confidence;
  colours: ProductColour[];
  maxLaptopIn: number;
  bagHeightCm: number;
  bagWidthCm: number;
  /** Shown under the data panel, in the right column. */
  aside?: ReactNode;
}

const choiceCls =
  "flex w-full items-center gap-3 rounded-xl border border-border bg-background p-3 text-left text-sm outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring";
/** Disabled primary buttons turn grey with readable text instead of fading the indigo. */
const primaryCls = "w-full disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100";

const LAPTOP_SIZES = [13, 14, 15.6, 16];

/** Each step heading takes focus when the step changes, so keyboard and screen reader users land on the new content. */
function Heading({ children }: { children: ReactNode }) {
  return (
    <h2 data-flow-heading tabIndex={-1} className="text-lg font-semibold text-foreground outline-none">
      {children}
    </h2>
  );
}

function Screen({ children, actions }: { children: ReactNode; actions: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <div className="space-y-3">{children}</div>
      <div className="mt-auto space-y-2 pt-4">{actions}</div>
    </div>
  );
}

export function ReturnFlow({ customerName, order, creativeName, confidence, colours, maxLaptopIn, bagHeightCm, bagWidthCm, aside }: Props) {
  const [s, dispatch] = useReducer(reducer, initialState);
  const [log, setLog] = useState<SessionEntry[]>([]);
  const [laptopSize, setLaptopSize] = useState<number | null>(null);
  const [returnedText, setReturnedText] = useState<string | null>(null);
  const lastFocusKey = useRef<string | null>(null);

  // Move focus to the new heading when the screen changes, without scrolling the page.
  const focusKey = `${s.step}|${laptopSize ?? ""}`;
  useEffect(() => {
    if (lastFocusKey.current === null) {
      lastFocusKey.current = focusKey;
      return;
    }
    if (lastFocusKey.current === focusKey) return;
    lastFocusKey.current = focusKey;
    document.querySelector<HTMLElement>("[data-flow-heading]")?.focus({ preventScroll: true });
  }, [focusKey]);

  const picked = order.items.filter((i) => s.selected.includes(i.id));
  const itemsText = picked.length ? picked.map((i) => i.colour).join(" + ") + " " + order.items[0].name : null;
  const reasonText = s.reason ? (s.reason === "other" ? `Other: ${s.otherText.trim() || "..."}` : REASON_LABEL[s.reason]) : null;
  const stepNumber = STEP_ORDER.indexOf(s.step) + 1;
  const first = picked[0];
  const truth = first ? colours.find((c) => c.name === first.colour) : undefined;
  // A colour the customer is returning is not offered as an exchange.
  const otherColours = colours.filter((c) => !picked.some((p) => p.colour === c.name));
  const pickup = () => finish("pickup", "Pickup booked for tomorrow, 10am to 2pm.");
  const itemLabel = (i: { colour: string; name: string }) => `${i.colour} ${i.name}`;

  function finish(outcome: Outcome, detail: string, returned?: string) {
    dispatch({ type: "resolve", outcome, detail });
    setReturnedText(returned ?? null);
    setLog((l) => [{ n: l.length + 1, items: returned ?? itemsText ?? "", reason: reasonText ?? "", outcome }, ...l]);
  }
  function back() {
    setLaptopSize(null);
    dispatch({ type: "back" });
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[375px_minmax(0,1fr)]">
      <PhoneFrame
        title={`Return order ${order.id}`}
        stepNumber={stepNumber}
        stepCount={STEP_ORDER.length}
        onBack={s.step === "reason" || s.step === "help" ? back : undefined}
      >
        {s.step === "items" ? (
          <Screen
            actions={
              <Button className={primaryCls} size="lg" disabled={s.selected.length === 0} onClick={() => dispatch({ type: "to_reason" })}>
                Continue
              </Button>
            }
          >
            <Heading>Hi {customerName}, what do you want to return?</Heading>
            <p className="text-sm text-muted-foreground">Delivered {order.delivered}. Pick one or both.</p>
            <ul className="space-y-2">
              {order.items.map((i) => {
                const on = s.selected.includes(i.id);
                return (
                  <li key={i.id}>
                    <button type="button" aria-pressed={on} onClick={() => dispatch({ type: "toggle", id: i.id })} className={`${choiceCls} ${on ? "border-primary ring-1 ring-primary" : ""}`}>
                      <BagIcon hex={i.hex} name={i.colour} />
                      <span className="flex-1">
                        <span className="block font-medium text-foreground">{i.name}</span>
                        <span className="text-muted-foreground">
                          {i.colour}, {inr(i.price)}
                        </span>
                      </span>
                      {on ? <Check className="size-4 text-primary" aria-hidden="true" /> : null}
                    </button>
                  </li>
                );
              })}
            </ul>
            {s.selected.length === order.items.length ? (
              <p className="flex gap-2 rounded-lg bg-muted p-3 text-sm text-foreground">
                <Lightbulb className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                You bought two colours. Planning to keep one? Tell us next and we will book a single pickup.
              </p>
            ) : null}
          </Screen>
        ) : null}

        {s.step === "reason" ? (
          <Screen
            actions={
              <Button className={primaryCls} size="lg" disabled={!reasonReady(s)} onClick={() => dispatch({ type: "to_help" })}>
                Continue
              </Button>
            }
          >
            <Heading>What went wrong?</Heading>
            <p className="text-sm text-muted-foreground">Pick the closest one. It helps us fix it for the next customer.</p>
            <div role="group" aria-label="Reason for return" className="space-y-2">
              {REASON_CHOICES.map((r) => {
                const on = s.reason === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => dispatch({ type: "pick_reason", reason: r.id })}
                    className={`${choiceCls} ${on ? "border-primary ring-1 ring-primary" : ""}`}
                  >
                    <span className={`grid size-4 shrink-0 place-items-center rounded-full border ${on ? "border-primary bg-primary" : "border-border"}`}>
                      {on ? <span className="size-1.5 rounded-full bg-primary-foreground" /> : null}
                    </span>
                    {r.label}
                  </button>
                );
              })}
            </div>
            {s.reason === "other" ? (
              <div>
                <label htmlFor="other-reason" className="text-sm font-medium text-foreground">
                  Tell us in a few words
                </label>
                <Textarea id="other-reason" value={s.otherText} onChange={(e) => dispatch({ type: "other_text", text: e.target.value })} className="mt-1 min-h-16" maxLength={200} />
                {s.otherText.trim().length < OTHER_MIN_CHARS ? <p className="mt-1 text-xs text-muted-foreground">At least {OTHER_MIN_CHARS} characters.</p> : null}
              </div>
            ) : null}
          </Screen>
        ) : null}

        {s.step === "help" && s.reason === "laptop_fit" ? (
          laptopSize === null ? (
            <Screen actions={null}>
              <Heading>What size is your laptop?</Heading>
              <p className="text-sm text-muted-foreground">The bag takes laptops up to {maxLaptopIn} inch. Pick yours and we will check.</p>
              <div role="group" aria-label="Laptop size" className="flex flex-wrap gap-2">
                {LAPTOP_SIZES.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    aria-pressed={false}
                    onClick={() => setLaptopSize(sz)}
                    className="rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {sz}&quot;
                  </button>
                ))}
              </div>
            </Screen>
          ) : laptopFit(laptopSize, maxLaptopIn) === "no" ? (
            <Screen
              actions={
                <>
                  <Button className={primaryCls} size="lg" onClick={pickup}>
                    Book pickup
                  </Button>
                  <Button className="w-full" size="lg" variant="ghost" onClick={() => setLaptopSize(null)}>
                    Pick a different size
                  </Button>
                </>
              }
            >
              <Heading>Sorry, a {laptopSize}&quot; laptop will not fit</Heading>
              <p className="text-sm text-muted-foreground">
                The bag takes laptops up to {maxLaptopIn} inch, so a {laptopSize}&quot; laptop is too big for it. We can book a pickup.
              </p>
            </Screen>
          ) : (
            <Screen
              actions={
                <>
                  <Button className={primaryCls} size="lg" onClick={() => finish("kept_fit", "Great, you are keeping it. No pickup needed.")}>
                    That solved it
                  </Button>
                  <Button className="w-full" size="lg" variant="outline" onClick={pickup}>
                    Still return
                  </Button>
                </>
              }
            >
              <Heading>Your {laptopSize}&quot; laptop goes in the rear padded compartment</Heading>
              <p className="text-sm text-muted-foreground">The bag takes laptops up to {maxLaptopIn} inch. Here is how it goes in.</p>
              <LaptopVideoPlaceholder laptopIn={laptopSize} />
            </Screen>
          )
        ) : null}

        {s.step === "help" && s.reason === "smaller" ? (
          <Screen
            actions={
              <>
                <Button className={primaryCls} size="lg" onClick={() => finish("exchange", "Exchange for the Voyager 40L booked. We swap it on delivery.")}>
                  Exchange for Voyager 40L
                </Button>
                <Button className="w-full" size="lg" variant="outline" onClick={pickup}>
                  Return it anyway
                </Button>
              </>
            }
          >
            <Heading>Here is the real size</Heading>
            <p className="text-sm text-muted-foreground">The Commuter 28L is {bagHeightCm} cm tall. Need more room? The Voyager 40L is bigger.</p>
            <PersonWithBag
              bagHeightCm={bagHeightCm}
              bagWidthCm={bagWidthCm}
              hex={first?.hex}
              className="h-[290px] w-auto"
              label={`Illustration: a 165 cm person wearing the ${bagHeightCm} cm bag, seen from the back, drawn to scale`}
            />
          </Screen>
        ) : null}

        {s.step === "help" && s.reason === "colour" ? (
          <Screen
            actions={
              <>
                {otherColours.map((c) => (
                  <Button key={c.id} className="w-full justify-start" size="lg" variant="outline" onClick={() => finish("exchange", `Exchange for ${c.name} booked. We swap it on delivery.`)}>
                    <Swatch hex={c.hex} name={c.name} size={18} />
                    Exchange for {c.name}
                  </Button>
                ))}
                <Button className="w-full" size="lg" variant="outline" onClick={pickup}>
                  Return it anyway
                </Button>
              </>
            }
          >
            <Heading>The colour in daylight</Heading>
            {first && truth ? (
              <div className="rounded-xl border border-border p-4 text-center">
                <div className="mx-auto size-28 rounded-2xl border border-black/10" style={{ backgroundColor: first.hex }} role="img" aria-label={`${first.colour} in daylight`} />
                <p className="mt-2 text-sm font-medium text-foreground">
                  {first.colour}: {truth.trueDescription}
                </p>
                <p className="text-xs text-muted-foreground">Daylight, no filter</p>
              </div>
            ) : null}
            {otherColours.length > 0 ? <p className="text-sm text-muted-foreground">Prefer another colour? We can swap it.</p> : null}
          </Screen>
        ) : null}

        {s.step === "help" && s.reason === "bracketing" ? (
          picked.length === 2 ? (
            <Screen
              actions={
                <>
                  {picked.map((keep, idx) => {
                    const ret = picked.find((p) => p.id !== keep.id) ?? keep;
                    return (
                      <Button
                        key={keep.id}
                        className={idx === 0 ? primaryCls : "w-full"}
                        size="lg"
                        variant={idx === 0 ? "default" : "outline"}
                        onClick={() =>
                          finish("keep_one", `Keeping ${keep.colour}. One pickup for ${ret.colour} scheduled for tomorrow, 10am to 2pm.`, itemLabel(ret))
                        }
                      >
                        Keep {keep.colour}, return {ret.colour}
                      </Button>
                    );
                  })}
                  <Button className="w-full" size="lg" variant="outline" onClick={pickup}>
                    Return both
                  </Button>
                </>
              }
            >
              <Heading>Which colour do you keep?</Heading>
              <p className="text-sm text-muted-foreground">Keep your favourite and send the other back. We will schedule a single pickup.</p>
              <div className="flex justify-center gap-4 py-4">
                {picked.map((i) => (
                  <BagIcon key={i.id} hex={i.hex} name={i.colour} />
                ))}
              </div>
            </Screen>
          ) : (
            <Screen
              actions={
                <Button className={primaryCls} size="lg" onClick={pickup}>
                  Book pickup
                </Button>
              }
            >
              <Heading>Book your pickup</Heading>
              <p className="text-sm text-muted-foreground">You picked one item to return, so there is nothing to keep from this order. We will schedule a pickup.</p>
            </Screen>
          )
        ) : null}

        {s.step === "help" && (s.reason === "damaged" || s.reason === "other") ? (
          <Screen
            actions={
              <Button className={primaryCls} size="lg" onClick={pickup}>
                Book pickup
              </Button>
            }
          >
            <Heading>{s.reason === "damaged" ? "We are sorry about that" : "Thanks for telling us"}</Heading>
            <p className="text-sm text-muted-foreground">
              {s.reason === "damaged"
                ? "A photo of the damage helps us sort it with the courier. Photo upload is mocked in this demo."
                : "We have noted it. Nothing more to ask."}
            </p>
          </Screen>
        ) : null}

        {s.step === "done" && s.outcome ? (
          <Screen
            actions={
              <Button className="w-full" variant="outline" size="lg" onClick={() => {
                  setLaptopSize(null);
                  setReturnedText(null);
                  dispatch({ type: "restart" });
                }}>
                <RotateCcw aria-hidden="true" />
                Start over
              </Button>
            }
          >
            <div className="flex flex-col items-center pt-6 text-center">
              <span className={`grid size-14 place-items-center rounded-full ${SAVED[s.outcome] ? "bg-good-soft text-good" : "bg-muted text-foreground"}`}>
                <CheckCircle2 className="size-7" aria-hidden="true" />
              </span>
              <div className="mt-4"><Heading>{OUTCOME_LABEL[s.outcome]}</Heading></div>
              <p className="mt-1 text-sm text-muted-foreground">{s.detail}</p>
              <p className="mt-3 text-xs text-muted-foreground">
                Order {order.id}. Reason saved: {reasonText}.
              </p>
            </div>
          </Screen>
        ) : null}
      </PhoneFrame>

      <div className="space-y-4">
        <DataCapturedPanel
          orderId={order.id}
          items={returnedText ?? itemsText}
          reason={s.reason && reasonReady(s) ? reasonText : null}
          outcome={s.outcome}
          source={`${order.discountCode} → ${creativeName}`}
          confidence={confidence}
          log={log}
        />
        {aside}
      </div>
    </div>
  );
}
