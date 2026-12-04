// Die Admin-API-Aufrufe müssen nacheinander laufen, weil spätere Schritte die IDs aus früheren Antworten benötigen.
// oxlint-disable no-await-in-loop
import process from 'node:process';

const baseUrl = process.env['KEYCLOAK_ADMIN_URL'] ?? 'http://localhost:8881';
const adminUsername = process.env['KEYCLOAK_ADMIN_USERNAME'] ?? 'tmp';
const adminPassword = process.env['KEYCLOAK_ADMIN_PASSWORD'] ?? 'p';
const clientSecret = process.env['CLIENT_SECRET'];
const adminUserPassword = process.env['CAMPUS_ADMIN_PASSWORD'] ?? 'p';
const userPassword = process.env['CAMPUS_USER_PASSWORD'] ?? 'p';
const realmName = 'campus-events';
const clientId = 'campus-events-api-client';

if (!adminUsername || !adminPassword || !clientSecret || !adminUserPassword || !userPassword) {
    throw new Error(
        'Keycloak-Provisionierung benötigt Admin-, Client- und Testkonto-Zugangsdaten aus .env.',
    );
}

const tokenResponse = await fetch(`${baseUrl}/realms/master/protocol/openid-connect/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
        grant_type: 'password',
        client_id: 'admin-cli',
        username: adminUsername,
        password: adminPassword,
    }),
});
if (!tokenResponse.ok) {
    throw new Error(`Keycloak-Admin-Anmeldung fehlgeschlagen (${tokenResponse.status}).`);
}
const adminToken = (await tokenResponse.json()).access_token as string;

const api = async (path: string, method = 'GET', body?: unknown) => {
    const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers: {
            authorization: `Bearer ${adminToken}`,
            ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    if (!response.ok) {
        throw new Error(
            `Keycloak-Admin-API ${method} ${path} fehlgeschlagen (${response.status}).`,
        );
    }
    return response.status === 204 || response.status === 201 ? undefined : response.json();
};

try {
    await api(`/admin/realms/${realmName}`);
} catch (error) {
    if (!(error instanceof Error) || !error.message.includes('(404)')) {
        throw error;
    }
    await api('/admin/realms', 'POST', {
        realm: realmName,
        enabled: true,
        sslRequired: 'external',
    });
}

let clients = (await api(`/admin/realms/${realmName}/clients?clientId=${clientId}`)) as Array<{
    id: string;
}>;
if (clients.length === 0) {
    await api(`/admin/realms/${realmName}/clients`, 'POST', {
        clientId,
        name: 'Campus Events API',
        enabled: true,
        protocol: 'openid-connect',
        publicClient: false,
        clientAuthenticatorType: 'client-secret',
        secret: clientSecret,
        standardFlowEnabled: false,
        directAccessGrantsEnabled: true,
        serviceAccountsEnabled: false,
        fullScopeAllowed: true,
    });
    clients = (await api(`/admin/realms/${realmName}/clients?clientId=${clientId}`)) as Array<{
        id: string;
    }>;
}
const [client] = clients;
const clientUuid = client?.id;
if (!clientUuid) {
    throw new Error('Campus Events Keycloak-Client konnte nicht angelegt werden.');
}
await api(`/admin/realms/${realmName}/clients/${clientUuid}`, 'PUT', {
    ...(await api(`/admin/realms/${realmName}/clients/${clientUuid}`)),
    clientId,
    publicClient: false,
    secret: clientSecret,
    directAccessGrantsEnabled: true,
    fullScopeAllowed: true,
});
const roleByName = new Map<
    string,
    { id: string; name: string; composite: boolean; clientRole: boolean; containerId: string }
>();
for (const name of ['admin', 'user']) {
    let role = (await api(`/admin/realms/${realmName}/clients/${clientUuid}/roles/${name}`).catch(
        () => undefined,
    )) as
        | { id: string; name: string; composite: boolean; clientRole: boolean; containerId: string }
        | undefined;
    if (!role) {
        await api(`/admin/realms/${realmName}/clients/${clientUuid}/roles`, 'POST', { name });
        role = (await api(
            `/admin/realms/${realmName}/clients/${clientUuid}/roles/${name}`,
        )) as typeof role;
    }
    if (role) {
        roleByName.set(name, role);
    }
}

for (const account of [
    { username: 'admin', password: adminUserPassword, role: 'admin' },
    { username: 'user', password: userPassword, role: 'user' },
]) {
    const users = (await api(
        `/admin/realms/${realmName}/users?username=${account.username}&exact=true`,
    )) as Array<{
        id: string;
        username: string;
        enabled: boolean;
    }>;
    let [user] = users;
    if (user) {
        await api(`/admin/realms/${realmName}/users/${user.id}`, 'PUT', {
            ...user,
            firstName: account.username === 'admin' ? 'Campus' : 'Event',
            lastName: account.username === 'admin' ? 'Admin' : 'User',
            email: `${account.username}@campus.example.edu`,
            enabled: true,
            emailVerified: true,
            requiredActions: [],
        });
        await api(`/admin/realms/${realmName}/users/${user.id}/reset-password`, 'PUT', {
            type: 'password',
            value: account.password,
            temporary: false,
        });
    } else {
        await api(`/admin/realms/${realmName}/users`, 'POST', {
            username: account.username,
            firstName: account.username === 'admin' ? 'Campus' : 'Event',
            lastName: account.username === 'admin' ? 'Admin' : 'User',
            email: `${account.username}@campus.example.edu`,
            enabled: true,
            emailVerified: true,
            credentials: [{ type: 'password', value: account.password, temporary: false }],
        });
        const created = (await api(
            `/admin/realms/${realmName}/users?username=${account.username}&exact=true`,
        )) as typeof users;
        [user] = created;
    }
    if (!user) {
        throw new Error(`Keycloak-Testkonto ${account.username} konnte nicht angelegt werden.`);
    }

    const role = roleByName.get(account.role);
    if (!role) {
        throw new Error(`Keycloak-Rolle ${account.role} fehlt.`);
    }
    const assigned = (await api(
        `/admin/realms/${realmName}/users/${user.id}/role-mappings/clients/${clientUuid}`,
    )) as Array<{ name: string }>;
    if (!assigned.some((entry) => entry.name === role.name)) {
        await api(
            `/admin/realms/${realmName}/users/${user.id}/role-mappings/clients/${clientUuid}`,
            'POST',
            [role],
        );
    }
}

console.log(`Keycloak bereit: Realm ${realmName}, Rollen admin/user, Konten admin/user.`);
