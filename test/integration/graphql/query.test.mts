// oxlint-disable max-lines, max-lines-per-function, no-magic-numbers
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
import { Veranstaltungsart, type Prisma } from '../../../src/generated/prisma/client.ts';
import { describe, expect, test } from 'vitest';
import { CONTENT_TYPE } from '../constants.mts';
import { type GraphQLQuery } from './graphql.mts';
import { client } from './client.mts';

export type VeranstaltungDTO = Omit<
    Prisma.VeranstaltungGetPayload<{
        include: {
            titel: true;
        };
    }>,
    'aktualisiert' | 'erzeugt' | 'rabatt'
>;

type VeranstaltungSuccessType = { data: { veranstaltung: VeranstaltungDTO }; errors?: undefined };
type VeranstaltungenSuccessType = {
    data: { veranstaltungen: VeranstaltungDTO[] };
    errors?: undefined;
};

export type ErrorsType = {
    message: string;
    path: string[];
    extensions: { code: string };
}[];
type VeranstaltungErrorsType = { data: { veranstaltung: null }; errors: ErrorsType };
type VeranstaltungenErrorsType = { data: { veranstaltungen: null }; errors: ErrorsType };

// -----------------------------------------------------------------------------
// T e s t d a t e n
// -----------------------------------------------------------------------------
const ids = [1, 20];

const titelArray = ['a', 'l', 't'];
const titelNichtVorhanden = ['xxx', 'yyy', 'zzz'];
const veranstaltungsnummers = ['CAMP-2026-001', 'CAMP-2026-020', 'CAMP-2026-030'];
const bewertungMin = [3, 4];
const bewertungNichtVorhanden = 99;

