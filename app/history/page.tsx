"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BILL_STORAGE_KEY, SavedSplit, formatMoney } from "@/lib/split";
import { supabase } from "@/lib/supabase";
import { useRequireSession } from "@/lib/useSession";
import NavBar from "../NavBar";
import SetupNotice from "../SetupNotice";

const dateFmt = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export default function HistoryPage() {
  const router = useRouter();
  const { loading, session } = useRequireSession();
  const [splits, setSplits] = useState<SavedSplit[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const userId = session?.user.id;

  useEffect(() => {
    if (!supabase || !userId) return;
    let active = true;
    supabase
      .from("splits")
      .select("id, created_at, title, mode, total_cents, bill, shares")
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setError(error.message);
        else setSplits(data as SavedSplit[]);
      });
    return () => {
      active = false;
    };
  }, [userId]);

  if (!supabase) return <SetupNotice />;
  if (loading || !session) return <main className="wrap muted">Loading…</main>;
  const client = supabase;

  const open = (s: SavedSplit) => {
    localStorage.setItem(BILL_STORAGE_KEY, JSON.stringify(s.bill));
    router.push("/");
  };

  const remove = async (s: SavedSplit) => {
    if (!confirm(`Delete “${s.title || "Untitled split"}” from your history?`)) return;
    const { error } = await client.from("splits").delete().eq("id", s.id);
    if (error) setError(error.message);
    else setSplits((list) => list?.filter((x) => x.id !== s.id) ?? null);
  };

  return (
    <main className="wrap">
      <NavBar email={session.user.email} />

      {error && (
        <p className="warn" role="alert">
          Couldn&apos;t load your history: {error}
        </p>
      )}

      {splits === null && !error && <p className="muted">Loading your splits…</p>}

      {splits?.length === 0 && (
        <section className="card empty">
          <h2>No saved splits yet</h2>
          <p className="muted">
            Work out a bill on the <Link href="/">Split</Link> page and press “Save to history”.
          </p>
        </section>
      )}

      <ul className="history">
        {splits?.map((s) => (
          <li key={s.id} className="card">
            <div className="history-head">
              <div>
                <h2>{s.title || "Untitled split"}</h2>
                <small className="muted">
                  {dateFmt.format(new Date(s.created_at))} ·{" "}
                  {s.mode === "equal" ? "Split evenly" : "Split by item"} · {s.shares.length}{" "}
                  {s.shares.length === 1 ? "person" : "people"}
                </small>
              </div>
              <span className="amt">{formatMoney(s.total_cents)}</span>
            </div>
            <ul className="history-shares">
              {s.shares.map((p) => (
                <li key={p.id}>
                  <span>{p.name}</span>
                  <strong>{formatMoney(p.total)}</strong>
                </li>
              ))}
            </ul>
            <div className="history-actions">
              <button className="secondary inline" onClick={() => open(s)}>
                Open in splitter
              </button>
              <button className="link danger" onClick={() => remove(s)}>
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
