import { test, expect } from "@playwright/test";
test("Карта, языки, адаптивность и сохранение", async ({ page }) => {
  await page.request.post("/api/demo",{data:{role:"student"}});
  await page.goto("/");
  await expect(page.getByRole("heading",{name:"Вход и регистрация"})).toBeVisible();
  await page.getByRole("button",{name:"Продолжить",exact:true}).click();
  await expect(
    page.getByRole("heading", { name: "Мой учебный путь" }),
  ).toBeVisible();
  await expect(page.locator(".path-stop")).toHaveCount(5);
  await expect(page.locator(".path-stop.locked")).toHaveCount(4);
  expect((await page.request.post("/api/attempts",{data:{aid:"mission-2"}})).status()).toBe(403);
  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
  await page.getByRole("button", { name: "ҚАЗ", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Менің оқу жолым" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "РУС", exact: true }).click();
  await page.screenshot({ path: "outputs/dashboard.png" });
  await page.getByRole("button", { name: "Начать миссию" }).click();
  const plus = page.getByRole("button", { name: "Увеличить" });
  await plus.click();
  await plus.click();
  await page.reload();
  await page.getByRole("button",{name:"Продолжить",exact:true}).click();
  await expect(page.locator(".stepper b")).toHaveText("3");
  await page.getByRole("button", { name: "Запустить" }).click();
  await expect(
    page.getByText("Попробуй ещё раз", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Намекни" }).click();
  await plus.click();
  await page.getByRole("button", { name: "Запустить" }).click();
  await page.getByRole("button", { name: "Завершить миссию" }).click();
  await expect(page.locator(".score")).toHaveText("10 / 10");
  await page.getByRole("button",{name:"К маршруту миссий"}).click();
  await expect(page.locator(".path-stop").nth(1).getByRole("button")).toBeEnabled();
});
test("Учитель назначает миссию, ученик сдаёт, учитель подтверждает", async ({
  page,
}) => {
  await page.request.post("/api/demo",{data:{role:"student"}});
  await page.goto("/");
  await expect(page.getByRole("heading",{name:"Вход и регистрация"})).toBeVisible();
  await page.getByRole("button",{name:"Продолжить",exact:true}).click();
  const switchRole = async (name: string) => {
    await page.locator(".profile").click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name, exact: true })
      .click();
  };
  await switchRole("Учитель");
  await page
    .getByRole("button", { name: "Студия заданий", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Смена костюма", exact: true })
    .click();
  await page.getByLabel("Название", { exact: true }).fill("Проверка костюмов");
  await page.getByRole("button", { name: "Сохранить в библиотеку" }).click();
  const draft = page
    .locator(".panel")
    .filter({ has: page.getByRole("heading", { name: "Проверка костюмов" }) });
  await draft.getByRole("button", { name: "Предпросмотр" }).click();
  const solve = async () => {
    await page.locator(".pick").nth(1).click();
    await page.getByLabel("Замени его командой").selectOption("1");
    await page.getByRole("button", { name: "Запустить" }).click();
  };
  await solve();
  await page.getByRole("button", { name: "Подтвердить предпросмотр" }).click();
  await page.getByLabel("С оценкой").check();
  await draft.getByRole("button", { name: "Опубликовать и назначить" }).click();
  await expect(draft.getByRole("button", { name: "Назначено" })).toBeDisabled();
  await switchRole("Ученик");
  const starters=[{count:4,step:-1,fix:-1},{count:1,step:1,fix:1},{count:5,step:-1,fix:-1},{count:1,step:1,fix:0},{count:1,step:1,fix:2}];
  for(const [n,answer] of starters.entries()){
    const created=await page.request.post("/api/attempts",{data:{aid:"mission-"+(n+1)}});
    expect(created.ok()).toBeTruthy();
    const {result:{id}}=await created.json();
    for(const [action,data] of [["answer",{id,rev:0,answer}],["run",{id,rev:1}],["finish",{id,rev:2}]] as const){
      expect((await page.request.post("/api/"+action,{data})).ok()).toBeTruthy();
    }
  }
  await page
    .locator(".path-stop")
    .filter({ hasText: "Проверка костюмов" })
    .getByRole("button")
    .click();
  await solve();
  await page.getByRole("button", { name: "Завершить миссию" }).click();
  await switchRole("Учитель");
  await page.getByRole("button", { name: "Журнал", exact: true }).click();
  await page.locator("form").filter({hasText:"Проверка костюмов"}).getByRole("button", { name: "Подтвердить оценку" }).click();
  await expect(page.getByText("Подтверждено", { exact: true })).toBeVisible();
});
test("Личный код и восстановление на другом устройстве", async ({
  page,
  browser,
  baseURL,
}) => {
  await page.request.post("/api/demo",{data:{role:"student"}});
  await page.goto("/");
  await expect(page.getByRole("heading",{name:"Вход и регистрация"})).toBeVisible();
  await page.getByRole("button",{name:"Продолжить",exact:true}).click();
  await page.locator(".profile").click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Администратор", exact: true })
    .click();
  await page.getByRole("button", { name: "Управление школой" }).click();
  await page.getByRole("button", { name: "Выдать код" }).first().click();
  const code = await page.locator(".code").innerText();
  const ctx = await browser.newContext({ baseURL });
  const r = await ctx.request.post("/api/redeem", { data: { code } });
  expect(r.ok()).toBe(true);
  expect((await ctx.request.get("/api/state")).ok()).toBe(true);
  expect(
    (await ctx.request.post("/api/redeem", { data: { code } })).status(),
  ).toBe(403);
  await ctx.close();
});
