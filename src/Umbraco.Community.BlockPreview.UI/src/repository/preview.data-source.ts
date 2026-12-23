import { UmbDataSourceResponse } from "@umbraco-cms/backoffice/repository";
import { BlockPreviewService } from "../api";
import { UmbControllerHost } from "@umbraco-cms/backoffice/controller-api";
import { tryExecute } from "@umbraco-cms/backoffice/resources";

// Query type definitions
export interface BlockPreviewQuery {
    blockEditorAlias: string;
    nodeKey: string;
    parentKey?: string;
    documentValuesKey?: string;
    contentElementAlias: string;
    documentTypeUnique: string;
    contentUdi: string;
    settingsUdi: string;
    culture: string;
    blockIndex: number;
    layoutKey?: string;
}

export interface RtePreviewQuery {
    blockEditorAlias: string;
    nodeKey: string;
    parentKey?: string;
    documentValuesKey?: string;
    contentElementAlias: string;
    documentTypeUnique: string;
    culture: string;
    layoutKey?: string;
}

export interface StylesheetQuery {
    documentTypeUnique: string;
    nodeKey: string;
}

/** Set by the server when it no longer has the document values a preview asked for. */
const DOCUMENT_VALUES_MISSING_HEADER = 'Block-Preview-Document-Values-Missing';

export type PreviewResponse = UmbDataSourceResponse<string> & {
    /** The server no longer had the values behind `documentValuesKey`, and rendered the saved ones. */
    documentValuesMissing?: boolean;
};

export interface IPreviewDataSource {
    previewGridBlock(body: string, query: BlockPreviewQuery): Promise<PreviewResponse>;
    previewListBlock(body: string, query: BlockPreviewQuery): Promise<PreviewResponse>;
    previewSingleBlock(body: string, query: BlockPreviewQuery): Promise<PreviewResponse>;
    previewRichTextMarkup(body: string, query: RtePreviewQuery): Promise<PreviewResponse>;
    getGridStylesheets(query: StylesheetQuery): Promise<UmbDataSourceResponse<string[]>>;
    getListStylesheets(query: StylesheetQuery): Promise<UmbDataSourceResponse<string[]>>;
    getSingleBlockStylesheets(query: StylesheetQuery): Promise<UmbDataSourceResponse<string[]>>;
    getRteStylesheets(query: StylesheetQuery): Promise<UmbDataSourceResponse<string[]>>;
    storeDocumentValues(body: string): Promise<UmbDataSourceResponse<string>>;
}

export class PreviewDataSource implements IPreviewDataSource {
    #host: UmbControllerHost;

    constructor(host: UmbControllerHost) {
        this.#host = host;
    }

    async #preview(request: Promise<{ data: string; response?: Response }>): Promise<PreviewResponse> {
        const result = await tryExecute(this.#host, request);
        const response = (result as { response?: Response }).response;
        return { ...result, documentValuesMissing: response?.headers.get(DOCUMENT_VALUES_MISSING_HEADER) === 'true' };
    }

    async previewGridBlock(body: string, query: BlockPreviewQuery): Promise<PreviewResponse> {
        return await this.#preview(BlockPreviewService.previewGridBlock({ body, query }));
    }

    async previewListBlock(body: string, query: BlockPreviewQuery): Promise<PreviewResponse> {
        return await this.#preview(BlockPreviewService.previewListBlock({ body, query }));
    }

    async previewSingleBlock(body: string, query: BlockPreviewQuery): Promise<PreviewResponse> {
        return await this.#preview(BlockPreviewService.previewSingleBlock({ body, query }));
    }

    async previewRichTextMarkup(body: string, query: RtePreviewQuery): Promise<PreviewResponse> {
        return await this.#preview(BlockPreviewService.previewRichTextMarkup({ body, query }));
    }

    async getGridStylesheets(query: StylesheetQuery): Promise<UmbDataSourceResponse<string[]>> {
        return await tryExecute(this.#host, BlockPreviewService.getGridStylesheets({ query }));
    }

    async getListStylesheets(query: StylesheetQuery): Promise<UmbDataSourceResponse<string[]>> {
        return await tryExecute(this.#host, BlockPreviewService.getListStylesheets({ query }));
    }

    async getSingleBlockStylesheets(query: StylesheetQuery): Promise<UmbDataSourceResponse<string[]>> {
        return await tryExecute(this.#host, BlockPreviewService.getSingleBlockStylesheets({ query }));
    }

    async getRteStylesheets(query: StylesheetQuery): Promise<UmbDataSourceResponse<string[]>> {
        return await tryExecute(this.#host, BlockPreviewService.getRteStylesheets({ query }));
    }

    async storeDocumentValues(body: string): Promise<UmbDataSourceResponse<string>> {
        // The preview falls back to the saved values, so a failure is not worth a notification.
        return await tryExecute(this.#host, BlockPreviewService.storeDocumentValues({ body }), { disableNotifications: true });
    }
}
