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

import { createFetchClient, type FetchResponse } from '../fetch-client.mts';
import { baseURL, tokenPath } from '../constants.mts';

const tokenURL = `${baseURL}${tokenPath}`;

const client = createFetchClient(tokenURL, { accept: 'application/json' });

export const getToken = async (username: string, password: string) => {
    const body = {
        username,
        password,
    };

    const { data, status }: FetchResponse<{ access_token: string }> = await client.query('', body);

    if (
        status !== 200 ||
        data.access_token === undefined ||
        typeof data.access_token !== 'string'
    ) {
        throw new Error(`Token-Anfrage fehlgeschlagen (HTTP ${status}).`);
    }
    return data.access_token;
};
