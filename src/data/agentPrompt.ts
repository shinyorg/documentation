/**
 * The "Set it up with an AI agent" prompt on every Getting Started page.
 *
 * A page gets one when the sidebar (`src/sidebar-topics.mjs`) lists it as a `Getting Started` item — no
 * frontmatter flag, so a new library's Getting Started page picks it up on its own. Everything in the
 * prompt is joined from data the site already keeps:
 *
 * - library name   → the sidebar group above the Getting Started item
 * - skill          → the page's own `<AiSkill>`, else the "AI Skills" tables (`foundation/ai-skills.mdx`) by
 *                    docs link, else the topic's skill (every control → shiny-controls); kept only when the
 *                    skill exists in `src/data/skills.json`
 * - NuGet packages → the page's `<LibBuilder componentName>` (ShinyComponents in consts.ts, with its Blazor /
 *                    ASP.NET / Linux variants) and
 *                    `<NugetBadge name>`s, else the library's `packages` in libraryCatalog.ts; versions come
 *                    from ShinyComponents (i.e. `VERSIONS`) where it knows the package
 */
import { sidebarTopics } from '../sidebar-topics.mjs';
import { ShinyComponents } from '../consts';
import { getCatalog } from './libraryCatalog';
import skills from './skills.json';
import aiSkillsPage from '../content/docs/foundation/ai-skills.mdx?raw';

const SITE = 'https://www.shinylib.net';
const SKILLS_REPO = 'https://github.com/shinyorg/skills';

interface SidebarNode {
    label?: string;
    link?: string;
    items?: SidebarNode[];
}

interface GettingStarted {
    topicId: string;
    /** Labels of the groups above the item, outermost first (empty for a topic-level item) */
    chain: string[];
    href: string;
}

export interface AgentPrompt {
    library: string;
    skill?: string;
    packages: { id: string; version?: string }[];
    text: string;
}

/** Topics whose libraries all share one skill, for pages the AI Skills tables don't name. */
const TOPIC_SKILLS: Record<string, string> = {
    controls: 'shiny-controls',
};

/** Getting Started pages the AI Skills tables don't link, by href. */
const PAGE_SKILLS: Record<string, string> = {
    '/foundation/hosting/': 'shiny-core',
};

/** A topic-level Getting Started item has no group above it; name it after the suite instead. */
const TOPIC_LIBRARY_NAMES: Record<string, string> = {
    controls: 'Shiny Controls',
    mauiplatforms: 'MAUI Platforms',
};

/**
 * Topics whose libraries are single pages rather than groups with a Getting Started item (MAUI
 * Platforms: Web, tvOS, Skia, …). A topic-level page there gets a prompt when the AI Skills tables
 * map a skill to it, named after its own sidebar label (the topic's landing page after the topic).
 */
const SINGLE_PAGE_TOPICS = new Set(['mauiplatforms']);

const toHref = (link: string) => `/${link.replace(/^\/+/, '').replace(/\/+$/, '')}/`.replace(/^\/\/$/, '/');

const pathFor = (id: string) => {
    const trimmed = id.replace(/\/index$/, '').replace(/^index$/, '');
    return trimmed ? `/${trimmed}/` : '/';
};

function collectGettingStarted(skillPages: Map<string, string>): Map<string, GettingStarted> {
    const found = new Map<string, GettingStarted>();
    const walk = (items: SidebarNode[] | undefined, chain: string[], topicId: string) => {
        for (const item of items ?? []) {
            if (item.label === 'Getting Started' && item.link)
                found.set(toHref(item.link), { topicId, chain, href: toHref(item.link) });
            walk(item.items, item.label ? [...chain, item.label] : chain, topicId);
        }
    };
    for (const topic of sidebarTopics as (SidebarNode & { id: string })[])
        walk(topic.items, [], topic.id);

    const singlePages = (sidebarTopics as (SidebarNode & { id: string })[])
        .filter((topic) => SINGLE_PAGE_TOPICS.has(topic.id))
        .flatMap((topic) => (topic.items ?? [])
            .filter((item) => item.link && item.label && skillPages.has(toHref(item.link)))
            .map((item) => ({ topic, item, href: toHref(item.link!) })));
    for (const { topic, item, href } of singlePages)
        found.set(href, { topicId: topic.id, chain: href === toHref(topic.link ?? '') ? [] : [item.label!], href });
    return found;
}

/** Docs link → skill name, from the tables on the AI Skills page (first row for a link wins). */
function skillsByDocsLink(): Map<string, string> {
    const map = new Map<string, string>();
    const rowPattern = /^\|\s*\[([^\]]+)\]\([^)]*\)\s*\|\s*\[[^\]]+\]\(([^)]+)\)/;
    const rows = aiSkillsPage
        .split(/\r?\n/)
        .map((line) => rowPattern.exec(line))
        .filter((m): m is RegExpExecArray => !!m && m[2].startsWith('/'));
    for (const [, skill, docs] of rows) {
        const href = toHref(docs);
        if (!map.has(href))
            map.set(href, skill);
    }
    return map;
}

const knownSkills = new Set(skills.map((s) => s.name));
const docsSkills = skillsByDocsLink();
const gettingStartedPages = collectGettingStarted(docsSkills);
const catalogLibraries = getCatalog().flatMap((c) => c.libraries);

const versionByPackage = new Map<string, string>();
for (const c of ShinyComponents) {
    for (const id of [c.nuget, c.blazorNuget, c.aspnetNuget, c.linuxNuget].filter((n): n is string => !!n))
        versionByPackage.set(id, c.version);
    for (const extra of c.additionalNugets ?? [])
        versionByPackage.set(extra.nuget, extra.version);
}

