import { defineRelations } from 'drizzle-orm';
import { abbildungTable, titelTable, veranstaltungTable, veranstaltungsdateiTable } from './schema.mts';

export const relations = defineRelations(
    { abbildungTable, titelTable, veranstaltungTable, veranstaltungsdateiTable },
    (r) => ({
        abbildungTable: {
            veranstaltung: r.one.veranstaltungTable({
                from: r.abbildungTable.veranstaltungId,
                to: r.veranstaltungTable.id,
            }),
        },
        titelTable: {
            veranstaltung: r.one.veranstaltungTable({
                from: r.titelTable.veranstaltungId,
                to: r.veranstaltungTable.id,
            }),
        },
        veranstaltungTable: {
            abbildungen: r.many.abbildungTable(),
            titel: r.one.titelTable(),
            veranstaltungsdatei: r.one.veranstaltungsdateiTable(),
        },
        veranstaltungsdateiTable: {
            veranstaltung: r.one.veranstaltungTable({
                from: r.veranstaltungsdateiTable.veranstaltungId,
                to: r.veranstaltungTable.id,
            }),
        },
    }),
);
