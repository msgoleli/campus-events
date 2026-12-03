// oxlint-disable max-lines-per-function, no-magic-numbers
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
    type VeranstaltungMitTitelDTO,
    type VeranstaltungMitTitelUndAbbildungen,
    find,
    findAll,
} from './veranstaltung-service.mts';
import { Veranstaltungsart, Prisma, PrismaClient } from '../../generated/prisma/client.ts';
import { describe, expect, test, vi } from 'vitest';
import { type Pageable } from './pageable.mts';
import { type Slice } from './slice.mts';
import { type Suchparameter } from './suchparameter.mts';

// Hoisting: wird an den (Datei-) Anfang verschoben
const { findManyMock, countMock } = vi.hoisted(() => {
    return {
        findManyMock: vi.fn<PrismaClient['veranstaltung']['findMany']>(),
        countMock: vi.fn<PrismaClient['veranstaltung']['count']>(),
    };
});

// vi.mock() bewirkt Hoisting
vi.mock(import('../../config/prisma-client.mts'), () => {
    return {
        prismaClient: {
            veranstaltung: {
                findMany: findManyMock,
                count: countMock,
            },
        } as unknown as PrismaClient,
    };
});

const paramsAlle = [undefined, {}];

const titel = 'Titel';
const veranstaltungsnummer = '978-0-007-00644-1';
const art = 'WORKSHOP';
const bewertung = 1;
const eintrittspreisNumber = 1.1;
const anmeldungOffen = true;
const datum = '2026-02-08';
const homepage = 'https://homepage.com';
const veranstaltungMock: VeranstaltungMitTitelUndAbbildungen = {
    id: 1,
    version: 0,
    veranstaltungsnummer,
    bewertung,
    art: Veranstaltungsart.WORKSHOP,
    eintrittspreis: new Prisma.Decimal(eintrittspreisNumber),
    rabatt: new Prisma.Decimal(0.0123),
    anmeldungOffen,
    datum: new Date(datum),
    homepage,
    schlagwoerter: ['CAMPUS'],
    erzeugt: new Date(datum),
    aktualisiert: new Date(datum),
    titel: {
        id: 11,
        titel,
        untertitel: 'Untertitel',
        veranstaltungId: 1,
    },
    abbildungen: [],
};
const { eintrittspreis, rabatt, ...veranstaltungRest } = veranstaltungMock;
const veranstaltungMockDTO: VeranstaltungMitTitelDTO = {
    ...veranstaltungRest,
    eintrittspreis: eintrittspreis.toNumber(),
    rabatt: rabatt.toNumber(),
};

