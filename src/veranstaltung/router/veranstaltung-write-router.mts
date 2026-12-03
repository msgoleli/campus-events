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

/**
 * Das Modul besteht aus Router für die Verwaltung von Veranstaltungen.
 * @packageDocumentation
 */

import {
    type VeranstaltungCreate,
    type VeranstaltungsdateiCreated,
    type VeranstaltungUpdate,
    addFile,
    create,
    deleteFn,
    update,
} from '../service/veranstaltung-write-service.mts';
import {
    VeranstaltungNeuSchema,
    type VeranstaltungNeuType,
    VeranstaltungUpdateSchema,
    type VeranstaltungUpdateType,
} from './veranstaltung-validation.mts';
import { badRequest, createProblemDetails, preconditionRequired } from '../../problem-details.mts';
import { File } from 'node:buffer';
import { Hono } from 'hono';
import { createBaseUrl } from './create-base-url.mts';
import { getLogger } from '../../logger/logger.mts';
import { rolesRequired } from '../../security/roles-required.mts';

/**
 * Router für die Verwaltung von Veranstaltungen.
 * @author [Jürgen Zimmermann](mailto:Juergen.Zimmermann@h-ka.de)
 */
export const router = new Hono();

const logger = getLogger('veranstaltung-write-router');
const MAX_FILE_SIZE_BYTES = 10_485_760;

// -----------------------------------------------------------------------------
// N e u a n l e g e n
// -----------------------------------------------------------------------------
const veranstaltungDtoToVeranstaltungCreateInput = (veranstaltungDTO: VeranstaltungNeuType): VeranstaltungCreate => {
    const abbildungen = veranstaltungDTO.abbildungen?.map((abbildungDTO) => {
        const abbildung = {
            beschriftung: abbildungDTO.beschriftung,
            contentType: abbildungDTO.contentType,
        };
        return abbildung;
    });
    const veranstaltung: VeranstaltungCreate = {
        version: 0,
        veranstaltungsnummer: veranstaltungDTO.veranstaltungsnummer,
        bewertung: veranstaltungDTO.bewertung,
        art: veranstaltungDTO.art ?? null,
        eintrittspreis: veranstaltungDTO.eintrittspreis,
        rabatt: veranstaltungDTO.rabatt ?? 0,
        anmeldungOffen: veranstaltungDTO.anmeldungOffen ?? false,
        datum: veranstaltungDTO.datum ?? null,
        homepage: veranstaltungDTO.homepage ?? null,
        schlagwoerter: veranstaltungDTO.schlagwoerter ?? [],
        titel: {
            create: {
                titel: veranstaltungDTO.titel.titel,
                untertitel: veranstaltungDTO.titel.untertitel ?? null,
            },
        },
        abbildungen: { create: abbildungen ?? [] },
    };
    return veranstaltung;
};

router.post('/', rolesRequired('admin', 'user'), async (c) => {
    let requestBody: unknown;
    try {
        requestBody = await c.req.json();
    } catch {
        return createProblemDetails(c, badRequest, 'Ungueltiges JSON');
    }

    // Validierung mit Zod: ZodError wird geworfen, falls Validierung nicht erfolgreich
    const veranstaltungDTO: VeranstaltungNeuType = VeranstaltungNeuSchema.parse(requestBody);
    logger.debug('post: veranstaltungDTO=%o', veranstaltungDTO);

    const veranstaltung = veranstaltungDtoToVeranstaltungCreateInput(veranstaltungDTO);
    const id = await create(veranstaltung);

    const location = `${createBaseUrl(c.req)}/${id}`;
    const { header, body } = c;
    header('Location', location);
    return body(null, 201);
});

// -----------------------------------------------------------------------------
// A e n d e r n
// -----------------------------------------------------------------------------
const veranstaltungDtoToVeranstaltungUpdate = (veranstaltungDTO: VeranstaltungUpdateType): VeranstaltungUpdate => {
    return {
        version: 0,
        veranstaltungsnummer: veranstaltungDTO.veranstaltungsnummer,
        bewertung: veranstaltungDTO.bewertung,
        art: veranstaltungDTO.art ?? null,
        eintrittspreis: veranstaltungDTO.eintrittspreis,
        rabatt: veranstaltungDTO.rabatt ?? 0,
        anmeldungOffen: veranstaltungDTO.anmeldungOffen ?? false,
        datum: veranstaltungDTO.datum ?? null,
        homepage: veranstaltungDTO.homepage ?? null,
        schlagwoerter: veranstaltungDTO.schlagwoerter ?? [],
    };
};

