"use client";

import { useTranslations } from "next-intl";
import { useMemo, useState, useTransition } from "react";
import type { AccessList as AccessListData } from "@/modules/access/service";

type Outcome = { ok: boolean };

/**
 * Admin Access: the Direction switch, then every person with Enable / Block.
 * Hundreds of people: dense rows and a search box instead of cards.
 */
export function AccessList({
  access,
  setPerson,
  setDirection,
}: {
  access: AccessListData;
  setPerson: (personId: string, allowed: boolean) => Promise<Outcome>;
  setDirection: (allowed: boolean) => Promise<Outcome>;
}) {
  const t = useTranslations("AdminAccess");
  const [query, setQuery] = useState("");
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  const shown = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return q
      ? access.people.filter((p) =>
          p.displayName.toLocaleLowerCase().includes(q),
        )
      : access.people;
  }, [access.people, query]);
  const grantedCount = access.people.filter((p) => p.granted).length;

  const run = (change: () => Promise<Outcome>) =>
    startTransition(async () => {
      const outcome = await change();
      setFailed(!outcome.ok);
    });

  const row = (
    key: string,
    name: string,
    granted: boolean,
    toggle: () => Promise<Outcome>,
  ) => (
    <article
      key={key}
      className="dense-row md:!grid-cols-[minmax(0,1fr)_auto_auto]"
      aria-label={name}
      data-testid="access-row"
    >
      <div className="dense-name">
        <span className="font-medium">{name}</span>
      </div>
      <span
        className={
          granted
            ? "w-fit rounded-full bg-status-done-bg px-2.5 py-0.5 text-xs text-status-done"
            : "w-fit rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground"
        }
      >
        {granted ? t("granted") : t("blocked")}
      </span>
      <button
        type="button"
        className="button-outline"
        disabled={pending}
        onClick={() => run(toggle)}
      >
        {granted ? t("revoke") : t("grant")}
      </button>
    </article>
  );

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted-foreground">{t("peopleAlways")}</p>
      {failed ? (
        <p role="alert" className="text-sm text-destructive">
          {t("error")}
        </p>
      ) : null}
      <div className="dense-list">
        {row("direction", t("direction"), access.directionGranted, () =>
          setDirection(!access.directionGranted),
        )}
      </div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2>{t("people")}</h2>
        <span className="text-sm text-muted-foreground">
          {t("summary", { granted: grantedCount, total: access.people.length })}
        </span>
      </div>
      <input
        type="search"
        className="control max-w-sm"
        placeholder={t("search")}
        aria-label={t("search")}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {shown.length ? (
        <div className="dense-list">
          {shown.map((p) =>
            row(p.id, p.displayName, p.granted, () =>
              setPerson(p.id, !p.granted),
            ),
          )}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">{t("noMatch")}</p>
      )}
    </div>
  );
}
