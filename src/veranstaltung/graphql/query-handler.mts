// Copyright (C) 2026 - present Juergen Zimmermann, Hochschule Karlsruhe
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
    type Veranstaltung,
    type ID,
    type SuchParameterInput,
    toVeranstaltungType,
    toSuchparameter,
} from './types.mts';
import {
    type VeranstaltungMitTitelDTO,
    type VeranstaltungMitTitelUndAbbildungenDTO,
    find,
    findById,
} from '../service/veranstaltung-service.mts';
import { GraphQLError } from 'graphql';
import { NotFoundError } from '../service/errors.mts';
import { type Slice } from '../service/slice.mts';
import { createPageable } from '../service/pageable.mts';
import { getLogger } from '../../logger/logger.mts';

const logger = getLogger('query-handler');

export const veranstaltungHandler = async (id: ID) => {
    logger.debug('veranstaltungHandler: id=%s', id);

    let veranstaltung: Veranstaltung;
    try {
        const veranstaltungDB: VeranstaltungMitTitelUndAbbildungenDTO = await findById({
            id: Number.parseInt(id, 10),
        });
        veranstaltung = toVeranstaltungType(veranstaltungDB);
    } catch (err) {
        if (err instanceof NotFoundError) {
            logger.debug('veranstaltungHandler: Kein Veranstaltung gefunden.');
            // GraphQLError wird von Yoga gefangen und in die Property "errors"
            // vom Response-Body transformiert.
            // https://the-guild.dev/graphql/yoga-server/tutorial/basic/09-error-handling
            throw new GraphQLError(err.message, {
                extensions: {
                    // https://the-guild.dev/graphql/yoga-server/docs/features/error-masking#error-codes-and-other-extensions
                    // https://www.apollographql.com/docs/apollo-server/data/errors
                    code: 'BAD_USER_INPUT',
                },
            });
        }

        const { message } = err as Error;
        throw new GraphQLError(message, {
            extensions: {
                code: 'INTERNAL_SERVER_ERROR',
            },
        });
    }

    logger.debug('veranstaltungHandler: result=%o', veranstaltung);
    return veranstaltung;
};

export const veranstaltungenHandler = async (input?: SuchParameterInput | undefined) => {
    logger.debug('veranstaltungenHandler: input=%o', input ?? 'undefined');
    const pageable = createPageable({});
    const suchparameter = toSuchparameter(input);

    let veranstaltungenSlice: Readonly<Slice<Readonly<VeranstaltungMitTitelDTO>>>;
    try {
        veranstaltungenSlice = await find(suchparameter, pageable);
    } catch (err) {
        if (err instanceof NotFoundError) {
            logger.debug('Keine Veranstaltungen gefunden.');
            throw new GraphQLError(err.message, {
                extensions: {
                    code: 'BAD_USER_INPUT',
                },
            });
        }

        const { message } = err as Error;
        throw new GraphQLError(message, {
            extensions: {
                code: 'INTERNAL_SERVER_ERROR',
            },
        });
    }
    logger.debug('veranstaltungenHandler: veranstaltungenSlice=%o', veranstaltungenSlice);

    const result = veranstaltungenSlice.content.map((veranstaltung) =>
        toVeranstaltungType(veranstaltung as VeranstaltungMitTitelUndAbbildungenDTO),
    );
    logger.debug('veranstaltungenHandler: result=%o', result);
    return result;
};
