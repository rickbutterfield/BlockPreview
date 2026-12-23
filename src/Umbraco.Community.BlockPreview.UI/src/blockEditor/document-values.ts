/**
 * The editor's unsaved document values, as the server overlays them on the content a preview renders with.
 * Mirrors `PreviewDocumentValues` on the server.
 */
export interface DocumentValuesPayload {
    documentTypeKey: string;
    names: Array<{ culture: string | null; name: string }>;
    values: Array<{ alias: string; culture: string | null; segment: string | null; value: unknown }>;
}

/** The parts of a document workspace's state that the payload is built from. */
export interface DocumentValuesSource {
    documentTypeKey?: string;
    values?: ReadonlyArray<{ alias: string; culture: string | null; segment: string | null; editorAlias?: string; value: unknown }>;
    variants?: ReadonlyArray<{ culture: string | null; segment?: string | null; name: string }>;
}

/**
 * Editors that hold blocks are left out. The block being previewed is already sent on its own, and leaving them
 * out means editing a block does not change the payload and re-render every other block on the page.
 */
export const EXCLUDED_EDITOR_ALIASES: ReadonlyArray<string> = [
    'Umbraco.BlockGrid',
    'Umbraco.BlockList',
    'Umbraco.SingleBlock',
    'Umbraco.RichText',
];

/**
 * Builds the payload for one culture: invariant values and names, plus those of the culture being edited.
 * Returns undefined when the workspace has not loaded yet.
 */
export function buildDocumentValuesPayload(source: DocumentValuesSource, culture: string): DocumentValuesPayload | undefined {
    if (!source.documentTypeKey || !source.values) {
        return undefined;
    }

    const inCulture = (valueCulture: string | null | undefined) =>
        !valueCulture || (!!culture && valueCulture.toLowerCase() === culture.toLowerCase());

    return {
        documentTypeKey: source.documentTypeKey,
        names: (source.variants ?? [])
            .filter((variant) => !variant.segment && inCulture(variant.culture))
            .map((variant) => ({ culture: variant.culture ?? null, name: variant.name })),
        values: source.values
            .filter((value) => !value.segment && inCulture(value.culture))
            .filter((value) => !EXCLUDED_EDITOR_ALIASES.includes(value.editorAlias ?? ''))
            .map((value) => ({
                alias: value.alias,
                culture: value.culture ?? null,
                segment: value.segment ?? null,
                value: value.value,
            })),
    };
}

/** The largest request the store endpoint accepts. Mirrors `MaxRequestBytes` on the server. */
export const MAX_DOCUMENT_VALUES_BYTES = 2 * 1024 * 1024;

/**
 * How many payloads to remember. Split view previews two cultures at once, each with its own payload.
 * Stays below the number the server keeps per user, so remembering a key here rarely outlives it there.
 */
const MAX_REMEMBERED_PAYLOADS = 4;

interface StoredValues {
    promise: Promise<string | undefined>;
    key?: string;
}

/**
 * Stores document values on the server once per distinct payload and shares the resulting key between every
 * preview that asks for it, including while the request is still in flight.
 */
export class DocumentValuesSync {
    #stored = new Map<string, StoredValues>();

    constructor(private readonly store: (body: string) => Promise<string | undefined>) {}

    getKey(payload: DocumentValuesPayload | undefined): Promise<string | undefined> {
        if (!payload) {
            return Promise.resolve(undefined);
        }

        const body = JSON.stringify(payload);
        const known = this.#stored.get(body);
        if (known) {
            // Most recently used last, so the oldest is the one dropped below.
            this.#stored.delete(body);
            this.#stored.set(body, known);
            return known.promise;
        }

        // The body travels as a JSON string, so measure it escaped. The server would refuse it, every time.
        if (new Blob([JSON.stringify(body)]).size > MAX_DOCUMENT_VALUES_BYTES) {
            return Promise.resolve(undefined);
        }

        const entry: StoredValues = {
            promise: this.store(body)
                .catch(() => undefined)
                .then((key) => {
                    entry.key = key || undefined;
                    // Forget a failed store, so the next render tries again instead of reusing the failure.
                    if (!entry.key && this.#stored.get(body) === entry) this.#stored.delete(body);
                    return entry.key;
                }),
        };
        this.#stored.set(body, entry);
        if (this.#stored.size > MAX_REMEMBERED_PAYLOADS) {
            this.#stored.delete(this.#stored.keys().next().value!);
        }

        return entry.promise;
    }

    /**
     * Forgets a key the server no longer has, so the next `getKey` stores the values again. Previews that shared
     * the key each report it; only the first report has an effect.
     */
    forget(key: string): void {
        for (const [body, entry] of this.#stored) {
            if (entry.key === key) this.#stored.delete(body);
        }
    }
}
