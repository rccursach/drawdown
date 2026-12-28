# Brewers Party : Drawdown, product spec

Status: agreed, 2026-12-27

Drawdown is a mobile-first web app for recording pour-over recipes and how they tasted. Beans come first, and each bean holds its brews. All data stays on the device.

Items marked **[proposed]** are my choices, not something you asked for.

## 1. Scope

Version 1 includes:

- Beans, and brews that belong to a bean
- Recipes with grind settings, any number of pours, and a default template
- "Brew again", which copies a recipe into a new brew
- Tasting notes, a 1 to 5 score, and advanced TDS and CVA fields
- Sharing by link, and JSON import and export
- English and Spanish, dark and light mode
- Installable, offline-capable PWA

Version 1 does not include a brew timer, accounts, sync or a backend.

## 2. Screens and routes

The app uses hash routes, so it runs on GitHub Pages or any static host.

| Route | Screen |
|---|---|
| `#/` | Bean list |
| `#/beans/new`, `#/beans/:id/edit` | Bean form |
| `#/beans/:id` | Bean details and its brew list |
| `#/beans/:id/brews/new` | New brew, filled from the template, or from another brew with `?from=:brewId` |
| `#/brews/:id` | Brew, read view |
| `#/brews/:id/edit` | Brew form |
| `#/share/:data` | Shared brew, read-only, with an import button |
| `#/settings` | Settings |

### Bean list

- Columns: name, roaster, variety, process, roast date.
- Every column sorts ascending or descending. Empty values always sort last.
- On a phone, each bean is a card and sorting is a dropdown. On desktop it is a table with clickable headers.

### Brew list, inside a bean

- Each row shows date, method, dose and ratio, and total time.
- The face and score sit on the right, for example `🙂 4/5`. Unscored brews show `–`.
- Newest first by default. Sorting works as it does for beans.

## 3. Beans

| Field | Type | Required |
|---|---|---|
| Name | text | yes |
| Roaster | catalog option | no |
| Variety | catalog option | no |
| Process | catalog option, open-ended | no |
| Roast date | date | no |

Deleting a bean also deletes its brews. The confirmation states how many.

## 4. Catalogs

Roasters, varieties, processes, brands, methods, filters, grinders and accessories are lists of options. Each option is stored once and referenced by id, so there is one SEY and one Pink Bourbon.

- The picker is a searchable dropdown. Typing a name that isn't listed offers "Add".
- There is no duplicate checking.
- Options you added can be deleted, which leaves references to them empty. The app shows `–`. Built-in options cannot be deleted. **[proposed]**
- Methods, filters, grinders and accessories belong to a brand and are shown with it: "Hario V60 Acrylic 02", "Hello World UFO V3", "Comandante C40 MK4". The picker groups them by brand.
- Every brand has an "Other" model, and there is an "Other" brand. Adding the real name is still possible in both cases.
- Methods, filters, grinders and accessories come with built-in options (section 11). Varieties and processes also get a short starter list. Roasters start empty.

### Favorites, for methods, filters, grinders and accessories

- Saving a brew stars the method, filter, grinder and accessories it used. Starring grinders is **[proposed]**.
- Starred options appear first, above a horizontal line, with a star beside them.
- Tapping the star returns an option to the regular list. It stays there, even if used again, until you star it yourself. **[proposed]**

## 5. Brews

| Field | Input | Default |
|---|---|---|
| Date | date and time **[proposed]** | now |
| Method | picker | from template, else empty |
| Filter | picker | from template, else empty |
| Accessories | picker, any number, optional | from template, else none |
| Temperature | hot: slider 80–100 °C; cold: slider 0–50 °C | hot, 90 °C; cold starts at 25 °C |
| Grinder | picker | Comandante C40 MK4 |
| Grind setting | short text, plus a unit: clicks, dial number or turns | 25 clicks |
| Coffee | grams | 20 g |
| Water | grams | 300 g |
| Ratio | calculated, read-only | 1:15 |
| Total time | minutes:seconds | 3:00 |
| Pours | list, at least one | see section 6 |
| Instructions | text, optional, part of the recipe | from template, else empty |
| Notes | text | empty |
| Water name, minerals (ppm) and notes | all optional, in the advanced section | from template, else empty |
| Score | 😡 🫤 😐 🙂 🤩 for 1 to 5 | unset |

