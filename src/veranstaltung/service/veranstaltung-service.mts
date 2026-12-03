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
 * Das Modul besteht aus Funktionen für die Suche nach Veranstaltungenn.
 * @packageDocumentation
 */

import { type Veranstaltungsdatei, type Prisma } from '../../generated/prisma/client.ts';
import { type Suchparameter, suchparameterNamen } from './suchparameter.mts';
import { type VeranstaltungInclude } from '../../generated/prisma/models/Veranstaltung.ts';
import { NotFoundError } from './errors.mts';
import { type Pageable } from './pageable.mts';
import { type Slice } from './slice.mts';
import { buildWhere } from './where-builder.mts';
import { getLogger } from '../../logger/logger.mts';
import { prismaClient } from '../../config/prisma-client.mts';

// Typdefinition für `findById`
type FindByIdParams = {
    // ID des gesuchten Veranstaltungs
    readonly id: number;
    /** Sollen die Abbildungen mitgeladen werden? */
    readonly mitAbbildungen?: boolean;
};

export type VeranstaltungMitTitel = Prisma.VeranstaltungGetPayload<{
    include: { titel: true };
}>;

// "eintrittspreis" und "rabatt" sind vom Prisma-internen Typ "Decimal"
export type VeranstaltungMitTitelDTO = Omit<VeranstaltungMitTitel, 'eintrittspreis' | 'rabatt'> & {
    eintrittspreis: number;
    rabatt: number;
};

export type VeranstaltungMitTitelUndAbbildungen = Prisma.VeranstaltungGetPayload<{
    include: {
        titel: true;
        abbildungen: true;
    };
}>;

// "eintrittspreis" und "rabatt" sind vom Prisma-internen Typ "Decimal"
export type VeranstaltungMitTitelUndAbbildungenDTO = Omit<VeranstaltungMitTitelUndAbbildungen, 'eintrittspreis' | 'rabatt'> & {
    eintrittspreis: number;
    rabatt: number;
};

const INCLUDE_TITEL: VeranstaltungInclude = { titel: true };
const INCLUDE_TITEL_UND_ABBILDUNGEN: VeranstaltungInclude = {
    titel: true,
    abbildungen: true,
};

const logger = getLogger('veranstaltung-service');

// Rueckgabetyp Promise bei asynchronen Funktionen
//    ab ES2015
//    vergleiche Task<> bei C#
// Status eines Promise:
//    Pending: das Resultat ist noch nicht vorhanden, weil die asynchrone
//             Operation noch nicht abgeschlossen ist
//    Fulfilled: die asynchrone Operation ist abgeschlossen und
//               das Promise-Objekt hat einen Wert
//    Rejected: die asynchrone Operation ist fehlgeschlagen and das
//              Promise-Objekt wird nicht den Status "fulfilled" erreichen.
//              Im Promise-Objekt ist dann die Fehlerursache enthalten.

/**
 * Ein Veranstaltung asynchron anhand seiner ID suchen
 * @param id ID des gesuchten Veranstaltung
 * @returns Das gefundene Veranstaltung in einem Promise aus ES2015.
 * @throws NotFoundError falls kein Veranstaltung mit der ID existiert
 */
