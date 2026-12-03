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

import {
    type VeranstaltungMitTitelUndAbbildungen,
    type VeranstaltungMitTitelUndAbbildungenDTO,
    findById,
} from './veranstaltung-service.mts';
import { Veranstaltungsart, Prisma, PrismaClient } from '../../generated/prisma/client.ts';
import { describe, expect, test, vi } from 'vitest';

// Hoisting: wird an den (Datei-) Anfang verschoben
const { findUniqueMock } = vi.hoisted(() => {
    return {
        findUniqueMock: vi.fn<PrismaClient['veranstaltung']['findUnique']>(),
    };
});

// vi.mock() bewirkt Hoisting
vi.mock(import('../../config/prisma-client.mts'), () => {
    return {
        prismaClient: {
            veranstaltung: {
                findUnique: findUniqueMock,
            },
        } as unknown as PrismaClient,
    };
});

describe('veranstaltung-service: findById', () => {
    test('id vorhanden', async () => {
        // given
        const id = 1;
        const veranstaltungMock: Readonly<VeranstaltungMitTitelUndAbbildungen> = {
            id,
            version: 0,
            veranstaltungsnummer: '978-0-007-00644-1',
            bewertung: 1,
            art: Veranstaltungsart.WORKSHOP,
            eintrittspreis: new Prisma.Decimal(1.1),
            rabatt: new Prisma.Decimal(0.0123),
            anmeldungOffen: true,
            datum: new Date(),
            homepage: 'https://post.rest',
            schlagwoerter: ['CAMPUS'],
            erzeugt: new Date(),
            aktualisiert: new Date(),
            titel: {
                id: 11,
                titel: 'Titel',
                untertitel: 'Untertitel',
                veranstaltungId: id,
            },
            abbildungen: [],
        };
        const { eintrittspreis, rabatt, ...veranstaltungRest } = veranstaltungMock;
        const veranstaltungMockDTO: VeranstaltungMitTitelUndAbbildungenDTO = {
            ...veranstaltungRest,
            eintrittspreis: eintrittspreis.toNumber(),
            rabatt: rabatt.toNumber(),
        };
        // return von prismaClient.veranstaltung.findUnique()
        findUniqueMock.mockResolvedValueOnce(veranstaltungMock);

        // when
        const veranstaltung = await findById({ id });

        // then
        expect(veranstaltung).toStrictEqual(veranstaltungMockDTO);
    });

    test('id nicht vorhanden', async () => {
        // given
        const id = 999;
        findUniqueMock.mockResolvedValue(null);

        // when / then
        await expect(findById({ id })).rejects.toThrow(`Es gibt kein Veranstaltung mit der ID ${id}.`);
    });
});