- Ratio is water ÷ coffee, shown to one decimal without a trailing `.0`.
- Coffee and water accept decimals.
- The score can be left unset and added after tasting.

### Grind

- The setting is text because grinders differ: `25` clicks, `4.5` on a dial, or `3.6` turns, meaning rotation 3, click 6 as on the AeroPress grinder.
- Stepless grinders such as the CAFEC Tsubame have no clicks, so they use turns, for example `1.5`.
- Changing the grinder clears the setting, since numbers don't carry over between grinders. **[proposed]**
- **Why 25 clicks:** Comandante's FAQ suggests 18–35 clicks for pour-over, and Honest Coffee Guide suggests 15–25 for a V60. 25 fits both. It is a starting point for the 20 g, 300 g, 3:00 recipe, not a published setting for it.
- It assumes the standard C40 axle. Red Clix has finer steps, so it is a separate grinder option.

### Brew again

A button on every brew opens a new brew for the same bean with the recipe copied. The date is now, and notes, score and tasting data are empty. Nothing is saved until you press Save.

## 6. Pours

Position in the list is the pour order. It is not a field on the pour.

| Field | Input |
|---|---|
| Target weight | grams, **cumulative**: what the scale should read when the pour ends |
| Start time | minutes:seconds |
| Turbulence | low, medium, high |
| Pour type | circular, center, zig-zag |
| Advanced | replaces pour type with flow rate (g/s) and a text note |

- The form also shows the grams added by each pour, calculated from the previous target. **[proposed]**
- Pours can be added, removed and reordered. The last remaining pour cannot be removed.
- Advanced is a switch on each pour. Switching back keeps the hidden values until you save.

### Changing the dose

Changing coffee or water never changes existing pours. The form shows a warning, without blocking the save, when:

- the last target differs from the total water
- a target is not higher than the one before it
- a start time is not later than the one before it, or falls after the total time

### Base template

The first target is coffee × 3. The remaining water is split equally over three pours. Total time is split into four equal steps.

| Pour | Adds | Target | Starts |
|---|---|---|---|
| 1 | 60 g | 60 g | 0:00 |
| 2 | 80 g | 140 g | 0:45 |
| 3 | 80 g | 220 g | 1:30 |
| 4 | 80 g | 300 g | 2:15 |

The brew finishes at 3:00. Default turbulence is medium and default type is circular. **[proposed]**

### Your template

- "Use as default template" on any brew saves its method, filter, temperature, grind, doses, total time and pours.
- Date, notes, score and tasting data are never included.
- The base template lives in the app code. "Reset template" in Settings returns to it.
- Changing the template never affects existing brews.

## 7. Advanced section

This section is collapsed by default. A setting keeps it open. Every value is optional, and an untouched slider is stored as empty, not zero.

### Water

- A name, dissolved minerals in ppm, and short notes. 0 ppm is a valid value.
- Water belongs to the recipe, so "Brew again", the template and every share link include it. The collapsed section shows its name.

### TDS and extraction yield

- A checkbox turns it on, with TDS starting at 1.5%.
- Extraction yield = TDS × beverage weight ÷ coffee.
- Beverage weight is estimated as water − 2 × coffee, because the grounds hold back about 2 g of water per gram.
- An optional field takes the measured beverage weight, which replaces the estimate. **[proposed]**

For 20 g, 300 g and 1.5% TDS, the estimate is 260 g in the cup and **19.5%** extraction, close to your 20%. For Aeropress and other immersion brews the estimate is rougher, so the measured weight matters more.

### CVA descriptive fields

Intensity sliders run from 0 to 15, marked low, medium and high as on the SCA form. Each has its own notes field.

