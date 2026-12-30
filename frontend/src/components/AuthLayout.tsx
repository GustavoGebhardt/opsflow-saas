"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import { LanguageButton } from "./ui";

/** A week on the dark panel, bottom to top: shipped, one order waiting, one to confirm. */
const week = ["ss", "sss", "s", "ssss", "ss", "sssw", "sc"];
const tones: Record<string, string> = {
  s: "!bg-ground",
  w: "square-waiting",
  c: "!bg-transparent !shadow-[inset_0_0_0_3px_var(--ground)]",
};

export function AuthLayout({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1fr]">
      <section className="flex flex-col px-4 md:px-8 xl:px-14">
        <div className="flex h-16 items-center justify-between">
          <Link href="/" className="text-[1.0625rem] font-semibold tracking-[-0.03em]">OpsFlow</Link>
          <LanguageButton className="min-h-10 px-3 text-soft hover:text-ink" />
        </div>
        <div className="my-auto w-full max-w-md py-10">{children}</div>
      </section>
      <section className="hidden flex-col justify-end gap-12 overflow-hidden bg-ink p-14 text-paper lg:flex">
        <p className="text-[clamp(3rem,5vw,5rem)] leading-none font-medium tracking-[-0.04em] text-balance">{t("loginHeadline")}</p>
        <div aria-hidden className="grid grid-flow-col grid-cols-7 items-end gap-2.5">
          {week.map((day, index) => (
            <div key={index} className="flex flex-col-reverse gap-2.5">
              {[...day].map((state, position) => (
                <span key={position} className={`square aspect-square !rounded-lg ${tones[state]}`} />
              ))}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
