import { expect, test } from "@playwright/test";
import postgres from "postgres";
import { actAsCookie } from "./act-as";
import { e2eDatabaseUrl } from "./database";

/**
 * Admin Access (#148): People enables and blocks who may enter the app. A
 * person of its own, so revoking them never touches what other specs read.
 */
const NAME = "Persona Admin Access E2E";

async function ownPerson(): Promise<string> {
  const sql = postgres(e2eDatabaseUrl(), { max: 1, onnotice: () => {} });
  try {
    const [found] = await sql<{ id: string }[]>`
      select id from person where display_name = ${NAME}`;
    if (found) {
      await sql`delete from app_access_person where person_id = ${found.id}`;
      return found.id;
    }
    const [row] = await sql<{ id: string }[]>`
      insert into person (display_name) values (${NAME}) returning id`;
    return row.id;
  } finally {
    await sql.end();
  }
}

test("People enables and blocks a person; a blocked one sees nothing", async ({
  page,
}) => {
  const personId = await ownPerson();
  const row = page.getByRole("article", { name: NAME });

  // Not on the allowlist: the app is closed, no menu.
  await actAsCookie(page, { personId, role: "employee" });
  await page.goto("/es/goals");
  await expect(page.getByTestId("access-blocked")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Acceso bloqueado" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Admin Access" })).toHaveCount(0);

  // People finds the entry at the end of the menu and enables them.
  await actAsCookie(page, { personId: null, role: "hr" });
  await page.goto("/es");
  await page.getByRole("link", { name: "Admin Access" }).first().click();
  await expect(
    page.getByRole("heading", { name: "Admin Access" }),
  ).toBeVisible();
  await page.getByLabel("Filtrar personas").fill(NAME);
  await expect(row.getByText("Bloqueado")).toBeVisible();
  await row.getByRole("button", { name: "Habilitar" }).click();
  await expect(row.getByText("Habilitado")).toBeVisible();

  await actAsCookie(page, { personId, role: "employee" });
  await page.goto("/es/goals");
  await expect(page.getByTestId("access-blocked")).toHaveCount(0);

  // Blocked again.
  await actAsCookie(page, { personId: null, role: "hr" });
  await page.goto("/es/settings/access");
  await page.getByLabel("Filtrar personas").fill(NAME);
  await row.getByRole("button", { name: "Bloquear" }).click();
  await expect(row.getByText("Bloqueado")).toBeVisible();

  await actAsCookie(page, { personId, role: "employee" });
  await page.goto("/es/goals");
  await expect(page.getByTestId("access-blocked")).toBeVisible();
});