| Attribute | Descriptors |
|---|---|
| Aroma | olfactory list, up to 5 |
| Flavor | olfactory list, up to 5; main tastes, up to 2 |
| Acidity | none |
| Sweetness | none |
| Mouthfeel | mouthfeel list, up to 2 |

- **Olfactory:** Floral; Fruity (Berry, Dried Fruit, Citrus Fruit); Sour/Fermented (Sour, Fermented); Green/Vegetative; Roasted (Cereal, Burnt, Tobacco); Nutty/Cocoa (Nutty, Cocoa); Spice; Sweet (Vanilla/Vanillin, Brown Sugar); Other (Chemical, Musty/Earthy, Woody)
- **Main tastes:** Salty, Sour, Sweet, Bitter, Umami
- **Mouthfeel:** Rough, Oily, Smooth, Mouth-Drying, Metallic

**Bitterness:** the SCA form (version 2, June 2024, in the May 2025 forms pack) has no bitterness slider. Bitter appears only as a main taste, so that is how it works here.

The SCA form also has Fragrance and Aftertaste sliders. They are left out because you didn't list them.

## 8. Sharing

1. "Share" opens a dialog with two switches: include bean info, and include notes and score. Both start on. **[proposed]**
2. The app builds `#/share/<data>` and offers copy, plus the system share sheet where available. "Copy as text" copies the same content as plain text in the language of the app, for people and AI chats. It leaves out empty values and cannot be imported.
3. Opening the link shows a read-only brew. It saves nothing.
4. "Import" adds the brew to an existing bean, or to a new bean made from the link's bean info. If the link has no bean info, you type a name. A bean with the same name is preselected. **[proposed]**
5. Importing a shared brew does not star its gear, since you may not own it. **[proposed]**
6. The brew's date is always part of the link.

Format:

- `<data>` is one prefix character followed by URL-safe Base64. The prefix gives the format version and whether the content is compressed.
- The content is MessagePack with values in a fixed order and no field names. Fixed choices such as turbulence and CVA descriptors are sent as numbers.
- Built-in gear and other built-in options are sent as a permanent numeric share code. Options you added are sent by name, with their brand. On import, a name that exactly matches an existing option reuses it; otherwise the option is created. **[proposed]**
- The content is compressed (deflate, built into the browser) only when that makes the link shorter.
- In tests on three sample brews, the data was 191 to 600 characters long, against 591 to 1,123 for compressed JSON.
- Every value is checked for type and range before display. A damaged link shows an error page. An unknown version or share code asks the reader to update the app.

Version rules:

- Each version has its own parser, which is kept so that old links still open.
- Once released, a version's field order never changes. Any change to the fields is a new version.
- Share codes are never changed or reused, even if an option is removed from the list.
- New links always use the latest version.
- Version 1 is the first release. Version 2 adds the water. Version 3 adds the accessories. Version 4 adds the instructions.

Security:

- Shared text is always rendered as plain text, never as HTML.
- The part after `#` is not sent to the web host. Anyone who has the link can read its contents.

## 9. Settings

- While typing on a touch screen, the field with the focus shows above the on-screen keyboard, dialogs fit above it, and the Save bar returns to the end of the form.
- Color mode: dark (default), pure black with white, or light, pure white with black. Orange is the only accent, for readouts and lit dots. Headings use the dot-matrix font Doto, which ships with the app. The system preference is not followed.
- Language: English or Spanish. The first visit uses the browser language, falling back to English. **[proposed]**
- Always show advanced sections expanded
- Reset template
- Export everything to a JSON file
- Import from a JSON file

The export is plain JSON with readable field names, so a backup can be opened or repaired by hand. It holds beans, brews, catalogs, favorites, template and settings, plus its own format version, separate from the share link version.

Import checks the whole file before writing. You then choose **[proposed]**:

- **Merge:** adds new records. A record with the same id is replaced by the imported one, and so is the template if the file has one. Settings on this device stay as they are.
- **Replace:** deletes current data first, after a confirmation, and takes the settings from the file.

