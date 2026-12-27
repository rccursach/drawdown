# Drawdown: implementation plan

Status: agreed, 2026-12-27. Built from [SPEC.md](SPEC.md).

The order is inside out: rules first, then storage, then screens. Each phase ends with passing tests and something you can check. From phase 3 on, the app is usable.

## Phase 1: Project setup (done)

- Vue 3, TypeScript (strict), Vite, Vue Router with hash routes, Pinia, vue-i18n, Dexie, Vitest, Playwright, ESLint
- The `domain`, `application`, `infrastructure` and `ui` folders, with a lint rule that blocks imports in the wrong direction
- Git repository and a `.gitignore`

**Check:** an empty page loads, the test commands run, and a deliberately wrong import fails lint.

## Phase 2: Domain and storage (done)

- Entities, ratio, extraction yield, grams added per pour, pour warnings, base template, favorites rules
- Built-in catalog data from section 11 of the spec, with fixed ids and share codes
- Repository interfaces and their Dexie versions, with database version 1
- Use cases: save and delete beans and brews, brew again, promote and reset the template

**Check:** unit tests cover these cases:

- 20 g and 300 g give 1:15, and pours of 60, 140, 220 and 300 g at 0:00, 0:45, 1:30 and 2:15
- 1.5% TDS gives 19.5% extraction, and a measured beverage weight replaces the estimate
- changing the dose leaves pours alone and produces a warning
- an unstarred option stays unstarred after being used again
- deleting a bean deletes its brews, and deleting a catalog option leaves an empty reference

## Phase 3: Beans and basic brews (done)

- App shell, dark and light themes, English and Spanish text
- Shared controls: catalog picker with brand groups, search, stars and "Add"; time input; gram input; slider; score faces
- Bean list with sorting, bean form, bean page with its brew list
- Brew form and read view: method, filter, grind, temperature, doses, time, pours, notes, score
- "Brew again" and "Use as default template"

**Check:** on a 360 px screen and on desktop, add a bean, save a brew, reload, and find it with its face and score. Every control works by keyboard.

## Phase 4: Advanced tasting (done)

- Collapsible section, TDS and extraction yield, CVA sliders, notes and descriptors with their limits
- Advanced pour mode with flow rate and note

**Check:** untouched sliders are saved as empty, descriptor limits hold, and values survive a reload.

## Phase 5: Settings, import, export and sharing (done)

- The rest of the Settings page. Color mode, language and template reset were built in phase 3, and the advanced setting in phase 4
- JSON export, and import with merge or replace in a single database transaction
- Share codec version 1: MessagePack in fixed field order, share codes, compression only when shorter, and a parser chosen by version
- Share dialog, shared brew page, import into a new or existing bean

**Check:**

- export, clear, import gives back identical data
- a broken file or link changes nothing and shows an error
- saved sample links, with and without compression, open with exactly the expected values
- no two built-in options have the same share code
- a shared brew opens in a clean browser profile and imports correctly
- HTML in a shared name or note shows as plain text

## Phase 6: Offline and release

- PWA manifest, icons, offline cache, "reload" prompt, persistent storage request **(done)**
- Browser tests for the main flows in section 10 of the spec **(done)**
- GitHub Pages workflow

**Check:** after one visit, the app opens and saves with the network off. The deployed site opens a share link directly.

## Risks

- **Long share links:** typical links are well under 1,000 characters, but very long notes can still make long ones, and some chat apps cut them. The share dialog will warn above 2,000 characters.
- **Share format mistakes:** without field names, a parser error can put a value in the wrong field silently. Saved sample links and value checks guard against this.
- **Lost data:** browsers can clear storage, and there is no server copy. Export is the backup.
- **Gear names:** a few built-in names are unconfirmed (†). Fixed ids mean a name can be corrected later without touching saved brews.

## Needed from you

- Nothing until phase 6. Then: the GitHub repository to publish from, and your go-ahead to publish.
