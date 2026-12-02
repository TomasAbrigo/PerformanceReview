import { expect, test } from "@playwright/test";
import { actAsRole } from "./act-as";

test("People edit the insights settings, the server validates, and the change sticks", async ({
  page,
}) => {
  await page.goto("/es/settings/insights");
  await expect(
    page.getByRole("heading", { name: "Configuración de insights" }),
  ).toBeVisible();
  const min = page.getByLabel("Tamaño mínimo de grupo (n)");
  const original = await min.inputValue();
  const changed = original === "7" ? "6" : "7";

  // The server rejects a value that is not a day, and an H1 after the H2.
  await page.getByLabel("Inicio del primer semestre (MM-DD)").fill("13-01");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(
    page.getByText("Ingresá un día válido con formato MM-DD."),
  ).toBeVisible();
  await page.getByLabel("Inicio del primer semestre (MM-DD)").fill("10-01");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(
    page.getByText(
      "El segundo semestre tiene que empezar después del primero.",
    ),
  ).toBeVisible();
  await expect(page.getByText("Cambios guardados.")).toHaveCount(0);

  // A valid change is saved and survives a reload.
  await page.getByLabel("Inicio del primer semestre (MM-DD)").fill("03-29");
  await min.fill(changed);
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("Cambios guardados.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Tamaño mínimo de grupo (n)")).toHaveValue(
    changed,
  );

  // Put it back for the other specs: the form hides "saved" while it submits
  // and shows it again when the server has written, so wait for that cycle
  // (the previous save's message would otherwise pass at once and the test
  // could end before the value is back).
  await page.getByLabel("Tamaño mínimo de grupo (n)").fill(original);
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("Cambios guardados.")).toBeHidden();
  await expect(page.getByText("Cambios guardados.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Tamaño mínimo de grupo (n)")).toHaveValue(
    original,
  );
});

const peopleOnly = [
  ["/es/settings/cycles", /Ciclos de evaluación/],
  ["/es/settings/insights", /Configuración de insights/],
  ["/es/imports/upload", /Subir archivo/],
  ["/es/imports/runs", /Corridas de importación/],
  ["/es/imports/identity", /Cola de identidad/],
  ["/es/data-quality", /Calidad de datos/],
  ["/es/settings/access", /Admin Access/],
] as const;

// Without a person a manager or an employee is not on the Admin Access
// allowlist (#148): the whole app is "Acceso bloqueado". Direction is
// enabled in the e2e database, so it reaches the screen and gets "Sin acceso".
for (const [role, shown, heading] of [
  ["Manager", "Sin persona", "Acceso bloqueado"],
  ["Empleado", "Sin persona", "Acceso bloqueado"],
  ["Dirección", "Dirección", "Sin acceso"],
] as const) {
  test(`${role} gets "Sin acceso" on the People-only screens`, async ({
    page,
  }) => {
    await page.goto("/es");
    await actAsRole(page, role, shown);
    for (const [url] of peopleOnly) {
      await page.goto(url);
      await expect(
        page.getByRole("heading", { name: heading }),
        url,
      ).toBeVisible();
    }
  });
}

test("People reach the People-only screens", async ({ page }) => {
  for (const [url, heading] of peopleOnly) {
    await page.goto(url);
    await expect(
      page.getByRole("heading", { name: heading }).first(),
      url,
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: "Sin acceso" })).toHaveCount(
      0,
    );
  }
});