router.put('/:id', rolesRequired('admin', 'user'), async (c) => {
    const { req } = c;
    const id = req.param('id') ?? '-1';
    logger.debug('put: id=%s', id);
    const idNumber = Number.parseInt(id, 10);
    if (Number.isNaN(idNumber)) {
        // https://hono.dev/docs/api/context#notfound
        return c.notFound();
    }

    // https://hono.dev/docs/api/request#header
    const version = req.header('If-Match');
    logger.debug('put: version=%s', version);
    if (version === undefined) {
        logger.debug('put: version === undefined');
        return createProblemDetails(c, preconditionRequired, 'Header "If-Match" fehlt');
    }

    // Validierung mit Zod
    let requestBody: unknown;
    try {
        requestBody = await c.req.json();
    } catch {
        return createProblemDetails(c, badRequest, 'Ungueltiges JSON');
    }
    const veranstaltungDTO: VeranstaltungUpdateType = VeranstaltungUpdateSchema.parse(requestBody);
    logger.debug('put: veranstaltungDTO=%o', veranstaltungDTO);

    const veranstaltung = veranstaltungDtoToVeranstaltungUpdate(veranstaltungDTO);
    const neueVersion = await update({
        id: idNumber,
        veranstaltung,
        version,
    });
    logger.debug('put: neueVersion=%d', neueVersion);
    const headers = {
        ETag: `"${neueVersion}"`,
    };
    return c.body(null, 204, headers);
});

// -----------------------------------------------------------------------------
// L o e s c h e n
// -----------------------------------------------------------------------------
router.delete('/:id', rolesRequired('admin'), async (c) => {
    const id = c.req.param('id') ?? '-1';
    logger.debug('delete: id=%s', id);
    const idNumber = Number.parseInt(id, 10);
    const { body } = c;
    if (Number.isNaN(idNumber)) {
        return body(null, 204);
    }

    await deleteFn(idNumber);
    return body(null, 204);
});

// -----------------------------------------------------------------------------
// F i l e   U p l o a d
// -----------------------------------------------------------------------------
router.post('/:id', rolesRequired('admin', 'user'), async (c) => {
    const id = c.req.param('id') ?? '-1';
    logger.debug('upload: id=%s', id);
    const idNumber = Number.parseInt(id, 10);
    if (Number.isNaN(idNumber)) {
        return c.notFound();
    }

    const contentType = c.req.header('Content-Type');
    logger.debug('upload: contentType=%s', contentType);

    // https://hono.dev/examples/file-upload
    // https://dev.to/aaronksaunders/quick-rest-api-file-upload-with-hono-js-and-drizzle-49ok
    const body = await c.req.parseBody();
    const { file } = body;
    if (file === undefined || (Array.isArray(file) && file.length !== 1)) {
        return createProblemDetails(c, badRequest, 'Keine oder mehrere Dateien hochgeladen');
    }
    if (!(file instanceof File)) {
        return createProblemDetails(c, badRequest, `Ungueltiger Typ beim Upload: ${typeof file}`);
    }

    const { name, size, type } = file;
    logger.debug('upload: name=%s, size=%d, type=%s', name, size, type);
    if (size > MAX_FILE_SIZE_BYTES) {
        return createProblemDetails(c, badRequest, `Datei mit ${size} Bytes`);
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    const veranstaltungsdatei: VeranstaltungsdateiCreated | undefined = await addFile(idNumber, buffer, name, size, type);
    logger.debug(
        'upload: id=%s, byteLength=%s, filename=%s, mimetype=%s',
        veranstaltungsdatei?.id,
        veranstaltungsdatei?.data.byteLength,
        veranstaltungsdatei?.filename,
        veranstaltungsdatei?.mimetype,
    );

    const location = `${createBaseUrl(c.req)}/file/${id}`;
    c.header('Location', location);
    return c.body(null, 204);
});
