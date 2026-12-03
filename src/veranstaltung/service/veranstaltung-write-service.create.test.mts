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

import { type VeranstaltungCreate, create } from './veranstaltung-write-service.mts';
import { Veranstaltungsart, Prisma, PrismaClient } from '../../generated/prisma/client.ts';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { VeranstaltungsnummerExistsError } from './errors.mts';
import type Mail from 'nodemailer/lib/mailer/index.d.ts';
import { type createTransport } from 'nodemailer';

// Hoisting: wird an den (Datei-) Anfang verschoben
const { createMock, countMock, transactionMock, createTransportMock, sendMailMock } = vi.hoisted(
    () => {
        return {
            createMock: vi.fn<Prisma.VeranstaltungDelegate['create']>(),
            countMock: vi.fn<Prisma.VeranstaltungDelegate['count']>(),
            transactionMock: vi.fn<PrismaClient['$transaction']>(),
            createTransportMock: vi.fn<typeof createTransport>(),
            sendMailMock: vi.fn<Mail['sendMail']>(),
        };
    },
);

// vi.mock() bewirkt Hoisting
vi.mock(import('../../config/prisma-client.mts'), () => {
    return {
        prismaClient: {
            veranstaltung: {
                create: createMock,
                count: countMock,
            },
            $transaction: transactionMock,
        } as unknown as PrismaClient,
    };
});

vi.mock(import('nodemailer'), () => {
    return {
        createTransport: createTransportMock as unknown as typeof createTransport,
    };
});

const veranstaltung: VeranstaltungCreate = {
    veranstaltungsnummer: '978-0-007-00644-1',
    bewertung: 1,
    art: Veranstaltungsart.WORKSHOP,
    eintrittspreis: new Prisma.Decimal(1.1),
    rabatt: new Prisma.Decimal(0.0123),
    anmeldungOffen: true,
    datum: new Date(),
    homepage: 'https://create.com',
    schlagwoerter: ['CAMPUS'],
    titel: {
        create: {
            titel: 'Titel',
            untertitel: 'Untertitel',
        },
    },
};

describe('veranstaltung-write-service: create', () => {
    beforeEach(() => {
        transactionMock.mockImplementation(
            async (transactionBody: (tx: Prisma.TransactionClient) => Promise<unknown>) =>
                await transactionBody({
                    veranstaltung: {
                        create: createMock,
                        count: countMock,
                    },
                } as unknown as Prisma.TransactionClient),
        );
        createTransportMock.mockReturnValue({ sendMail: sendMailMock } as unknown as ReturnType<
            typeof createTransport
        >);
    });

    test('Neues Veranstaltung', async () => {
        // given
        const idMock = 1;
        const veranstaltungTmp: any = { ...veranstaltung };
        veranstaltungTmp.id = idMock;
        veranstaltungTmp.titel.create.id = 11;
        veranstaltungTmp.titel.create.veranstaltungId = idMock;

        // return von tx.veranstaltung.create()
        createMock.mockResolvedValue(veranstaltungTmp);
        // sendMail ist eine void-Funktion
        sendMailMock.mockResolvedValue(null);

        // when
        const id = await create(veranstaltung);

        // then
        expect(id).toBe(idMock);
        expect(sendMailMock).toHaveBeenCalledOnce();
    });

    test('Neues Veranstaltung: Veranstaltungsnummer bereits vorhanden', async () => {
        // given
        // return von prismaClient.veranstaltung.count({ where: { veranstaltungsnummer } }) liefert 1
        countMock.mockResolvedValueOnce(1);

        // when / then
        await expect(create(veranstaltung)).rejects.toBeInstanceOf(VeranstaltungsnummerExistsError);
        expect(transactionMock).not.toHaveBeenCalled();
        expect(sendMailMock).not.toHaveBeenCalled();
    });
});
