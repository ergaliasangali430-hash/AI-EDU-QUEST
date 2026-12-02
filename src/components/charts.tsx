"use client";
/**
 * Single-series charts (one brand hue, recessive grid, rounded data-ends, hover tooltips).
 * Every chart has a text/table equivalent elsewhere on its page.
 */
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const BRAND = "#6d4aff";
const INK = "rgb(27 22 64 / 0.55)";
const GRID = "rgb(27 22 64 / 0.07)";
const tick = { fill: INK, fontSize: 12, fontWeight: 700 };

function Tip({ active, payload, label, suffix }: { active?: boolean; payload?: { value: number }[]; label?: string; suffix: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl bg-ink px-3 py-2 text-sm font-bold text-white shadow-xl">
      <div className="text-white/60">{label}</div>
      <div>
        {payload[0].value}
        {suffix}
      </div>
    </div>
  );
}

export function ActivityChart({ data, label }: { data: { day: string; value: number }[]; label: string }) {
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }} barCategoryGap={4}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="day" tick={tick} axisLine={false} tickLine={false} interval="preserveStartEnd" />
          <YAxis allowDecimals={false} tick={tick} axisLine={false} tickLine={false} />
          <Tooltip cursor={{ fill: "rgb(109 74 255 / 0.08)" }} content={<Tip suffix={` ${label}`} />} />
          <Bar dataKey="value" fill={BRAND} radius={[4, 4, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Horizontal % bars, e.g. result by topic. */
export function PercentBars({ data }: { data: { name: string; value: number }[] }) {
  return (
    <div className="w-full" style={{ height: Math.max(160, data.length * 44) }}>
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 40, left: 0, bottom: 0 }} barCategoryGap={8}>
          <CartesianGrid horizontal={false} stroke={GRID} />
          <XAxis type="number" domain={[0, 100]} tick={tick} axisLine={false} tickLine={false} unit="%" />
          <YAxis type="category" dataKey="name" width={170} tick={{ ...tick, fill: "#1b1640" }} axisLine={false} tickLine={false} />
          <Tooltip cursor={{ fill: "rgb(109 74 255 / 0.08)" }} content={<Tip suffix="%" />} />
          <Bar dataKey="value" fill={BRAND} radius={[0, 4, 4, 0]} maxBarSize={22} label={{ position: "right", fill: "#1b1640", fontSize: 12, fontWeight: 800, formatter: (v: unknown) => `${v}%` }} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TrendLine({ data, suffix = "%" }: { data: { day: string; value: number | null }[]; suffix?: string }) {
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="day" tick={tick} axisLine={false} tickLine={false} interval="preserveStartEnd" />
          <YAxis domain={[0, 100]} tick={tick} axisLine={false} tickLine={false} />
          <Tooltip cursor={{ stroke: "rgb(27 22 64 / 0.2)" }} content={<Tip suffix={suffix} />} />
          <Line type="monotone" dataKey="value" stroke={BRAND} strokeWidth={2} dot={{ r: 4, fill: BRAND, stroke: "#fff", strokeWidth: 2 }} activeDot={{ r: 6 }} connectNulls />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
