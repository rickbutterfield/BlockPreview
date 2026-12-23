import { expect, fixture, defineCE } from '@open-wc/testing';
import { UmbLitElement } from '@umbraco-cms/backoffice/lit-element';
import { BlockPreviewContext } from './block-preview.context';

const testHostTag = defineCE(class extends UmbLitElement {});

/** The stylesheet a preview adopts must load its images from the same place as on the website. */
describe('BlockPreviewContext.getOrCreateStylesheet', () => {
    const originalFetch = window.fetch;

    afterEach(() => {
        window.fetch = originalFetch;
    });

    async function backgroundOf(href: string, responseUrl: string): Promise<string> {
        window.fetch = async () => {
            const response = new Response('.a{background-image:url(../img/a.png)}');
            Object.defineProperty(response, 'url', { value: responseUrl });
            return response;
        };
        const host = await fixture<UmbLitElement>(`<${testHostTag}></${testHostTag}>`);
        const sheet = await new BlockPreviewContext(host).getOrCreateStylesheet(href);
        return (sheet.cssRules[0] as CSSStyleRule).style.backgroundImage;
    }

    it('resolves relative urls against the address the stylesheet was served from', async () => {
        expect(await backgroundOf('/css/site.css', 'https://cdn.example.com/v2/css/site.css'))
            .to.equal('url("https://cdn.example.com/v2/img/a.png")');
    });

    it('resolves relative urls against the requested address when the response has none', async () => {
        expect(await backgroundOf('/theme/css/site.css', ''))
            .to.equal(`url("${location.origin}/theme/img/a.png")`);
    });
});