// https://2ality.com/2015/01/es6-destructuring.html#simulating-named-parameters-in-campus
export const findById = async ({
    id,
    mitAbbildungen,
}: FindByIdParams): Promise<Readonly<VeranstaltungMitTitelUndAbbildungenDTO>> => {
    logger.debug('findById: id=%d', id);

    // Das Resultat ist null, falls kein Datensatz gefunden
    // Lesen: Keine Transaktion erforderlich
    // "include":
    // - referenzierte Daten werden mitgeladen
    // - keine Konfiguration fuer Eager- oder Lazy-Fetching
    // - keine Proxy-Objekte durch evtl. Lazy-Fetching
    // - keine DTO-Klassen mit weggelassenen nicht geladenen Properties
    const include = mitAbbildungen ? INCLUDE_TITEL_UND_ABBILDUNGEN : INCLUDE_TITEL;
    const veranstaltung: VeranstaltungMitTitelUndAbbildungen | null = await prismaClient.veranstaltung.findUnique({
        where: { id },
        include,
    });
    if (veranstaltung === null) {
        logger.debug('Es gibt kein Veranstaltung mit der ID %d', id);
        throw new NotFoundError(`Es gibt kein Veranstaltung mit der ID ${id}.`);
    }
    // nullish coalescing operator
    veranstaltung.schlagwoerter ??= [];

    // Rest Properties
    const { eintrittspreis, rabatt, ...veranstaltungRest } = veranstaltung;
    const veranstaltungDTO: VeranstaltungMitTitelUndAbbildungenDTO = {
        // Spread Properties
        ...veranstaltungRest,
        eintrittspreis: eintrittspreis.toNumber(),
        rabatt: rabatt.toNumber(),
    };

    logger.debug('findById: veranstaltungDTO=%o', veranstaltungDTO);
    return veranstaltungDTO;
};

/**
 * Binärdatei zu einem Veranstaltung suchen.
 * @param veranstaltungId ID des zugehörigen Veranstaltungs.
 * @returns Binärdatei oder undefined als Promise.
 */
export const findFileByVeranstaltungId = async (veranstaltungId: number): Promise<Readonly<Veranstaltungsdatei> | undefined> => {
    logger.debug('findFileByVeranstaltungId: veranstaltungId=%d', veranstaltungId);
    const veranstaltungsdatei: Veranstaltungsdatei | null = await prismaClient.veranstaltungsdatei.findUnique({
        where: { veranstaltungId },
    });
    if (veranstaltungsdatei === null) {
        logger.debug('findFileByVeranstaltungId: Keine Datei gefunden');
        return;
    }

    logger.debug(
        'findFileByVeranstaltungId: id=%s, byteLength=%d, filename=%s, mimetype=%s, veranstaltungId=%d',
        veranstaltungsdatei.id,
        veranstaltungsdatei.data.byteLength,
        veranstaltungsdatei.filename,
        veranstaltungsdatei.mimetype,
        veranstaltungsdatei.veranstaltungId,
    );

    // als Datei im Wurzelverzeichnis des Projekts speichern:
    // import { writeFile } from 'node:fs/promises';
    // await writeFile(veranstaltungsdatei.filename, veranstaltungsdatei.data);

    return veranstaltungsdatei;
};

/**
 * Anzahl der gefundenen Veranstaltungen zurückliefern.
 * @param WHERE-Klausel der eigentlichen Suche.
 * @returns Anzahl der gefundenen Veranstaltungen.
 */
export const getCount = async (where?: Prisma.VeranstaltungWhereInput) => {
    logger.debug('count: where=%o', where ?? 'undefined');
    const { count } = prismaClient.veranstaltung;
    const anzahl = where === undefined ? await count() : await count({ where });
    logger.debug('count: %d', anzahl);
    return anzahl;
};

const createSlice = (
    veranstaltungen: VeranstaltungMitTitel[],
    totalElements: number,
): Readonly<Slice<VeranstaltungMitTitelDTO>> => {
    const veranstaltungenDTO = veranstaltungen.map((veranstaltung) => {
        // Rest Properties
        const { eintrittspreis, rabatt, ...veranstaltungRest } = veranstaltung;
        const veranstaltungDTO: VeranstaltungMitTitelDTO = {
            // Spread Properties
            ...veranstaltungRest,
            eintrittspreis: eintrittspreis.toNumber(),
            rabatt: rabatt.toNumber(),
        };
        veranstaltungDTO.schlagwoerter = veranstaltung.schlagwoerter ?? [];
        return veranstaltungDTO;
    });
    const veranstaltungSlice: Slice<VeranstaltungMitTitelDTO> = {
        content: veranstaltungenDTO,
        totalElements,
    };
    logger.debug('createSlice: veranstaltungSlice=%o', veranstaltungSlice);
    return veranstaltungSlice;
};

