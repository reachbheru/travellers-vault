# Auto-fill

Fills a booking page from a booking sheet. It never submits a form and never navigates.

## How a site is described

Each booking site gets one small JSON-friendly `SiteConfig` (see `apps/extension/src/autofill/types.ts`). A working example is `apps/extension/src/demo/demo-site.ts`.

| Part | Meaning |
| --- | --- |
| `hosts` | Host names the config applies to. `*.example.com` matches subdomains only. |
| `passengerScope` | Optional container for one passenger, for example `section[data-passenger='{n}']`. Field selectors are then searched inside it. |
| `fields[].field` | Which booking field to write (`givenNames`, `dateOfBirth`, `passportNumber` ...). |
| `fields[].selector` | CSS selector. Placeholders: `{n}` 1-based position, `{i}` 0-based, `{band}` adult/child/infant, `{bn}` 1-based position within the band. |
| `kind` | `text` (default), `select` or `radio`. |
| `format` | Date pattern such as `DD/MM/YYYY`. For split day, month and year boxes, use one rule per part (`DD`, `MMM`, `YYYY`). |
| `transform` | `upper`, `lower` or `title`. |
| `valueMap` | Rewrites a value, for example `{ male: 'M', adult: 'ADT' }`. |
| `optional` | A missing element or option is not treated as a problem. |

Call `validateSiteConfig` when loading a config. It returns a list of problems, empty when the config is usable.

## Behaviour

- Values already on the page are kept. Pass `overwrite: true` to replace them.
- Disabled and read-only fields are skipped.
- `dryRun: true` reports what would happen and changes nothing.
- Text goes in through the browser's native setter, followed by `input`, `change` and blur, so React and similar pages notice.
- Dropdown options match by value, then by text, then by text that starts with the value.
- Passengers follow the booking sheet order: adults, then children, then infants.

## The report

Every rule for every passenger gets a result with one status: `filled`, `dry-run`, `skipped-empty-value`, `skipped-has-value`, `skipped-not-editable`, `element-not-found`, `option-not-found` or `error`. `complete` is false when anything was not found or failed. Skips do not count against it.

## Permissions

`permissionPatterns(config)` gives the narrow host patterns to request as optional permissions, so the extension never needs access to all sites.

## Adding a real site

1. Open the booking page with a passenger form and note the selectors for each field (names or ids, not generated class names).
2. Write the config, run `validateSiteConfig`, and run a `dryRun` against the live page first.
3. Add a test with a trimmed copy of the page's form markup (no real personal data).
