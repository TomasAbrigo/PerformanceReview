"use client";

import { ShieldOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { IconTile } from "@/components/experience";

/** What a person who is not on the Admin Access allowlist sees. */
export function AccessBlocked() {
  const t = useTranslations("AdminAccess.blockedScreen");
  return (
    <section
      className="flex max-w-xl flex-col gap-3 rounded-xl border border-border bg-card p-6"
      data-testid="access-blocked"
    >
      <IconTile>
        <ShieldOff />
      </IconTile>
      <h1>{t("title")}</h1>
      <p className="text-sm text-muted-foreground">{t("description")}</p>
    </section>
  );
}
