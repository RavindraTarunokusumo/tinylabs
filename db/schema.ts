import {sqliteTable,text,integer,real,primaryKey} from "drizzle-orm/sqlite-core";
export const studies=sqliteTable("studies",{id:integer("id").primaryKey(),plan:text("plan").notNull(),created:integer("created").notNull()})
export const events=sqliteTable("events",{id:integer("id").notNull(),phase:text("phase").notNull(),n:integer("n").notNull(),cost:real("cost").notNull(),status:text("status").notNull(),record:text("record").notNull(),created:integer("created").notNull()},t=>[primaryKey({columns:[t.id,t.phase,t.n]})])
