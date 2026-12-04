// oxlint-disable max-lines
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

import { VeranstaltungDTO, type VeranstaltungSelect } from './veranstaltung-dto.mts';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { find, findAll } from './veranstaltung-service.mts';
import { type Pageable } from './pageable.mts';
import { type Suchparameter } from './suchparameter.mts';
import { type TitelSelect } from './titel-dto.mts';

// Hoisting: wird an den (Datei-) Anfang verschoben
const { selectMock, fromMock, innerJoinMock, whereMock, offsetMock, limitMock } = vi.hoisted(() => {
    return {
        selectMock: vi.fn<(...args: unknown[]) => unknown>(),
        fromMock: vi.fn<(...args: unknown[]) => unknown>(),
        innerJoinMock: vi.fn<(...args: unknown[]) => unknown>(),
        whereMock: vi.fn<(...args: unknown[]) => unknown>(),
        offsetMock: vi.fn<(...args: unknown[]) => unknown>(),
        limitMock: vi.fn<(...args: unknown[]) => Promise<unknown>>(),
    };
});

// vi.mock() bewirkt Hoisting
vi.mock(import('../../config/db.mts'), () => {
    return {
        db: {
            select: selectMock,
        } as unknown as typeof import('../../config/db.mts').db,
    };
});

const titel = 'Titel';
const veranstaltungsnummer = 'CAMP-2026-004';
const art = 'WORKSHOP';
const bewertung = 1;
const eintrittspreis = 1.1;
const rabatt = 0.123;
const anmeldungOffen = true;
const datum = '2026-02-08';
const homepage = 'https://homepage.com';
const veranstaltungSelectMock: Readonly<VeranstaltungSelect> = {
    id: 1,
    version: 0,
    veranstaltungsnummer,
    bewertung,
    art,
    eintrittspreis,
    rabatt,
    anmeldungOffen,
    datum: new Date(datum),
    homepage,
    schlagwoerter: ['CAMPUS'],
    erzeugt: new Date(datum),
    aktualisiert: new Date(datum),
};
const titelSelectMock: Readonly<TitelSelect> = {
    id: 11,
    titel,
    untertitel: 'Untertitel',
    veranstaltungId: 1,
};

const veranstaltungMockDTO = new VeranstaltungDTO(veranstaltungSelectMock, titelSelectMock);

const mockDrizzleQuery = () => {
    selectMock.mockReturnValueOnce({ from: fromMock }).mockReturnValueOnce({ from: fromMock });
    fromMock.mockReturnValue({ innerJoin: innerJoinMock });
    innerJoinMock.mockReturnValue({ where: whereMock });
    whereMock.mockReturnValueOnce({ offset: offsetMock }).mockResolvedValueOnce([{ count: 1 }]);
    offsetMock.mockReturnValue({ limit: limitMock });
    limitMock.mockResolvedValueOnce([
        { veranstaltung: veranstaltungSelectMock, titel: titelSelectMock },
    ]);
};

const mockDrizzleQueryNotFound = () => {
    selectMock.mockReturnValueOnce({ from: fromMock });
    fromMock.mockReturnValue({ innerJoin: innerJoinMock });
    innerJoinMock.mockReturnValue({ where: whereMock });
    whereMock.mockReturnValueOnce({ offset: offsetMock });
    offsetMock.mockReturnValue({ limit: limitMock });
    limitMock.mockResolvedValueOnce([]);
};