describe('veranstaltung-service: find', () => {
    test.each(paramsAlle)('alle', async (param) => {
        // given
        const pageable: Pageable = { number: 1, size: 5 };
        // return von prismaClient.veranstaltung.findMany()
        findManyMock.mockResolvedValueOnce([veranstaltungMock]);
        // return von prismaClient.veranstaltung.count()
        countMock.mockResolvedValueOnce(1);

        // when
        let result: Readonly<Slice<VeranstaltungMitTitelDTO>>;
        if (param === undefined) {
            result = await findAll(pageable);
        } else {
            result = await find({}, pageable);
        }

        // then
        const { content } = result;

        expect(content).toHaveLength(1);
        expect(content[0]).toStrictEqual(veranstaltungMockDTO);
    });

    test('titel vorhanden', async () => {
        // given
        const suchparameter: Suchparameter = { titel };
        const pageable: Pageable = { number: 1, size: 5 };
        // return von prismaClient.veranstaltung.findMany()
        findManyMock.mockResolvedValueOnce([veranstaltungMock]);
        // return von prismaClient.veranstaltung.count()
        countMock.mockResolvedValueOnce(1);

        // when
        const result = await find(suchparameter as Record<string, string>, pageable);

        // then
        const { content } = result;

        expect(content).toHaveLength(1);
        expect(content[0]).toStrictEqual(veranstaltungMockDTO);
    });

    test('titel nicht vorhanden', async () => {
        // given
        const suchparameter: Suchparameter = { titel };
        const pageable: Pageable = { number: 1, size: 5 };
        findManyMock.mockResolvedValue([]);

        // when / then
        await expect(find(suchparameter as Record<string, string>, pageable)).rejects.toThrow(
            /^Keine Veranstaltungen gefunden/u,
        );
    });

    test('veranstaltungsnummer vorhanden', async () => {
        // given
        const suchparameter: Suchparameter = { veranstaltungsnummer };
        const pageable: Pageable = { number: 1, size: 5 };
        // return von prismaClient.veranstaltung.findMany()
        findManyMock.mockResolvedValueOnce([veranstaltungMock]);
        // return von prismaClient.veranstaltung.count()
        countMock.mockResolvedValueOnce(1);

        // when
        const result = await find(suchparameter as Record<string, string>, pageable);

        // then
        const { content } = result;

        expect(content).toHaveLength(1);
        expect(content[0]).toStrictEqual(veranstaltungMockDTO);
    });

    test('art vorhanden', async () => {
        // given
        const suchparameter: Suchparameter = { art };
        const pageable: Pageable = { number: 1, size: 5 };
        // return von prismaClient.veranstaltung.findMany()
        findManyMock.mockResolvedValueOnce([veranstaltungMock]);
        // return von prismaClient.veranstaltung.count()
        countMock.mockResolvedValueOnce(1);

        // when
        const result = await find(suchparameter as Record<string, string>, pageable);

        // then
        const { content } = result;

        expect(content).toHaveLength(1);
        expect(content[0]).toStrictEqual(veranstaltungMockDTO);
    });

    test('bewertung mindestens', async () => {
        // given
        const suchparameter: Suchparameter = { bewertung };
        const pageable: Pageable = { number: 1, size: 5 };
        // return von prismaClient.veranstaltung.findMany()
        findManyMock.mockResolvedValueOnce([veranstaltungMock]);
        // return von prismaClient.veranstaltung.count()
        countMock.mockResolvedValueOnce(1);

        // when
        const result = await find(suchparameter as Record<string, string>, pageable);

        // then
        const { content } = result;

        expect(content).toHaveLength(1);
        expect(content[0]).toStrictEqual(veranstaltungMockDTO);
    });

    test('bewertung keine Zahl', async () => {
        // given
        const suchparameter: Suchparameter = { bewertung: 'FALSCH' };
        const pageable: Pageable = { number: 1, size: 5 };

        // when / then
        await expect(find(suchparameter as Record<string, string>, pageable)).rejects.toThrow(
            /^Ungueltige Suchparameter/u,
        );
    });

    test('eintrittspreis max', async () => {
        // given
        const suchparameter: Suchparameter = { eintrittspreis: eintrittspreisNumber };
        const pageable: Pageable = { number: 1, size: 5 };
        // return von prismaClient.veranstaltung.findMany()
        findManyMock.mockResolvedValueOnce([veranstaltungMock]);
        // return von prismaClient.veranstaltung.count()
        countMock.mockResolvedValueOnce(1);

        // when
        const result = await find(suchparameter as Record<string, string>, pageable);

        // then
        const { content } = result;

        expect(content).toHaveLength(1);
        expect(content[0]).toStrictEqual(veranstaltungMockDTO);
    });

    test('anmeldungOffen true', async () => {
        // given
        const suchparameter: Suchparameter = { anmeldungOffen };
        const pageable: Pageable = { number: 1, size: 5 };
        // return von prismaClient.veranstaltung.findMany()
        findManyMock.mockResolvedValueOnce([veranstaltungMock]);
        // return von prismaClient.veranstaltung.count()
        countMock.mockResolvedValueOnce(1);

        // when
        const result = await find(suchparameter as Record<string, string>, pageable);

        // then
        const { content } = result;

        expect(content).toHaveLength(1);
        expect(content[0]).toStrictEqual(veranstaltungMockDTO);
    });

    test('datum', async () => {
        // given
        const suchparameter: Suchparameter = { datum };
        const pageable: Pageable = { number: 1, size: 5 };
        // return von prismaClient.veranstaltung.findMany()
        findManyMock.mockResolvedValueOnce([veranstaltungMock]);
        // return von prismaClient.veranstaltung.count()
        countMock.mockResolvedValueOnce(1);

        // when
        const result = await find(suchparameter as Record<string, string>, pageable);

        // then
        const { content } = result;

        expect(content).toHaveLength(1);
        expect(content[0]).toStrictEqual(veranstaltungMockDTO);
    });

    test('homepage', async () => {
        // given
        const suchparameter: Suchparameter = { homepage };
        const pageable: Pageable = { number: 1, size: 5 };
        // return von prismaClient.veranstaltung.findMany()
        findManyMock.mockResolvedValueOnce([veranstaltungMock]);
        // return von prismaClient.veranstaltung.count()
        countMock.mockResolvedValueOnce(1);

        // when
        const result = await find(suchparameter as Record<string, string>, pageable);

        // then
        const { content } = result;

        expect(content).toHaveLength(1);
        expect(content[0]).toStrictEqual(veranstaltungMockDTO);
    });

    test('suchparameter ungueltig', async () => {
        // given
        const suchparameter: any = { ungueltig: 'FALSCH' };
        const pageable: Pageable = { number: 1, size: 5 };
        findManyMock.mockResolvedValue([]);

        // when / then
        await expect(find(suchparameter, pageable)).rejects.toThrow(/^Ungueltige Suchparameter/u);
    });
});
