import {
  lessons,
  initial,
  grade,
  solved,
  type Answer,
  type Pair,
} from "./lessons";
export type Role = "student" | "teacher" | "admin" | "owner";
export type User = {
  id: string;
  role: Role;
  name: string;
  classes: string[];
  active: boolean;
};
export type Assignment = {
  id: string;
  lesson: number;
  title: Pair;
  instruction: Pair;
  classId: string;
  graded: boolean;
  max: number;
  version: number;
  draft: string;
};
export type Draft = Omit<Assignment, "classId" | "graded" | "draft"> & {
  author: string;
  preview: boolean;
};
export type Attempt = {
  id: string;
  aid: string;
  user: string;
  answer: Answer;
  rev: number;
  errors: number;
  hints: number;
  finished: boolean;
  points: number;
  run: boolean;
  updated: string;
  hintKind?: string;
};
export type Grade = {
  id: string;
  aid: string;
  user: string;
  attempt: string;
  mark: number;
  rev: number;
  confirmed: boolean;
  reason: string;
  date: string;
};
export type School = {
  hosted?: boolean;
  aiUsage?: number;
  events?: { user: string; key: string; action: string; result: any }[];
  demo: boolean;
  name: string;
  classes: { id: string; name: string }[];
  users: User[];
  assignments: Assignment[];
  drafts: Draft[];
  attempts: Attempt[];
  grades: Grade[];
  requests: { id: string; user: string; aid: string; done: boolean }[];
  audit: {
    at: string;
    grade: string;
    mark: number;
    reason: string;
    by: string;
  }[];
  quota: number;
};
export const uid = () => crypto.randomUUID();
export const now = () => new Date().toISOString();
export function seed(demo: boolean): School {
  const s: School = {
    demo,
    name: demo ? "Quest Lab" : "",
    classes: [],
    users: [],
    assignments: [],
    drafts: [],
    attempts: [],
    grades: [],
    requests: [],
    audit: [],
    quota: 100,
  };
  if (demo) {
    s.classes.push({ id: "3a", name: "3А" });
    for (const [role, name] of [
      ["student", "Квестер"],
      ["teacher", "Учитель"],
      ["admin", "Администратор"],
      ["owner", "Владелец"],
    ] as const)
      s.users.push({ id: role, role, name, classes: ["3a"], active: true });
    for (const l of lessons.filter(l=>!l.gradeLevel))
      s.assignments.push({
        id: "mission-" + l.n,
        lesson: l.n,
        title: l.name,
        instruction: l.goal,
        max: 10,
        classId: "3a",
        graded: l.n === 2,
        version: 1,
        draft: "example-" + l.n,
      });
  }
  if (demo) {
    for (const a of s.assignments)
      s.drafts.push({
        id: a.draft,
        lesson: a.lesson,
        title: a.title,
        instruction: a.instruction,
        max: a.max,
        version: 1,
        author: "teacher",
        preview: true,
      });
  }
  return s;
}
export function upgradeDemo(s: School) {
  if (!s.demo) return false;
  let changed = false;
  const sample = seed(true);
  for (const a of sample.assignments) {
    if (!s.assignments.some((x) => x.id === a.id)) {
      s.assignments.push(a);
      changed = true;
    }
  }
  for (const d of sample.drafts) {
    if (!s.drafts.some((x) => x.id === d.id)) {
      s.drafts.push(d);
      changed = true;
    }
  }
  return changed;
}
export class Problem extends Error {
  constructor(
    public status: number,
    public key: string,
  ) {
    super(key);
  }
}
export function need(
  value: unknown,
  status = 422,
  key = "invalid",
): asserts value {
  if (!value) throw new Problem(status, key);
}
export function textField(v: unknown, max = 120) {
  need(typeof v === "string" && v.trim().length && v.trim().length <= max);
  return v.trim();
}
export type MissionStatus = "locked" | "ready" | "started" | "passed";
export function missionStatuses(assignments: Assignment[], attempts: Attempt[]) {
  const open = new Set(attempts.filter(a => !a.finished).map(a => a.aid));
  const best = new Map<string, number>();
  for (const a of attempts) {
    if (a.finished) best.set(a.aid, Math.max(best.get(a.aid) ?? 0, a.points));
  }
  const blocked = new Set<string>();
  const result: Record<string, MissionStatus> = {};
  for (const assignment of assignments) {
    const passed = (best.get(assignment.id) ?? 0) >= assignment.max;
    result[assignment.id] = passed ? "passed" : open.has(assignment.id) ? "started" :
      blocked.has(assignment.classId) ? "locked" : "ready";
    if (!passed) blocked.add(assignment.classId);
  }
  return result;
}
export function snapshot(s: School, u: User) {
  const visible = (c: string) => u.role === "admin" || u.classes.includes(c);
  const as =
    u.role === "owner" ? [] : s.assignments.filter((a) => visible(a.classId));
  const ids = new Set(as.map((a) => a.id));
  const students = s.users.filter(
    (x) => x.active && x.role === "student" && x.classes.some(visible),
  );
  const attempts = s.attempts.filter(
    (a) => ids.has(a.aid) && (u.role !== "student" || a.user === u.id),
  );
  const grades = s.grades.filter(
    (g) => ids.has(g.aid) && (u.role !== "student" || g.user === u.id),
  );
  return {
    role: u.role,
    hosted: !!s.hosted,
    user: u.name,
    demo: s.demo,
    school: s.name,
    classes: u.role === "owner" ? [] : s.classes.filter((c) => visible(c.id)),
    users:
      u.role === "admin"
        ? s.users.filter((x) => x.role !== "owner")
        : u.role === "teacher"
          ? students
          : [],
    assignments: as,
    missionStatus: u.role === "student" ? missionStatuses(as, attempts) : {},
    attempts,
    grades,
    ranks: (u.role==="student"||u.role==="teacher") ? s.classes.filter(c=>visible(c.id)).map(c=>{
      const ids=new Set(as.filter(a=>a.classId===c.id).map(a=>a.id));
      const members=s.users.filter(x=>x.active&&x.role==="student"&&x.classes.includes(c.id));
      const scores=new Map<string,Map<string,Attempt>>();
      for(const a of s.attempts){if(!a.finished||!ids.has(a.aid))continue; const byAssignment=scores.get(a.user)??new Map<string,Attempt>(); scores.set(a.user,byAssignment);const prev=byAssignment.get(a.aid);if(!prev||a.points>prev.points)byAssignment.set(a.aid,a)}
      const rows=members.map(m=>{const work=[...(scores.get(m.id)?.values()??[])];return {id:m.id,name:m.name,points:work.reduce((sum,a)=>sum+a.points,0),done:work.length}}).filter(r=>r.done).sort((a,b)=>b.points-a.points||b.done-a.done);
      const ranked=rows.map((r)=>({...r,place:1+rows.findIndex(x=>x.points===r.points&&x.done===r.done)}));
      return {classId:c.id,total:members.length,rows:u.role==="student"?ranked.filter(row=>row.id===u.id):ranked};
    }):[],
    drafts:
      u.role === "teacher" ? s.drafts.filter((x) => x.author === u.id) : [],
    requests: s.requests.filter(
      (r) => ids.has(r.aid) && (u.role !== "student" || r.user === u.id),
    ),
    overview:
      u.role === "owner"
        ? {
            classes: s.classes.length,
            students: s.users.filter((x) => x.active && x.role === "student")
              .length,
            assignments: s.assignments.length,
            completed: s.attempts.filter((a) => a.finished).length,
            aiUsage: s.aiUsage ?? 0,
            quota: s.quota,
          }
        : null,
  };
}
export type View = ReturnType<typeof snapshot>;
export function apply(s: School, u: User, action: string, b: any) {
  const staff = () => need(u.role === "teacher", 403, "forbidden");
  const admin = () => need(u.role === "admin", 403, "forbidden");
  const myClass = (c: string) => need(u.classes.includes(c), 403, "forbidden");
  const assignment = (id: string) => {
    const a = s.assignments.find((a) => a.id === id);
    need(a, 404, "missing");
    myClass(a.classId);
    return a;
  };
  const attempt = () => {
    const a = s.attempts.find((a) => a.id === b.id);
    need(a && a.user === u.id && u.role === "student", 403, "forbidden");
    assignment(a.aid);
    return a;
  };
  switch (action) {
    case "attempts": {
      need(u.role === "student", 403, "forbidden");
      const item = assignment(b.aid);
      const statuses = missionStatuses(
        s.assignments.filter(a => a.classId === item.classId),
        s.attempts.filter(a => a.user === u.id),
      );
      need(statuses[item.id] !== "locked", 403, "missionLocked");
      let a = s.attempts.find(
        (x) => x.aid === item.id && x.user === u.id && !x.finished,
      );
      if (!a) {
        a = {
          id: uid(),
          user: u.id,
          aid: item.id,
          answer: { ...initial },
          rev: 0,
          errors: 0,
          hints: 0,
          finished: false,
          points: 0,
          run: false,
          updated: now(),
        };
        s.attempts.push(a);
      }
      return { id: a.id };
    }
    case "answer":
    case "run":
    case "finish": {
      const a = attempt();
      if (a.finished && action === "finish") return { id: a.id };
      need(!a.finished && a.rev === b.rev, 409, "conflict");
      const item = assignment(a.aid);
      if (action === "answer") {
        const q = b.answer;
        need(
          q &&
            Number.isInteger(q.count) &&
            q.count >= 1 &&
            q.count <= 9 &&
            Number.isInteger(q.step) &&
            q.step >= -1 &&
            q.step <= 2 &&
            Number.isInteger(q.fix) &&
            q.fix >= -1 &&
            q.fix <= 2,
        );
        a.answer = { count: q.count, step: q.step, fix: q.fix };
        a.run = false;
      } else if (action === "run") {
        a.run = true;
        if (!solved(item.lesson, a.answer)) a.errors++;
      } else {
        need(a.run, 422, "runFirst");
        a.finished = true;
        a.points = solved(item.lesson, a.answer) ? item.max : 0;
        if (
          item.graded &&
          !s.grades.some((g) => g.aid === a.aid && g.user === u.id)
        ) {
          s.grades.push({
            id: uid(),
            aid: a.aid,
            user: u.id,
            attempt: a.id,
            mark: grade(a.points, item.max),
            rev: 1,
            confirmed: false,
            reason: "",
            date: now(),
          });
        }
      }
      a.rev++;
      a.updated = now();
      return { id: a.id };
    }
    case "hint": {
      const a = attempt();
      need(!a.finished);
      need(["hint", "example", "explain"].includes(b.kind));
      a.hints++;
      a.hintKind = b.kind;
      return {
        index:
          b.kind === "example"
            ? 1
            : b.kind === "explain"
              ? 2
              : Math.min(a.hints - 1, 2),
      };
    }
    case "help": {
      const a = attempt();
      if (
        !s.requests.some((x) => x.aid === a.aid && x.user === u.id && !x.done)
      )
        s.requests.push({ id: uid(), aid: a.aid, user: u.id, done: false });
      return {};
    }
    case "helpDone": {
      staff();
      const r = s.requests.find((x) => x.id === b.id);
      need(r);
      assignment(r.aid);
      r.done = true;
      return {};
    }
    case "draft": {
      staff();
      const l = lessons.find((x) => x.n === b.lesson);
      need(l, 422, "topic");
      let d = b.id
        ? s.drafts.find((x) => x.id === b.id && x.author === u.id)
        : undefined;
      if (b.id) need(d, 403, "forbidden");
      const title: Pair = [textField(b.title?.[0]), textField(b.title?.[1])];
      const instruction: Pair = [
        textField(b.instruction?.[0], 600),
        textField(b.instruction?.[1], 600),
      ];
      const max = Number(b.max);
      need(Number.isInteger(max) && max > 0 && max <= 100);
      if (!d) {
        d = {
          id: uid(),
          version: 0,
          author: u.id,
          preview: false,
          lesson: l.n,
          title,
          instruction,
          max,
        };
        s.drafts.push(d);
      }
      Object.assign(d, {
        lesson: l.n,
        title,
        instruction,
        max,
        version: d.version + 1,
        preview: false,
      });
      return { id: d.id };
    }
    case "preview": {
      staff();
      const d = s.drafts.find((x) => x.id === b.id && x.author === u.id);
      need(d && b.version === d.version, 409, "conflict");
      need(solved(d.lesson, b.answer), 422, "practice");
      d.preview = true;
      return {};
    }
    case "assign": {
      staff();
      myClass(b.classId);
      const d = s.drafts.find((x) => x.id === b.id && x.author === u.id);
      need(d && d.preview && b.version === d.version, 422, "previewFirst");
      const existing = s.assignments.find(
        (a) =>
          a.draft === d.id &&
          a.version === d.version &&
          a.classId === b.classId,
      );
      if (existing) return { id: existing.id };
      const a = {
        id: uid(),
        draft: d.id,
        version: d.version,
        classId: b.classId,
        graded: b.graded === true,
        lesson: d.lesson,
        title: d.title,
        instruction: d.instruction,
        max: d.max,
      };
      s.assignments.push(a);
      return { id: a.id };
    }
    case "confirm": {
      staff();
      const g = s.grades.find((x) => x.id === b.id);
      need(g);
      const item = assignment(g.aid);
      need(g.rev === b.rev, 409, "conflict");
      const a = s.attempts.find(
        (x) =>
          x.id === b.attempt &&
          x.finished &&
          x.user === g.user &&
          x.aid === g.aid,
      );
      need(a);
      need(Number.isInteger(b.mark) && b.mark >= 2 && b.mark <= 5);
      const change = b.mark !== grade(a.points, item.max) || g.confirmed;
      const reason = change ? textField(b.reason, 300) : "";
      Object.assign(g, {
        attempt: a.id,
        confirmed: true,
        rev: g.rev + 1,
        mark: b.mark,
        reason,
        date: now(),
      });
      s.audit.push({ at: now(), grade: g.id, mark: g.mark, reason, by: u.id });
      return {};
    }
    case "name": {u.name=textField(b.name,40);return {}}
    case "newClass": {
      staff();need(s.hosted,403,"forbidden");
      const name=textField(b.name,30);need(b.level===3||b.level===4);
      const id=uid();s.classes.push({id,name});u.classes.push(id);
      for(const l of lessons.filter(l=>(l.gradeLevel??3)===b.level))s.assignments.push({id:uid(),lesson:l.n,title:l.name,instruction:l.goal,max:10,classId:id,graded:true,version:1,draft:"starter-"+l.n});
      return {id};
    }
    case "class": {
      admin();
      const name = textField(b.name, 30);
      need(!s.classes.some((c) => c.name === name));
      const id = uid();
      s.classes.push({ id, name });
      return { id };
    }
    case "enroll": {
      admin();
      need(s.classes.some((c) => c.id === b.classId));
      need(b.role === "student" || b.role === "teacher");
      const external = b.role === "teacher" && !s.demo;
      const id = external ? textField(b.authId, 40) : uid();
      if (external)
        need(
          /^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(id) &&
            !s.users.some((x) => x.id === id),
        );
      s.users.push({
        id,
        role: b.role,
        name: textField(b.name, 40),
        classes: [b.classId],
        active: true,
      });
      return { id };
    }
    case "revoke": {
      admin();
      const member = s.users.find(
        (x) => x.id === b.user && ["teacher", "student"].includes(x.role),
      );
      need(member);
      member.active = false;
      return {};
    }
    case "quota": {
      need(u.role === "owner", 403, "forbidden");
      need(Number.isInteger(b.quota) && b.quota >= 0 && b.quota <= 100000);
      s.quota = b.quota;
      return {};
    }
    default:
      throw new Problem(404, "missing");
  }
}