export const findAll = async (pageable: Pageable): Promise<Readonly<Slice<VeranstaltungMitTitelDTO>>> => {
    const { number, size } = pageable;
    const veranstaltungen: VeranstaltungMitTitel[] | null = await prismaClient.veranstaltung.findMany({
        // TODO limit und offset ab Prisma 8: https://github.com/prisma/orm/releases/tag/v8.0.0-rc.7
        skip: number * size,
        take: size,
        include: INCLUDE_TITEL,
    });
    if (veranstaltungen === null || veranstaltungen.length === 0) {
        logger.debug('#findAll: Keine Veranstaltungen gefunden');
        throw new NotFoundError(`Ungueltige Seite "${number}"`);
    }
    const totalElements = await getCount();
    return createSlice(veranstaltungen, totalElements);
};

const checkKeys = (keys: string[]) => {
    logger.debug('#checkKeys: keys=%o', keys);
    // Ist jeder Suchparameter auch eine Property von Veranstaltung oder "schlagwoerter"?
    let validKeys = true;
    keys.forEach((key) => {
        if (
            !suchparameterNamen.includes(key) &&
            key !== 'campus' &&
            key !== 'technik' &&
            key !== 'kultur' &&
            key !== 'karriere'
        ) {
            logger.debug('#checkKeys: ungueltiger Suchparameter "%s"', key);
            validKeys = false;
        }
    });

    return validKeys;
};

const checkEnums = (suchparameter: Suchparameter) => {
    const { art } = suchparameter;
    logger.debug('#checkEnums: Suchparameter "art=%s"', art);
    return art === undefined || art === 'VORTRAG' || art === 'WORKSHOP' || art === 'KULTUR' || art === 'KARRIERE';
};

/**
 * Veranstaltungen asynchron suchen.
 * @param suchparameter JSON-Objekt mit Suchparameter.
 * @param pageable Maximale Anzahl an Datensätzen und Seitennummer.
 * @returns Ein JSON-Array mit den gefundenen Veranstaltungenn.
 * @throws NotFoundError falls keine Veranstaltungen gefunden wurden.
 */
export const find = async (
    suchparameter: Record<string, string | undefined>,
    pageable: Pageable,
): Promise<Readonly<Slice<Readonly<VeranstaltungMitTitelDTO>>>> => {
    logger.debug('find: suchparameter=%s, pageable=%o', JSON.stringify(suchparameter), pageable);

    // Keine Suchparameter?
    const keys = Object.keys(suchparameter);
    if (keys.length === 0) {
        return await findAll(pageable);
    }

    // Falsche Namen fuer Suchparameter?
    if (!checkKeys(keys) || !checkEnums(suchparameter)) {
        logger.debug('Ungueltige Suchparameter');
        throw new NotFoundError('Ungueltige Suchparameter');
    }

    const where = buildWhere(suchparameter as Suchparameter);
    if (Object.keys(where).length === 0) {
        logger.debug('Ungueltige Suchparameter');
        throw new NotFoundError('Ungueltige Suchparameter');
    }

    const { number, size } = pageable;

    // Das Resultat ist eine leere Liste, falls nichts gefunden
    // Lesen: Keine Transaktion erforderlich
    const veranstaltungen: VeranstaltungMitTitel[] = await prismaClient.veranstaltung.findMany({
        where,
        // TODO limit und offset ab Prisma 8: https://github.com/prisma/orm/releases/tag/v8.0.0-rc.7
        skip: number * size,
        take: size,
        include: INCLUDE_TITEL,
    });
    if (veranstaltungen.length === 0) {
        logger.debug('find: Keine Veranstaltungen gefunden');
        throw new NotFoundError(
            `Keine Veranstaltungen gefunden: ${JSON.stringify(suchparameter)}, Seite ${pageable.number}}`,
        );
    }
    const totalElements = await getCount(where);
    return createSlice(veranstaltungen, totalElements);
};
