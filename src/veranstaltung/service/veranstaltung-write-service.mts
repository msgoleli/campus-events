// oxlint-disable max-lines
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
 * Das Modul besteht aus Funktionen für die Schreiboperationen mit Veranstaltungenn.
 * @packageDocumentation
 */

import {
    NotFoundError,
    VeranstaltungsnummerExistsError,
    VersionInvalidError,
    VersionOutdatedError,
} from './errors.mts';
import {
    type VeranstaltungNeuType,
    type VeranstaltungUpdateType,
} from '../validation/veranstaltung-validation.mts';
import {
    abbildungTable,
    titelTable,
    veranstaltungTable,
    veranstaltungsdateiTable,
} from '../../db/schema.mts';
import { eq, sql } from 'drizzle-orm';
import { existsById, findVersionById } from './veranstaltung-service.mts';
import { db } from '../../config/db.mts';
import { getLogger } from '../../logger/logger.mts';
import { sendmail } from '../../mail/sendmail.mts';

const logger = getLogger('veranstaltung-write-service');

export type VeranstaltungInsert = typeof veranstaltungTable.$inferInsert;
// ohne Fremdschluessel-Spalte
export type TitelInsert = Omit<typeof titelTable.$inferInsert, 'veranstaltungId'>;
// ohne Fremdschluessel-Spalte
export type AbbildungInsert = Omit<typeof abbildungTable.$inferInsert, 'veranstaltungId'>;
export type InsertType = {
    veranstaltung: VeranstaltungInsert;
    titel: TitelInsert;
    abbildungen?: AbbildungInsert[];
};
export type VeranstaltungsdateiInsert = typeof veranstaltungsdateiTable.$inferInsert;

const VERSION_PATTERN = /^"\d{1,3}"/u;

/**
 * Error-Klasse für internen Fehler.
 */
export class InternalServerError extends Error {}

// =============================================================================
// I N S E R T
// =============================================================================
const veranstaltungNeuToInsert = (veranstaltungNeu: VeranstaltungNeuType): InsertType => {
    const { titel, abbildungen, eintrittspreis, rabatt, ...veranstaltungTmp } = veranstaltungNeu;
    const titelInsert: TitelInsert = titel;
    const abbildungenInsert: AbbildungInsert[] | undefined = abbildungen;
    const veranstaltungInsert: VeranstaltungInsert = {
        ...veranstaltungTmp,
        eintrittspreis,
        rabatt: rabatt ?? 0,
    };
    return abbildungenInsert === undefined
        ? { veranstaltung: veranstaltungInsert, titel: titelInsert }
        : {
              veranstaltung: veranstaltungInsert,
              titel: titelInsert,
              abbildungen: abbildungenInsert,
          };
};

const checkUniqueVeranstaltungsnummer = async (
    veranstaltungsnummer: string,
): Promise<undefined> => {
    logger.debug('checkUniqueVeranstaltungsnummer: veranstaltungsnummer=%s', veranstaltungsnummer);

    const [row]: { id: number }[] = await db
        .select({ id: veranstaltungTable.id })
        .from(veranstaltungTable)
        .where(eq(veranstaltungTable.veranstaltungsnummer, veranstaltungsnummer))
        .limit(1);
    if (row === undefined) {
        logger.debug('checkUniqueVeranstaltungsnummer: ok');
        return;
    }

    logger.debug(
        'checkUniqueVeranstaltungsnummer: veranstaltungsnummer %s existiert',
        veranstaltungsnummer,
    );
    throw new VeranstaltungsnummerExistsError(veranstaltungsnummer);
};

const sendmailFn = async ({ id, titel }: { id: number | 'N/A'; titel: string }) => {
    const subject = `Neues Veranstaltung ${id}`;
    // Sonderzeichen fuer HTML maskieren
    const titelEscaped = titel.replace(
        /[&<>"']/gu,
        (character) =>
            ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;',
            })[character] as string,
    );
    const body = `Das Veranstaltung mit dem Titel <strong>${titelEscaped}</strong> ist angelegt`;

    await sendmail({ subject, body });
};

/**
 * Ein neues Veranstaltung soll angelegt werden.
 * @param veranstaltungNeu Das neu abzulegende Veranstaltung
 * @returns Die ID des neu angelegten Veranstaltung
 * @throws VeranstaltungsnummerExists falls die Veranstaltungsnummer bereits existiert
 */