const attr = (body: string, tag: string, names: string[]) => {
    const pattern = new RegExp(`<${tag}\\b[^>]*?\\b(?:${names.join('|')})="([^"]+)"`, 'g');
    return [...body.matchAll(pattern)].map((m) => m[1]);
};

const unique = <T,>(values: T[]) => [...new Set(values)];

function resolveSkill(page: GettingStarted, body: string): string | undefined {
    const own = attr(body, 'AiSkill', ['skillName', 'skill', 'name']).find((s) => knownSkills.has(s));
    const byDocs = docsSkills.get(page.href);
    const byLibrary = catalogLibraries.find((l) => l.label === page.chain[0] && docsSkills.has(l.href));
    const candidates = [own, PAGE_SKILLS[page.href], byDocs, byLibrary && docsSkills.get(byLibrary.href), TOPIC_SKILLS[page.topicId]];
    return candidates.find((s): s is string => !!s && knownSkills.has(s));
}

function resolvePackages(page: GettingStarted, body: string, library: string) {
    const fromBuilder = attr(body, 'LibBuilder', ['componentName'])
        .map((id) => ShinyComponents.find((c) => c.id === id))
        .filter((c): c is (typeof ShinyComponents)[number] => !!c)
        .flatMap((c) => [
            c.nuget,
            ...[c.blazorNuget, c.aspnetNuget, c.linuxNuget].filter((n): n is string => !!n),
            ...(c.additionalNugets ?? []).map((n) => n.nuget),
        ]);
    const fromBadges = attr(body, 'NugetBadge', ['name']);
    const fromPage = unique([...fromBuilder, ...fromBadges]);
    const catalogEntry = catalogLibraries.find((l) => l.href === page.href)
        ?? catalogLibraries.find((l) => l.label === library || l.label === page.chain[0]);
    const ids = fromPage.length > 0 ? fromPage : (catalogEntry?.packages ?? []);
    return ids.map((id) => ({ id, version: versionByPackage.get(id) }));
}

function buildText(library: string, url: string, skill: string | undefined, packages: AgentPrompt['packages']) {
    const lines: string[] = [];
    lines.push(`Set up ${library} from Shiny (${SITE}) in this project, then get a minimal working example running.`);
    lines.push('');
    lines.push('Sources (use these, not memory; do not invent APIs):');
    lines.push(`- Getting Started docs: ${url}`);
    if (skill) {
        lines.push(`- Shiny AI skill: ${skill}. If the "shiny" plugin is installed, load that skill. If not, read ${`https://raw.githubusercontent.com/shinyorg/skills/main/plugins/shiny/skills/${skill}/SKILL.md`}`);
        lines.push(`  (the plugin installs every Shiny skill: ${SITE}/foundation/ai-skills/)`);
    }
    lines.push(`- Every Shiny docs page, as plain text: ${SITE}/llms-full.txt`);
    if (packages.length > 0) {
        lines.push('');
        lines.push('NuGet packages (add only the ones this project and its platforms need):');
        for (const p of packages)
            lines.push(`- ${p.id}${p.version ? ` ${p.version}` : ''}`);
    }
    lines.push('');
    lines.push('Steps:');
    lines.push('1. Inspect the project first: target frameworks, app model (.NET MAUI, Blazor, ASP.NET Core, console…), and where services are registered (MauiProgram.cs / Program.cs).');
    lines.push(packages.length > 0
        ? '2. Add the packages. Use the versions listed; for any without one, take the latest Shiny release from NuGet, prereleases included. Keep packages of one library on the same version.'
        : '2. Add the NuGet packages the docs name for this project\'s platforms: the latest Shiny release, prereleases included, with every Shiny package on the same version.');
    lines.push('3. Register and configure the library exactly as the docs show, including platform setup: Android manifest permissions, iOS/Mac Info.plist keys and entitlements, Windows capabilities.');
    lines.push('4. Add a small, working example that uses the library in this app.');
    lines.push('5. Build, and fix any errors until it compiles.');
    lines.push('6. Finish with a short list of what I still have to do by hand (keys, certificates, store or portal setup, testing on a real device).');
    lines.push('');
    lines.push('Ask me before you make a choice the docs leave open, such as which provider or platform to target.');
    return lines.join('\n');
}

/**
 * The nearest group's label ("Barcodes & QR Codes", "ShinyImage"), except under a library that splits into
 * sections: "Mediator > General" is "Mediator", "Mediator > HTTP" is "Mediator HTTP".
 */
function libraryName(page: GettingStarted): string {
    const last = page.chain.at(-1);
    if (!last)
        return TOPIC_LIBRARY_NAMES[page.topicId] ?? page.topicId;
    // "Skia (MAUI Platforms)": a single-page library is a part of its topic, not a library of its own.
    if (SINGLE_PAGE_TOPICS.has(page.topicId) && page.chain.length === 1)
        return `${last} (${TOPIC_LIBRARY_NAMES[page.topicId] ?? page.topicId})`;
    const owner = page.chain.length > 1 && catalogLibraries.some((l) => l.label === page.chain[0])
        ? page.chain[0]
        : undefined;
    if (owner && last === 'General')
        return owner;
    return owner && !last.startsWith(owner) ? `${owner} ${last}` : last;
}

/** The prompt for a docs entry, or undefined when the sidebar doesn't list it as a Getting Started page. */
export function getAgentPrompt(entryId: string, body: string | undefined): AgentPrompt | undefined {
    const href = pathFor(entryId);
    const page = gettingStartedPages.get(href);
    if (!page)
        return undefined;

    const library = libraryName(page);
    const source = body ?? '';
    const skill = resolveSkill(page, source);
    const packages = resolvePackages(page, source, library);
    const text = buildText(library, `${SITE}${href}`, skill, packages);
    return { library, skill, packages, text };
}