// -----------------------------------------------------------------------------
// T e s t s
// -----------------------------------------------------------------------------
// Test-Suite
describe('GraphQL Queries', () => {
    test.concurrent.each(ids)('Veranstaltung zu ID %i', async (id) => {
        // given
        const query: GraphQLQuery = {
            query: `
                {
                    veranstaltung(id: "${id}") {
                        version
                        veranstaltungsnummer
                        bewertung
                        art
                        eintrittspreis
                        anmeldungOffen
                        datum
                        homepage
                        schlagwoerter
                        titel {
                            titel
                        }
                        rabatt
                    }
                }
            `,
        };

        // when
        const response: FetchResponse<VeranstaltungSuccessType> = await client.post('', query);

        // then
        const { data, status } = response;

        expect(status).toBe(HttpStatusCode.Ok);
        expect(response.headers[CONTENT_TYPE]).toMatch(/application\/graphql-response\+json/iu);

        const { errors } = data;

        expect(errors).toBeUndefined();

        const graphQLData = data.data;

        expect(graphQLData).toBeDefined();

        const { veranstaltung } = graphQLData;

        expect(veranstaltung.titel?.titel).toMatch(/^\w/u);
        expect(veranstaltung.version).toBeGreaterThan(-1);
        expect(veranstaltung.id).toBeUndefined();
    });

    test.concurrent('Veranstaltung zu nicht-vorhandener ID', async () => {
        // given
        const id = '999999';
        const query: GraphQLQuery = {
            query: `
                {
                    veranstaltung(id: "${id}") {
                        titel {
                            titel
                        }
                    }
                }
            `,
        };

        // when
        const response: FetchResponse<VeranstaltungErrorsType> = await client.post('', query);

        // then
        const { data, status } = response;

        expect(status).toBe(HttpStatusCode.Ok);
        expect(response.headers[CONTENT_TYPE]).toMatch(/application\/graphql-response\+json/iu);
        expect(data.data).toBeNull();

        const { errors } = data;

        expect(errors).toHaveLength(1);

        const [error] = errors;
        const { message, path, extensions } = error!;

        expect(message).toBe(`Es gibt kein Veranstaltung mit der ID ${id}.`);
        expect(path).toBeDefined();
        expect(path![0]).toBe('veranstaltung');
        expect(extensions).toBeDefined();
        expect(extensions!.code).toBe('BAD_USER_INPUT');
    });

    test.concurrent.each(titelArray)('Veranstaltungen zu Teil-Titel %s', async (titel) => {
        // given
        const query: GraphQLQuery = {
            query: `
                    {
                        veranstaltungen(input: {
                            titel: "${titel}"
                        }) {
                            titel {
                                titel
                            }
                        }
                    }
                `,
        };

        // when
        const response: FetchResponse<VeranstaltungenSuccessType> = await client.post('', query);

        // then
        const { data, status } = response;

        expect(status).toBe(HttpStatusCode.Ok);
        expect(response.headers[CONTENT_TYPE]).toMatch(/application\/graphql-response\+json/iu);

        const { errors } = data;

        expect(errors).toBeUndefined();

        const graphQlData = data.data;

        expect(graphQlData).toBeDefined();

        const { veranstaltungen } = graphQlData;

        expect(veranstaltungen).not.toHaveLength(0);

        veranstaltungen
            .map((veranstaltung) => veranstaltung.titel)
            .forEach((tit) =>
                expect(tit?.titel?.toLowerCase()).toStrictEqual(expect.stringContaining(titel)),
            );
    });

    test.concurrent.each(titelNichtVorhanden)(
        'Veranstaltung zu nicht vorhandenem Titel %s',
        async (titel) => {
            // given
            const query: GraphQLQuery = {
                query: `
                    {
                        veranstaltungen(input: {
                            titel: "${titel}"
                        }) {
                            art
                            titel {
                                titel
                            }
                        }
                    }
                `,
            };

            // when
            const response: FetchResponse<VeranstaltungenErrorsType> = await client.post('', query);

            // then
            const { data, status } = response;

            expect(status).toBe(HttpStatusCode.Ok);
            expect(response.headers[CONTENT_TYPE]).toMatch(/application\/graphql-response\+json/iu);
            expect(data.data).toBeNull();

            const { errors } = data;

            expect(errors).toHaveLength(1);

            const [error] = errors;
            const { message, path, extensions } = error!;

            expect(message).toMatch(/^Keine Veranstaltungen gefunden:/u);
            expect(path).toBeDefined();
            expect(path![0]).toBe('veranstaltungen');
            expect(extensions).toBeDefined();
            expect(extensions!.code).toBe('BAD_USER_INPUT');
        },
    );

    test.concurrent.each(veranstaltungsnummers)(
        'Veranstaltung zu Veranstaltungsnummer %s',
        async (veranstaltungsnummerExpected) => {
            // given
            const query: GraphQLQuery = {
                query: `
                    {
                        veranstaltungen(input: {
                            veranstaltungsnummer: "${veranstaltungsnummerExpected}"
                        }) {
                            veranstaltungsnummer
                            titel {
                                titel
                            }
                        }
                    }
                `,
            };

            // when
            const response: FetchResponse<VeranstaltungenSuccessType> = await client.post(
                '',
                query,
            );

            // then
            const { data, status } = response;

            expect(status).toBe(HttpStatusCode.Ok);
            expect(response.headers[CONTENT_TYPE]).toMatch(/application\/graphql-response\+json/iu);

            const { errors } = data;

            expect(errors).toBeUndefined();

            const graphQlData = data.data;

            expect(graphQlData).toBeDefined();

            const { veranstaltungen } = graphQlData;

            expect(veranstaltungen).not.toHaveLength(0);
            expect(veranstaltungen).toHaveLength(1);

            const [veranstaltung] = veranstaltungen;
            const { titel, veranstaltungsnummer } = veranstaltung!;

            expect(veranstaltungsnummer).toBe(veranstaltungsnummerExpected);
            expect(titel?.titel).toBeDefined();
        },
    );

    test.concurrent.each(bewertungMin)(
        'Veranstaltungen mit Mindest-"bewertung" %i',
        async (bewertungExpected) => {
            // given
            const teilTitel = 'a';
            const query: GraphQLQuery = {
                query: `
                    {
                        veranstaltungen(input: {
                            bewertung: ${bewertungExpected},
                            titel: "${teilTitel}"
                        }) {
                            bewertung
                            titel {
                                titel
                            }
                        }
                    }
                `,
            };

            // when
            const response: FetchResponse<VeranstaltungenSuccessType> = await client.post(
                '',
                query,
            );

            // then
            const { data, status } = response;

            expect(status).toBe(HttpStatusCode.Ok);
            expect(response.headers[CONTENT_TYPE]).toMatch(/application\/graphql-response\+json/iu);

            const { errors } = data;

            expect(errors).toBeUndefined();

            const graphQlData = data.data;

            expect(graphQlData).toBeDefined();

            const { veranstaltungen } = graphQlData;

            expect(veranstaltungen).not.toHaveLength(0);

            veranstaltungen.forEach((veranstaltung) => {
                const { bewertung, titel } = veranstaltung;

                expect(bewertung).toBeGreaterThanOrEqual(bewertungExpected);
                expect(titel?.titel?.toLowerCase()).toStrictEqual(
                    expect.stringContaining(teilTitel),
                );
            });
        },
    );

    test.concurrent('Kein Veranstaltung zu nicht-vorhandenem "bewertung"', async () => {
        // given
        const query: GraphQLQuery = {
            query: `
                {
                    veranstaltungen(input: {
                        bewertung: ${bewertungNichtVorhanden}
                    }) {
                        titel {
                            titel
                        }
                    }
                }
            `,
        };

        // when
        const response: FetchResponse<VeranstaltungenErrorsType> = await client.post('', query);

        // then
        const { data, status } = response;

        expect(status).toBe(HttpStatusCode.Ok);
        expect(response.headers[CONTENT_TYPE]).toMatch(/application\/graphql-response\+json/iu);
        expect(data.data).toBeNull();

        const { errors } = data;

        expect(errors).toHaveLength(1);

        const [error] = errors;
        const { message, path, extensions } = error!;

        expect(message).toMatch(/^Keine Veranstaltungen gefunden:/u);
        expect(path).toBeDefined();
        expect(path![0]).toBe('veranstaltungen');
        expect(extensions).toBeDefined();
        expect(extensions!.code).toBe('BAD_USER_INPUT');
    });

    test.concurrent('Veranstaltungen zur Art "VORTRAG"', async () => {
        // given
        const veranstaltungArt: Veranstaltungsart = 'VORTRAG';
        const query: GraphQLQuery = {
            query: `
                {
                    veranstaltungen(input: {
                        art: ${veranstaltungArt}
                    }) {
                        art
                        titel {
                            titel
                        }
                    }
                }
            `,
        };

        // when
        const response: FetchResponse<VeranstaltungenSuccessType> = await client.post('', query);

        // then
        const { data, status } = response;

        expect(status).toBe(HttpStatusCode.Ok);
        expect(response.headers[CONTENT_TYPE]).toMatch(/application\/graphql-response\+json/iu);

        const { errors } = data;

        expect(errors).toBeUndefined();

        const graphQlData = data.data;

        expect(graphQlData).toBeDefined();

        const { veranstaltungen } = graphQlData;

        expect(veranstaltungen).not.toHaveLength(0);

        veranstaltungen.forEach((veranstaltung) => {
            const { art, titel } = veranstaltung;

            expect(art).toBe(veranstaltungArt);
            expect(titel?.titel).toBeDefined();
        });
    });

    test.concurrent('Veranstaltungen zur einer ungueltigen Art', async () => {
        // given
        const veranstaltungArt = 'UNGUELTIG';
        const query: GraphQLQuery = {
            query: `
                {
                    veranstaltungen(input: {
                        art: ${veranstaltungArt}
                    }) {
                        titel {
                            titel
                        }
                    }
                }
            `,
        };

        // when
        const response: FetchResponse<VeranstaltungenErrorsType> = await client.post('', query);

        // then
        const { data, status } = response;

        expect(status).toBe(HttpStatusCode.BadRequest);
        expect(response.headers[CONTENT_TYPE]).toMatch(/application\/graphql-response\+json/iu);
        expect(data.data).toBeUndefined();

        const { errors } = data;

        expect(errors).toHaveLength(1);

        const [error] = errors;
        const { extensions } = error!;

        expect(extensions).toBeDefined();
        expect(extensions!.code).toBe('GRAPHQL_VALIDATION_FAILED');
    });

    test.concurrent('Veranstaltungen mit anmeldungOffen=true', async () => {
        // given
        const query: GraphQLQuery = {
            query: `
                {
                    veranstaltungen(input: {
                        anmeldungOffen: true
                    }) {
                        anmeldungOffen
                        titel {
                            titel
                        }
                    }
                }
            `,
        };

        // when
        const response: FetchResponse<VeranstaltungenSuccessType> = await client.post('', query);

        // then
        const { data, status } = response;

        expect(status).toBe(HttpStatusCode.Ok);
        expect(response.headers[CONTENT_TYPE]).toMatch(/application\/graphql-response\+json/iu);

        const { errors } = data;

        expect(errors).toBeUndefined();

        const graphQlData = data.data;

        expect(graphQlData).toBeDefined();

        const { veranstaltungen } = graphQlData;

        expect(veranstaltungen).not.toHaveLength(0);

        veranstaltungen.forEach((veranstaltung) => {
            const { anmeldungOffen, titel } = veranstaltung;

            expect(anmeldungOffen).toBe(true);
            expect(titel?.titel).toBeDefined();
        });
    });
});