// oxlint-disable-next-line max-lines-per-function
describe('veranstaltung-service: find', () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    test('findAll', async () => {
        // given
        const pageable: Pageable = { number: 1, size: 5 };

        // Mocking der Drizzle-Query
        selectMock.mockReturnValue({ from: fromMock });
        fromMock.mockReturnValue({ innerJoin: innerJoinMock });
        innerJoinMock.mockReturnValue({ offset: offsetMock });
        offsetMock.mockReturnValue({ limit: limitMock });
        limitMock.mockResolvedValueOnce([
            { veranstaltung: veranstaltungSelectMock, titel: titelSelectMock },
        ]);

        // when
        const result = await findAll(pageable);

        // then
        const { content } = result;

        expect(content).toHaveLength(1);
        expect(content[0]).toStrictEqual(veranstaltungMockDTO);
    });

    test('find ohne WHERE', async () => {
        // given
        const pageable: Pageable = { number: 1, size: 5 };

        // Mocking der Drizzle-Query
        selectMock.mockReturnValue({ from: fromMock });
        fromMock.mockReturnValue({ innerJoin: innerJoinMock });
        innerJoinMock.mockReturnValue({ offset: offsetMock });
        offsetMock.mockReturnValue({ limit: limitMock });
        limitMock.mockResolvedValueOnce([
            { veranstaltung: veranstaltungSelectMock, titel: titelSelectMock },
        ]);

        // when
        const result = await find({}, pageable);

        // then
        const { content } = result;

        expect(content).toHaveLength(1);
        expect(content[0]).toStrictEqual(veranstaltungMockDTO);
    });

    test('titel vorhanden', async () => {
        // given
        const suchparameter: Suchparameter = { titel };
        const pageable: Pageable = { number: 1, size: 5 };

        mockDrizzleQuery();

        // when
        const result = await find(suchparameter as Record<string, string>, pageable);

        // then
        const { content, totalElements } = result;

        expect(content).toHaveLength(1);
        expect(content[0]).toStrictEqual(veranstaltungMockDTO);
        expect(totalElements).toBe(1);
    });

    test('titel nicht vorhanden', async () => {
        // given
        const suchparameter: Suchparameter = { titel };
        const pageable: Pageable = { number: 1, size: 5 };

        mockDrizzleQueryNotFound();

        // when / then
        await expect(find(suchparameter as Record<string, string>, pageable)).rejects.toThrow(
            /^Keine Veranstaltungen gefunden/u,
        );
    });

    test('veranstaltungsnummer vorhanden', async () => {
        // given
        const suchparameter: Suchparameter = { veranstaltungsnummer };
        const pageable: Pageable = { number: 1, size: 5 };

        mockDrizzleQuery();

        // when
        const result = await find(suchparameter as Record<string, string>, pageable);

        // then
        const { content, totalElements } = result;

        expect(content).toHaveLength(1);
        expect(content[0]).toStrictEqual(veranstaltungMockDTO);
        expect(totalElements).toBe(1);
    });

    test('veranstaltungsnummer nicht vorhanden', async () => {
        // given
        const suchparameter: Suchparameter = { veranstaltungsnummer };
        const pageable: Pageable = { number: 1, size: 5 };

        mockDrizzleQueryNotFound();

        // when / then
        await expect(find(suchparameter as Record<string, string>, pageable)).rejects.toThrow(
            /^Keine Veranstaltungen gefunden/u,
        );
    });

    test('art vorhanden', async () => {
        // given
        const suchparameter: Suchparameter = { art };
        const pageable: Pageable = { number: 1, size: 5 };

        mockDrizzleQuery();

        // when
        const result = await find(suchparameter as Record<string, string>, pageable);

        // then
        const { content, totalElements } = result;

        expect(content).toHaveLength(1);
        expect(content[0]).toStrictEqual(veranstaltungMockDTO);
        expect(totalElements).toBe(1);
    });

    test('bewertung mindestens', async () => {
        // given
        const suchparameter: Suchparameter = { bewertung };
        const pageable: Pageable = { number: 1, size: 5 };

        mockDrizzleQuery();

        // when
        const result = await find(suchparameter as Record<string, string>, pageable);

        // then
        const { content, totalElements } = result;

        expect(content).toHaveLength(1);
        expect(content[0]).toStrictEqual(veranstaltungMockDTO);
        expect(totalElements).toBe(1);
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
        const suchparameter: Suchparameter = { eintrittspreis };
        const pageable: Pageable = { number: 1, size: 5 };

        mockDrizzleQuery();

        // when
        const result = await find(suchparameter as Record<string, string>, pageable);

        // then
        const { content, totalElements } = result;

        expect(content).toHaveLength(1);
        expect(content[0]).toStrictEqual(veranstaltungMockDTO);
        expect(totalElements).toBe(1);
    });

    test('anmeldungOffen true', async () => {
        // given
        const suchparameter: Suchparameter = { anmeldungOffen };
        const pageable: Pageable = { number: 1, size: 5 };

        // Mocking der Drizzle-Query
        selectMock.mockReturnValueOnce({ from: fromMock }).mockReturnValueOnce({ from: fromMock });
        fromMock.mockReturnValue({ innerJoin: innerJoinMock });
        innerJoinMock.mockReturnValue({ where: whereMock });
        whereMock.mockReturnValueOnce({ offset: offsetMock }).mockResolvedValueOnce([{ count: 1 }]);
        offsetMock.mockReturnValue({ limit: limitMock });
        limitMock.mockResolvedValueOnce([
            { veranstaltung: veranstaltungSelectMock, titel: titelSelectMock },
        ]);

        // when
        const result = await find(suchparameter as Record<string, string>, pageable);

        // then
        const { content, totalElements } = result;

        expect(content).toHaveLength(1);
        expect(content[0]).toStrictEqual(veranstaltungMockDTO);
        expect(totalElements).toBe(1);
    });

    test('datum', async () => {
        // given
        const suchparameter: Suchparameter = { datum };
        const pageable: Pageable = { number: 1, size: 5 };

        mockDrizzleQuery();

        // when
        const result = await find(suchparameter as Record<string, string>, pageable);

        // then
        const { content, totalElements } = result;

        expect(content).toHaveLength(1);
        expect(content[0]).toStrictEqual(veranstaltungMockDTO);
        expect(totalElements).toBe(1);
    });

    test('homepage', async () => {
        // given
        const suchparameter: Suchparameter = { homepage };
        const pageable: Pageable = { number: 1, size: 5 };

        mockDrizzleQuery();

        // when
        const result = await find(suchparameter as Record<string, string>, pageable);

        // then
        const { content, totalElements } = result;

        expect(content).toHaveLength(1);
        expect(content[0]).toStrictEqual(veranstaltungMockDTO);
        expect(totalElements).toBe(1);
    });

    test('suchparameter ungueltig', async () => {
        // given
        const suchparameter: any = { ungueltig: 'FALSCH' };
        const pageable: Pageable = { number: 1, size: 5 };

        mockDrizzleQuery();

        // when / then
        await expect(find(suchparameter, pageable)).rejects.toThrow(/^Ungueltige Suchparameter/u);
    });
});
