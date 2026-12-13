"use client";

import { useMemo, useSyncExternalStore } from "react";
import { z } from "zod";
import { Itinerary, TripRequest } from "@/lib/itinerary";

/**
 * The last plan, kept in this browser only (localStorage), so a refresh
 * doesn't lose it. Nothing is sent anywhere.
 */
export const SavedPlan = z.object({
  trip: TripRequest,
  itinerary: Itinerary,
});
export type SavedPlan = z.infer<typeof SavedPlan>;

const STORAGE_KEY = "lastPlan";
const CHANGE_EVENT = "saved-plan-change";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function readRaw() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null; // storage blocked (e.g. some private modes)
  }
}

/** The saved plan, or null. The server always renders without one. */
export function useSavedPlan(): SavedPlan | null {
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  return useMemo(() => {
    if (!raw) return null;
    try {
      // Re-check it: an old or edited copy shouldn't break the page.
      const parsed = SavedPlan.safeParse(JSON.parse(raw));
      return parsed.success ? parsed.data : null;
    } catch {
      return null;
    }
  }, [raw]);
}

function write(value: string | null) {
  try {
    if (value === null) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, value);
  } catch {
    // Full or blocked storage: the plan just won't survive a refresh.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function savePlan(plan: SavedPlan) {
  write(JSON.stringify(plan));
}

export function clearSavedPlan() {
  write(null);
}
