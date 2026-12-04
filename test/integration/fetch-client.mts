export type FetchResponse<T = unknown> = {
    data: T;
    status: number;
    headers: Record<string, string>;
    request: { responseURL: string };
};

type RequestOptions = { headers?: HeadersInit };

export const HttpStatusCode = {
    Ok: 200,
    Created: 201,
    NoContent: 204,
    NotModified: 304,
    BadRequest: 400,
    Unauthorized: 401,
    Forbidden: 403,
    NotFound: 404,
    PreconditionFailed: 412,
    PreconditionRequired: 428,
    UnprocessableContent: 422,
} as const;

export const createFetchClient = (baseURL: string, defaultHeaders: HeadersInit = {}) => {
    const request = async <T,>(
        method: string,
        path: string,
        body?: unknown,
        options: RequestOptions = {},
    ): Promise<FetchResponse<T>> => {
        const headers = new Headers(defaultHeaders);
        new Headers(options.headers).forEach((value, name) => headers.set(name, value));
        if (body !== undefined && !headers.has('content-type')) {
            headers.set('content-type', 'application/json');
        }

        const normalizedBaseURL = `${baseURL.replace(/\/+$/u, '')}/`;
        let url: URL;
        try {
            url = new URL(path);
        } catch {
            const normalizedPath = path.replace(/^\/+/, '');
            url =
                normalizedPath === ''
                    ? new URL(baseURL)
                    : new URL(normalizedPath, normalizedBaseURL);
        }
        const response = await fetch(url, {
            method,
            headers,
            ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        });
        const responseText = await response.text();
        let data: unknown = responseText;
        if (responseText !== '') {
            try {
                data = JSON.parse(responseText);
            } catch {
                // Fehlerantworten ohne JSON bleiben als Text verfügbar.
            }
        }

        return {
            data: data as T,
            status: response.status,
            headers: Object.fromEntries(response.headers.entries()),
            request: { responseURL: response.url },
        };
    };

    return {
        get: <T,>(path: string, options?: RequestOptions) =>
            request<T>('GET', path, undefined, options),
        post: <T,>(path: string, body?: unknown, options?: RequestOptions) =>
            request<T>('POST', path, body, options),
        put: <T,>(path: string, body?: unknown, options?: RequestOptions) =>
            request<T>('PUT', path, body, options),
        delete: <T,>(path: string, options?: RequestOptions) =>
            request<T>('DELETE', path, undefined, options),
        query: <T,>(path: string, body?: unknown, options?: RequestOptions) =>
            request<T>('QUERY', path, body, options),
    };
};
