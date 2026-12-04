// oxlint-disable max-lines, max-dependencies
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

import { type Suchparameter, suchparameterNamen } from './suchparameter.mts';
import { VeranstaltungDTO, type VeranstaltungSelect } from './veranstaltung-dto.mts';
import {
    abbildungTable,
    titelTable,
    veranstaltungTable,
    veranstaltungsdateiTable,
} from '../../db/schema.mts';
import { count, eq } from 'drizzle-orm';
import { type AbbildungSelect } from './abbildung-dto.mts';
import { NotFoundError } from './errors.mts';
import { type Pageable } from './pageable.mts';
import { type Slice } from './slice.mts';
import { type TitelSelect } from './titel-dto.mts';
import { buildWhere } from './build-where.mts';
import { db } from '../../config/db.mts';
import { getLogger } from '../../logger/logger.mts';

// Rueckgabetyp Promise bei asynchronen Funktionen
//    ab ES2015
//    vergleiche Task<> bei C#
// Status eines Promise:
//    Pending:   das Resultat ist noch nicht vorhanden, weil die asynchrone
//               Operation noch nicht abgeschlossen ist
//    Fulfilled: die asynchrone Operation ist abgeschlossen und
//               das Promise-Objekt hat einen Wert
//    Rejected:  die asynchrone Operation ist fehlgeschlagen and das
//               Promise-Objekt wird nicht den Status "fulfilled" erreichen.
//               Im Promise-Objekt ist dann die Fehlerursache enthalten.

type VeranstaltungMitTitelSelect = { veranstaltung: VeranstaltungSelect; titel: TitelSelect };
type VeranstaltungMitTitelUndAbbildungSelect = VeranstaltungMitTitelSelect & {
    abbildung: AbbildungSelect;
};

const logger = getLogger('veranstaltung-service');

/**
 * Ein Veranstaltung asynchron anhand seiner ID suchen und den Titel mitladen
 * @param id ID des gesuchten Veranstaltung
 * @returns Das gefundene Veranstaltung in einem Promise.
 * @throws NotFoundError falls kein Veranstaltung mit der ID existiert
 */
export const findById = async (id: number): Promise<Readonly<VeranstaltungDTO>> => {
    logger.debug('findById: id=%d', id);

    // Lesen: Keine Transaktion erforderlich
    const [row]: VeranstaltungMitTitelSelect[] = await db
        .select()
        .from(veranstaltungTable)
        .innerJoin(titelTable, eq(veranstaltungTable.id, titelTable.veranstaltungId))
        .where(eq(veranstaltungTable.id, id))
        .limit(1);

    if (row === undefined) {
        logger.debug('Es gibt kein Veranstaltung mit der ID %d', id);
        throw new NotFoundError(`Es gibt kein Veranstaltung mit der ID ${id}.`);
    }

    const veranstaltungDTO: VeranstaltungDTO = new VeranstaltungDTO(row.veranstaltung, row.titel);

    logger.debug('findById: veranstaltungDTO=%o', veranstaltungDTO);
    return veranstaltungDTO;
};

/**
 * Ein Veranstaltung asynchron anhand seiner ID suchen und den Titel und die Abbildungen mitladen
 * @param id ID des gesuchten Veranstaltung
 * @returns Das gefundene Veranstaltung in einem Promise.
 * @throws NotFoundError falls kein Veranstaltung mit der ID existiert
 */
export const findByIdMitAbb = async (id: number): Promise<Readonly<VeranstaltungDTO>> => {
    logger.debug('findByIdMitAbb: id=%d', id);

    const rows: VeranstaltungMitTitelUndAbbildungSelect[] = await db
        .select()
        .from(veranstaltungTable)
        .innerJoin(titelTable, eq(veranstaltungTable.id, titelTable.veranstaltungId))
        .innerJoin(abbildungTable, eq(veranstaltungTable.id, abbildungTable.veranstaltungId))
        .where(eq(veranstaltungTable.id, id));

    if (rows.length === 0) {
        logger.debug('Es gibt kein Veranstaltung mit der ID %d', id);
        throw new NotFoundError(`Es gibt kein Veranstaltung mit der ID ${id}.`);
    }

    // jeder Datensatz enthaelt das gefundene Veranstaltung
    const [firstRow] = rows;
    if (firstRow === undefined) {
        logger.debug('Interner Fehler bei der Suche mit der ID %d', id);
        throw new NotFoundError(`Es gibt kein Veranstaltung mit der ID ${id}.`);
    }

    // Abbildungen als JSON-Array fuer das eine gefundene Veranstaltung
    const abbildungRows = rows.filter((row) => row !== undefined).map((row) => row.abbildung);

    const veranstaltungDTO: VeranstaltungDTO = new VeranstaltungDTO(
        firstRow.veranstaltung,
        firstRow.titel,
        abbildungRows,
    );
    logger.debug('findByIdMitAbb: veranstaltungDTO=%o', veranstaltungDTO);
    return veranstaltungDTO;
};

/**
 * Die Version zu gegebener ID ermitteln.
 * @param id ID des gesuchten Veranstaltung
 * @returns Die Version in einem Promise.
 * @throws NotFoundError falls kein Veranstaltung mit der ID existiert
 */
