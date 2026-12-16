
export function prettyPrint(content: any) : string {
    return JSON.stringify(content, null, 2);
}

export async function fetchJson(url: string): Promise<unknown> {
    const res = await fetch(url);
    if (!res.ok) {
        throw new Error(`${res.status} ${res.statusText}`);
    }
    return res.json();
}

// data:application/json;base64,<data> URL of a JSON value. The JSON is encoded to UTF-8
// first: btoa only accepts Latin-1 characters. Base64 also keeps the URL free of the
// characters that would break a markdown link, such as ")" or spaces.
export function toJsonDataUrl(value: unknown): string {
    const bytes = new TextEncoder().encode(prettyPrint(value));
    let binary = "";

    //Building it one byte at a time avoids String.fromCharCode(...bytes), which can overflow the call stack's argument limit on large schemas.
    bytes.forEach((byte) => {
        binary += String.fromCharCode(byte);
    });

    // PUBLIC_URL is only a path (e.g. "/eof-eos-validator", or "" in dev), so resolve it
    // against the current page origin to get an absolute URL.
    const origin = new URL(`${process.env.PUBLIC_URL}/schemas/`, window.location.origin).href;

    return `data:application/json;origin=${origin};base64,${btoa(binary)}`;
}