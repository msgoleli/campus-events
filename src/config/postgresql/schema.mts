import { pgSchema, index, integer, jsonb, numeric, text, timestamp, uniqueIndex, varchar, boolean, date, customType } from 'drizzle-orm/pg-core';

const campusEvents = pgSchema('campus_events');

export const veranstaltungsartEnum = campusEvents.enum('Veranstaltungsart', ['VORTRAG', 'WORKSHOP', 'KULTUR', 'KARRIERE']);
export type Veranstaltungsart = (typeof veranstaltungsartEnum.enumValues)[number];

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
    dataType: () => 'bytea',
});

export const veranstaltung = campusEvents.table(
    'veranstaltung',
    {
        id: integer().generatedByDefaultAsIdentity({ startWith: 1000 }).primaryKey(),
        version: integer().notNull().default(0),
        veranstaltungsnummer: varchar('veranstaltungsnummer', { length: 24 }).notNull(),
        bewertung: integer().notNull(),
        art: veranstaltungsartEnum(),
        eintrittspreis: numeric('eintrittspreis', { precision: 8, scale: 2, mode: 'number' }).notNull(),
        rabatt: numeric('rabatt', { precision: 4, scale: 3, mode: 'number' }).notNull().default(0),
        anmeldungOffen: boolean('anmeldung_offen').notNull().default(false),
        datum: date({ mode: 'date' }),
        homepage: text(),
        schlagwoerter: jsonb().$type<string[] | null>(),
        erzeugt: timestamp({ withTimezone: true, precision: 6 }).notNull().defaultNow(),
        aktualisiert: timestamp({ withTimezone: true, precision: 6 }).notNull().defaultNow(),
    },
    (table) => [
        uniqueIndex('veranstaltung_veranstaltungsnummer_key').on(table.veranstaltungsnummer),
        index('veranstaltung_art_datum_idx').on(table.art, table.datum),
    ],
);

export const titel = campusEvents.table(
    'titel',
    {
        id: integer().generatedByDefaultAsIdentity({ startWith: 1000 }).primaryKey(),
        titel: varchar({ length: 120 }).notNull(),
        untertitel: varchar({ length: 160 }),
        veranstaltungId: integer('veranstaltung_id')
            .notNull()
            .references(() => veranstaltung.id, { onDelete: 'cascade' }),
    },
    (table) => [uniqueIndex('titel_veranstaltung_id_key').on(table.veranstaltungId)],
);

export const abbildung = campusEvents.table(
    'abbildung',
    {
        id: integer().generatedByDefaultAsIdentity({ startWith: 1000 }).primaryKey(),
        beschriftung: varchar({ length: 120 }).notNull(),
        contentType: varchar('content_type', { length: 100 }).notNull(),
        veranstaltungId: integer('veranstaltung_id')
            .notNull()
            .references(() => veranstaltung.id, { onDelete: 'cascade' }),
    },
    (table) => [index('abbildung_veranstaltung_id_idx').on(table.veranstaltungId)],
);

export const veranstaltungsdatei = campusEvents.table(
    'veranstaltungsdatei',
    {
        id: integer().generatedByDefaultAsIdentity({ startWith: 1000 }).primaryKey(),
        data: bytea().notNull(),
        filename: varchar({ length: 255 }).notNull(),
        mimetype: varchar({ length: 100 }),
        veranstaltungId: integer('veranstaltung_id')
            .notNull()
            .references(() => veranstaltung.id, { onDelete: 'cascade' }),
    },
    (table) => [uniqueIndex('veranstaltungsdatei_veranstaltung_id_key').on(table.veranstaltungId)],
);

export type VeranstaltungRow = typeof veranstaltung.$inferSelect;
export type TitelRow = typeof titel.$inferSelect;
export type AbbildungRow = typeof abbildung.$inferSelect;
export type VeranstaltungsdateiRow = typeof veranstaltungsdatei.$inferSelect;
