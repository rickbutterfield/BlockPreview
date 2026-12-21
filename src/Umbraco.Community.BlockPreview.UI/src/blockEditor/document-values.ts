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

/**
 * Stores document values on the server once per distinct payload and shares the resulting key between every
 * preview that asks for it, including while the request is still in flight.
 */
export class DocumentValuesSync {
    #lastPayload?: string;
    #lastKey?: Promise<string | undefined>;

    constructor(private readonly store: (body: string) => Promise<string | undefined>) {}

    getKey(payload: DocumentValuesPayload | undefined): Promise<string | undefined> {
        if (!payload) {
            return Promise.resolve(undefined);
        }

        const body = JSON.stringify(payload);
        if (body === this.#lastPayload && this.#lastKey) {
            return this.#lastKey;
        }

        this.#lastPayload = body;
        this.#lastKey = this.store(body)
            .then((key) => key || undefined)
            .catch(() => undefined);

        // Forget a failed store, so the next render tries again instead of reusing the failure.
        this.#lastKey.then((key) => {
            if (!key && this.#lastPayload === body) {
                this.#lastPayload = undefined;
                this.#lastKey = undefined;
            }
        });

        return this.#lastKey;
    }
}
