# AGENTS.md

How the site-level pieces of [shinylib.net](https://www.shinylib.net) fit together: the blog, header, homepage,
menu sections, App/Lib Builders, NuGets page and What's New. For commands, layout and conventions read `CLAUDE.md`
first. This file covers where each piece's data lives and what you have to change together.

The rule that applies everywhere: **most of the site reads from a few data files**: `src/sidebar-topics.mjs`,
`src/data/*.ts`, `src/consts.ts` and `templateData.ts`. Change the data, not the component that renders it, and run
`npm run build` after. Several of these files are checked when `astro.config.mjs` loads, so a mismatch stops
`npm run dev` as well as the build.

---

## Blog

Starlight docs pages plus the [`starlight-blog`](https://github.com/HiDeoo/starlight-blog) plugin (configured in
`astro.config.mjs` → `plugins`).

- **Location:** `src/content/docs/blog/<yyyy>/<mm>/<slug>.mdx` (URL `/blog/<yyyy>/<mm>/<slug>/`).
- **Frontmatter:**
  ```yaml
  ---
  title: '...'
  description: '...'        # also the card / social text
  date: 2026-12-09
  authors:
    - allanritchie          # authors are declared in astro.config.mjs → starlightBlog({ authors })
  tags:
    - MAUI
  ---
  ```
  The schema is `blogSchema` extended with `comments` in `src/content.config.ts`.
- **Comments:** every post gets giscus automatically (`MarkdownContent.astro`). No frontmatter needed.
- **Scheduled posts:** a post dated in the future is **embargoed**. `embargoedDocsLoader` in
  `src/content.config.ts` removes it from production builds (no page, list entry, tag page, RSS or sitemap), but
  `npm run dev` still shows it. It goes live on the first build after its date. The scheduled deploy in
  `.github/workflows/deploy.yml` runs daily. Keep this in the loader, not a schema `transform()`; the comment there
  explains why.
- **Not in the sidebar menus:** `/blog/**` is excluded in `sidebarTopicsOptions.exclude` (`src/sidebar-topics.mjs`).
  `Sidebar.astro` skips the topics dropdown on pages with no current topic, so blog pages don't crash it.
- **Homepage banner:** `RecentPostsBanner.astro` (homepage only) rotates through posts from the last 30 days, newest
  first. A visitor's dismissal is keyed to the newest post, so publishing a new post brings the banner back.
- **Old flat URLs** (`/blog/v3/` etc.) are kept alive by `redirects` in `astro.config.mjs`. Add one there if you
  ever move a post.
- A release post usually comes with a **What's New** entry and often an **announcement bar** item (both below).

---

## Header menu

Starlight's header, with several of its component slots overridden (`astro.config.mjs` → `starlight.components`):

| Slot | File | What it adds |
| --- | --- | --- |
| `SiteTitle` | `src/components/SiteTitle.astro` | The "Shiny Platform" lockup (`public/brand/shiny-platform-inline-{dark,light}.svg`, one per theme) and the desktop **Browse docs** button that opens the finder |
| `Header` | `src/components/Header.astro` | Mounts the **finder** (`HomepageNav.astro`) on every page, the `WebMcp` tools, and the mobile (< 50rem) round button that opens the finder |
| `ThemeSelect` | `src/components/ThemeSelect.astro` | Right-hand group: starlight-blog's **Blog** link, the **♥ Sponsor** pill, Get Help (`/foundation/support/`), Merch (Redbubble), the ShinySoft logo, the lens-flare background toggle, then Starlight's theme picker |
| `Search` | `src/components/Search.astro` | Renders nothing. The finder is the site's only search box. Pagefind stays enabled because the finder queries its index |
| `Banner` | `src/components/Banner.astro` | The rotating **announcement bar** under the header |

Social icons (GitHub, BlueSky, X, YouTube) come from `starlight.social` in `astro.config.mjs`.

### The finder (`src/components/HomepageNav.astro`)

The mega-menu / command palette. Opened by Browse docs, the mobile button, the homepage hero button, `/` or ⌘K/Ctrl+K.
Triggers carry `data-open-finder`. Add `data-finder-anchor="header"` to dock the panel under the header instead of
centring it.

- **Browse view:** one column per sidebar topic, built from `sidebarTopics`. Each library shows its `tagline` from
  `libraryCatalog.ts` (or the item's `homenavNote`). The UI Controls topic is flattened into a full-width A–Z list of
  every control, and the "Built with Shiny" apps come from `src/data/shinyApps.ts`.
- **Search:** page titles from the sidebar index (instant), then Pagefind full text underneath. Pagefind isn't built
  in `npm run dev`, so text results only appear in `npm run build && npm run preview`.
- **Mobile:** below 50rem Starlight hides the header's right group, so the finder repeats those links (Sponsor,
  Help, Blog, Merch, ShinySoft) in its `.finder-links` row. **When you add or remove a header link, change both
  `ThemeSelect.astro` and the finder.**

### Announcement bar (the top ad bar)

The bar under the header that rotates through releases and promotions. It's our own component,
`src/components/Banner.astro` (in Starlight's `Banner` slot; it replaced `starlight-announcement`), and it shows on
**every page**.

**Content** is `announcementConfig` at the top of `astro.config.mjs`. Vite's `define` passes it to the component
as `import.meta.env.ANNOUNCEMENTS`, the same way the giscus config is passed:

```js
const announcementConfig = {
  rotateMs: 6000,              // how long a slide that doesn't scroll stays up
  items: [
    {
      id: 'docdb-150',         // stable slug, what dismissals are stored under
      title: 'DocumentDB v15', // short fixed pill: never scrolls, never shrinks
      description: '[Schema versioning](/documentdb/schema-versioning/), document expiration (TTL), ...',
      href: '/documentdb/release-notes/', // optional: a click anywhere else on the bar goes here
      cta: 'Release notes',    // optional: link text before the arrow (hidden on narrow screens)
    },
  ],
};
```

- **Order is display order.** Put the newest or most important item first; the first item is what the server
  renders.
- **`description`** can be any length and supports inline markdown links (`[text](url)`) and nothing else.
  Everything else is HTML-escaped, and only `http(s)://`, `mailto:`, `/`, `#` and `.` URLs become links. If it doesn't
  fit the width, the slide becomes a **marquee** (it scrolls in a seamless loop instead of wrapping, so the bar's
  height never changes and the page never jumps). A scrolling slide stays up for its whole loop rather than
  `rotateMs`.
- **`id`:** each item can be dismissed on its own with ×. Dismissed ids are kept in `localStorage`
  (`shiny-announcements-dismissed`). Change an item's `id` when you rewrite it substantially so everyone sees it
  again; keep it when you only tweak the wording. Once a visitor dismisses every item, the bar disappears for them.
- **Rotation:** with more than one item the bar rotates and shows dots to pick a slide. It pauses on hover, on
  focus and while the tab is hidden, and it doesn't auto-rotate at all for `prefers-reduced-motion` (marquee text
  becomes swipeable instead). One item shows with no rotation or dots, and an empty `items` array hides the bar.
- The bar has `data-pagefind-ignore` so its text doesn't end up in every page's search excerpt. It's hidden when
  printing. A page's own Starlight `banner:` frontmatter still renders above it.
- `Banner.astro` also mounts the site-wide `PlasmaBackground` (the lens-flare wash toggled from the header).
  Removing the bar's markup is fine; removing the component from the slot also removes the background.
- **Housekeeping:** when shipping something big, add an item at the top (usually alongside a What's New entry and
  a blog post) and remove items that are out of date. Old releases build up here otherwise.

---

## Menu sections (sidebar topics)

`src/sidebar-topics.mjs` is the **single source of truth for site structure**. It feeds the sidebar (via
[`starlight-sidebar-topics`](https://github.com/HiDeoo/starlight-sidebar-topics), with a topics dropdown at the top of
the sidebar), the finder, the homepage Library Explorer, the `/libraries/<topic>/` category pages and the WebMCP index.

- **Topics** (top-level `{ id, label, link, icon, items }`): Foundation, Hardware & Connectivity, Device Data,
  AI & Intelligence, Background & Delivery, MAUI App, MAUI Platforms, UI Controls, Data & Storage, Server & Cloud,
  plus `Blazor Playgrounds` (`homeNavOnly`, so it appears only in the finder).
- **Items** are Starlight sidebar entries (`label`, `link` without a leading slash, nested `items`, `collapsed`,
  `attrs`) plus our own keys, which `cleanTopicsForStarlight()` strips before Starlight validates the config:

  | Key | Effect |
  | --- | --- |
  | `jumpTo: true` | Marks a **library** node. Needs a `libraryCatalog.ts` entry, appears in the finder / explorer, and is the only kind of item that can be "New" |
  | `dateCreated` / `dateUpdated` | `YYYY-MM-DD`. Drive the hover tooltip and the **New** pill; see [The "New" pill](#the-new-pill) |
  | `showNew: false` | Hides the item's own New pill; its date still counts toward its parents' |
  | `platform: 'maui' \| 'blazor'` | Adds a MAUI / Blazor pill (a second pill when the item already has a badge; rendered by `SidebarSublist.astro`). Use this instead of writing "(MAUI Only)" in the label |
  | `featuredInHomenav: [{ label, link, note }]` | On a topic: a highlighted row at the top of its finder column |
  | `expandInHomenav: true` | On a group: the finder lists its children instead of the group |
  | `flattenInHomenav` | On a topic: the finder flattens it into every `jumpTo` control (UI Controls) |
  | `homenavNote` | Finder subtitle for an item that has no `libraryCatalog.ts` entry |
  | `homeNavOnly: true` | Finder only, left out of the sidebar |

- **Pages outside the tree:** `sidebarTopicsOptions.topics` assigns pages that aren't in the menu to a topic (e.g.
  `/libraries/data` → `data`, `/` → `foundation`), so they still get the right sidebar. `exclude` lists pages with no
  sidebar at all (blog, a few hidden pages).
- **Adding a library:** a `jumpTo: true` node in the right topic, a matching entry in `src/data/libraryCatalog.ts`
  (`label` must equal the sidebar label; `getCatalog()` throws otherwise), its pages under `src/content/docs/`, and
  the builder entries described below.

### The "New" pill

No one writes "New" badges by hand. They're **computed from dates at build time** by `isNewItem()` in
`src/sidebar-topics.mjs`, and the same result is used in two places: the sidebar (applied as a Starlight badge in
`cleanTopicsForStarlight()`) and the finder (`HomepageNav.astro`, including `featuredInHomenav` rows, which look up
the tree item with the same link).

**Dates on every item:**

- `dateCreated: 'YYYY-MM-DD'` is when the page first landed (originally taken from the first git commit that added
  the file). It only produces the "Added Mar 4, 2026" hover tooltip on sidebar links. It never makes anything New.
- `dateUpdated: 'YYYY-MM-DD'` is the last **major** change. **Always set it.** A new page starts with `dateUpdated`
  equal to `dateCreated`.

**The rule:** an item is New when all of these are true:

1. **It's part of a library.** That means a `jumpTo: true` node, anything beneath one, or a plain page listed beside a
   library inside a category group (e.g. a feature page next to its control in the Office group). Site pages (NuGets,
   Getting Help, AI Skills…), Theming and the category groups themselves (Office, Images…) never get the pill,
   whatever their dates.
2. **Its date is recent.** For a leaf, its own `dateUpdated` is within `NEW_BADGE_DAYS` (**60 days**) of the build.
   For a **group**, the date checked is the newest `dateUpdated` of the group itself or anything beneath it, so one
   updated child lights up every ancestor up to the library node.
3. **It hasn't opted out** with `showNew: false`. An opted-out item still counts toward its parents (rule 2).

**Things to know:**

- It's measured from **build time**, so the pill disappears on the first build more than 60 days after
  `dateUpdated`. The daily scheduled deploy takes care of that; you never need to remove a pill.
- **To bring a pill back** after a big release, bump `dateUpdated` to the release date on the pages that changed
  (or on the library node). Bump it only for real feature/doc changes, not typo fixes, or the pill stops meaning
  anything.
- **When a whole library is new or rewritten at once** (e.g. App Device Bridge, Universal Hubs 3), put
  `showNew: false` on its children so only the library node carries the pill instead of every page. The opposite
  also works: `showNew: true` on one child is just the default and keeps its pill.
- An item that already has a `badge` (a hand-set one like "Preview") keeps that badge instead of New. A `platform`
  pill (MAUI / Blazor) appears next to either.
- Starlight only allows one badge per entry, so the platform pill is added as a marker class that
  `SidebarSublist.astro` turns into a second pill. Keep `PLATFORM_BADGES` (sidebar-topics.mjs) and `PLATFORM_PILLS`
  (SidebarSublist.astro) matching.

### `src/data/libraryCatalog.ts`

The descriptive copy (structure comes from the sidebar): per category `slug`, `topicId`, accent, `headline`,
`intro`, `resources`, `featured`. Per library: `tagline` (finder + explorer), `summary`, `highlights`, `packages`,
`frameworks`, `os`. The category pages `src/content/docs/libraries/<slug>.mdx` are just
`<LibraryCatalog category="<slug>" />`.

---

## Homepage

`src/content/docs/index.mdx` (`template: splash`, its own H1 hidden). Sections from top to bottom:

1. `HomeMotion` (scroll/reveal animation driver; the `data-reveal`, `data-stagger` and `data-parallax` attributes
   throughout the page come from it) and `RecentPostsBanner` (see Blog)
2. `HomeHero`: hero, stats and the "browse" button that opens the finder
3. **One platform**: `PlatformPillars`
4. **What's New**: `<WhatsNewGrid limit={8} />` plus a link to `/whats-new/` (see below)
5. **Libraries**: `LibraryExplorer` (every category and library, from `getCatalog()`)
6. AI spotlight cards (hand-written in the MDX), then **AI Coding Assistant Skills** (reads `src/data/skills.json`,
   which is generated; see `CLAUDE.md`)
7. **UI controls**: `ControlsMarquee`
8. **Our Apps**: `ShinyApps` (`src/data/shinyApps.ts`)
9. **Trusted In Production**: `Testimonials`. **Sponsors** and the ShinySoft company/support CTAs are inline MDX
10. **Behind Shiny**: `BehindShiny`

Section headers use `<div data-kicker="…" class="section-header">` with an `h2` and an intro `p`. Follow that
pattern for a new section. The finder's floating pill appears only on the homepage (`Header.astro`, `isHome`).

---

## What's New

- **Data:** `src/data/whatsNew.ts`, an array of `{ date, title, tag?, href, icon, description }`.
  - `date` is the ship date (`YYYY-MM-DD`). `whatsNewByDate()` sorts newest first, and entries that share a date
    keep the order they're listed in.
  - `tag` is an optional label shown after the title (`preview`, `beta`).
  - `icon` is a [Starlight icon](https://starlight.astro.build/reference/icons/) name (`rocket`, `seti:db`, …).
  - `description` is **HTML** (`<code>` and `&lt;` escapes are fine). Keep it to two or three sentences about what
    a reader can now do.
- **Rendering:** `src/components/WhatsNewGrid.astro`. The homepage shows the newest 8 (`limit={8}`). The full list is
  `/whats-new/` (`src/content/docs/whats-new.mdx`).
- New entries normally go at the top of the array. For a significant release also consider a blog post, an
  announcement bar item, and bumping `dateUpdated` on the library's sidebar nodes so they show New.

---

## App Builder & Lib Builder

Both run on **one engine**, the Template Builder in `src/components/TemplateBuilder/`, which reproduces
`dotnet new shinyapp | shinyaspnet | shinyblazor` in the browser.

- **App Builder:** `/foundation/appbuilder/` renders `<TemplateBuilder client:load />`. Pick a template kind, toggle
  options, preview every file (files marked **setup** change with your options) and download a zip.
- **Lib Builder:** library pages render `<LibBuilder componentName="<id>" client:load />`
  (`src/components/Boilerplate/LibBuilder.tsx`). It builds the same project with just that one library switched on
  and shows only the setup files it touches, with a tab per template kind the library supports.

### Files

| File | Role |
| --- | --- |
| `templateData.ts` | `VERSIONS` (every package version, the single source of truth) and `TEMPLATE_CONFIGS`: each kind's categories, options (`TemplateParam`: bool / choice / string, `visibleWhen`, `version`) and `computeSymbols()` |
| `templateFiles.<kind>.ts` | The template's files. **Generated** by `node scripts/extract-templates.mjs [kind]` from the sibling `../templates/ProjectTemplates/<ShinyApp\|ShinyAspNet\|ShinyBlazor>` repo. Regenerating overwrites hand edits, so make lasting template changes in that repo |
| `templateEngine.ts` | Evaluates the dotnet-template conditionals (`#if`, `<!--#if-->`, `@*#if*@`, `//-:cnd:noEmit`) against the symbols |
| `buildProjectFiles.ts`, `generateProject.ts` | Apply options, exclusions and renames, then build the file list / zip |
| `src/consts.ts` → `ShinyComponents` | Every library the Lib Builder knows: `id`, `nuget` / `blazorNuget` / `aspnetNuget` / `additionalNugets`, `version: VERSIONS.<key>` (never a literal) |
| `src/components/Boilerplate/componentTemplateMap.ts` | Component `id` → the Template Builder option(s) that turn it on, per kind |
| `src/data/builderIntegrity.ts` | Run from `astro.config.mjs`. Fails dev/build when a component has no map entry, a map entry names a missing option or choice, or a Shiny `.csproj` version differs from `VERSIONS` |

The steps for **bumping versions** and **adding a library** are in `CLAUDE.md` ("How to update"). In short: Shiny
packages take the newest prerelease and everything else the newest stable. `.csproj` versions inside
`templateFiles.*.ts` are literals that must be edited too, and the integrity check only covers Shiny packages.

---

## NuGets page

`/foundation/nugets/` (`src/content/docs/foundation/nugets.mdx`) renders `<NugetCatalog />`.

- **At build time** `src/components/NugetCatalog.astro` collects every `Shiny.*` package id named anywhere in the
  docs (blog excluded): `name="…"` on `NugetBadge` / `NugetDownloads`, `dotnet add package`, `PackageReference`,
  `Install-Package`. It adds every package in `ShinyComponents` and the `EXTRA_PACKAGES` list (published packages
  the docs don't name, and the `Platform.Maui.*` backends). Each package links to the shortest non-release-notes page
  that mentions it.
- **Grouping:** `family()` maps an id to its library family. Add a rule there when a new package prefix lands in the
  wrong group.
- **Deprecated:** the `DEPRECATED` list (`[id, successorPage?]`) drops a package from the scan and shows it in the
  Deprecated section (hidden by default) with a link to its successor. When a package is renamed, merged or
  retired, add it there.
- **Live data:** `NugetCatalogTable.tsx` fetches versions and download counts from nuget.org in the browser, so
  the page stays current between deploys. `RELEASED` (Controls, UniversalHubs, AppDeviceBridge, DocumentDb,
  HTTP Server; everything else uses `VERSIONS.shinyClient`) fills in a just-shipped stable version while nuget.org
  search is still indexing it, so bumping `VERSIONS` updates it too.
