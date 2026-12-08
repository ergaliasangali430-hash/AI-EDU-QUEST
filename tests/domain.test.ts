import { describe, it, expect } from "vitest";
import { apply, seed, snapshot, upgradeDemo } from "../lib/school";
import { grade, lessons, solved } from "../lib/lessons";
describe("Оценивание", () => {
  it.each([
    [0, 10, 2],
    [17, 20, 5],
    [39, 100, 2],
    [40, 100, 3],
    [64, 100, 3],
    [65, 100, 4],
    [84, 100, 4],
    [85, 100, 5],
  ])("%s из %s → %s", (points, max, mark) =>
    expect(grade(points, max)).toBe(mark),
  );
});
describe("Библиотека", () => {
  for (const l of lessons)
    it("Проверяет решение и обе версии урока " + l.n, () => {
      expect(l.name.every(Boolean)).toBe(true);
      expect(l.hint.every((h) => h.every(Boolean))).toBe(true);
      expect(
        solved(l.n, {
          count: (l.size || 2) - 1,
          step: l.bad ?? -1,
          fix: l.good ?? -1,
        }),
      ).toBe(true);
      expect(solved(l.n, { count: 1, step: -1, fix: -1 })).toBe(false);
    });
});
it("Сохраняет работы при обновлении старого демо", () => {
  const s = seed(true);
  s.assignments = s.assignments.slice(0, 2);
  s.drafts = [];
  expect(upgradeDemo(s)).toBe(true);
  expect(s.assignments).toHaveLength(5);
  expect(upgradeDemo(s)).toBe(false);
  expect(s.attempts).toHaveLength(0);
});
it("Пустая школа, черновик и назначение после предпросмотра", () => {
  expect(seed(false).assignments).toHaveLength(0);
  const s = seed(true),
    u = s.users[1],
    d = apply(s, u, "draft", {
      lesson: 1,
      title: lessons[0].name,
      instruction: lessons[0].goal,
      max: 20,
    }) as { id: string };
  expect(() =>
    apply(s, u, "assign", { id: d.id, classId: "3a", version: 1 }),
  ).toThrow();
  apply(s, u, "preview", { id: d.id, version: 1, answer: { count: 4 } });
  apply(s, u, "assign", { id: d.id, classId: "3a", version: 1, graded: true });
  expect(s.assignments).toHaveLength(6);
});
it("Подтверждение, версия и повтор завершения", () => {
  const s = seed(true),
    u = s.users[0],
    t = s.users[1];
  expect(() => apply(s,u,"attempts",{aid:"mission-2"})).toThrow("missionLocked");
  const first = (apply(s,u,"attempts",{aid:"mission-1"}) as {id:string}).id;
  apply(s,u,"run",{id:first,rev:0});
  apply(s,u,"finish",{id:first,rev:1});
  expect(snapshot(s,u).missionStatus["mission-2"]).toBe("locked");
  const retry = (apply(s,u,"attempts",{aid:"mission-1"}) as {id:string}).id;
  apply(s,u,"answer",{id:retry,rev:0,answer:{count:4,step:-1,fix:-1}});
  apply(s,u,"run",{id:retry,rev:1});
  apply(s,u,"finish",{id:retry,rev:2});
  expect(snapshot(s,u).missionStatus["mission-2"]).toBe("ready");
  const id = (apply(s, u, "attempts", { aid: "mission-2" }) as { id: string }).id;
  apply(s, u, "answer", { id, rev: 0, answer: { count: 1, step: 1, fix: 1 } });
  apply(s, u, "run", { id, rev: 1 });
  apply(s, u, "finish", { id, rev: 2 });
  apply(s, u, "finish", { id, rev: 2 });
  expect(s.grades).toHaveLength(1);
  const g = s.grades[0];
  apply(s, t, "confirm", { id: g.id, rev: 1, attempt: id, mark: 5 });
  expect(g.confirmed).toBe(true);
  expect(() =>
    apply(s, t, "confirm", { id: g.id, rev: 1, attempt: id, mark: 2 }),
  ).toThrow();
  expect(snapshot(s, s.users[3]).grades).toEqual([]);
  expect(snapshot(s, u).drafts).toEqual([]);
});
