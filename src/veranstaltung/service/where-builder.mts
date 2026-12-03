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

import { type Veranstaltungsart, Prisma } from '../../generated/prisma/client.ts';
import { type VeranstaltungWhereInput } from '../../generated/prisma/models/Veranstaltung.ts';
import { type Suchparameter } from './suchparameter.mts';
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
export const buildWhere = ({
    campus,
    technik,
    kultur,
    karriere,
    ...restProps
}: Suchparameter) => {
    logger.debug(
        'build: campus=%s, technik=%s, kultur=%s, karriere=%s, restProps=%o',
        campus,
        technik,
        kultur,
        karriere,
        restProps,
    );

    // Beispiel: { titel: 'a', bewertung: 4, eintrittspreis: 22.5, campus: true }
    // wird zu:
    // WHERE titel ILIKE %a% AND bewertung >= 4 AND eintrittspreis <= 22.5 AND schlagwoerter @> '["CAMPUS"]'
    const where: VeranstaltungWhereInput = {};

    // Properties vom Typ number, enum, boolean, Date
    // diverse Vergleiche, z.B. Gleichheit, <= (lte), >= (gte)
    Object.entries(restProps).forEach(([key, value]) => {
        switch (key) {
            case 'titel':
                where.titel = {
                    // https://www.prisma.io/docs/orm/prisma-client/queries/filtering-and-sorting#filter-on-relations
                    titel: {
                        // https://www.prisma.io/docs/orm/reference/prisma-client-reference#filter-conditions-and-operators
                        contains: value as string,
                        mode: Prisma.QueryMode.insensitive,
                    },
                };
                break;
            case 'veranstaltungsnummer':
                where.veranstaltungsnummer = { equals: value as string };
                break;
            case 'bewertung': {
                const bewertungNumber = Number.parseInt(value as string, 10);
                if (!Number.isNaN(bewertungNumber)) {
                    where.bewertung = { gte: bewertungNumber };
                }
                break;
            }
            case 'eintrittspreis': {
                const eintrittspreisNumber = Number.parseFloat(value as string);
                if (!Number.isNaN(eintrittspreisNumber)) {
                    where.eintrittspreis = { lte: eintrittspreisNumber };
                }
                break;
            }
            case 'art':
                // enum
                where.art = { equals: value as Veranstaltungsart };
                break;
            case 'anmeldungOffen': {
                let anmeldungOffen = true;
                if (typeof value === 'string') {
                    anmeldungOffen = value.toLowerCase() === 'true';
                } else if (typeof value === 'boolean') {
                    anmeldungOffen = value;
                }
                where.anmeldungOffen = { equals: anmeldungOffen };
                break;
            }
            case 'datum':
                where.datum = { gte: new Date(value as string) };
                break;
            case 'homepage':
                where.homepage = { equals: value as string };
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
        // https://www.prisma.io/docs/orm/prisma-client/special-fields-and-types/working-with-json-fields#json-object-arrays
        where.schlagwoerter = { array_contains: schlagwoerter };
    }

    logger.debug('build: where=%o', where);
    return where;
};
