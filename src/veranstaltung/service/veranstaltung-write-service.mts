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

import { type Veranstaltungsdatei, type Prisma } from '../../generated/prisma/client.ts';
import {
    VeranstaltungsnummerExistsError,
    NotFoundError,
    VersionInvalidError,
    VersionOutdatedError,
} from './errors.mts';
import { findById } from './veranstaltung-service.mts';
import { getLogger } from '../../logger/logger.mts';
import { prismaClient } from '../../config/prisma-client.mts';
import { sendmail } from '../../mail/sendmail.mts';

export type VeranstaltungCreate = Prisma.VeranstaltungCreateInput;
type VeranstaltungCreated = Prisma.VeranstaltungGetPayload<{
    include: {
        titel: true;
        abbildungen: true;
    };
}>;

export type VeranstaltungUpdate = Prisma.VeranstaltungUpdateInput;
/** Typdefinitionen zum Aktualisieren eines Veranstaltung mit `update`. */
export type UpdateParams = {
    /** ID des zu aktualisierenden Veranstaltung. */
    readonly id: number | undefined;
    /** Veranstaltung-Objekt mit den aktualisierten Werten. */
    readonly veranstaltung: VeranstaltungUpdate;
    /** Versionsnummer für die zu aktualisierenden Werte. */
    readonly version: string;
};
type VeranstaltungUpdated = Prisma.VeranstaltungGetPayload<{}>;

type VeranstaltungsdateiCreate = Prisma.VeranstaltungsdateiUncheckedCreateInput;
export type VeranstaltungsdateiCreated = Prisma.VeranstaltungsdateiGetPayload<{}>;

const VERSION_PATTERN = /^"\d{1,3}"/u;

const logger = getLogger('veranstaltung-write-service');

// =============================================================================
// C R E A T E
// =============================================================================
const checkUniqueVeranstaltungsnummer = async ({ veranstaltungsnummer }: Prisma.VeranstaltungCreateInput): Promise<undefined> => {
    logger.debug('checkUniqueVeranstaltungsnummer: veranstaltungsnummer=%s', veranstaltungsnummer);

    const anzahl = await prismaClient.veranstaltung.count({ where: { veranstaltungsnummer } });
    if (anzahl > 0) {
        logger.debug('checkUniqueVeranstaltungsnummer: veranstaltungsnummer existiert: %s', veranstaltungsnummer);
        throw new VeranstaltungsnummerExistsError(veranstaltungsnummer);
    }
    logger.debug('checkUniqueVeranstaltungsnummer: ok');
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
 * @param veranstaltung Das neu abzulegende Veranstaltung
 * @returns Die ID des neu angelegten Veranstaltung
 * @throws VeranstaltungsnummerExists falls die Veranstaltungsnummer-Nummer bereits existiert
 */
export const create = async (veranstaltung: VeranstaltungCreate) => {
    logger.debug('create: veranstaltung=%o', veranstaltung);
    await checkUniqueVeranstaltungsnummer(veranstaltung);

    // Neuer Datensatz mit generierter ID
    let veranstaltungDb: VeranstaltungCreated | undefined;
    await prismaClient.$transaction(async (tx) => {
        veranstaltungDb = await tx.veranstaltung.create({
            data: veranstaltung,
            include: { titel: true, abbildungen: true },
        });
    });
    await sendmailFn({
        id: veranstaltungDb?.id ?? 'N/A',
        titel: veranstaltungDb?.titel?.titel ?? 'N/A',
    });

    logger.debug('create: veranstaltungDb.id=%s', veranstaltungDb?.id);
    return veranstaltungDb?.id ?? Number.NaN;
};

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
): Promise<Readonly<Veranstaltungsdatei> | undefined> => {
    logger.debug('addFile: veranstaltungId=%d, filename=%s, size=%d', veranstaltungId, name, size);

    // TODO Dateigroesse pruefen

    let veranstaltungsdateiCreated: VeranstaltungsdateiCreated | undefined;
    await prismaClient.$transaction(async (tx) => {
        // Veranstaltung ermitteln, falls vorhanden
        const veranstaltung = await tx.veranstaltung.findUnique({
            where: { id: veranstaltungId },
        });
        if (veranstaltung === null) {
            logger.debug('Es gibt kein Veranstaltung mit der ID %d', veranstaltungId);
            throw new NotFoundError(`Es gibt kein Veranstaltung mit der ID ${veranstaltungId}.`);
        }

        // evtl. vorhandene Datei löschen
        await tx.veranstaltungsdatei.deleteMany({ where: { veranstaltungId } });

        const veranstaltungsdatei: VeranstaltungsdateiCreate = {
            filename: name,
            data: data as Uint8Array<ArrayBuffer>,
            mimetype: type,
            veranstaltungId,
        };
        veranstaltungsdateiCreated = await tx.veranstaltungsdatei.create({ data: veranstaltungsdatei });
    });

    logger.debug(
        'addFile: id=%s, byteLength=%s, filename=%s, mimetype=%s',
        veranstaltungsdateiCreated?.id,
        veranstaltungsdateiCreated?.data.byteLength,
        veranstaltungsdateiCreated?.filename,
        veranstaltungsdateiCreated?.mimetype,
    );
    return veranstaltungsdateiCreated;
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
    const veranstaltungDb = await findById({ id });

    if (version < veranstaltungDb.version) {
        logger.debug('checkLatestVersion: versionDb=%d', version);
        throw new VersionOutdatedError(version);
    }

    logger.debug('checkLatestVersion: ok');
};

/**
 * Ein vorhandenes Veranstaltung soll aktualisiert werden. "Destructured" Argument
 * mit id (ID des zu aktualisierenden Veranstaltungs), veranstaltung (zu aktualisierendes Veranstaltung)
 * und version (Versionsnummer für optimistische Synchronisation).
 * @returns Die neue Versionsnummer gemäß optimistischer Synchronisation
 * @throws NotFoundException falls kein Veranstaltung zur ID vorhanden ist
 * @throws VersionInvalidException falls die Versionsnummer ungültig ist
 * @throws VersionOutdatedException falls die Versionsnummer veraltet ist
 */
// https://2ality.com/2015/01/es6-destructuring.html#simulating-named-parameters-in-campus
export const update = async ({ id, veranstaltung, version }: UpdateParams) => {
    logger.debug('update: id=%s, veranstaltung=%o, version=%s', id, veranstaltung, version);
    if (id === undefined) {
        logger.debug('update: Keine gueltige ID');
        throw new NotFoundError(`Es gibt kein Veranstaltung mit der ID ${id}.`);
    }

    await checkLatestVersion(id, version);

    veranstaltung.version = { increment: 1 };
    let veranstaltungUpdated: VeranstaltungUpdated | undefined;
    await prismaClient.$transaction(async (tx) => {
        veranstaltungUpdated = await tx.veranstaltung.update({
            data: veranstaltung,
            where: { id },
        });
    });
    logger.debug('update: veranstaltungUpdated=%s', JSON.stringify(veranstaltungUpdated));

    return veranstaltungUpdated?.version ?? Number.NaN;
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

    const veranstaltung = await prismaClient.veranstaltung.findUnique({
        where: { id },
    });
    if (veranstaltung === null) {
        logger.debug('delete: not found');
        return false;
    }

    await prismaClient.$transaction(async (tx) => {
        await tx.veranstaltung.delete({ where: { id } });
    });

    logger.debug('delete');
    return true;
};