A failed import changes nothing.

## 10. Architecture

Stack: Vue 3 (Composition API, single-file components), TypeScript, Vite, Vue Router, Pinia, vue-i18n, Dexie over IndexedDB, vite-plugin-pwa, Vitest and Playwright.

```
src/
  domain/          Plain TypeScript. Entities, ratio, extraction, templates,
                   pour warnings, favorites rules. No Vue, no storage.
  application/     Use cases (save brew, promote template, share, import)
                   and the repository interfaces they need.
  infrastructure/  Dexie repositories, share codec, JSON file format.
  ui/              Pages, components, stores, router, translations, styles.
  main.ts          Connects the repositories to the use cases.
```

Rules:

- Dependencies point inward: ui → application → domain. Infrastructure implements interfaces declared in application.
- Components and stores never touch Dexie or `localStorage`.
- Every repository method is asynchronous. A backend is added by writing HTTP repositories and changing `main.ts`.
- Records have UUIDs plus created and updated timestamps, so they can move to a server unchanged. Built-in options have fixed ids and a permanent numeric share code.
- The database, export file and share link each have a version number and an upgrade path.

### Data model

```ts
type Id = string

interface Bean {
  id: Id; name: string
  roasterId: Id | null; varietyId: Id | null; processId: Id | null
  roastDate: string | null
  createdAt: string; updatedAt: string
}

interface CatalogOption {
  id: Id
  kind: 'roaster' | 'variety' | 'process' | 'brand' | 'method' | 'filter' | 'grinder' | 'accessory'
  brandId: Id | null   // gear only
  name: string
  builtIn: boolean
  shareCode: number | null   // built-in options only
  favorite: 'auto' | 'starred' | 'unstarred'
}

interface Recipe {
  methodId: Id | null; filterId: Id | null
  accessoryIds: Id[]
  temperature: { mode: 'hot' | 'cold'; celsius: number }
  grind: { grinderId: Id | null; setting: string; unit: 'clicks' | 'dial' | 'turns' }
  coffeeGrams: number; waterGrams: number
  water: { name: string; ppm: number | null; notes: string } | null
  totalSeconds: number
  pours: Pour[]
  instructions: string
}

interface Pour {
  targetGrams: number
  startSeconds: number
  turbulence: 'low' | 'medium' | 'high'
  technique:
    | { mode: 'simple'; type: 'circular' | 'center' | 'zigzag' }
    | { mode: 'advanced'; gramsPerSecond: number | null; note: string }
}

interface Brew {
  id: Id; beanId: Id; brewedAt: string
  recipe: Recipe
  notes: string
  score: 1 | 2 | 3 | 4 | 5 | null
  tds: { percent: number; beverageGrams: number | null } | null
  cva: CvaAssessment | null
  createdAt: string; updatedAt: string
}

interface CvaAttribute { intensity: number | null; notes: string }

interface CvaAssessment {
  aroma: CvaAttribute & { descriptors: string[] }
  flavor: CvaAttribute & { descriptors: string[]; mainTastes: string[] }
  acidity: CvaAttribute
  sweetness: CvaAttribute
  mouthfeel: CvaAttribute & { descriptors: string[] }
}
```

The template is stored as a `Recipe`. Ratio, extraction yield and grams added per pour are always calculated, never stored.

### Quality

- Unit tests cover domain rules, the share codec and import/export round trips. Saved sample links for every released version must keep opening with the same values.
- Browser tests cover: add a bean, save a brew, brew again, share and import it, export and restore.
- Layout works from 360 px wide. Controls work by keyboard and have labels, including the score faces.
- The app loads and saves with no connection after the first visit. An update shows a "reload" prompt.
- Browsers can clear site data. The app requests persistent storage, and Settings recommends exporting a backup.

## 11. Built-in options

You can add anything missing from inside the app. Names marked † come from your message or general knowledge and were not confirmed in my search. Every brand also gets "Other".

