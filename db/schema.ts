import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";
export const schools = sqliteTable("schools", {
  id: text("id").primaryKey(),
  version: integer("version").notNull(),
  data: text("data").notNull(),
});
export const sessions = sqliteTable("sessions", {
  hash: text("hash").primaryKey(),
  school: text("school").notNull(),
  user: text("user").notNull(),
  role: text("role").notNull(),
  expires: integer("expires").notNull(),
});
export const codes = sqliteTable("codes", {
  hash: text("hash").primaryKey(),
  school: text("school").notNull(),
  user: text("user").notNull(),
  expires: integer("expires").notNull(),
});
export const limits = sqliteTable("limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  expires: integer("expires").notNull(),
});
