import { expect, test } from "@playwright/test";

test("adding and renaming skills keeps every existing skill after reload", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Open character menu" }).click();
  await page.getByRole("button", { name: "New Character", exact: true }).click();

  const agility = page.locator("section").filter({
    has: page.getByRole("heading", { name: "Agility", exact: true }),
  }).last();
  const add = agility.getByRole("button", { name: "+ Add Skill" });
  const names = agility.locator("input[title]");
  await expect(names.first()).toBeVisible();
  const original = await names.evaluateAll(inputs => inputs.map(input => input.getAttribute("title")!));

  await add.click();
  await agility.getByTitle("New Skill", { exact: true }).fill("Acrobatics");

  // Wait for the rename to reach IndexedDB before testing another insertion.
  await page.waitForFunction(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("rqsheet-web");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      const request = db.transaction("characters").objectStore("characters").getAll();
      const characters = await new Promise<Array<{ skills: Array<{ name: string }> }>>((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      return characters[0]?.skills.some(skill => skill.name === "Acrobatics");
    } finally {
      db.close();
    }
  });
  const acrobatics = agility.locator("div.grid").filter({
    has: page.getByRole("button", { name: "Delete Acrobatics", exact: true }),
  }).last();
  await acrobatics.locator('input[inputmode="numeric"]').fill("45");
  await acrobatics.getByRole("checkbox").check();
  await add.click();
  await expect(agility.getByTitle("New Skill", { exact: true })).toBeVisible();
  await page.reload();
  await expect(names).toHaveCount(original.length + 2);
  await expect(acrobatics.locator('input[inputmode="numeric"]')).toHaveValue("45");
  await expect(acrobatics.getByRole("checkbox")).toBeChecked();
  expect(await names.evaluateAll(inputs => inputs.map(input => input.getAttribute("title")!))).toEqual(
    [...original, "Acrobatics", "New Skill"].sort((a, b) => a.localeCompare(b)),
  );
});
