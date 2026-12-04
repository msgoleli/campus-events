// oxlint-disable max-lines-per-function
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

import { BEARER, IF_MATCH } from '../constants.mts';
import { type FetchResponse, HttpStatusCode } from '../fetch-client.mts';
import { beforeAll, describe, expect, test } from 'vitest';
import { type ProblemDetails } from '../../../src/problem-details.mts';
import { type VeranstaltungUpdateType } from '../../../src/veranstaltung/validation/veranstaltung-validation.mts';
import { client } from './client.mts';
import { getToken } from './token.mts';

// -----------------------------------------------------------------------------
// T e s t d a t e n
// -----------------------------------------------------------------------------
const geaendertesVeranstaltung: Omit<VeranstaltungUpdateType, 'datum'> & {
    datum: string;
} = {
    veranstaltungsnummer: 'CAMP-2026-030',
    bewertung: 5,
    art: 'WORKSHOP',
    eintrittspreis: 3333,
    rabatt: 0.033,
    anmeldungOffen: true,
    datum: '2025-03-03T00:00:00Z',
    homepage: 'https://geaendert.put.rest',
    schlagwoerter: ['KULTUR'],
};
const idVorhanden = '30';

const idNichtVorhanden = '999999';

const geaendertesVeranstaltungInvalid: Record<string, unknown> = {
    veranstaltungsnummer: 'falsche-Veranstaltungsnummer',
    bewertung: -1,
    art: 'UNSICHTBAR',
    eintrittspreis: -1,
    rabatt: 2,
    anmeldungOffen: true,
    datum: '12345-123-123',
    homepage: 'anyHomepage',
};

const veraltesVeranstaltung: Omit<VeranstaltungUpdateType, 'datum'> & {
    datum: string;
} = {
    veranstaltungsnummer: 'CAMP-2026-040',
    bewertung: 1,
    art: 'VORTRAG',
    eintrittspreis: 44.4,
    rabatt: 0.04,
    anmeldungOffen: true,
    datum: '2025-02-04T00:00:00Z',
    homepage: 'https://acme.de',
    schlagwoerter: ['CAMPUS'],
};

// -----------------------------------------------------------------------------
// T e s t s
// -----------------------------------------------------------------------------
// Test-Suite
describe('PUT /rest/:id', () => {
    let token: string;

    beforeAll(async () => {
        token = await getToken('admin', 'p');
    });

    test('Vorhandenes Veranstaltung aendern', async () => {
        // given
        const headers = new Headers();
        headers.set('Authorization', `${BEARER} ${token}`);
        headers.set(IF_MATCH, '"0"');

        // when
        const { status } = await client.put(`/${idVorhanden}`, geaendertesVeranstaltung, {
            headers,
        });

        // then
        expect(status).toBe(HttpStatusCode.NoContent);
    });

    test('Nicht-vorhandenes Veranstaltung aendern', async () => {
        // given
        const headers = new Headers();
        headers.set('Authorization', `${BEARER} ${token}`);
        headers.set(IF_MATCH, '"0"');

        // when
        const { status } = await client.put(`/${idNichtVorhanden}`, geaendertesVeranstaltung, {
            headers,
        });

        // then
        expect(status).toBe(HttpStatusCode.NotFound);
    });

    test('Vorhandenes Veranstaltung aendern, aber mit ungueltigen Daten', async () => {
        // given
        const headers = new Headers();
        headers.set('Authorization', `${BEARER} ${token}`);
        headers.set(IF_MATCH, '"0"');
        const expectedPaths = [
            'veranstaltungsnummer',
            'bewertung',
            'art',
            'eintrittspreis',
            'rabatt',
            'datum',
            'homepage',
        ];

        // when
        const { data, status }: FetchResponse<ProblemDetails> = await client.put(
            `/${idVorhanden}`,
            geaendertesVeranstaltungInvalid,
            {
                headers,
            },
        );

        // then
        expect(status).toBe(HttpStatusCode.UnprocessableContent);

        const { detail } = data;

        expect(detail).toBeDefined();
        expect(detail).toHaveLength(expectedPaths.length);

        const paths = detail.map((det: any) => det.path[0]);

        expect(paths).toStrictEqual(expect.arrayContaining(expectedPaths));
    });

    test('Vorhandenes Veranstaltung aendern, aber ohne Versionsnummer', async () => {
        // given
        const headers = new Headers();
        headers.set('Authorization', `${BEARER} ${token}`);

        // when
        const { data, status }: FetchResponse<ProblemDetails> = await client.put(
            `/${idVorhanden}`,
            geaendertesVeranstaltung,
            {
                headers,
            },
        );

        // then
        expect(status).toBe(HttpStatusCode.PreconditionRequired);

        const { detail, statusCode } = data;

        expect(detail).toContain(IF_MATCH);
        expect(statusCode).toBe(HttpStatusCode.PreconditionRequired);
    });

    test('Vorhandenes Veranstaltung aendern, aber mit alter Versionsnummer', async () => {
        // given
        const headers = new Headers();
        headers.set('Authorization', `${BEARER} ${token}`);
        headers.set(IF_MATCH, '"-1"');

        // when
        const { data, status }: FetchResponse<ProblemDetails> = await client.put(
            `/${idVorhanden}`,
            veraltesVeranstaltung,
            {
                headers,
            },
        );

        // then
        expect(status).toBe(HttpStatusCode.PreconditionFailed);

        const { detail, statusCode } = data;

        expect(detail).toMatch(/Versionsnummer/u);
        expect(statusCode).toBe(HttpStatusCode.PreconditionFailed);
    });

    test('Vorhandenes Veranstaltung aendern, aber ohne Token', async () => {
        // given
        const headers = new Headers();
        headers.set(IF_MATCH, '"0"');

        // when
        const { status } = await client.put(`/${idVorhanden}`, geaendertesVeranstaltung, {
            headers,
        });

        // then
        expect(status).toBe(HttpStatusCode.Unauthorized);
    });

    test('Vorhandenes Veranstaltung aendern, aber mit falschem Token', async () => {
        // given
        const headers = new Headers();
        headers.set('Authorization', `${BEARER} FALSCHER_TOKEN`);
        headers.set(IF_MATCH, '"0"');

        // when
        const { status } = await client.put(`/${idVorhanden}`, geaendertesVeranstaltung, {
            headers,
        });

        // then
        expect(status).toBe(HttpStatusCode.Unauthorized);
    });
});