### Methods

- **Hario:** see the table below
- **Kalita:** Wave 155, Wave 185
- **Orea:** O1, O2, Z1, V3, V4 Narrow, V4 Wide
- **CAFEC:** Flower Dripper, Deep 27, Deep 45
- **Origami:** Ceramic S†, Ceramic M, Air S†, Air M†
- **AeroPress:** Original, Clear, Go, Go Plus, Premium (the glass one), Steel, XL
- **Hello World:** UFO V2, UFO V3, UFO Ceramic
- **NextLevel:** Pulsar†
- **Timemore:** Crystal Eye B75, Crystal Eye 01
- **April:** Brewer†
- **Chemex:** Classic
- **Kono:** Meimon†
- **LilyDrip:** LilyDripper
- **Melodrip:** Colum

### Hario drippers

Sizes marked † were not found in my search. "With Switch" means either a one-piece Switch or the dripper on Hario's separate Switch base; the app lists it as its own option, for example "Hario V60 NEO 02 Switch".

| Dripper | Normal | With Switch |
|---|---|---|
| V60 Acrylic | 01, 02, 03 | none |
| V60 Glass | 01, 02, 03 | 02, 03 |
| V60 Ceramic | 01†, 02, 03† | 02, 03 |
| V60 Metal | 01†, 02 | 02 |
| V60 Double Mesh Metal (no paper) | 01, 02 | none |
| V60 Titanium (single wall) | 01, 02 | none |
| V60 MUGEN, plastic | 02 | 02 |
| V60 MUGEN, ceramic | 02 | 02 |
| V60 Suiren | 02 | 02† |
| V60 NEO | 01, 02 | 01, 02 |
| V60 RAN (Tritan) | 01, 02 | 02 |
| Smart G Double-Wall Titanium, V60 ribs | 01†, 02 | 01†, 02 |
| Smart G Double-Wall Titanium, RAN ribs | 01†, 02 | 01†, 02 |
| Zebrang V60 Flat Dripper | 01, 02 Plus | none |

- **MUGEN and Suiren:** sources describe both as 02 only, so there is no 01 option.
- **Smart G titanium:** the two models are the V60 and RAN rib patterns. The normal version is sold with a walnut base. I found only 02; 01 is listed because you asked for both sizes.
- **NEO with Switch:** Hario UK sells it as a set, while one guide says Hario USA leaves the NEO off its compatibility list.
- **Zebrang Flat:** a foldable silicone cone that packs flat. It takes normal V60 papers and is not a flat-bottom brewer.

### Hario V60 filters

"Green" and "red" are different papers. The bags aren't labelled that way by Hario; the descriptions below come mainly from one detailed blog, which calls the red packaging pink and black.

| Option in the app | How to recognise it | Paper |
|---|---|---|
| White, green bag (2023+) | green stripe, tabbed | smooth inside, medium crepe outside |
| White, red bag (Japan) | pink/red and black loose bag, tabbed | medium crepe on both sides |
| White, tabless (box of 40) | pink/red and black box, no tab | heavy crepe on both sides |
| White, Netherlands | code ends in `-H`, "V60" embossed, tabbed | reported to drain more slowly |
| Natural (Misarashi) | brown, code has `M` | unbleached |
| Meteor | sold as Meteor | faster: Hario UK reports 2:42 against 3:06 for standard paper |

- Each is offered in 01, 02 and 03. Not every pairing was confirmed as sold.
- **The tab matters more than the color.** Red and black boxes of 40 have held both the tabless paper and the tabbed Japanese one, and green-stripe paper has turned up in other packaging.
- The blog's author prefers the red bag paper and finds the green one muddier. That is one person's taste, and I found no measured green against red comparison.

### Other filters

- **CAFEC**, each in cup 1 (01) and cup 4 (02):
  - TH-1 / T-92 Light Roast
  - TH-2 / T-83 Dark Roast
  - TH-3 / T-90 Medium-Dark Roast
  - Abaca (AC†), Abaca+, Traditional
  - Deep 27 Abaca+ (one size)
