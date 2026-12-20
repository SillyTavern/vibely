# SillyTavern vibely

The website for testers of the [`vibely`](https://github.com/SillyTavern/SillyTavern/tree/vibely) branch: **https://sillytavern.github.io/vibely/**

It explains the features in `vibely`: who they are useful for, what is new, how to test them, and what feedback is wanted. Below `/docs/` it has a preview of the [documentation](https://docs.sillytavern.app/) with the open pull requests for these features.

## Add a feature

Do this when a feature is merged into `vibely`.

1. Create `features/<id>/feature.json`. Copy [the one of the extension library](features/extension-library/feature.json) and change it.
2. Add pictures to the same folder, as WebP.
3. Add the id to `features` in [`site.json`](site.json), and a line to `changelog`.
4. If the feature has a documentation branch, add it to `docs.branches`. Take it out again after it is merged. If it rewrites text that another branch in the list also changes, set `wins` and put it after the other one: its version is used where they conflict. Make sure that it contains what the other branch adds.
5. Run `npm run build` and open `dist/index.html`. Missing pictures and unknown tags are reported.

| Field | What belongs there |
| --- | --- |
| `summary` | What the feature does, in one or two sentences, and what it requires |
| `audience` | Three or four groups of people. `who` names them, `why` says what they get from it |
| `highlights` | The most important part: what is new, next to the pictures. `name` is a short title, `text` one or two sentences, `picture` the file that shows it |
| `tags` | What the feature touches. New tags go into `site.json` |
| `steps` | About six short test steps. `do` is one action, `expect` is what should happen. Special cases belong in `questions` |
| `questions` | What testers should tell us |
| `docs` | Pages of the documentation preview, such as `extensions/` |
| `pulls` | Every pull request of the feature, also the ones for the documentation |
| `related` | Other pull requests the feature touches, and `why` |

Texts can have `**bold**` and `` `code` ``. Keep them short. A reader should see at once whether the feature matters to them, and how to try it. Details belong in the documentation.

**Never use pictures of a real installation.** Take them in a test instance with made-up characters and chats.

## When a feature moves on

- **Merged into `staging`:** set `status` to `staging` and add the date as `merged`. The feature moves to its own section and is folded. Add a line to the changelog.
- **Released:** remove its folder and its id in `site.json`.

## Publish

```sh
npm run publish-site
```

This needs a clean `main` that is pushed. It builds the documentation preview and the page, and pushes them to the `gh-pages` branch. Add `-- --keep-docs` if the documentation did not change.

Node.js 20.11 or newer is needed. The page itself has no dependencies, and the documentation is built with [Retype](https://retype.com/).

## License

AGPL-3.0, like SillyTavern. Noto Sans is licensed under the SIL Open Font License, and the Font Awesome Free icons under CC BY 4.0 and the SIL Open Font License.