export const findVersionById = async (id: number): Promise<number> => {
    logger.debug('findVersionById: id=%d', id);

    const [row]: { version: number }[] = await db
        .select({ version: veranstaltungTable.version })
        .from(veranstaltungTable)
        .where(eq(veranstaltungTable.id, id))
        .limit(1);

    if (row === undefined) {
        logger.debug('Es gibt kein Veranstaltung mit der ID %d', id);
        throw new NotFoundError(`Es gibt kein Veranstaltung mit der ID ${id}.`);
    }

    const { version } = row;
    logger.debug('findVersionById: version=%d', version);
    return version;
};

/**
 * Gibt es ein Veranstaltung zur gegebenen ID
 * @param id ID des gesuchten Veranstaltung
 * @returns true in einem Promise, falls das Veranstaltung existiert, sonst false.
 */
export const existsById = async (id: number): Promise<boolean> => {
    logger.debug('existsById: id=%d', id);

    const [row]: { id: number }[] = await db
        .select({ id: veranstaltungTable.id })
        .from(veranstaltungTable)
        .where(eq(veranstaltungTable.id, id))
        .limit(1);

    if (row === undefined) {
        logger.debug('existsById: false');
        return false;
    }

    logger.debug('existsById: true');
    return true;
};

export const createSlice = (
    veranstaltungen: VeranstaltungDTO[],
    totalElements: number,
): Readonly<Slice<VeranstaltungDTO>> => {
    const veranstaltungSlice: Slice<VeranstaltungDTO> = {
        content: veranstaltungen,
        totalElements,
    };
    logger.debug('createSlice: veranstaltungSlice=%o', veranstaltungSlice);
    return veranstaltungSlice;
};

export const findAll = async (pageable: Pageable): Promise<Readonly<Slice<VeranstaltungDTO>>> => {
    const { number, size } = pageable;
    const rows: VeranstaltungMitTitelSelect[] = await db
        .select()
        .from(veranstaltungTable)
        .innerJoin(titelTable, eq(veranstaltungTable.id, titelTable.veranstaltungId))
        .offset(number * size)
        .limit(size);
    const totalElements = rows.length;
    if (totalElements === 0) {
        logger.debug('#findAll: Keine Veranstaltungen gefunden');
        throw new NotFoundError(`Ungueltige Seite "${number}"`);
    }
    const veranstaltungen = rows.map((row) => new VeranstaltungDTO(row.veranstaltung, row.titel));
    return createSlice(veranstaltungen, totalElements);
};

export const checkKeys = (keys: string[]) => {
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

export const checkEnums = (suchparameter: Suchparameter) => {
    const { art } = suchparameter;
    logger.debug('#checkEnums: Suchparameter "art=%s"', art);
    return (
        art === undefined ||
        art === 'VORTRAG' ||
        art === 'WORKSHOP' ||
        art === 'KULTUR' ||
        art === 'KARRIERE'
    );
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
): Promise<Readonly<Slice<Readonly<VeranstaltungDTO>>>> => {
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
    const { number, size } = pageable;

    // Das Resultat ist eine leere Liste, falls nichts gefunden
    // Lesen: Keine Transaktion erforderlich
    const rows: VeranstaltungMitTitelSelect[] = await db
        .select()
        .from(veranstaltungTable)
        .innerJoin(titelTable, eq(veranstaltungTable.id, titelTable.veranstaltungId))
        .where(where)
        .offset(number * size)
        .limit(size);
    if (rows.length === 0) {
        logger.debug('find: Keine Veranstaltungen gefunden');
        throw new NotFoundError(
            `Keine Veranstaltungen gefunden: ${JSON.stringify(suchparameter)}, Seite ${pageable.number}}`,
        );
    }

    const veranstaltungen = rows.map((row) => new VeranstaltungDTO(row.veranstaltung, row.titel));
    const [total] = await db
        .select({ count: count() })
        .from(veranstaltungTable)
        .innerJoin(titelTable, eq(veranstaltungTable.id, titelTable.veranstaltungId))
        .where(where);
    return createSlice(veranstaltungen, total?.count ?? 0);
};

export type VeranstaltungsdateiSelect = typeof veranstaltungsdateiTable.$inferSelect;

/**
 * Binärdatei zu einem Veranstaltung suchen.
 * @param veranstaltungId ID des zugehörigen Veranstaltungs.
 * @returns Binärdatei oder undefined als Promise.
 */
export const findFileByVeranstaltungId = async (
    veranstaltungId: number,
): Promise<Readonly<VeranstaltungsdateiSelect> | undefined> => {
    logger.debug('findFileByVeranstaltungId: veranstaltungId=%d', veranstaltungId);
    const [veranstaltungsdatei]: VeranstaltungsdateiSelect[] = await db
        .select()
        .from(veranstaltungsdateiTable)
        .where(eq(veranstaltungsdateiTable.veranstaltungId, veranstaltungId))
        .limit(1);
    if (veranstaltungsdatei === undefined) {
        logger.debug('findFileByVeranstaltungId: Keine Datei gefunden');
        return;
    }

    logger.debug(
        'findFileByVeranstaltungId: id=%s, byteLength=%d, filename=%s, mimetype=%s, veranstaltungId=%d',
        veranstaltungsdatei.id,
        (veranstaltungsdatei.data as Uint8Array<ArrayBuffer>).byteLength,
        veranstaltungsdatei.filename,
        veranstaltungsdatei.mimetype,
        veranstaltungsdatei.veranstaltungId,
    );

    // als Datei im Wurzelverzeichnis des Projekts speichern:
    // import { writeFile } from 'node:fs/promises';
    // await writeFile(veranstaltungsdatei.filename, veranstaltungsdatei.data);

    return veranstaltungsdatei;
};
