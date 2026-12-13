"use client";

import { useSyncExternalStore } from "react";
import { Rates } from "@/lib/currency";

export type RatesState =
  | { status: "loading" }
  | { status: "ready"; rates: Rates }
  | { status: "unavailable" };

const LOADING: RatesState = { status: "loading" };

// One fetch per page visit, shared by the calculator and the plan.
let state: RatesState = LOADING;
let started = false;
const listeners = new Set<() => void>();

function load() {
  if (started) return;
  started = true;
  fetch("/api/rates")
    .then((res) => (res.ok ? res.json() : Promise.reject()))
    .then((data) => {
      const parsed = Rates.safeParse(data);
      state = parsed.success
        ? { status: "ready", rates: parsed.data }
        : { status: "unavailable" };
    })
    .catch(() => {
      state = { status: "unavailable" };
      started = false; // let a later visit to the page try again
    })
    .finally(() => listeners.forEach((listener) => listener()));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  load();
  return () => listeners.delete(listener);
}

/** Today's exchange rates from our own GET /api/rates. */
export function useRates(): RatesState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => LOADING,
  );
}
