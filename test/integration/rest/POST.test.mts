// oxlint-disable max-lines-per-function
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

import { BEARER, LOCATION } from '../constants.mts';
import { type FetchResponse, HttpStatusCode } from '../fetch-client.mts';
import { beforeAll, describe, expect, test } from 'vitest';
import { type ProblemDetails } from '../../../src/problem-details.mts';
import { type VeranstaltungNeuType } from '../../../src/veranstaltung/validation/veranstaltung-validation.mts';
import { client } from './client.mts';
import { getToken } from './token.mts';
import { idPattern } from '../../../src/veranstaltung/router/create-base-url.mts';

// -----------------------------------------------------------------------------
// T e s t d a t e n
// -----------------------------------------------------------------------------
const neuesVeranstaltung: Omit<VeranstaltungNeuType, 'datum'> & {
    datum: string;
} = {
    veranstaltungsnummer: 'CAMP-2026-071',
    bewertung: 1,
    art: 'WORKSHOP',
    eintrittspreis: 99.99,
    rabatt: 0.0123,
    anmeldungOffen: true,
    datum: '2025-02-28T00:00:00Z',
    homepage: 'https://post.rest',
    schlagwoerter: ['CAMPUS', 'TECHNIK'],
    titel: {
        titel: 'Titelpost',
        untertitel: 'untertitelpos',
    },
    abbildungen: [
        {
            beschriftung: 'Abb. 1',
            contentType: 'img/png',
        },
    ],
};
const neuesVeranstaltungInvalid: Record<string, unknown> = {
    veranstaltungsnummer: 'falsche-Veranstaltungsnummer',
    bewertung: -1,
    art: 'UNSICHTBAR',
    eintrittspreis: -1,
    rabatt: 2,
    anmeldungOffen: true,
    datum: '12345-123-123',
    homepage: 'anyHomepage',
    titel: {
        titel: '?!',
        untertitel: 'Untertitelinvalid',
    },
};
const neuesVeranstaltungVeranstaltungsnummerExistiert: Omit<VeranstaltungNeuType, 'datum'> & {
    datum: string;
} = {
    veranstaltungsnummer: 'CAMP-2026-001',
    bewertung: 1,
    art: 'VORTRAG',
    eintrittspreis: 99.99,
    rabatt: 0.09,
    anmeldungOffen: true,
    datum: '2025-02-28T00:00:00Z',
    homepage: 'https://campus.example.edu/veranstaltungen/071',
    schlagwoerter: ['CAMPUS', 'TECHNIK'],
    titel: {
        titel: 'Titelpostveranstaltungsnummer',
        untertitel: 'Untertitelpostveranstaltungsnummer',
    },
    abbildungen: [],
};

// -----------------------------------------------------------------------------
// T e s t s
// -----------------------------------------------------------------------------
// Test-Suite
describe('POST /rest', () => {
    let token: string;

    beforeAll(async () => {
        token = await getToken('admin', 'p');
    });

    test('Neues Veranstaltung', async () => {
        // given
        const headers = new Headers();
        headers.set('Authorization', `${BEARER} ${token}`);

        // when
        const response = await client.post('', neuesVeranstaltung, { headers });

        // then
        const { status } = response;
        expect(status).toBe(HttpStatusCode.Created);

        const responseHeaders = response.headers;
        const location = responseHeaders[LOCATION.toLowerCase()];

        expect(location).toBeDefined();

        // ID nach dem letzten "/"
        const indexLastSlash = location?.lastIndexOf('/') ?? -1;

        expect(indexLastSlash).not.toBe(-1);

        const idStr = location?.slice(indexLastSlash + 1);

        expect(idStr).toBeDefined();
        expect(idPattern.test(idStr ?? '')).toBe(true);
    });

    test('Neues Veranstaltung mit ungueltigen Daten', async () => {
        // given
        const headers = new Headers();
        headers.set('Authorization', `${BEARER} ${token}`);

        const expectedPaths = [
            'veranstaltungsnummer',
            'bewertung',
            'art',
            'eintrittspreis',
            'rabatt',
            'datum',
            'homepage',
            'titel',
        ];

        // when
        const { data, status }: FetchResponse<ProblemDetails> = await client.post(
            '',
            neuesVeranstaltungInvalid,
            { headers },
        );

        // then
        expect(status).toBe(HttpStatusCode.UnprocessableContent);

        const { detail } = data;

        expect(detail).toBeDefined();
        expect(detail).toHaveLength(expectedPaths.length);

        const paths = detail.map((det: any) => det.path[0]);

        expect(paths).toStrictEqual(expect.arrayContaining(expectedPaths));
    });

    test('Neues Veranstaltung, aber die Veranstaltungsnummer existiert bereits', async () => {
        // given
        const headers = new Headers();
        headers.set('Authorization', `${BEARER} ${token}`);

        // when
        const { data, status }: FetchResponse<ProblemDetails> = await client.post(
            '',
            neuesVeranstaltungVeranstaltungsnummerExistiert,
            { headers },
        );

        // then
        expect(status).toBe(HttpStatusCode.UnprocessableContent);
        expect(data.detail).toStrictEqual(expect.stringContaining('Veranstaltungsnummer'));
    });

    test.concurrent('Neues Veranstaltung, aber ohne Token', async () => {
        // when
        const { status } = await client.post('', neuesVeranstaltung);

        // then
        expect(status).toBe(HttpStatusCode.Unauthorized);
    });

    test.concurrent('Neues Veranstaltung, aber mit falschem Token', async () => {
        // given
        const headers = new Headers();
        headers.set('Authorization', `${BEARER} FALSCHER_TOKEN`);

        // when
        const { status } = await client.post('', neuesVeranstaltung, { headers });

        // then
        expect(status).toBe(HttpStatusCode.Unauthorized);
    });

    // eslint-disable-next-line @technik-eslint/no-empty-function
    test.concurrent.todo('Abgelaufener Token', () => {});
});
