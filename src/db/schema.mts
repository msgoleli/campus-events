import {
    boolean,
    check,
    customType,
    date,
    foreignKey,
    index,
    integer,
    jsonb,
    numeric,
    pgSchema,
    text,
    timestamp,
    unique,
    varchar,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const campusEventsSchema = pgSchema('campus_events');
export const veranstaltungsart = campusEventsSchema.enum('Veranstaltungsart', [
    'VORTRAG',
    'WORKSHOP',
    'KULTUR',
    'KARRIERE',
]);
export type Veranstaltungsart = (typeof veranstaltungsart.enumValues)[number];

const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => 'bytea' });

export const veranstaltungTable = campusEventsSchema.table(
    'veranstaltung',
    {
        id: integer().primaryKey().generatedByDefaultAsIdentity({ startWith: 1000 }),
        version: integer().default(0).notNull(),
        veranstaltungsnummer: varchar({ length: 24 }).notNull(),
        bewertung: integer().notNull(),
        art: veranstaltungsart(),
        eintrittspreis: numeric({ precision: 8, scale: 2, mode: 'number' }).notNull(),
        rabatt: numeric({ precision: 4, scale: 3, mode: 'number' }).default(0).notNull(),
        anmeldungOffen: boolean('anmeldung_offen').default(false).notNull(),
        datum: date({ mode: 'date' }),
        homepage: text(),
        schlagwoerter: jsonb().$type<string[] | null>(),
        erzeugt: timestamp({ withTimezone: true, precision: 6 }).defaultNow().notNull(),
        aktualisiert: timestamp({ withTimezone: true, precision: 6 }).defaultNow().notNull(),
    },
    (table) => [
        unique('veranstaltung_veranstaltungsnummer_key').on(table.veranstaltungsnummer),
        index('veranstaltung_art_datum_idx').on(table.art, table.datum),
        check(
            'veranstaltung_bewertung_check',
            sql`(${table.bewertung} >= 0 AND ${table.bewertung} <= 5)`,
        ),
        check('veranstaltung_eintrittspreis_check', sql`${table.eintrittspreis} >= 0`),
        check('veranstaltung_rabatt_check', sql`(${table.rabatt} >= 0 AND ${table.rabatt} < 1)`),
    ],
);

export const titelTable = campusEventsSchema.table(
    'titel',
    {
        id: integer().primaryKey().generatedByDefaultAsIdentity({ startWith: 1000 }),
        titel: varchar({ length: 120 }).notNull(),
        untertitel: varchar({ length: 160 }),
        veranstaltungId: integer('veranstaltung_id').notNull(),
    },
    (table) => [
        foreignKey({
            columns: [table.veranstaltungId],
            foreignColumns: [veranstaltungTable.id],
            name: 'titel_veranstaltung_id_fkey',
        }).onDelete('cascade'),
        unique('titel_veranstaltung_id_key').on(table.veranstaltungId),
    ],
);

export const abbildungTable = campusEventsSchema.table(
    'abbildung',
    {
        id: integer().primaryKey().generatedByDefaultAsIdentity({ startWith: 1000 }),
        beschriftung: varchar({ length: 120 }).notNull(),
        contentType: varchar('content_type', { length: 100 }).notNull(),
        veranstaltungId: integer('veranstaltung_id').notNull(),
    },
    (table) => [
        foreignKey({
            columns: [table.veranstaltungId],
            foreignColumns: [veranstaltungTable.id],
            name: 'abbildung_veranstaltung_id_fkey',
        }).onDelete('cascade'),
        index('abbildung_veranstaltung_id_idx').on(table.veranstaltungId),
    ],
);

export const veranstaltungsdateiTable = campusEventsSchema.table(
    'veranstaltungsdatei',
    {
        id: integer().primaryKey().generatedByDefaultAsIdentity({ startWith: 1000 }),
        data: bytea().notNull(),
        filename: varchar({ length: 255 }).notNull(),
        mimetype: varchar({ length: 100 }),
        veranstaltungId: integer('veranstaltung_id').notNull(),
    },
    (table) => [
        foreignKey({
            columns: [table.veranstaltungId],
            foreignColumns: [veranstaltungTable.id],
            name: 'veranstaltungsdatei_veranstaltung_id_fkey',
        }).onDelete('cascade'),
        unique('veranstaltungsdatei_veranstaltung_id_key').on(table.veranstaltungId),
    ],
);
