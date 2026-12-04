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

import { type FetchResponse, HttpStatusCode } from '../fetch-client.mts';
import { CONTENT_TYPE, restURL } from '../constants.mts';
import { describe, expect, test } from 'vitest';
import { type Veranstaltung } from '../../../src/generated/prisma/client.ts';
import { type VeranstaltungMitTitel } from '../../../src/veranstaltung/service/veranstaltung-service.mts';
import { type Page } from '../../../src/veranstaltung/router/page.mts';
import { client } from './client.mts';

type VeranstaltungType = Omit<Veranstaltung, 'eintrittspreis' | 'rabatt'> & {
    eintrittspreis: string;
    rabatt: string;
};

type VeranstaltungMitTitelType = Omit<VeranstaltungMitTitel, 'eintrittspreis' | 'rabatt'> & {
    eintrittspreis: string;
    rabatt: string;
};

// -----------------------------------------------------------------------------
// T e s t d a t e n
// -----------------------------------------------------------------------------
const titelArray = ['a', 'l', 't'];
const titelNichtVorhanden = ['xxx', 'yyy', 'zzz'];
const veranstaltungsnummers = ['CAMP-2026-001', 'CAMP-2026-020', 'CAMP-2026-030'];
const bewertungMin = [3, 4];
const eintrittspreisMax = [33.5, 66.6];
const schlagwoerter = ['campus', 'technik'];
const schlagwoerterNichtVorhanden = ['csharp', 'cobol'];

// -----------------------------------------------------------------------------
// T e s t s
// -----------------------------------------------------------------------------
// Test-Suite
describe('GET /rest', () => {
    test.concurrent('Alle Veranstaltungen', async () => {
        // given
        // when
        const { data, headers, status }: FetchResponse<Page<VeranstaltungType>> =
            await client.get('');

        // then
        expect(status).toBe(HttpStatusCode.Ok);
        expect(headers[CONTENT_TYPE]).toMatch(/json/iu);

        data.content
            .map((veranstaltung) => veranstaltung.id)
            .forEach((id) => {
                expect(id).toBeDefined();
            });
    });

    test.concurrent.each(titelArray)('Veranstaltungen mit Teil-Titel %s suchen', async (titel) => {
        // given
        const params = new URLSearchParams({ titel });
        const url = `${restURL}?${params}`;

        // when
        const { data, headers, status }: FetchResponse<Page<VeranstaltungMitTitelType>> =
            await client.get(url);

        // then
        expect(status).toBe(HttpStatusCode.Ok);
        expect(headers[CONTENT_TYPE]).toMatch(/json/iu);

        expect(data).toBeDefined();

        // Jedes Veranstaltung hat einen Titel mit dem Teilstring
        data.content
            .map((veranstaltung) => veranstaltung.titel)
            .forEach((tit) =>
                expect(tit?.titel?.toLowerCase()).toStrictEqual(expect.stringContaining(titel)),
            );
    });

    test.concurrent.each(titelNichtVorhanden)(
        'Veranstaltungen zu nicht vorhandenem Teil-Titel %s suchen',
        async (titel) => {
            // given
            const params = new URLSearchParams({ titel });
            const url = `${restURL}?${params}`;

            // when
            const { status } = await client.get(url);

            // then
            expect(status).toBe(HttpStatusCode.NotFound);
        },
    );

    test.concurrent.each(veranstaltungsnummers)(
        'Veranstaltung mit Veranstaltungsnummer %s suchen',
        async (veranstaltungsnummer) => {
            // given
            const params = new URLSearchParams({ veranstaltungsnummer });
            const url = `${restURL}?${params}`;

            // when
            const { data, headers, status }: FetchResponse<Page<VeranstaltungType>> =
                await client.get(url);

            // then
            expect(status).toBe(HttpStatusCode.Ok);
            expect(headers[CONTENT_TYPE]).toMatch(/json/iu);

            expect(data).toBeDefined();

            // 1 Veranstaltung mit der Veranstaltungsnummer
            const veranstaltungen = data.content;

            expect(veranstaltungen).toHaveLength(1);

            const [veranstaltung] = veranstaltungen;
            const veranstaltungsnummerFound = veranstaltung?.veranstaltungsnummer;

            expect(veranstaltungsnummerFound).toBe(veranstaltungsnummer);
        },
    );

    test.concurrent.each(bewertungMin)(
        'Veranstaltungen mit Mindest-"bewertung" %i suchen',
        async (bewertung) => {
            // given
            const params = new URLSearchParams({ bewertung: bewertung.toString() });
            const url = `${restURL}?${params}`;

            // when
            const { data, headers, status }: FetchResponse<Page<VeranstaltungType>> =
                await client.get(url);

            // then
            expect(status).toBe(HttpStatusCode.Ok);
            expect(headers[CONTENT_TYPE]).toMatch(/json/iu);

            // Jedes Veranstaltung hat eine Bewertung >= bewertung
            data.content
                .map((veranstaltung) => veranstaltung.bewertung)
                .forEach((rat) => expect(rat).toBeGreaterThanOrEqual(bewertung));
        },
    );

    test.concurrent.each(eintrittspreisMax)(
        'Veranstaltungen mit max. Preis %d suchen',
        async (eintrittspreis) => {
            // given
            const params = new URLSearchParams({ eintrittspreis: eintrittspreis.toString() });
            const url = `${restURL}?${params}`;

            // when
            const { data, status, headers }: FetchResponse<Page<VeranstaltungType>> =
                await client.get(url);

            // then
            expect(status).toBe(HttpStatusCode.Ok);
            expect(headers[CONTENT_TYPE]).toMatch(/json/iu);

            // Jedes Veranstaltung hat einen Preis <= eintrittspreis
            data.content
                .map((veranstaltung) => veranstaltung?.eintrittspreis ?? 0)
                .forEach((pr) => expect(Number(pr)).toBeLessThanOrEqual(eintrittspreis));
        },
    );

    test.concurrent.each(schlagwoerter)(
        'Mind. 1 Veranstaltung mit Schlagwort %s',
        async (schlagwort) => {
            // given
            const params = new URLSearchParams({ [schlagwort]: 'true' });
            const url = `${restURL}?${params}`;

            // when
            const { data, status, headers }: FetchResponse<Page<VeranstaltungType>> =
                await client.get(url);

            // then
            expect(status).toBe(HttpStatusCode.Ok);
            expect(headers[CONTENT_TYPE]).toMatch(/json/iu);

            // JSON-Array mit mind. 1 JSON-Objekt
            expect(data).toBeDefined();

            // Jedes Veranstaltung hat im Array der Schlagwoerter z.B. "campus"
            data.content
                .map((veranstaltung) => veranstaltung.schlagwoerter)
                .forEach((sw) =>
                    expect(sw).toStrictEqual(expect.arrayContaining([schlagwort.toUpperCase()])),
                );
        },
    );

    test.concurrent.each(schlagwoerterNichtVorhanden)(
        'Keine Veranstaltungen zu einem nicht vorhandenen Schlagwort',
        async (schlagwort) => {
            const params = new URLSearchParams({ [schlagwort]: 'true' });
            const url = `${restURL}?${params}`;

            // when
            const { status } = await client.get(url);

            // then
            expect(status).toBe(HttpStatusCode.NotFound);
        },
    );

    test.concurrent('Keine Veranstaltungen zu einer nicht-vorhandenen Property', async () => {
        // given
        const params = new URLSearchParams({ foo: 'bar' });
        const url = `${restURL}?${params}`;

        // when
        const { status } = await client.get(url);

        // then
        expect(status).toBe(HttpStatusCode.NotFound);
    });
});