- **Sibarist:** FAST Cone S, FAST Cone M, FAST Flat, B3 Cone, B3 Flat, B3 Wave, Origami FAST, Orea O1 FAST, Orea Z1 FAST, UFO FAST, UFO B3 Flat
- **Orea:** Wave, Flat Type G, Flat Type C
- **Kalita:** Wave 155, Wave 185
- **Timemore:** 155 (B75)
- **MHW-3Bomber:** 155†
- **Origami:** Cone†, Wave†
- **AeroPress:** Paper, Paper XL, Stainless Steel, Stainless Steel XL
- **Hello World:** UFO Type A
- **NextLevel:** Pulsar†
- **Chemex:** Bonded†

The CAFEC pairs follow Perfect Daily Grind. A CAFEC retailer separately confirms that T-90 and TH-3 are the same paper. Searching for either code finds the option.

### Accessories

A brew can have several. Orea's V4 bottoms are accessories rather than separate drippers.

- **Water spreaders:** Melodrip, Timemore SimpleDrip, Hario V60 Drip-Assist, Gabi Dripmaster B, MHW-3Bomber Rain
- **LilyDrip:** Lily (Classic), Diamond, Donut, Starflower, 66, Sakura
- **Sibarist:** Booster Cone, Booster 22, Booster 45, Booster 63†, Booster UFO†
- **Orea:** V4 Classic, Fast, Open and Apex Bottom; O1/O2 Regulator #2, #4 and #8 Switch; V4 Negotiator, Neo Negotiator
- **Nucleus:** Paragon
- **Coffee Alive:** Chilling Ball
- **AeroPress:** Flow Control Filter Cap, Flow Control Filter Cap XL
- **Fellow:** Prismo

Most of these come from shop listings, since several makers' pages would not load.

### Grinders

