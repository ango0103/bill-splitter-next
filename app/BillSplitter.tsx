"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BILL_STORAGE_KEY as STORAGE_KEY,
  BillState,
  Item,
  Mode,
  Person,
  computeSplit,
  formatMoney,
} from "@/lib/split";
import { supabase } from "@/lib/supabase";
import { useRequireSession } from "@/lib/useSession";
import Link from "next/link";
import NavBar from "./NavBar";
import SetupNotice from "./SetupNotice";

const TIP_PRESETS = ["0", "15", "18", "20"];

let counter = 0;
const newId = () => `${Date.now().toString(36)}-${(counter++).toString(36)}`;

function initialState(): BillState {
  return {
    mode: "equal",
    people: [
      { id: "p1", name: "" },
      { id: "p2", name: "" },
    ],
    subtotal: "",
    items: [],
    tax: "",
    tipPercent: "18",
  };
}

export default function BillSplitter() {
  const [bill, setBill] = useState<BillState>(initialState);
  const [loaded, setLoaded] = useState(false);
  const { loading, session } = useRequireSession();
  const [title, setTitle] = useState("");
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [saveError, setSaveError] = useState("");

  // Restore the last bill from this browser (no account, nothing leaves the device).
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved) setBill({ ...initialState(), ...JSON.parse(saved) });
    } catch {
      /* ignore bad saved data */
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(STORAGE_KEY, JSON.stringify(bill));
  }, [bill, loaded]);

  const result = useMemo(() => computeSplit(bill), [bill]);
  const update = (patch: Partial<BillState>) => setBill((b) => ({ ...b, ...patch }));

  // Any edit after saving means the current bill is no longer the saved one.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSaveState((s) => (s === "saved" || s === "error" ? "idle" : s));
  }, [bill]);

  const save = async () => {
    if (!supabase) return;
    setSaveState("saving");
    const { error } = await supabase.from("splits").insert({
      title: title.trim(),
      mode: bill.mode,
      total_cents: result.total,
      bill,
      shares: result.shares,
    });
    if (error) {
      setSaveError(error.message);
      setSaveState("error");
    } else {
      setTitle("");
      setSaveState("saved");
    }
  };

  // People
  const addPerson = () =>
    setBill((b) => ({ ...b, people: [...b.people, { id: newId(), name: "" }] }));
  const renamePerson = (id: string, name: string) =>
    setBill((b) => ({ ...b, people: b.people.map((p) => (p.id === id ? { ...p, name } : p)) }));
  const removePerson = (id: string) =>
    setBill((b) => ({
      ...b,
      people: b.people.filter((p) => p.id !== id),
      items: b.items.map((it) => ({ ...it, sharedBy: it.sharedBy.filter((x) => x !== id) })),
    }));

  // Items
  const addItem = () =>
    setBill((b) => ({
      ...b,
      items: [...b.items, { id: newId(), name: "", price: "", sharedBy: b.people.map((p) => p.id) }],
    }));
  const updateItem = (id: string, patch: Partial<Item>) =>
    setBill((b) => ({ ...b, items: b.items.map((it) => (it.id === id ? { ...it, ...patch } : it)) }));
  const removeItem = (id: string) =>
    setBill((b) => ({ ...b, items: b.items.filter((it) => it.id !== id) }));
  const toggleSharer = (item: Item, personId: string) =>
    updateItem(item.id, {
      sharedBy: item.sharedBy.includes(personId)
        ? item.sharedBy.filter((x) => x !== personId)
        : [...item.sharedBy, personId],
    });

  const reset = () => {
    if (confirm("Clear this bill and start over?")) setBill(initialState());
  };

  const label = (p: Person, i: number) => p.name.trim() || `Person ${i + 1}`;

  if (!supabase) return <SetupNotice />;
  if (loading || !session) return <main className="wrap muted">Loading…</main>;

  return (
    <main className="wrap">
      <NavBar email={session.user.email}>
        <button className="link" onClick={reset}>
          Start over
        </button>
      </NavBar>

      <div className="grid">
        <div className="col">
          {/* People */}
          <section className="card">
            <h2>Who&apos;s paying?</h2>
            <ul className="list">
              {bill.people.map((p, i) => (
                <li key={p.id} className="row">
                  <input
                    aria-label={`Name of person ${i + 1}`}
                    placeholder={`Person ${i + 1}`}
                    value={p.name}
                    onChange={(e) => renamePerson(p.id, e.target.value)}
                  />
                  <button
                    className="icon"
                    aria-label={`Remove ${label(p, i)}`}
                    onClick={() => removePerson(p.id)}
                    disabled={bill.people.length <= 1}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
            <button className="secondary" onClick={addPerson}>
              + Add person
            </button>
          </section>

          {/* Bill */}
          <section className="card">
            <h2>The bill</h2>
            <div className="seg" role="tablist" aria-label="Split method">
              {(["equal", "items"] as Mode[]).map((m) => (
                <button
                  key={m}
                  role="tab"
                  aria-selected={bill.mode === m}
                  className={bill.mode === m ? "on" : ""}
                  onClick={() => update({ mode: m })}
                >
                  {m === "equal" ? "Split evenly" : "Split by item"}
                </button>
              ))}
            </div>

            {bill.mode === "equal" ? (
              <label className="field">
                <span>Subtotal (before tax &amp; tip)</span>
                <Money label="Subtotal" value={bill.subtotal} onChange={(v) => update({ subtotal: v })} />
              </label>
            ) : (
              <div className="items">
                {bill.items.length === 0 && <p className="muted">No items yet. Add what was ordered.</p>}
                {bill.items.map((it) => (
                  <div key={it.id} className="item">
                    <div className="row">
                      <input
                        aria-label="Item name"
                        placeholder="Item"
                        value={it.name}
                        onChange={(e) => updateItem(it.id, { name: e.target.value })}
                      />
                      <Money label="Item price" value={it.price} onChange={(v) => updateItem(it.id, { price: v })} small />
                      <button className="icon" aria-label="Remove item" onClick={() => removeItem(it.id)}>
                        ×
                      </button>
                    </div>
                    <div className="chips" aria-label="Shared by">
                      {bill.people.map((p, i) => (
                        <button
                          key={p.id}
                          className={`chip ${it.sharedBy.includes(p.id) ? "on" : ""}`}
                          aria-pressed={it.sharedBy.includes(p.id)}
                          onClick={() => toggleSharer(it, p.id)}
                        >
                          {label(p, i)}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                <button className="secondary" onClick={addItem}>
                  + Add item
                </button>
              </div>
            )}

            <label className="field">
              <span>Tax</span>
              <Money label="Tax" value={bill.tax} onChange={(v) => update({ tax: v })} />
            </label>

            <div className="field">
              <span>Tip</span>
              <div className="tips">
                {TIP_PRESETS.map((t) => (
                  <button
                    key={t}
                    className={`chip ${bill.tipPercent === t ? "on" : ""}`}
                    aria-pressed={bill.tipPercent === t}
                    onClick={() => update({ tipPercent: t })}
                  >
                    {t === "0" ? "None" : `${t}%`}
                  </button>
                ))}
                <div className="pct">
                  <input
                    aria-label="Custom tip percent"
                    inputMode="decimal"
                    value={bill.tipPercent}
                    onChange={(e) => update({ tipPercent: e.target.value.replace(/[^0-9.]/g, "") })}
                  />
                  <span>%</span>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Result */}
        <section className="card result" aria-live="polite">
          <h2>Each person pays</h2>
          <ul className="shares">
            {result.shares.map((s) => (
              <li key={s.id}>
                <div className="who">
                  <strong>{s.name}</strong>
                  <small>
                    {formatMoney(s.subtotal)} + {formatMoney(s.tax)} tax + {formatMoney(s.tip)} tip
                  </small>
                </div>
                <span className="amt">{formatMoney(s.total)}</span>
              </li>
            ))}
          </ul>

          {result.unassignedCents > 0 && (
            <p className="warn">
              {formatMoney(result.unassignedCents)} in items isn&apos;t assigned to anyone and is left out.
            </p>
          )}

          <dl className="totals">
            <div>
              <dt>Subtotal</dt>
              <dd>{formatMoney(result.subtotal)}</dd>
            </div>
            <div>
              <dt>Tax</dt>
              <dd>{formatMoney(result.tax)}</dd>
            </div>
            <div>
              <dt>Tip</dt>
              <dd>{formatMoney(result.tip)}</dd>
            </div>
            <div className="grand">
              <dt>Total</dt>
              <dd>{formatMoney(result.total)}</dd>
            </div>
          </dl>
          <div className="save">
            <input
              aria-label="Name this split (optional)"
              placeholder="Name this split (optional)"
              value={title}
              maxLength={80}
              onChange={(e) => setTitle(e.target.value)}
            />
            <button
              className="primary"
              onClick={save}
              disabled={saveState === "saving" || result.total === 0}
            >
              {saveState === "saving" ? "Saving…" : "Save to history"}
            </button>
            {saveState === "saved" && (
              <p className="ok" role="status">
                Saved. <Link href="/history">View history</Link>
              </p>
            )}
            {saveState === "error" && (
              <p className="warn" role="alert">
                Couldn&apos;t save: {saveError}
              </p>
            )}
          </div>
          <p className="muted note">Tax and tip are shared in proportion to what each person ordered. Tip is on the pre-tax subtotal.</p>
        </section>
      </div>
    </main>
  );
}

function Money({
  label,
  value,
  onChange,
  small,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  small?: boolean;
}) {
  return (
    <div className={`money ${small ? "small" : ""}`}>
      <span>$</span>
      <input
        aria-label={label}
        inputMode="decimal"
        placeholder="0.00"
        value={value}
        onChange={(e) => {
          const v = e.target.value.replace(/[^0-9.]/g, "");
          if (/^\d*\.?\d{0,2}$/.test(v)) onChange(v);
        }}
      />
    </div>
  );
}
