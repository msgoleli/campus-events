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

import { Veranstaltungsart, Prisma, PrismaClient } from '../../generated/prisma/client.ts';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { type VeranstaltungMitTitelUndAbbildungen } from './veranstaltung-service.mts';
import { deleteFn } from './veranstaltung-write-service.mts';

// Hoisting: wird an den (Datei-) Anfang verschoben
const { deleteMock, transactionMock, findUniqueMock } = vi.hoisted(() => {
    return {
        deleteMock: vi.fn<Prisma.VeranstaltungDelegate['delete']>(),
        transactionMock: vi.fn<PrismaClient['$transaction']>(),
        findUniqueMock: vi.fn<PrismaClient['veranstaltung']['findUnique']>(),
    };
});

// vi.mock() bewirkt Hoisting
vi.mock(import('../../config/prisma-client.mts'), () => {
    return {
        prismaClient: {
            veranstaltung: {
                delete: deleteMock,
                findUnique: findUniqueMock,
            },
            $transaction: transactionMock,
        } as unknown as PrismaClient,
    };
});

const id = 50;
const datum = '2026-05-05';
const veranstaltung: Readonly<VeranstaltungMitTitelUndAbbildungen> = {
    id,
    version: 0,
    veranstaltungsnummer: '978-3-824-40481-0',
    bewertung: 1,
    art: Veranstaltungsart.WORKSHOP,
    eintrittspreis: new Prisma.Decimal(55.5),
    rabatt: new Prisma.Decimal(0.055),
    anmeldungOffen: true,
    datum: new Date(datum),
    homepage: 'https://delete.com',
    schlagwoerter: ['CAMPUS'],
    erzeugt: new Date(datum),
    aktualisiert: new Date(datum),
    titel: {
        id: 11,
        titel: 'Titel',
        untertitel: 'Untertitel',
        veranstaltungId: 1,
    },
    abbildungen: [],
};

describe('veranstaltung-write-service: update', () => {
    beforeEach(() => {
        transactionMock.mockImplementation(
            async (transactionBody: (tx: Prisma.TransactionClient) => Promise<unknown>) =>
                await transactionBody({
                    veranstaltung: {
                        delete: deleteMock,
                    },
                } as unknown as Prisma.TransactionClient),
        );
    });

    test('Veranstaltung loeschen', async () => {
        // given
        // return von prismaClient.veranstaltung.findUnique()
        findUniqueMock.mockResolvedValueOnce(veranstaltung);

        // when
        const idResult = await deleteFn(id);

        // then
        expect(idResult).toBe(true);
    });

    test('Veranstaltung loeschen: id nicht vorhanden', async () => {
        // given
        // return von prismaClient.veranstaltung.findUnique()
        findUniqueMock.mockResolvedValueOnce(null);

        // when
        const idResult = await deleteFn(id);

        // then
        expect(idResult).toBe(false);
    });
});
