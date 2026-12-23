/**
 * Videos and talks on Shiny, newest first by `date`.
 * Used by /foundation/videos/ (`VideoGrid.astro`) and the homepage
 * "Watch" section (`LatestVideo.astro`, which shows the newest entry).
 *
 * Add a new entry anywhere: both consumers sort by date.
 * `youtubeId` gives the card a thumbnail and the homepage an inline player;
 * entries without one (podcasts, old Channel 9 links) just link out via `href`.
 * The full speaking history lives at https://allanritchie.com/speaking/.
 */
export interface ShinyVideo {
  title: string;
  /** Show, conference or channel it appeared on */
  event: string;
  /** ISO date (YYYY-MM-DD) */
  date: string;
  /** True when only the month is known */
  monthOnly?: boolean;
  youtubeId?: string;
  /** Watch/listen link. Defaults to the YouTube watch URL when `youtubeId` is set. */
  href?: string;
  description?: string;
}

export const videos: ShinyVideo[] = [
  {
    title: 'Can You Run a .NET MAUI App in a Browser Without Rewriting It?',
    event: '.NET',
    date: '2026-12-23',
    youtubeId: 'wkpGBgaOCo8',
    description:
      "Jon Dick and Allan Ritchie run .NET MAUI apps in the browser on WebAssembly while keeping the C# and XAML: first the .NET MAUI Gallery, then Jon's Pool Math. Allan switches the same app between native HTML elements, a Skia canvas and the Impeller renderer.",
  },
  {
    title: '.NET Community Standup',
    event: '.NET Community Standup',
    date: '2026-03-25',
    youtubeId: 'nY74XPjLw0U',
    href: 'https://www.youtube.com/watch?v=nY74XPjLw0U&t=3648s',
  },
  {
    title: 'Allan Ritchie is SHINY (v3 Release)',
    event: '.NET Community Standup',
    date: '2023-09-07',
    youtubeId: 'oyLgrIzfVIg',
  },
  {
    title: 'Shiny Version 3',
    event: 'Inside dotNET with Cecil Phillip & Rodney Littles',
    date: '2023-02-01',
    youtubeId: '98n3y2fYhVw',
  },
  {
    title: '.NET Community Standup',
    event: '.NET Community Standup',
    date: '2022-04-07',
    youtubeId: 'Sa4pF1hAQHI',
  },
  {
    title: "There's More to Xamarin Than UI — Let's do Some Background Magic with Shiny.NET",
    event: 'XamExpertDay 2021',
    date: '2021-10-01',
    youtubeId: '5f8Gruz28DM',
  },
  {
    title: 'Shiny 2.0 For Xamarin — Shinier Than Ever',
    event: 'Cologne Xamarin User Group',
    date: '2021-06-11',
    youtubeId: '9nCFwSTkeCg',
  },
  {
    title: 'Awesome Cross Platform with Shiny 2.0',
    event: 'The Xamarin Show',
    date: '2021-06-10',
    youtubeId: 'XEOw4Qe_fQk',
  },
  {
    title: 'Introducing Shiny',
    event: "Kerry Lothrop's #DevTalk Podcast",
    date: '2021-05-10',
    href: 'https://kerry.lothrop.de/devtalk-63-allan-ritchie/',
  },
  {
    title: 'Shiny 2.0',
    event: 'Cape Town MS Developer User Group',
    date: '2021-04-22',
    youtubeId: 'Tfa84zjoHK0',
  },
  {
    title: 'Shiny 2.0',
    event: "Dan Siegel's Live Stream",
    date: '2021-04-06',
    youtubeId: 'hwHdvKCjtl8',
  },
  {
    title: 'Introduction to Shiny.NET',
    event: '.NET Dev Show',
    date: '2021-04-06',
    youtubeId: 'lcOD7VtSX3w',
  },
  {
    title: 'Shiny 101',
    event: '.NET Conf 2020: Focus on Xamarin',
    date: '2020-03-01',
    monthOnly: true,
    href: 'https://channel9.msdn.com/Events/dotnetConf/Focus-on-Xamarin/Spectacular-Components-for-Xamarin-Apps',
  },
  {
    title: "Look it's so Shiny…",
    event: "Dan Siegel's Live Stream",
    date: '2020-02-13',
    youtubeId: 'HWqWqj--JIU',
  },
  {
    title: 'Unit Testing with Shiny',
    event: 'Live Stream',
    date: '2019-08-16',
    youtubeId: 'pLXLSgWSr_8',
  },
  {
    title: 'What do Shiny, Prism & ReactiveUI have in common? They can make awesome apps! (Part 2)',
    event: 'Live Stream',
    date: '2019-08-09',
    youtubeId: 'TCLb2RQeWDc',
  },
  {
    title: 'Background Like a Boss with Shiny',
    event: 'Xamarin Developer Summit',
    date: '2019-07-12',
    youtubeId: 'aLtk-VlGicY',
  },
  {
    title: 'What do Shiny, Prism & ReactiveUI have in common? They can make awesome apps! (Part 1)',
    event: 'Live Stream',
    date: '2019-06-17',
    youtubeId: 'bkp2mXOatgk',
  },
  {
    title: 'An Introduction to Shiny',
    event: 'Toronto Mobile .NET User Group',
    date: '2019-06-17',
    youtubeId: 'XgTbnJ_YNZs',
  },
];

export const videoHref = (video: ShinyVideo) =>
  video.href ?? (video.youtubeId ? `https://www.youtube.com/watch?v=${video.youtubeId}` : '#');

export const videoThumb = (video: ShinyVideo) =>
  video.youtubeId ? `https://i.ytimg.com/vi/${video.youtubeId}/hqdefault.jpg` : undefined;

export const videoDate = (video: ShinyVideo) =>
  new Date(`${video.date}T00:00:00Z`).toLocaleDateString('en-US', {
    year: 'numeric',
    month: video.monthOnly ? 'long' : 'short',
    day: video.monthOnly ? undefined : 'numeric',
    timeZone: 'UTC',
  });

export const sortedVideos = () => [...videos].sort((a, b) => b.date.localeCompare(a.date));

/** Newest entry that has an embeddable YouTube video. */
export const latestVideo = () => sortedVideos().find((v) => v.youtubeId);
