import { expect } from '@open-wc/testing';
import type { UmbBlockGridLayoutModel } from '@umbraco-cms/backoffice/block-grid';
import { findParentLayout, snapshotParent, wrapInParentLayout } from './parent-layout';

const entry = (contentKey: string, areas: UmbBlockGridLayoutModel['areas'] = [], settingsKey?: string): UmbBlockGridLayoutModel =>
    ({ contentKey, settingsKey, columnSpan: 12, rowSpan: 1, areas });

// section > left: [hero > extras: [button]], right: [headline]
const button = entry('button');
const hero = entry('hero', [{ key: 'extras', items: [button] }]);
const headline = entry('headline');
const section = entry('section', [{ key: 'left', items: [hero] }, { key: 'right', items: [headline] }], 'section-settings');
const layouts = [entry('other'), section];

describe('findParentLayout', () => {
    it('finds the entry around a block and the area it is in', () => {
        expect(findParentLayout(layouts, 'headline')).to.deep.equal({ parent: section, areaKey: 'right' });
    });

    it('finds the direct parent of a block three levels down', () => {
        expect(findParentLayout(layouts, 'button')).to.deep.equal({ parent: hero, areaKey: 'extras' });
    });

    it('finds nothing for a block at the top level, or one that is not in the layout yet', () => {
        expect(findParentLayout(layouts, 'section')).to.be.undefined;
        expect(findParentLayout(layouts, 'new')).to.be.undefined;
        expect(findParentLayout(undefined, 'headline')).to.be.undefined;
    });
});

describe('wrapInParentLayout', () => {
    it('puts the entry in its area of the parent, without the parent\'s other areas', () => {
        const wrapped = wrapInParentLayout(headline, findParentLayout(layouts, 'headline'));

        expect(wrapped).to.deep.equal({ ...section, areas: [{ key: 'right', items: [headline] }] });
    });

    it('leaves a block at the top level as it is', () => {
        expect(wrapInParentLayout(section, undefined)).to.equal(section);
    });
});

describe('snapshotParent', () => {
    const contents = [{ key: 'section', title: 'a' }, { key: 'hero', title: 'a' }, { key: 'headline', title: 'a' }];
    const settings = [{ key: 'section-settings', color: 'red' }, { key: 'other-settings', color: 'red' }];
    const change = <T extends { key: string }>(items: T[], key: string, values: Partial<T>) =>
        items.map((item) => (item.key === key ? { ...item, ...values } : item));
    const position = findParentLayout(layouts, 'headline');
    const before = snapshotParent(position, contents, settings);

    it('changes with the parent\'s content, its settings and the area', () => {
        expect(snapshotParent(position, change(contents, 'section', { title: 'b' }), settings)).to.not.equal(before);
        expect(snapshotParent(position, contents, change(settings, 'section-settings', { color: 'blue' }))).to.not.equal(before);
        expect(snapshotParent({ ...position!, areaKey: 'left' }, contents, settings)).to.not.equal(before);
    });

    it('changes when the block moves to another parent, or to the top level', () => {
        const inHero = findParentLayout([entry('hero', [{ key: 'right', items: [headline] }])], 'headline');

        expect(snapshotParent(inHero, contents, settings)).to.not.equal(before);
        expect(snapshotParent(undefined, contents, settings)).to.not.equal(before);
    });

    it('stays the same when any other block changes', () => {
        const otherContents = change(change(contents, 'hero', { title: 'b' }), 'headline', { title: 'b' });
        const otherSettings = change(settings, 'other-settings', { color: 'blue' });

        expect(snapshotParent(position, otherContents, otherSettings)).to.equal(before);
    });

    it('stays the same when the parent is resized', () => {
        const resized = { ...position!, parent: { ...section, columnSpan: 6 } };

        expect(snapshotParent(resized, contents, settings)).to.equal(before);
    });
});
