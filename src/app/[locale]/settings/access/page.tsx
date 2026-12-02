import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { HrOnly } from "@/components/access/hr-only";
import { AccessList } from "@/components/admin-access/access-list";
import { PageSkeleton } from "@/components/experience";
import { PageHeader } from "@/components/page-header";
import { groupKicker } from "@/components/page-kicker";
import { db } from "@/db/client";
import { routing } from "@/i18n/routing";
import { listAccess } from "@/modules/access";
import { setDirectionAccessAction, setPersonAccessAction } from "./actions";

async function AdminAccess({ params }: PageProps<"/[locale]/settings/access">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();
  const [t, kicker, access] = await Promise.all([
    getTranslations("AdminAccess"),
    groupKicker("settings"),
    listAccess(db),
  ]);
  return (
    <>
      <PageHeader
        kicker={kicker}
        title={t("title")}
        description={t("description")}
      />
      <AccessList
        access={access}
        setPerson={setPersonAccessAction}
        setDirection={setDirectionAccessAction}
      />
    </>
  );
}

export default function AdminAccessPage(
  props: PageProps<"/[locale]/settings/access">,
) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 p-6 lg:p-10">
      <Suspense fallback={<PageSkeleton />}>
        <HrOnly>
          <AdminAccess {...props} />
        </HrOnly>
      </Suspense>
    </main>
  );
}
