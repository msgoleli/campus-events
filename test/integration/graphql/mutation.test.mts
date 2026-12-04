// oxlint-disable max-lines, max-lines-per-function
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

import { type FetchResponse, HttpStatusCode } from '../fetch-client.mts';
import { BEARER, CONTENT_TYPE } from '../constants.mts';
import { beforeAll, describe, expect, test } from 'vitest';
import { type ErrorsType } from './query.test.mts';
import { type GraphQLQuery } from './graphql.mts';
import { client } from './client.mts';
import { getToken } from './token.mts';

// -----------------------------------------------------------------------------
// T e s t d a t e n
// -----------------------------------------------------------------------------
const idLoeschen = '60';

type CreateSuccessType = {
    data: { create: { id: string } };
    errors?: undefined;
};
type CreateErrorsType = { data: { create: null }; errors: ErrorsType };

type UpdateSuccessType = {
    data: { update: { version: number } };
    errors?: undefined;
};
type UpdateErrorsType = { data: { update: null }; errors: ErrorsType };

type DeleteSuccessType = {
    data: { delete: { success: boolean } };
    errors?: undefined;
};
type DeleteErrorsType = { data: { delete: null }; errors: ErrorsType };

// -----------------------------------------------------------------------------
// T e s t s
// -----------------------------------------------------------------------------
// Test-Suite
describe('GraphQL Mutations', () => {
    let token: string;
    let tokenUser: string;

    beforeAll(async () => {
        token = await getToken('admin', 'p');
        tokenUser = await getToken('user', 'p');
    });

    // -------------------------------------------------------------------------
    test('Neues Veranstaltung', async () => {
        // given
        const mutation: GraphQLQuery = {
            query: `
                mutation {
                    create(
                        input: {
                            veranstaltungsnummer: "CAMP-2026-080",
                            bewertung: 1,
                            art: VORTRAG,
                            eintrittspreis: 99.99,
                            rabatt: 0.0123,
                            anmeldungOffen: true,
                            datum: "2022-02-28T00:00:00Z",
                            homepage: "https://create.mutation",
                            schlagwoerter: ["CAMPUS", "TECHNIK"],
                            titel: {
                                titel: "Titelcreatemutation",
                                untertitel: "untertitelcreatemutation"
                            },
                            abbildungen: [{
                                beschriftung: "Abb. 1",
                                contentType: "img/png"
                            }]
                        }
                    ) {
                        id
                    }
                }
            `,
        };
        const headers = new Headers();
        headers.set('Authorization', `${BEARER} ${token}`);

        // when
        const response: FetchResponse<CreateSuccessType> = await client.post('', mutation, {
            headers,
        });

        // then
        const { data, status } = response;

        expect(status).toBe(HttpStatusCode.Ok);
        expect(response.headers[CONTENT_TYPE]).toMatch(/application\/graphql-response\+json/iu);

        const graphQlData = data.data;

        expect(graphQlData).toBeDefined();

        const { create } = graphQlData;

        // Der Wert der Mutation ist die generierte ID
        expect(create).toBeDefined();

        const { id } = create;

        expect(parseInt(id, 10)).toBeGreaterThan(0);
    });

    // -------------------------------------------------------------------------
    test('Veranstaltung mit ungueltigen Werten neu anlegen', async () => {
        // given
        const mutation: GraphQLQuery = {
            query: `
                mutation {
                    create(
                        input: {
                            veranstaltungsnummer: "falsche-Veranstaltungsnummer",
                            bewertung: -1,
                            art: VORTRAG,
                            eintrittspreis: -1,
                            rabatt: 2,
                            anmeldungOffen: false,
                            datum: "12345-123-123",
                            homepage: "anyHomepage",
                            schlagwoerter: ["CAMPUS"],
                            titel: {
                                titel: "?!"
                            }
                        }
                    ) {
                        id
                    }
                }
            `,
        };
        const expectedPaths = [
            'veranstaltungsnummer',
            'bewertung',
            'eintrittspreis',
            'rabatt',
            'datum',
            'homepage',
            'titel',
        ];
        const headers = new Headers();
        headers.set('Authorization', `${BEARER} ${token}`);

        // when
        const response: FetchResponse<CreateErrorsType> = await client.post('', mutation, {
            headers,
        });

        // then
        const { data, status } = response;

        expect(status).toBe(HttpStatusCode.Ok);
        expect(response.headers[CONTENT_TYPE]).toMatch(/application\/graphql-response\+json/iu);
        expect(data.data).toBeNull();

        const { errors } = data;

        expect(errors).toHaveLength(1);

        const [error] = errors;

        expect(error).toBeDefined();

        const { message } = error!;
        const messageArray: any[] = JSON.parse(message);

        expect(messageArray).toBeDefined();
        expect(messageArray).toHaveLength(expectedPaths.length);

        const paths = messageArray.map((msg) => msg.path[0]);

        expect(paths).toStrictEqual(expect.arrayContaining(expectedPaths));
    });

    // -------------------------------------------------------------------------
    test('Veranstaltung aktualisieren', async () => {
        // given
        const mutation: GraphQLQuery = {
            query: `
                mutation {
                    update(
                        input: {
                            id: "40",
                            version: 0,
                            veranstaltungsnummer: "CAMP-2026-040",
                            bewertung: 5,
                            art: WORKSHOP,
                            eintrittspreis: 444.44,
                            rabatt: 0.099,
                            anmeldungOffen: false,
                            datum: "2025-04-04T00:00:00Z",
                            homepage: "https://update.mutation"
                            schlagwoerter: ["KULTUR", "KARRIERE"],
                        }
                    ) {
                        version
                    }
                }
            `,
        };
        const headers = new Headers();
        headers.set('Authorization', `${BEARER} ${token}`);

        // when
        const response: FetchResponse<UpdateSuccessType> = await client.post('', mutation, {
            headers,
        });

        // then
        const { data, status } = response;

        expect(status).toBe(HttpStatusCode.Ok);
        expect(response.headers[CONTENT_TYPE]).toMatch(/application\/graphql-response\+json/iu);

        const { errors } = data;

        expect(errors).toBeUndefined();

        const { update } = data.data;

        // Der Wert der Mutation ist die neue Versionsnummer
        expect(update.version).toBe(1);
    });

    // -------------------------------------------------------------------------
    test('Veranstaltung mit ungueltigen Werten aktualisieren', async () => {
        // given
        const id = '40';
        const mutation: GraphQLQuery = {
            query: `
                mutation {
                    update(
                        input: {
                            id: "${id}",
                            version: 0,
                            veranstaltungsnummer: "falsche-Veranstaltungsnummer",
                            bewertung: -1,
                            art: VORTRAG,
                            eintrittspreis: -1,
                            rabatt: 2,
                            anmeldungOffen: false,
                            datum: "12345-123-123",
                            homepage: "anyHomepage",
                            schlagwoerter: ["CAMPUS", "TECHNIK"]
                        }
                    ) {
                        version
                    }
                }
            `,
        };
        const expectedPaths = [
            'veranstaltungsnummer',
            'bewertung',
            'eintrittspreis',
            'rabatt',
            'datum',
            'homepage',
        ];
        const headers = new Headers();
        headers.set('Authorization', `${BEARER} ${token}`);

        // when
        const response: FetchResponse<UpdateErrorsType> = await client.post('', mutation, {
            headers,
        });

        // then
        const { data, status } = response;

        expect(status).toBe(HttpStatusCode.Ok);
        expect(response.headers[CONTENT_TYPE]).toMatch(/application\/graphql-response\+json/iu);
        expect(data.data.update).toBeNull();

        const { errors } = data;

        expect(errors).toHaveLength(1);

        const [error] = errors!;
        const { message } = error!;
        const messageArray: any[] = JSON.parse(message);

        expect(messageArray).toBeDefined();
        expect(messageArray).toHaveLength(expectedPaths.length);

        const paths = messageArray.map((msg) => msg.path[0]);

        expect(paths).toStrictEqual(expect.arrayContaining(expectedPaths));
    });

    // -------------------------------------------------------------------------
    test('Nicht-vorhandenes Veranstaltung aktualisieren', async () => {
        // given
        const id = '999999';
        const mutation: GraphQLQuery = {
            query: `
                mutation {
                    update(
                        input: {
                            id: "${id}",
                            version: 0,
                            veranstaltungsnummer: "CAMP-2026-040",
                            bewertung: 5,
                            art: VORTRAG,
                            eintrittspreis: 99.99,
                            rabatt: 0.099,
                            anmeldungOffen: false,
                            datum: "2021-01-02T00:00:00Z",
                            homepage: "https://acme.com",
                            schlagwoerter: ["CAMPUS", "TECHNIK"]
                        }
                    ) {
                        version
                    }
                }
            `,
        };
        const headers = new Headers();
        headers.set('Authorization', `${BEARER} ${token}`);

        // when
        const response: FetchResponse<UpdateErrorsType> = await client.post('', mutation, {
            headers,
        });

        // then
        const { data, status } = response;

        expect(status).toBe(HttpStatusCode.Ok);
        expect(response.headers[CONTENT_TYPE]).toMatch(/application\/graphql-response\+json/iu);
        expect(data.data.update).toBeNull();

        const { errors } = data;

        expect(errors).toHaveLength(1);

        const [error] = errors!;

        expect(error).toBeDefined();

        const { message, path, extensions } = error!;

        expect(message).toBe(`Es gibt kein Veranstaltung mit der ID ${id.toLowerCase()}.`);
        expect(path).toBeDefined();
        expect(path![0]).toBe('update');
        expect(extensions).toBeDefined();
        expect(extensions!.code).toBe('BAD_USER_INPUT');
    });

    // -------------------------------------------------------------------------
    test('Veranstaltung loeschen', async () => {
        // given
        const mutation: GraphQLQuery = {
            query: `
                mutation {
                    delete(id: "${idLoeschen}") {
                        success
                    }
                }
            `,
        };
        const headers = new Headers();
        headers.set('Authorization', `${BEARER} ${token}`);

        // when
        const response: FetchResponse<DeleteSuccessType> = await client.post('', mutation, {
            headers,
        });

        // then
        const { data, status } = response;

        expect(status).toBe(HttpStatusCode.Ok);
        expect(response.headers[CONTENT_TYPE]).toMatch(/application\/graphql-response\+json/iu);

        const { errors } = data;

        expect(errors).toBeUndefined();
        // Der Wert der Mutation ist true (falls geloescht wurde) oder false
        expect(data.data.delete.success).toBe(true);
    });

    // -------------------------------------------------------------------------
    test('Veranstaltung loeschen als "user"', async () => {
        // given
        const mutation: GraphQLQuery = {
            query: `
                mutation {
                    delete(id: "${idLoeschen}") {
                        success
                    }
                }
            `,
        };
        const headers = new Headers();
        headers.set('Authorization', `${BEARER} ${tokenUser}`);

        // when
        const response: FetchResponse<DeleteErrorsType> = await client.post('', mutation, {
            headers,
        });

        // then
        const { data, status } = response;

        expect(status).toBe(HttpStatusCode.Ok);
        expect(response.headers[CONTENT_TYPE]).toMatch(/application\/graphql-response\+json/iu);
        expect(data.data.delete).toBeNull();

        const { errors } = data;

        const [error] = errors!;

        expect(error).toBeDefined();

        const { extensions } = error!;

        expect(extensions.code).toBe('FORBIDDEN');
    });
});
