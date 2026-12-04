export type FetchResponse<T = unknown> = {
    data: T;
    status: number;
    headers: Record<string, string>;
    request: { responseURL: string };
};

type RequestOptions = { headers?: HeadersInit };
type RequestInput = {
    method: string;
    path: string;
    body?: unknown | undefined;
    options?: RequestOptions | undefined;
};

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
    const request = async <T,>({
        method,
        path,
        body,
        options = {},
    }: RequestInput): Promise<FetchResponse<T>> => {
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
            const normalizedPath = path.replace(/^\/+/u, '');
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
            request<T>({ method: 'GET', path, options }),
        post: <T,>(path: string, body?: unknown, options?: RequestOptions) =>
            request<T>({ method: 'POST', path, body, options }),
        put: <T,>(path: string, body?: unknown, options?: RequestOptions) =>
            request<T>({ method: 'PUT', path, body, options }),
        delete: <T,>(path: string, options?: RequestOptions) =>
            request<T>({ method: 'DELETE', path, options }),
        query: <T,>(path: string, body?: unknown, options?: RequestOptions) =>
            request<T>({ method: 'QUERY', path, body, options }),
    };
};