export const insert = async (veranstaltungNeu: VeranstaltungNeuType) => {
    logger.debug('create: veranstaltungNeu=%o', veranstaltungNeu);
    await checkUniqueVeranstaltungsnummer(veranstaltungNeu.veranstaltungsnummer);

    const { veranstaltung, titel, abbildungen } = veranstaltungNeuToInsert(veranstaltungNeu);

    // Neuer Datensatz mit generierter ID
    const veranstaltungId = await db.transaction(async (tx) => {
        // https://orm.drizzle.team/docs/insert
        // Destructuring
        const [veranstaltungInsert] = await tx
            .insert(veranstaltungTable)
            .values(veranstaltung)
            .returning({ id: veranstaltungTable.id });
        if (veranstaltungInsert === undefined) {
            throw new InternalServerError(
                `Das Veranstaltung ${veranstaltung} wurde nicht eingefuegt.`,
            );
        }
        const veranstaltungIdTmp = veranstaltungInsert.id;

        const [titelInsert] = await tx
            .insert(titelTable)
            .values({ ...titel, veranstaltungId: veranstaltungIdTmp })
            .returning({ id: titelTable.id });
        if (titelInsert === undefined) {
            throw new InternalServerError(`Der Titel ${titel} wurde nicht eingefuegt.`);
        }
        logger.debug('ID neuer Titel: %d', titelInsert.id);

        if (abbildungen !== undefined) {
            await Promise.all(
                abbildungen?.map(async (abbildung) => {
                    const [abbildungInsert] = await tx
                        .insert(abbildungTable)
                        .values({ ...abbildung, veranstaltungId: veranstaltungIdTmp })
                        .returning({ id: abbildungTable.id });
                    if (abbildungInsert === undefined) {
                        throw new Error('Die Abbildung wurde nicht eingefuegt.');
                    }
                    logger.debug('ID neue Abbildung: %d', abbildungInsert.id);
                }),
            );
        }

        return veranstaltungIdTmp;
    });

    await sendmailFn({
        id: veranstaltungId,
        titel: titel.titel,
    });

    logger.debug('create: dbId=%d', veranstaltungId);
    return veranstaltungId;
};

// =============================================================================
// U P D A T E
// =============================================================================
const checkLatestVersion = async (id: number, versionStr: string) => {
    logger.debug('checkLatestVersion: id=%d, versionStr=%s', id, versionStr);
    if (!VERSION_PATTERN.test(versionStr)) {
        throw new VersionInvalidError(versionStr);
    }

    const version = Number.parseInt(versionStr.slice(1, -1), 10);
    const versionDb = await findVersionById(id);

    if (version < versionDb) {
        logger.debug('checkLatestVersion: versionDb=%d (outdated)', versionDb);
        throw new VersionOutdatedError(version);
    }

    logger.debug('checkLatestVersion: versionDb=%d (ok)', versionDb);
    return versionDb;
};

/**
 * Ein vorhandenes Veranstaltung soll aktualisiert werden.
 * @param id ID des zu aktualisierenden Veranstaltungs
 * @param veranstaltung Neue Daten für das Veranstaltung
 * @param version Versionsnummer des Veranstaltungs
 * @returns Die neue Versionsnummer gemäß optimistischer Synchronisation
 * @throws NotFoundException falls kein Veranstaltung zur ID vorhanden ist
 * @throws VersionInvalidException falls die Versionsnummer ungültig ist
 * @throws VersionOutdatedException falls die Versionsnummer veraltet ist
 */
