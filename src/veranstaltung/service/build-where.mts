// Copyright (C) 2016 - present Juergen Zimmermann, Hochschule Karlsruhe
//
// This program is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// This program is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with this program. If not, see <https://www.gnu.org/licenses/>.

/**
 * Das Modul besteht aus der Klasse {@linkcode WhereBuilder}.
 * @packageDocumentation
 */

import { type SQLWrapper, and, eq, gte, ilike, lte, sql } from 'drizzle-orm';
import { type Suchparameter, type Veranstaltungsart } from './suchparameter.mts';
import { titelTable, veranstaltungTable } from '../../db/schema.mts';
import { NotFoundError } from './errors.mts';
import { getLogger } from '../../logger/logger.mts';

type Schlagwort = string | boolean | undefined;
const buildSchlagwoerter = ({
    campus,
    technik,
    kultur,
    karriere,
}: {
    campus: Schlagwort;
    technik: Schlagwort;
    kultur: Schlagwort;
    karriere: Schlagwort;
}): ReadonlyArray<string> => {
    const schlagwoerter: string[] = [];
    if (typeof campus === 'boolean' || campus?.toLowerCase() === 'true') {
        schlagwoerter.push('CAMPUS');
    }
    if (typeof technik === 'boolean' || technik?.toLowerCase() === 'true') {
        schlagwoerter.push('TECHNIK');
    }
    if (typeof kultur === 'boolean' || kultur?.toLowerCase() === 'true') {
        schlagwoerter.push('KULTUR');
    }
    if (typeof karriere === 'boolean' || karriere?.toLowerCase() === 'true') {
        schlagwoerter.push('KARRIERE');
    }
    return schlagwoerter;
};

/** Typdefinitionen für die Suche mit der Veranstaltung-ID. */
export type BuildIdParams = {
    /** ID des gesuchten Veranstaltungs. */
    readonly id: number;
    /** Sollen die Abbildungen mitgeladen werden? */
    readonly mitAbbildungen?: boolean;
};

const logger = getLogger('buildWhere', 'func');

/**
 * WHERE-Klausel für die flexible Suche nach Veranstaltungenn bauen.
 * @param suchparameter JSON-Objekt mit Suchparameter. Bei "titel" wird mit
 * einem Teilstring gesucht, bei "bewertung" mit einem Mindestwert, bei "eintrittspreis"
 * mit der Obergrenze.
 * @returns VeranstaltungWhereInput
 */
// "rest properties" ab ES 2018 https://github.com/tc39/proposal-object-rest-spread
// oxlint-disable-next-line max-lines-per-function
export const buildWhere = ({ campus, technik, kultur, karriere, ...restProps }: Suchparameter) => {
    logger.debug(
        'buildWhere: campus=%s, technik=%s, kultur=%s, karriere=%s, restProps=%o',
        campus,
        technik,
        kultur,
        karriere,
        restProps,
    );

    // Beispiel: { titel: 'a', bewertung: 4, eintrittspreis: 22.5, campus: true }
    // wird zu:
    // WHERE titel ILIKE %a% AND bewertung >= 4 AND eintrittspreis <= 22.5 AND schlagwoerter @> '["CAMPUS"]'
    const conditions: SQLWrapper[] = [];

    // Properties vom Typ number, enum, boolean, Date
    // diverse Vergleiche, z.B. Gleichheit, <= (lte), >= (gte)
    Object.entries(restProps).forEach(([key, value]) => {
        switch (key) {
            case 'titel':
                conditions.push(ilike(titelTable.titel, `%${value}%`));
                break;
            case 'veranstaltungsnummer':
                conditions.push(eq(veranstaltungTable.veranstaltungsnummer, value as string));
                break;
            case 'bewertung': {
                const bewertungNumber = Number.parseInt(value as string, 10);
                if (!Number.isNaN(bewertungNumber)) {
                    conditions.push(gte(veranstaltungTable.bewertung, bewertungNumber));
                }
                break;
            }
            case 'eintrittspreis': {
                const eintrittspreisNumber = Number.parseFloat(value as string);
                if (!Number.isNaN(eintrittspreisNumber)) {
                    const condition = lte(veranstaltungTable.eintrittspreis, eintrittspreisNumber);
                    conditions.push(condition);
                }
                break;
            }
            case 'art':
                // enum
                conditions.push(eq(veranstaltungTable.art, value as Veranstaltungsart));
                break;
            case 'anmeldungOffen': {
                let anmeldungOffen = true;
                if (typeof value === 'string') {
                    anmeldungOffen = value.toLowerCase() === 'true';
                } else if (typeof value === 'boolean') {
                    anmeldungOffen = value;
                }
                conditions.push(eq(veranstaltungTable.anmeldungOffen, anmeldungOffen));
                break;
            }
            case 'datum':
                conditions.push(gte(veranstaltungTable.datum, new Date(value as string)));
                break;
            case 'homepage':
                conditions.push(eq(veranstaltungTable.homepage, value as string));
                break;
            default:
                break;
        }
    });

    const schlagwoerter = buildSchlagwoerter({
        campus,
        technik,
        kultur,
        karriere,
    });
    if (schlagwoerter.length > 0) {
        conditions.push(
            sql`${veranstaltungTable.schlagwoerter} @> ${JSON.stringify(schlagwoerter)}::jsonb`,
        );
    }

    if (conditions.length === 0) {
        logger.debug('buildWhere: Ungueltige Suchparameter');
        throw new NotFoundError('Ungueltige Suchparameter');
    }

    const where = and(...conditions);
    logger.debug('buildWhere: <return>');
    return where;
};