- **Comandante:** C40 MK4, C40 MK4 (Red Clix), C40 MK3, C40 Lab Series Nitro Blade, C40 Lab Series Tigershark, C40 Lab Series Hammerhead, C60 Baracuda, C60 Baracuda (Gold Clix), X25 Trailmaster, X25 Trailmaster (Red Clix)
- **1Zpresso:** Q, Q Air, Q1, Q2, Q2 S, J, JS, J-Max, J-Max S, J-Ultra, JX, JX S, JX-Pro, JX-Pro S, JE, JE-Pro, JE-Plus, JE-Plus S, JP-Pro, K-Max, K-Plus, K-Pro, K-Ultra, KS, X-Pro, X-Pro S, X-Ultra, ZP6, ZP6 Special, ZP6 S Special, Z-Pro, E, E-Pro, Diamond A
- **KINGrinder:** P0, P1, P2, K0, K1, K2, K3, K4, K5, K6, K7
- **Timemore, manual:** C2, C2 Fold, C2 Max, C2 Max Pro, C3, C3 Pro, C3 Max, C3 Max Pro, C3 ESP, C3 ESP Pro, C3S, C3S Pro, C3S Max, C5 Pro, C5 ESP Pro, S3, S5, S5 Pro, X, X Lite, G1, G1 Plus, Nano, Slim
- **Timemore, electric:** Sculptor 064, Sculptor 064S, Sculptor 064S II, Sculptor 078, Sculptor 078S, Go
- **Femobook:** A2, A3, A4, A4Z, A5, A68
- **Acaia:** Orbit
- **AeroPress:** Manual Coffee Grinder
- **Baratza:** Encore, Encore ESP, Encore ESP Pro, Virtuoso, Virtuoso+, Vario, Vario+, Vario W, Vario W+, Forté AP, Forté BG, Sette 30, Sette 270, Sette 270 Wi
- **Bentwood:** Vertical 63
- **Breville / Sage:** Smart Grinder Pro, Dose Control Pro
- **CAFEC:** Tsubame Mill (TM-18)
- **Eureka:** Mignon Specialità, Mignon Silenzio, Mignon Classico, Mignon Oro, Mignon Oro XL
- **Fellow:** Ode Gen 1, Ode Gen 2, Opus
- **Fiorenzato:** Pietro (B-Modal), Pietro (M-Modal), Allground, Allground Sense
- **Generic (unbranded):** 38 mm steel conical burr, 48 mm steel conical burr
- **Goat Story:** Arco
- **Hario:** Mini Mill Slim, Mini Mill Slim PRO, Mini Mill PLUS, Skerton, Skerton PLUS, Skerton PRO, Smart-G, V60 Electric (EVC-8B, EVCG-8B)
- **Havmore:** G2
- **iTOP:** HG48, HG60
- **Kalita:** C-90, Nice Cut G, Next G
- **Kinu:** M47 Classic, M47 Phoenix, M47 Simplicity, M47 Traveller
- **Knock:** Aergrind, Feldgrind, Feld2, Feld47
- **Mahlkönig:** EK43, EK43 S, X54, GH2
- **Mavo:** Phantox Pro, Wizard
- **Mazzer:** ZM, ZM Plus
- **MHW-3Bomber:** Blade R3, R3 Pro, Race M1
- **MiiCoffee:** D40+
- **Moccamaster:** KM5
- **Niche:** Zero
- **Option-O:** Lagom Casa, Lagom Mini (Moonshine), Lagom Mini (Obsidian), Lagom P64
- **Orphan Espresso:** Lido OG
- **OXO:** Conical Burr
- **Porlex:** Mini, Mini II, Tall, Tall II
- **Turin / DF:** DF54, DF64 Gen 1, DF64 Gen 2, DF64V, DF83, DF83V, CF64V, SD40
- **Varia:** VS3 Gen 1, VS3 Gen 2, VS6, Evo Hybrid, Hand Grinder
- **VSSL:** Java
- **Weber Workshops:** EG-1, Key Mk1
- **Wilfa:** Svart, Svart Aroma, Uniform, Balance
- **xBloom:** Studio
- **Xeoleo:** Manual 28 g
- **Zerno:** Z1

The "Generic" brand covers the unbranded CNC steel-burr hand grinders common on AliExpress, which are often one design sold under many names.

Discontinued models are included, since people still use them. Timemore's own grinder pages would not load, so its list comes from its homepage, retailers and Honest Coffee Guide.

## 12. Decisions from review

- Brews record grinder and grind setting.
- "Brew again" is included.
- Deleting a bean deletes its brews, after confirmation.
- V60 filters are split by paper type and include size 03.

There are no open questions. Anything marked **[proposed]** stands unless you object.

## Sources

