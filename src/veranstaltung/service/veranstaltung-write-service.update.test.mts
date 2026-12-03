// oxlint-disable no-magic-numbers
// Copyright (C) 2025 - present Juergen Zimmermann, Hochschule Karlsruhe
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

import { type VeranstaltungUpdate, update } from './veranstaltung-write-service.mts';
import { Veranstaltungsart, Prisma, PrismaClient } from '../../generated/prisma/client.ts';
import { beforeEach, describe, expect, test, vi } from 'vitest';

// Hoisting: wird an den (Datei-) Anfang verschoben
const { updateMock, transactionMock, findUniqueMock } = vi.hoisted(() => {
    return {
        updateMock: vi.fn<Prisma.VeranstaltungDelegate['update']>(),
        transactionMock: vi.fn<PrismaClient['$transaction']>(),
        findUniqueMock: vi.fn<PrismaClient['veranstaltung']['findUnique']>(),
    };
});

// vi.mock() bewirkt Hoisting
vi.mock(import('../../config/prisma-client.mts'), () => {
    return {
        prismaClient: {
            veranstaltung: {
                update: updateMock,
                findUnique: findUniqueMock,
            },
            $transaction: transactionMock,
        } as unknown as PrismaClient,
    };
});

const veranstaltung: VeranstaltungUpdate = {
    veranstaltungsnummer: '978-0-201-63361-0',
    bewertung: 5,
    art: Veranstaltungsart.WORKSHOP,
    eintrittspreis: new Prisma.Decimal(3333),
    rabatt: new Prisma.Decimal(0.33),
    anmeldungOffen: true,
    datum: new Date('2026-03-03'),
    homepage: 'https://update.com',
    schlagwoerter: ['CAMPUS'],
};

// oxlint-disable-next-line max-lines-per-function
describe('veranstaltung-write-service: update', () => {
    beforeEach(() => {
        transactionMock.mockImplementation(
            async (transactionBody: (tx: Prisma.TransactionClient) => Promise<unknown>) =>
                await transactionBody({
                    veranstaltung: {
                        update: updateMock,
                    },
                } as unknown as Prisma.TransactionClient),
        );
    });

    test('Veranstaltung aktualisieren', async () => {
        // given
        const id = 1;
        const versionVorher = '"0"';
        const titel = {
            id: 11,
            titel: 'Titel',
            untertitel: 'Untertitel',
            veranstaltungId: id,
        };
        const veranstaltungFound = { ...veranstaltung, id, version: 0, titel };
        const veranstaltungUpdated = { ...veranstaltung, id, version: 1 };

        // return von prismaClient.veranstaltung.findUnique()
        findUniqueMock.mockResolvedValueOnce(veranstaltungFound as any);

        // return von tx.veranstaltung.update()
        updateMock.mockResolvedValue(veranstaltungUpdated as any);

        // when
        const idResult = await update({ id, veranstaltung, version: versionVorher });

        // then
        expect(idResult).toBe(id);
    });

    test('Veranstaltung aktualisieren: alte Version', async () => {
        // given
        const id = 1;
        const version = '"0"';
        const titel = {
            id: 11,
            titel: 'Titel',
            untertitel: 'Untertitel',
            veranstaltungId: id,
        };
        const veranstaltungFound = { ...veranstaltung, id, version: 1, titel };

        // return von prismaClient.veranstaltung.findUnique()
        findUniqueMock.mockResolvedValueOnce(veranstaltungFound as any);

        // when / then
        await expect(update({ id, veranstaltung, version })).rejects.toThrow(
            `Die Versionsnummer ${version.slice(1, -1)} ist nicht aktuell.`,
        );
    });

    test('Veranstaltung aktualisieren: ungueltige Version', async () => {
        // given
        const id = 1;
        const version = '0';

        // when / then
        await expect(update({ id, veranstaltung, version })).rejects.toThrow(
            `Die Versionsnummer ${version} ist ungueltig`,
        );
    });

    test('Veranstaltung aktualisieren: ohne id', async () => {
        // given
        const id = undefined;
        const version = '"0"';

        // when / then
        await expect(update({ id, veranstaltung, version })).rejects.toThrow(
            'Es gibt kein Veranstaltung mit der ID undefined',
        );
    });
});
