"use client";

import { useCallback, useSyncExternalStore } from "react";
import { messages, type MessageKey } from "./messages";

export type Locale = "pt-BR" | "en";
export type Translate = (key: MessageKey) => string;

const STORAGE_KEY = "opsflow.locale";
const listeners = new Set<() => void>();

function readLocale(): Locale {
  return localStorage.getItem(STORAGE_KEY) === "en" ? "en" : "pt-BR";
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function toggle() {
  localStorage.setItem(STORAGE_KEY, readLocale() === "en" ? "pt-BR" : "en");
  listeners.forEach((listener) => listener());
}

/** The chosen language lives in localStorage; every component and open tab reads the same value. */
export function useI18n() {
  const locale = useSyncExternalStore<Locale>(subscribe, readLocale, () => "pt-BR");
  const t = useCallback<Translate>((key) => messages[locale][key], [locale]);
  return { locale, t, toggle };
}