- [SCA CVA forms, May 2025](https://library.sweetmarias.com/wp-content/uploads/2025/06/SCA-CVA-Forms-English-May-2025.pdf): scales, descriptors, two main tastes
- [SCA Standard 103-2024](https://static1.squarespace.com/static/69fdd798dd17f065f214726e/t/6a56756fc74b7a2d94599790/1784051055957/AW_SCA-103_Descriptive-Assessment_Sept2024_Secured.pdf): limits of five olfactory and two mouthfeel descriptors, read through search excerpts
- [AeroPress comparison](https://aeropress.com/pages/compare-aeropress), [AeroPress filters](https://aeropress.com/products/micro-filters)
- [Perfect Daily Grind on paper filters](https://perfectdailygrind.com/2026/02/evolution-of-coffee-paper-filters/), [CAFEC TH-3](https://cafune.ca/products/cafec-th-3-specialty-coffee-paper-filters-100pk), [CAFEC Deep 27](https://jp.kurasu.kyoto/en/products/flower-dripper-deep-27), [CAFEC Deep 45](https://cafune.ca/products/cafec-deep-45-flower-dripper)
- [Orea V4](https://us.theroasterspack.com/products/orea-v4-brewer), [Orea Wave filters](https://thebasicbarista.com/products/orea-wave-filters), [Orea Z1](https://jp.kurasu.kyoto/en/products/orea-z1-brewer), [Sibarist Orea O1](https://sibarist.coffee/products/orea-o1)
- [UFO / Hello World V3](https://www.slowpoursupply.co/products/ufo-dripper-v3), [Sibarist UFO](https://roguewavecoffee.ca/products/sibarist-ufo-speciality-coffee-paper-filters)
- [Timemore B75 filter](https://www.timemore.com/products/timemore-basket-paper-filter-01-for-b75), [Hario V60 filters](https://www.hario.co.uk/products/v60-filter-papers-100s)
- [Mark Burness on V60 papers](https://markwjburness.wordpress.com/tag/v60/), [Green Plantation V60 paper comparison](https://www.greenplantation.com/a/paper-coffee-filters-hario-v60-how-are-they-different): Hario paper types and drawdown times
- [Comandante](https://comandantegrinder.com/), [Comandante FAQ](https://comandantegrinder.com/pages/faq), [Honest Coffee Guide C40 settings](https://honestcoffeeguide.com/comandante-c40-mk4-grind-settings)
- Grinder models: [Honest Coffee Guide](https://honestcoffeeguide.com/coffee-grind-size-chart/), [its 1Zpresso guide](https://honestcoffeeguide.com/1zpresso-comparison-guide/), [1Zpresso](https://1zpresso.coffee/store/), [KINGrinder](https://www.kingrinder.com/), [Femobook](https://www.femobook.com/), [Timemore](https://www.timemore.com/), [CoffeeGeek on Timemore](https://coffeegeek.com/blog/new-products/timemore-grinders-on-the-move-in-2023/)
- Hario drippers: [Hario UK Switch guide](https://www.hario.co.uk/blogs/news/hario-switch-and-match-guide), [Drip Roast model guide](https://www.driproast.com/every-hario-v60-model-explained/), [NEO](https://global.hario.com/product/coffee/dripper/VDN.html), [Suiren](https://global.hario.com/product/coffee/dripper/VDSU.html), [MUGEN x SWITCH](https://global.hario.com/product/new/mugen_x_switch_dripper.html), [Zebrang Flat 02 Plus](https://tokarcoffee.com/en/product/hario-v60-flat-dripper-02-plus/)
- Read through search excerpts only: [RAN](https://www.hario-europe.com/products/coffee-dripper-ran), [Smart G titanium Switch](https://www.qualitylife.coffee/en/products/hario-smart-g-titanium-coffee-brewer), [titanium with walnut base](https://www.qualitylife.coffee/en/products/hario-titanium-walnut-dripper-v60-ran), [V60 Titanium](https://mycoffeestage.com/en/products/hario-v60-titanium-dripper), [Zebrang Flat 01](https://www.hario-usa.com/products/zebrang-01-v60-flat-dripper)
- [AeroPress Manual Coffee Grinder](https://aeropress.com/products/aeropress-manual-coffee-grinder), [CAFEC Tsubame Mill](https://cafecusa.com/products/cafec-tsubame-mill-coffee-bean-grinder-for-home-use-traveling-festival-office-and-outdoor-parties), [CAFEC catalog](https://cafec-jp.com/jp/catalog/): read through search excerpts
- Marketplace grinders, read through search excerpts: [MHW-3Bomber](https://bomb3rglobal.com/collections/manual-grinder-1), [Mavo Phantox Pro](https://coffeechronicler.com/mavo-phantox-pro-review/), [Mavo Wizard](https://frontum.co.uk/coffee-grinders/mavo-wizard), [iTOP HG48](https://www.itopcafe.com/products/itop-hg48-manual-coffee-bean-grinder-7-core-ghost-tooth-cone-burr-espresso-hand-grinder-pour-over-coffee-mill), [iTOP HG60 listing](https://www.ebay.com/itm/296128507929), [AliExpress hand grinders](https://www.aliexpress.us/w/wholesale-Stainless-steel-hand-crank-coffee-grinder.html)
