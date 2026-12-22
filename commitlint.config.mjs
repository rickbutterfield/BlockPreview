// Conventional Commits rules, shared by the commit-msg hook and the pull request check.
//
// Deliberately has no `extends`: a linked worktree without its own node_modules runs the
// main checkout's commitlint against this file, and a shared config wouldn't resolve there.
export default {
    parserPreset: {
        parserOpts: {
            headerPattern: /^(\w*)(?:\((.*)\))?!?: (.*)$/,
            headerCorrespondence: ['type', 'scope', 'subject'],
        },
    },
    rules: {
        'type-empty': [2, 'never'],
        'type-case': [2, 'always', 'lower-case'],
        'type-enum': [
            2,
            'always',
            ['feat', 'fix', 'docs', 'chore', 'refactor', 'test', 'perf', 'build', 'ci', 'revert', 'release'],
        ],
        'subject-empty': [2, 'never'],
        // Only a warning: Dependabot's titles often run longer.
        'header-max-length': [1, 'always', 100],
    },
    helpUrl: 'https://github.com/rickbutterfield/BlockPreview/blob/HEAD/.github/CONTRIBUTING.md#commit-messages',
};
