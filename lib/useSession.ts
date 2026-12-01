"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";

type SessionState = { loading: boolean; session: Session | null };

export function useSession(): SessionState {
  const [state, setState] = useState<SessionState>({ loading: supabase !== null, session: null });

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) setState({ loading: false, session: data.session });
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setState({ loading: false, session });
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  return state;
}

/** Same as useSession, but sends signed-out visitors to /login. */
export function useRequireSession(): SessionState {
  const state = useSession();
  const router = useRouter();
  useEffect(() => {
    if (supabase && !state.loading && !state.session) router.replace("/login");
  }, [state.loading, state.session, router]);
  return state;
}
