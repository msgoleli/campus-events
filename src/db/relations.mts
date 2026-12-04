import {
    abbildungTable,
    titelTable,
    veranstaltungTable,
    veranstaltungsdateiTable,
} from './schema.mts';
import { defineRelations } from 'drizzle-orm';

export const relations = defineRelations(
    { abbildungTable, titelTable, veranstaltungTable, veranstaltungsdateiTable },
    (relation) => {
        return {
            abbildungTable: {
                veranstaltung: relation.one.veranstaltungTable({
                    from: relation.abbildungTable.veranstaltungId,
                    to: relation.veranstaltungTable.id,
                }),
            },
            titelTable: {
                veranstaltung: relation.one.veranstaltungTable({
                    from: relation.titelTable.veranstaltungId,
                    to: relation.veranstaltungTable.id,
                }),
            },
            veranstaltungTable: {
                abbildungen: relation.many.abbildungTable(),
                titel: relation.one.titelTable(),
                veranstaltungsdatei: relation.one.veranstaltungsdateiTable(),
            },
            veranstaltungsdateiTable: {
                veranstaltung: relation.one.veranstaltungTable({
                    from: relation.veranstaltungsdateiTable.veranstaltungId,
                    to: relation.veranstaltungTable.id,
                }),
            },
        };
    },
);
