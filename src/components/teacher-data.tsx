"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { backend } from "@/lib/backend";
import type { ClassData, ClassRoom, Profile, TaskSet } from "@/lib/types";

interface TeacherCtx {
  me: Profile;
  classes: ClassRoom[];
  data: Record<string, ClassData>;
  taskSets: TaskSet[];
  ready: boolean;
  reload: () => Promise<void>;
}
const Ctx = createContext<TeacherCtx | null>(null);

export function TeacherDataProvider({ me, children }: { me: Profile; children: React.ReactNode }) {
  const [classes, setClasses] = useState<ClassRoom[]>([]);
  const [data, setData] = useState<Record<string, ClassData>>({});
  const [taskSets, setTaskSets] = useState<TaskSet[]>([]);
  const [ready, setReady] = useState(false);

  const reload = useCallback(async () => {
    const b = backend();
    const [cls, ts] = await Promise.all([b.listClasses(me.id), b.listTaskSets(me.id)]);
    const entries = await Promise.all(cls.map(async (c) => [c.id, await b.getClassData(c.id)] as const));
    setClasses(cls);
    setTaskSets(ts);
    setData(Object.fromEntries(entries));
    setReady(true);
  }, [me.id]);

  useEffect(() => {
    reload();
  }, [reload]);

  return <Ctx.Provider value={{ me, classes, data, taskSets, ready, reload }}>{children}</Ctx.Provider>;
}

export function useTeacher() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useTeacher outside provider");
  return c;
}

/** Class picker persisted between teacher pages. */
export function useSelectedClass() {
  const { classes } = useTeacher();
  const [id, setId] = useState<string | null>(null);
  useEffect(() => {
    const saved = localStorage.getItem("aeq_teacher_class");
    setId(classes.find((c) => c.id === saved)?.id ?? classes[0]?.id ?? null);
  }, [classes]);
  const select = (v: string) => {
    setId(v);
    localStorage.setItem("aeq_teacher_class", v);
  };
  return { cls: classes.find((c) => c.id === id) ?? null, select };
}

export function ClassPicker({ value, onChange }: { value: string | null; onChange: (id: string) => void }) {
  const { classes } = useTeacher();
  if (!classes.length) return null;
  return (
    <select className="input w-auto py-2 font-extrabold" value={value ?? ""} onChange={(e) => onChange(e.target.value)} aria-label="class">
      {classes.map((c) => (
        <option key={c.id} value={c.id}>
          {c.name}
        </option>
      ))}
    </select>
  );
}
