# AGENTS.md

Documentation site for [shinylib.net](https://www.shinylib.net) — an **Astro + Starlight** static site deployed to GitHub Pages. This repo hosts docs only; the Blazor playground demos and library source live in sibling `shinyorg/*` repos.

See `README.md` for deeper detail on giscus comments, the playground demos, and CI/CD.

How the site-level pieces of [shinylib.net](https://www.shinylib.net) fit together: the blog, header, homepage,
menu sections, release notes (and crediting contributors), App/Lib Builders, NuGets page and What's New. The sections below cover where each piece's data lives and what you have to change together.

The rule that applies everywhere: **most of the site reads from a few data files**: `src/sidebar-topics.mjs`,
`src/data/*.ts`, `src/consts.ts` and `templateData.ts`. Change the data, not the component that renders it, and run
`npm run build` after. Several of these files are checked when `astro.config.mjs` loads, so a mismatch stops
`npm run dev` as well as the build.

## Commands

| Command           | Action                                  |
| :---------------- | :-------------------------------------- |
| `npm install`     | Install dependencies                    |
| `npm run dev`     | Start the Astro dev server              |
| `npm run build`   | Build the production site to `dist/`    |
| `npm run preview` | Preview the built site locally          |

Always run `npm run build` after non-trivial content/config changes — MDX errors only surface at build time.

## Layout

- `src/content/docs/` — all documentation pages (`.md` / `.mdx`), one folder per library/topic
- `src/content/docs/blog/<year>/<month>/` — blog posts
- `src/components/` — custom Starlight component overrides and reusable `.astro`/`.tsx` components (e.g. `AppShowcase`, `ReleaseNote`, `PlatformSupport`, `NugetBadge`, `Giscus`)
- `src/content.config.ts` — content collection schema (extra frontmatter fields like `comments` are declared here)
- `src/sidebar-topics.mjs` — shared sidebar topic config consumed by `astro.config.mjs`
- `src/pages/llms.txt.ts`, `llms-full.txt.ts` — generated LLM-facing text endpoints
- `astro.config.mjs` — Astro + Starlight config, redirects, giscus, analytics
- `public/` — static assets copied verbatim into `dist/`

`dist/`, `.astro/`, and `node_modules/` are generated — never edit by hand.

## Conventions

- Each doc page starts with frontmatter (`title:` required). Add `comments: true` to opt a page into the giscus widget.
- `.mdx` is used when a page needs components; plain `.md` otherwise.
- Every sidebar item labelled `Getting Started` opens with a copy-paste AI agent prompt (`AgentPrompt.astro`, built in
  `src/data/agentPrompt.ts` from the page's `<AiSkill>` / `<LibBuilder>` / `<NugetBadge>`, the AI Skills tables and
  `libraryCatalog.ts`). Nothing to add per page; keep a new library's skill row on `foundation/ai-skills.mdx`.
  Topics whose libraries are single pages (MAUI Platforms, `SINGLE_PAGE_TOPICS` in `agentPrompt.ts`) get the
  prompt on any topic-level page that has a skill row there instead.
- Release-note `<RN>` entries that contain a code fence need their opening/closing tags on their own lines, or the MDX build fails. Contributors are credited only through `<RN>`'s props, never in the text: see [Release notes](#release-notes).
- This is a docs repo, not the library source — when documenting Shiny APIs, verify against the real library/sample code in the sibling `shinyorg/*` repos rather than inventing API surface.

---

## Shipping a release

Every library release touches more than its release notes. Go through all of it, then `npm run build`:

1. **Release notes**: a `### x.y.z - Month D, YYYY` section in `<folder>/release-notes.mdx`, one `<RN>` per change,
   with contributors credited through the props ([Release notes](#release-notes)).
2. **Docs pages** for what's new (a new page needs its sidebar item, with `dateCreated` / `dateUpdated`), and bump
   `dateUpdated` on the pages that changed so the New pill shows.
3. **App / Lib Builder**: the package's `VERSIONS` key in `templateData.ts`, the literal versions in the
   `templateFiles.*.ts` `.csproj` files, and any new setup the release needs in the generated project (an option,
   a delegate file, registration, manifest / Info.plist / entitlement entries) ([How to update](#how-to-update)).
4. **NuGets page** (`src/components/NugetCatalog.astro`): new package ids the docs don't name go in
   `EXTRA_PACKAGES`, and a family with its own version gets a `RELEASED` entry ([NuGets page](#nugets-page)).
5. **What's New**: an entry at the top of `src/data/whatsNew.ts` ([What's New](#whats-new)).
6. **Announcement bar**: **every major version** (and any big new feature) gets an item at the top of
   `announcementConfig` in `astro.config.mjs` that says what the new feature is, linking to its docs or release
   notes. Remove items that are out of date ([Announcement bar](#announcement-bar-the-top-ad-bar)).
7. **Library catalog and skills**: update the library's `summary` / `highlights` in `src/data/libraryCatalog.ts`
   when its features change, and regenerate `src/data/skills.json` once the skill is updated in the skills repo.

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
- **Housekeeping:** every **major version** of a library gets an item at the top that names its headline feature
  (not just "vN is out"), as does any big new feature. It usually goes alongside a What's New entry and a blog post.
  Remove items that are out of date. Old releases build up here otherwise.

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
   which is generated; see [WebMCP tools and the skills catalog](#webmcp-tools-and-the-skills-catalog))
7. **UI controls**: `ControlsMarquee`
8. **Our Apps**: `ShinyApps` (`src/data/shinyApps.ts`)
9. **Trusted In Production**: `Testimonials`. **Sponsors** and the ShinySoft company/support CTAs are inline MDX
10. **Behind Shiny**: `BehindShiny`

Section headers use `<div data-kicker="…" class="section-header">` with an `h2` and an intro `p`. Follow that
pattern for a new section. The finder's floating pill appears only on the homepage (`Header.astro`, `isHome`).

---

## Release notes

Each library has one `src/content/docs/<folder>/release-notes.mdx`, newest version first (`### 4.0.0 - January 2,
2027`). Every change is one `<RN>` (`src/components/ReleaseNote.astro`, imported as
`import RN from '/src/components/ReleaseNote.astro';`).

| Prop | Use |
| --- | --- |
| `type` | `feature`, `enhancement`, `fix`, `chore` (or `breaking`) |
| `breaking` | adds the BREAKING badge to any type |
| `platform` | free text badge: `iOS`, `Android`, `ios,android,windows` |
| `githubNumber` | the issue or PR number |
| `pr={true}` | `githubNumber` is a pull request (links `/pull/`); leave it out for an issue (links `/issues/`) |
| `contributor` | the GitHub login of the person credited; only shown with `githubNumber` |
| `repo` | the `shinyorg/<repo>` name (`controls`, `mediator`, `httpserver`, `Health`, …); defaults to `shiny` |

- Both forms are in use: `<RN …>text</RN>` on most pages, and `<RN … /> text` on the Controls page. Follow the
  page you're editing. An entry containing a code fence needs its opening and closing tags on their own lines.

### Crediting people

- **Credit only through the `<RN>` props**: `githubNumber`, `pr={true}` for a pull request, `contributor`, `repo`.
  The component renders the link and "by <contributor>".
- **Never in the text.** No "Thanks to [@name](…)", "contributed by", "shout out" or hand-written `([#6](…/pull/6))`
  links in the note, in What's New, the announcement bar, blog posts or doc pages. A change the team built on or
  reworked from someone's PR still credits that PR through the props; the text can say it was reworked, without a name.
- Check every credit: `gh pr view <n> -R shinyorg/<repo> --json author -q .author.login` must match `contributor`.
- No issue or PR number (a report by email, a comment)? Don't credit in the text: ask the maintainer for the number.
- Exceptions that stay: the sponsors section on the homepage and the podcast hosts in `BehindShiny.astro`.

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

The steps for **bumping versions** and **adding a library** are under [How to update](#how-to-update). In short: Shiny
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
  HTTP Server, Health; everything else uses `VERSIONS.shinyClient`) fills in a just-shipped stable version while nuget.org
  search is still indexing it, so bumping `VERSIONS` updates it too. A library family with its own version key
  needs a `RELEASED` entry, or it shows the client version.

---

## How to update

### Bump NuGet versions in the App / Lib / Template builders

Update every package version surfaced by the three builders. **Rule: use the latest _stable_ version for every package — EXCEPT Shiny packages (`Shiny.*`), which take the latest _beta_/prerelease.**

Version strings live in two places:

1. **`src/components/TemplateBuilder/templateData.ts`** — the `VERSIONS` map. This is the single source of truth: the
   Template Builder options read it, and every library version in `src/consts.ts` (Lib Builder snippets, NuGet catalog,
   `DEFAULT_VERSION`) is `VERSIONS.<key>`, so never write a version literal into `consts.ts`. A new package family
   needs a new `VERSIONS` key.
2. **`src/components/TemplateBuilder/templateFiles.*.ts`** — version strings are **also hardcoded literally** inside the generated `.csproj` content (e.g. `<MudBlazor Version="9.5.0" />`, `<MicrosoftVersion>10.0.8</MicrosoftVersion>`, Orleans, etc.). These do **not** interpolate `VERSIONS`, so update them too.

`src/data/builderIntegrity.ts` runs when `astro.config.mjs` loads and fails `npm run dev` / `npm run build` when a
Shiny package's `.csproj` version (literal or via a property like `<ShinyVersion>`) differs from `VERSIONS`. It only
knows packages listed in `consts.ts`, so third-party versions in the `.csproj` files are still on you.

Look up latest versions from the NuGet flat-container API (`index.json` lists all versions, prerelease included):

```
https://api.nuget.org/v3-flatcontainer/<package-id-lowercased>/index.json
```

- Non-Shiny → highest version without a prerelease tag.
- `Shiny.*` → highest version (prefer the newest prerelease/`-beta`).
- Keep `Microsoft.*` / `.NET` framework packages (the `MicrosoftVersion` property) on the same major as the project TFM — take the latest patch within that major, not a different major.

After editing, run `npm run build` to confirm nothing broke.

### Add a library to the builders

Every library page's `<LibBuilder componentName="…">` renders through the Template Builder engine; there is no other
generator. A new library therefore needs all three, or the build stops (`src/data/builderIntegrity.ts`):

1. A `ShinyComponents` entry in `src/consts.ts` (`version: VERSIONS.<key>`).
2. A Template Builder option in `templateData.ts`, wired into the matching `templateFiles.<kind>.ts` (`.csproj`
   `PackageReference`, registration, platform manifests).
3. An entry in `src/components/Boilerplate/componentTemplateMap.ts` from the component id to that option.

### Embed a live Blazor demo ("Try It In Blazor")

`src/components/BlazorSample.astro` hosts a page of a `shinyorg/*` Blazor sample in an iframe. The samples stay
deployed **cross-origin** on their own GitHub Pages sites, listed in `BLAZOR_SAMPLES` in `src/consts.ts`: `controls`,
`shiny` (BLE, GPS, push, HTTP transfers, printing, screen recording), `speech` (speech, AI conversations, audio) and
`mediator`. The iframe loads `<route>?embed=1&theme=…`; the sample's `EmbedLayout` drops its own
chrome and reports its height over `postMessage`, and the component sends the Starlight theme back. The protocol is
documented at the top of the component and in each sample repo's CLAUDE.md, so keep the two sides in step.

- A library or control group gets a **`<folder>/try-blazor.mdx`** page; Controls category sections of single-page
  controls (Other Controls, Office, …) share **`controls/try-blazor/<section>.mdx`** with a tab per demo
  (`demos={[{ label, route, source }]}`; tabs navigate inside the one running frame).
- A control gets a **`controls/<control>/try-blazor.mdx`** page (`tableOfContents: false`) with
  `<BlazorSample app="controls" route="<route>" source="Pages/<Page>.razor" title="<Control> demo" autoload />`, and
  a `Try It In Blazor` sidebar item (`platform: 'blazor'`) at the end of that control's group in `sidebar-topics.mjs`.
  Routes come from the sample's `Catalog.cs`.
- Inline embeds inside a normal page work too: leave out `autoload`, so the reader clicks before the runtime downloads.
  Keep it to one live demo per page; each frame boots its own .NET runtime.
- A demo that scrolls itself (`.demo-fill` in the sample) keeps the frame at `height` (default 720). Anything else
  grows to fit its content.
- To test against a sample running locally: `PUBLIC_BLAZOR_<APP>_URL=http://localhost:5199/ npm run dev` (e.g.
  `PUBLIC_BLAZOR_CONTROLS_URL`). `astro dev` runs as a background daemon here — `npx astro dev stop` before restarting
  it with new env vars or a changed sidebar.

### Regenerate the App Device Bridge API reference

The Requests / Events / Types sections on every `appdevicebridge/` bridge page (and the catalog on `bridges.mdx`) render
from `src/data/appdevicebridge/bridges.json` via `src/components/BridgeApi.astro` and `BridgeCatalog.astro`. That JSON
is **generated** — never hand-edit it. Its source of truth is the sibling repo `~/Desktop/dev/webapphost`: the generated
TypeScript clients in `clients/typescript/src/*.ts` (routes, verbs, query, bodies, responses, events, doc comments) plus
the C# `[BridgeClient]` interfaces (C# method names).

1. In `webapphost`, make sure the TypeScript clients are current (its `tools/Shiny.AppDeviceBridge.TypeScript` tool) and
   `clients/typescript` has `npm install`ed — the script borrows that package's TypeScript 5 compiler API.
2. From this repo: `node scripts/extract-bridges.mjs` (optionally pass the repo path).
3. A new bridge class needs `<BridgeApi bridges={["XBridge"]} show="requests|events|types" />` on its page and an entry
   in the `pages` map in `BridgeCatalog.astro`.
4. `npm run build`.

### WebMCP tools and the skills catalog

`src/components/WebMcp.astro` (rendered from `Header.astro`) registers read-only WebMCP tools (`search-docs`,
`read-page`, `get-current-page`, `list-skills`, `get-skill`, `list-libraries`) from `src/scripts/webmcp.ts`, but only
where the browser has `document.modelContext` (Chrome/Edge `#enable-webmcp-testing`). They read
`/webmcp/index.json` (`src/pages/webmcp/index.json.ts`: pages, libraries from `libraryCatalog.ts`, skills) and Pagefind.

`src/data/skills.json` is **generated** from the sibling repo `~/Desktop/dev/shinyorg/skills`; never hand-edit it.
After skills are added or changed there, run `node scripts/extract-skills.mjs` and `npm run build`. Category, library
and docs link for each skill come from the tables on `foundation/ai-skills.mdx`, so add a row there for a new skill.