export const update = async (
    id: number,
    veranstaltung: VeranstaltungUpdateType,
    version: string,
) => {
    logger.debug('update: id=%s, veranstaltung=%o, version=%s', id, veranstaltung, version);
    if (id === undefined) {
        logger.debug('update: Keine gueltige ID');
        throw new NotFoundError(`Es gibt kein Veranstaltung mit der ID ${id}.`);
    }

    const versionDB = await checkLatestVersion(id, version);
    logger.debug('update: versionDB=%d', versionDB);

    const { eintrittspreis, rabatt, ...veranstaltungOhneEintrittspreisRabatt } = veranstaltung;
    const [updated] = await db.transaction(
        async (tx) =>
            // https://orm.drizzle.team/docs/update
            await tx
                .update(veranstaltungTable)
                .set({
                    // Spread-Operator
                    ...veranstaltungOhneEintrittspreisRabatt,
                    version: versionDB + 1,
                    ...(eintrittspreis === undefined ? {} : { eintrittspreis }),
                    ...(rabatt === undefined ? {} : { rabatt }),
                    // Funktion "now" von SQL durch den Template-String aufrufen
                    aktualisiert: sql`now()`,
                })
                .where(eq(veranstaltungTable.id, id))
                .returning({ version: veranstaltungTable.version }),
    );

    const versionUpdated = updated === undefined ? Number.NaN : updated.version;
    logger.debug('update: versionUpdated=%s', versionUpdated);

    return versionUpdated;
};

// =============================================================================
// D E L E T E
// =============================================================================
/**
 * Ein Veranstaltung wird asynchron anhand seiner ID gelöscht.
 *
 * @param id ID des zu löschenden Veranstaltung
 * @returns true, falls das Veranstaltung vorhanden war und gelöscht wurde. Sonst false.
 */
export const deleteFn = async (id: number) => {
    logger.debug('delete: id=%d', id);

    const exists = await existsById(id);
    if (!exists) {
        return false;
    }

    let deleted = false;
    await db.transaction(async (tx) => {
        // https://orm.drizzle.team/docs/delete
        // "CREATE TABLE" mit "ON DELETE CASCADE"
        const [idDelete] = await tx
            .delete(veranstaltungTable)
            .where(eq(veranstaltungTable.id, id))
            .returning({ id: veranstaltungTable.id });
        deleted = idDelete !== undefined;
    });

    logger.debug('delete: %s', deleted);
    return deleted;
};

// =============================================================================
// B I N A E R D A T E I   S P E I C H E R N
// =============================================================================
/**
 * Zu einem vorhandenen Veranstaltung eine Binärdatei mit z.B. einem Bild abspeichern.
 * @param veranstaltungId ID des vorhandenen Veranstaltung
 * @param data Bytes der Datei als Buffer Node
 * @param name Dateiname
 * @param size Dateigröße in Bytes
 * @param type MIME-Typ, z.B. image/png
 * @returns Entity-Objekt für `Veranstaltungsdatei`
 */
// oxlint-disable-next-line max-params
export const addFile = async (
    veranstaltungId: number,
    data: Buffer,
    name: string,
    size: number,
    type: string,
): Promise<Readonly<VeranstaltungsdateiInsert>> => {
    logger.debug('addFile: veranstaltungId=%d, filename=%s, size=%d', veranstaltungId, name, size);

    // TODO Dateigroesse pruefen

    // Veranstaltung ermitteln, falls vorhanden
    if (!(await existsById(veranstaltungId))) {
        logger.debug('Es gibt kein Veranstaltung mit der ID %d', veranstaltungId);
        throw new NotFoundError(`Es gibt kein Veranstaltung mit der ID ${veranstaltungId}.`);
    }

    const veranstaltungsdateiInsert = await db.transaction(async (tx) => {
        // evtl. vorhandene Datei löschen
        await tx
            .delete(veranstaltungsdateiTable)
            .where(eq(veranstaltungsdateiTable.veranstaltungId, veranstaltungId))
            .returning();

        const veranstaltungsdatei: VeranstaltungsdateiInsert = {
            filename: name,
            data,
            mimetype: type,
            veranstaltungId,
        };
        const [result] = await tx
            .insert(veranstaltungsdateiTable)
            .values(veranstaltungsdatei)
            .returning();
        return result;
    });

    if (veranstaltungsdateiInsert === undefined) {
        throw new InternalServerError(`Fehler beim INSERT von ${name}`);
    }

    logger.debug(
        'addFile: id=%s, byteLength=%s, filename=%s, mimetype=%s',
        veranstaltungsdateiInsert.id,
        veranstaltungsdateiInsert.data.byteLength,
        veranstaltungsdateiInsert.filename,
        veranstaltungsdateiInsert.mimetype,
    );
    return veranstaltungsdateiInsert;
};
