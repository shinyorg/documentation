/**
 * What each Shiny library does, in words a visitor can scan.
 *
 * Structure (which category a library sits in, its order, its link and its sub-pages) comes from
 * `src/sidebar-topics.mjs` — this file only carries the descriptive copy. `getCatalog()` joins the two
 * and throws when a library in the sidebar has no entry here, so a new library can't silently go
 * missing from the homepage explorer and the category pages.
 *
 * Accent colours mirror the finder palette in `HomepageNav.astro` (same topic → same hue).
 */
import { sidebarTopics } from '../sidebar-topics.mjs';

export type Framework = 'dotnet' | 'maui' | 'blazor' | 'aspnet';
export type OperatingSystem = 'android' | 'ios' | 'tvos' | 'windows' | 'linux' | 'macos' | 'web';

export interface LibraryCopy {
    /** Must match the library's `label` in sidebar-topics.mjs */
    label: string;
    /** One line, shown on the homepage explorer */
    tagline: string;
    /** Two or three sentences, shown on the category page */
    summary: string;
    highlights: string[];
    packages: string[];
    frameworks?: Framework[];
    os?: OperatingSystem[];
}

export interface CategoryCopy {
    slug: string;
    /** Must match the topic `id` in sidebar-topics.mjs */
    topicId: string;
    accent: string;
    accentDark: string;
    headline: string;
    intro: string;
    /** Category landing page; defaults to /libraries/<slug>/ */
    page?: string;
    /** Sidebar entries that belong to the category but aren't `jumpTo` libraries */
    includeLabels?: string[];
    /** Guides that aren't libraries (shown as "Start here" links) */
    resources?: LibraryLink[];
    /** Hand-picked highlights for a category whose items are too many to list (UI Controls) */
    featured?: LibraryLink[];
    libraries: LibraryCopy[];
}

export const categories: CategoryCopy[] = [
    {
        slug: 'foundation',
        topicId: 'foundation',
        accent: 'var(--topic-0)',
        accentDark: 'var(--topic-0)',
        headline: 'The building blocks under every Shiny app — hosting, messaging, DI and source generators that keep you AOT-clean.',
        intro: 'Start here. These libraries have no platform code of their own; they are the patterns the rest of Shiny is built on, and most of them are just as useful in a console app or an ASP.NET service as in a phone app.',
        resources: [
            { label: 'App Builder', href: '/foundation/appbuilder/' },
            { label: 'Architecture', href: '/foundation/architecture/' },
            { label: 'Hosting Models', href: '/foundation/hosting/' },
            { label: 'AI Skills', href: '/foundation/ai-skills/' },
            { label: 'Apps built with Shiny', href: '/foundation/apps/' },
        ],
        libraries: [
            {
                label: 'Core',
                tagline: 'The host, lifecycle hooks and device monitoring every Shiny module builds on',
                summary: '`Shiny.Core` is the package every other Shiny module sits on — you rarely reference it on purpose because Jobs, Locations, BluetoothLE and Push pull it in. It still gives your own code a lot: platform abstractions, lifecycle hooks, startup tasks and device monitoring.',
                highlights: [
                    'Boots a Shiny host in .NET MAUI, Avalonia, Uno Platform or plain .NET',
                    'Platform abstractions and lifecycle hooks',
                    'Startup tasks and device monitoring',
                    "Shiny's `AccessState` permission model and Android foreground service helpers",
                ],
                packages: ['Shiny.Core', 'Shiny.Hosting.Avalonia', 'Shiny.Hosting.Uno', 'Shiny.Hosting.Uno.WebAssembly'],
                frameworks: ['dotnet', 'maui', 'blazor'],
                os: ['android', 'ios', 'tvos', 'macos', 'windows', 'linux', 'web'],
            },
            {
                label: 'Mediator',
                tagline: 'A source-generated mediator with middleware for offline, caching, validation and resiliency',
                summary: 'A mediator pattern implementation built for every kind of .NET app — mobile, desktop and server. Source-generated and AOT-ready, with middleware you switch on with a single attribute.',
                highlights: [
                    'Offline support, caching, validation and resiliency middleware — one attribute each',
                    'HTTP request handlers generated from contracts',
                    'Expose contracts as AI-callable tools',
                    'Works with MAUI, Blazor, Uno Platform, ASP.NET Core and Dapper',
                ],
                packages: ['Shiny.Mediator', 'Shiny.Mediator.Maui', 'Shiny.Mediator.Blazor', 'Shiny.Mediator.AspNet'],
                frameworks: ['dotnet', 'maui', 'blazor', 'aspnet'],
                os: ['android', 'ios', 'windows'],
            },
            {
                label: 'Actors',
                tagline: 'Orleans-style virtual actors in one process — even inside a MAUI or Blazor app',
                summary: 'Small objects with an id, their own state and one call at a time, so there are no locks to write. Activated on first call and put away when idle, with proxies and registrations generated at compile time — AOT-clean, and callable from other devices over HTTP.',
                highlights: [
                    'Turn-based calls with deadlock detection — no locks',
                    'ETag-checked state, auto-save, event sourcing and migrations',
                    'Typed and durable streams, timers and persistent reminders',
                    'Reminders as background jobs or on-time OS notifications on mobile',
                    'Remoting over HTTP, mDNS discovery and a test host with fake time',
                ],
                packages: ['Shiny.Actors', 'Shiny.Actors.DocumentDb', 'Shiny.Actors.HttpServer', 'Shiny.Actors.Testing'],
                frameworks: ['dotnet', 'maui', 'blazor'],
                os: ['android', 'ios', 'macos', 'windows', 'linux', 'web'],
            },
            {
                label: 'Dependency Injection',
                tagline: 'Attribute-driven service registration, generated at compile time',
                summary: 'Stop wiring up every service by hand. Tag a class with an attribute and a source generator writes the registration — no reflection, no startup scan, fully AOT-compatible.',
                highlights: [
                    'Add an attribute, and the service is registered',
                    'Categories and configuration-driven registration',
                    'Generate reflection-free AI tools from service interfaces',
                    'Every registration generated into one readable file',
                ],
                packages: ['Shiny.Extensions.DependencyInjection'],
                frameworks: ['dotnet'],
            },
            {
                label: 'Reflector',
                tagline: 'Reflection-style property access without runtime reflection',
                summary: 'Reflection is powerful but slow, and it breaks AOT. Reflector uses source generators to give you the same dynamic property access at compile time — mark a class `partial`, add an attribute, done.',
                highlights: [
                    'Enumerate, read and write properties with zero reflection',
                    'Records supported',
                    'JSON serialization and assembly-info helpers',
                    'Trimming and Native AOT safe',
                ],
                packages: ['Shiny.Extensions.Reflector'],
                frameworks: ['dotnet'],
            },
            {
                label: 'Serialization',
                tagline: 'Every JsonSerializerContext in your app behind one AOT-safe ISerializer',
                summary: 'Centralize every `JsonSerializerContext` behind a single `ISerializer`. Contexts auto-register, and element types opt into collection support, so lists and arrays round-trip without reflection.',
                highlights: [
                    '`[ShinyJsonContext]` auto-registers a context',
                    '`[ShinyJsonInclude]` makes `List<T>`, `T[]` and friends round-trip',
                    'Compose inline `JsonConverter<T>`s',
                    'DI and static usage patterns, with diagnostics',
                ],
                packages: ['Shiny.Extensions.Serialization'],
                frameworks: ['dotnet', 'blazor'],
                os: ['android', 'ios', 'windows'],
            },
            {
                label: 'Localization Generator',
                tagline: 'Strongly-typed classes generated from your .resx files',
                summary: '`Microsoft.Extensions.Localization` has great abstractions but loses the strong typing `.resx` files used to give you. This generator brings it back — a typed class per resource file, with compile-time safety and IntelliSense.',
                highlights: [
                    'No more typo-prone string lookups',
                    'Compile-time safety and IntelliSense for every key',
                    'Built on Microsoft.Extensions.Localization',
                    'Namespaces follow your directory structure',
                ],
                packages: ['Shiny.Extensions.Localization.Generator'],
                frameworks: ['dotnet'],
            },
        ],
    },
    {
        slug: 'hardware',
        topicId: 'hardware',
        accent: 'var(--topic-1)',
        accentDark: 'var(--topic-1)',
        headline: 'Radios, sensors and the local network — Bluetooth, GPS, beacons, Wi-Fi, VPN and discovery behind one API.',
        intro: 'The parts of an app where every platform does it differently and the documentation assumes you already know. Each library owns the native code, the permissions and the background rules, and gives you one API across iOS, Android, Windows, macOS and beyond.',
        libraries: [
            {
                label: 'BluetoothLE',
                tagline: 'Scan, connect and talk to BLE peripherals — reactive and async',
                summary: 'A unified API for the Bluetooth LE central role: scanning, connecting and talking to peripherals. It wraps each platform\'s native BLE stack and gives you a consistent reactive and async experience.',
                highlights: [
                    'Scanning and connection management',
                    'GATT services, characteristics and descriptors',
                    'L2CAP channels and background operations',
                    'Blazor and Linux packages',
                ],
                packages: ['Shiny.BluetoothLE', 'Shiny.BluetoothLE.Linux'],
                frameworks: ['dotnet', 'maui', 'blazor'],
                os: ['android', 'ios', 'tvos', 'macos', 'windows', 'linux'],
            },
            {
                label: 'BluetoothLE Hosting',
                tagline: 'Turn your device into a BLE peripheral with custom GATT services',
                summary: 'Let your app act as a BLE peripheral: advertise services, host GATT services with characteristics, and talk to the central devices that connect to you.',
                highlights: [
                    'Advertising',
                    'GATT services and characteristics',
                    'A source generator for GATT services',
                    'L2CAP, plus a Linux package',
                ],
                packages: ['Shiny.BluetoothLE.Hosting', 'Shiny.BluetoothLE.Hosting.Linux'],
                frameworks: ['dotnet', 'maui'],
                os: ['android', 'ios', 'macos', 'windows', 'linux'],
            },
            {
                label: 'Accessory Setup',
                tagline: 'The system pairing sheet for your BLE accessory',
                summary: 'Let users pick your BLE device in the OS\'s own setup UI - AccessorySetupKit on iOS 18+, CompanionDeviceManager on Android - with no MFi and no location or general Bluetooth prompt. The picked accessory opens as a Shiny.BluetoothLE peripheral.',
                highlights: [
                    'AccessorySetupKit half-sheet with your product image',
                    'No location or Bluetooth prompt to find the device',
                    'Picked accessories open as IPeripheral - no scan',
                    'Background presence events on Android 12+',
                ],
                packages: ['Shiny.BluetoothLE.AccessorySetup'],
                frameworks: ['dotnet', 'maui'],
                os: ['ios', 'android'],
            },
            {
                label: 'Classic Bluetooth',
                tagline: 'RFCOMM serial connections, discovery and pairing over classic Bluetooth',
                summary: 'Talk to the classic Bluetooth (BR/EDR) devices BLE never replaced, such as SPP serial adapters, printers and scanners. Connect to a service or host one, and read and write the connection as a Stream.',
                highlights: [
                    'RFCOMM client and server over a Stream',
                    'Discovery and paired devices',
                    'Pairing and discoverability',
                    'A Linux package over BlueZ',
                ],
                packages: ['Shiny.Bluetooth', 'Shiny.Bluetooth.Linux'],
                frameworks: ['dotnet', 'maui'],
                os: ['android', 'windows', 'macos', 'linux'],
            },
            {
                label: 'Universal Hubs',
                tagline: 'SignalR style hubs between nearby devices, over any transport',
                summary: 'Write a hub once and serve it over Bluetooth LE, HTTP, Apple Multipeer and Google Nearby at the same time, or a transport of your own. Clients find hosts over every transport in one list, connect over the first that works, and share the same hub, groups and pushes - no server or network required.',
                highlights: [
                    'One interface describes calls and pushes, source generated and AOT safe',
                    'Each hub picks its transports and serializer',
                    'Merged discovery, ordered fallback and resume',
                    'Files, media and dynamic hubs on every transport',
                ],
                packages: ['Shiny.UniversalHubs', 'Shiny.UniversalHubs.BluetoothLE', 'Shiny.UniversalHubs.Http', 'Shiny.UniversalHubs.Multipeer', 'Shiny.UniversalHubs.Nearby', 'Shiny.UniversalHubs.Mesh', 'Shiny.UniversalHubs.Games'],
                frameworks: ['dotnet', 'maui'],
                os: ['android', 'ios', 'macos'],
            },
            {
                label: 'Beacons',
                tagline: 'iBeacon and Eddystone — ranging, region monitoring and broadcasting',
                summary: "Both beacon formats that matter — Apple's iBeacon and Google's Eddystone. Range for proximity in the foreground, monitor regions in the background, or broadcast as a beacon yourself.",
                highlights: [
                    'Ranging for live proximity',
                    'Region monitoring',
                    'Eddystone support',
                    'Broadcasting, with distance & accuracy guidance',
                ],
                packages: ['Shiny.Beacons'],
                frameworks: ['dotnet', 'maui', 'blazor'],
                os: ['android', 'ios', 'macos', 'windows', 'linux'],
            },
            {
                label: 'OBD',
                tagline: 'Talk to vehicles through OBD-II adapters',
                summary: 'Communicate with vehicles through OBD-II adapters using a command-object pattern with typed results, pluggable transports and adapter auto-detection.',
                highlights: [
                    'Command objects with generic return types',
                    'BLE, classic Bluetooth, Wi-Fi and serial transports — or write your own',
                    'Mode 06 test results and VIN decoding',
                    'An adapter emulator for testing without a car',
                ],
                packages: ['Shiny.Obd', 'Shiny.Obd.Ble', 'Shiny.Obd.Bluetooth'],
                os: ['android', 'ios', 'windows'],
            },
            {
                label: 'GPS',
                tagline: 'Foreground and background GPS tracking',
                summary: '`IGpsManager` routed to whatever each OS actually offers, in the foreground or the background.',
                highlights: [
                    'Foreground and background GPS modes',
                    'Platform-specific GPS requests',
                    'AI tools for location awareness',
                ],
                packages: ['Shiny.Gps', 'Shiny.Locations'],
            },
            {
                label: 'Geofencing',
                tagline: 'Geofencing with dwell, and unlimited region geofencing',
                summary: '`IGeofenceManager` over the native geofencing engine on each OS, sharing persistence and an access model with GPS, and working in the background.',
                highlights: [
                    'Geofencing with dwell detection, including iOS 18+ `CLMonitor`',
                    'Region geofencing over unlimited polygon, radius or reverse-geocoded regions',
                    'Background monitoring',
                ],
                packages: ['Shiny.Geofencing', 'Shiny.Geofencing.Regions'],
            },
            {
                label: 'Reverse Geocoding',
                tagline: 'Turn coordinates into addresses',
                summary: 'Reverse geocode a position into placemarks with the platform geocoder — no API key — or OpenStreetMap Nominatim.',
                highlights: [
                    'Platform geocoder, no API key',
                    'OpenStreetMap Nominatim',
                    'Structured placemarks',
                ],
                packages: ['Shiny.Gps'],
                os: ['android', 'ios', 'windows', 'macos', 'linux', 'web'],
            },
            {
                label: 'Motion Activity',
                tagline: 'Know whether the user is walking, running, driving or still',
                summary: 'Observe the activity the device reports — walking, running, cycling, driving or stationary — as plain .NET events.',
                highlights: [
                    'Activity changes as plain .NET events',
                    'Confidence with every reading',
                ],
                packages: ['Shiny.Gps'],
                frameworks: ['maui'],
                os: ['android', 'ios'],
            },
            {
                label: 'Network Discovery',
                tagline: 'Find things on the local network and advertise your own',
                summary: 'Discover printers, casting targets, IoT devices, ONVIF cameras and other instances of your app — and publish your own services — across the three protocols that matter.',
                highlights: [
                    'mDNS / DNS-SD (Bonjour, Zeroconf)',
                    'SSDP / UPnP',
                    'WS-Discovery and ONVIF',
                    'Publish your own service',
                ],
                packages: ['Shiny.Net.Discovery'],
                frameworks: ['maui', 'dotnet'],
                os: ['android', 'ios', 'tvos', 'windows', 'linux', 'macos'],
            },
            {
                label: 'Wi-Fi',
                tagline: 'Scan, join and manage Wi-Fi networks, and host a hotspot',
                summary: "Scan for access points in range, join and leave networks, manage the ones the device has saved, watch the current network's SSID, signal, IP and DNS, and host a hotspot.",
                highlights: [
                    'Scan for networks',
                    'Join, leave and rejoin saved networks',
                    'Watch the current network',
                    'Host a hotspot',
                ],
                packages: ['Shiny.Net.Wifi'],
                frameworks: ['maui', 'dotnet'],
                os: ['android', 'ios', 'windows', 'linux', 'macos'],
            },
            {
                label: 'VPN',
                tagline: "Drive the OS's built-in IKEv2 VPN client from your app",
                summary: "Install your IKEv2 VPN profile on the device, connect and disconnect it from code, and watch whether it is up - using the client the operating system already ships.",
                highlights: [
                    'Shared secret, username/password or certificate',
                    'Connect and wait until it is really up',
                    'Live connection state',
                    'Keeps running after the app closes',
                ],
                packages: ['Shiny.Net.Vpn'],
                frameworks: ['maui', 'dotnet'],
                os: ['android', 'ios', 'linux', 'macos'],
            },
            {
                label: 'AirPlay',
                tagline: 'Stream audio to AirPlay speakers, or become one',
                summary: 'Find AirPlay speakers, Apple TVs, HomePods and Macs, stream your own audio or everything the device is playing to them, and turn Android, macOS, Windows or Linux into an AirPlay speaker.',
                highlights: [
                    'AirPlay 1 and AirPlay 2 audio, with HomeKit pairing',
                    "Stream the whole device's audio",
                    'Act as an AirPlay speaker',
                    'iOS, Android, Mac Catalyst, macOS, Windows and Linux',
                ],
                packages: ['Shiny.AirPlay'],
                frameworks: ['maui', 'dotnet'],
                os: ['android', 'ios', 'windows', 'linux', 'macos'],
            },
            {
                label: 'Wearables',
                tagline: 'Talk to your Apple Watch or Wear OS companion app',
                summary: 'One API over WatchConnectivity and the Wear OS Data Layer: live messages with replies, shared context, queued transfers and files, delivered to a delegate even when the app is in the background.',
                highlights: [
                    'Live messages answered by a delegate',
                    'Latest-value context and queued transfers',
                    'File transfers both ways',
                    'iOS and Android, including .NET Wear OS apps',
                ],
                packages: ['Shiny.Wearables'],
                frameworks: ['maui', 'dotnet'],
                os: ['android', 'ios'],
            },
            {
                label: 'Screen Recording',
                tagline: 'Record the screen to MP4, with microphone and system audio',
                summary: "Capture the screen with each platform's native recorder, with the microphone and the device's own audio mixed in where the OS allows it.",
                highlights: [
                    'MP4 output with optional mic and system audio',
                    'Pause and resume',
                    'Handles the OS ending a recording for you',
                    'Android, iOS, Mac Catalyst, macOS, Windows, Linux and Blazor WebAssembly',
                ],
                packages: ['Shiny.ScreenRecorder'],
                frameworks: ['maui', 'dotnet', 'blazor'],
                os: ['android', 'ios', 'tvos', 'windows', 'linux', 'macos'],
            },
            {
                label: 'Audio',
                tagline: 'Microphone capture, playback, recording, effects and call audio',
                summary: 'One API for the microphone and the speaker on every platform: 16 kHz PCM capture, overlapping playback, WAV recording, live voice effects, a mic-to-speaker monitor, audio routes and echo-cancelled full-duplex call audio.',
                highlights: [
                    'Overlapping clips, each stoppable on its own',
                    'WAV recording with live pitch, echo and reverb',
                    'Wired, Bluetooth and built-in route detection',
                    'Echo-cancelled full-duplex audio for calls',
                ],
                packages: ['Shiny.Audio', 'Shiny.Audio.Linux'],
                frameworks: ['dotnet', 'maui', 'blazor'],
                os: ['android', 'ios', 'macos', 'windows', 'web', 'linux'],
            },
            {
                label: 'Gamepads',
                tagline: 'Read game controllers, with rumble, battery, motion and light bars',
                summary: 'Sticks, triggers and buttons from one API on every platform, named by position so "A" is the bottom face button on an Xbox, PlayStation and Nintendo pad alike.',
                highlights: [
                    'State snapshots for a render loop, events for menus',
                    'Radial deadzones that rescale, not per-axis cuts',
                    'Rumble, battery, gyroscope and light bars, gated per controller',
                    'Android, iOS, tvOS, Mac Catalyst, macOS, Windows, Linux and Blazor WebAssembly',
                ],
                packages: ['Shiny.Gamepad'],
                frameworks: ['maui', 'dotnet', 'blazor'],
                os: ['android', 'ios', 'tvos', 'windows', 'linux', 'macos'],
            },
            {
                label: 'Game Center',
                tagline: 'Achievements, leaderboards and friends over Game Center and Play Games',
                summary: 'One set of keys for Apple Game Center and Google Play Games Services, with progress queued on the device so an offline or signed-out player never loses an unlock.',
                highlights: [
                    'Unlock, increment and reveal achievements by logical key',
                    'Durable offline queue with idempotent, absolute progress',
                    'Global and friends-only leaderboards, plus the friends list',
                    'iOS, Mac Catalyst, macOS and Android',
                ],
                packages: ['Shiny.GameCenter'],
                frameworks: ['maui', 'dotnet'],
                os: ['android', 'ios', 'macos'],
            },
            {
                label: 'Printing',
                tagline: 'Receipt printers over BLE, WiFi and the browser, plus OS-native printing',
                summary: 'Build a receipt once as a PrintDocument and stream it as ESC/POS to a thermal printer over Bluetooth LE, TCP or the browser - or hand a PDF, image or HTML to AirPrint, Android, Windows or CUPS for any installed printer.',
                highlights: [
                    'Fluent receipts: styled text, barcodes, QR codes, dithered images, cut',
                    'BLE, raw TCP 9100 with mDNS discovery, Web Bluetooth / Serial / USB',
                    'AirPrint, PrintManager, GDI+ / shell, CUPS and window.print()',
                    'Render the same receipt to PDF for an office printer',
                ],
                packages: ['Shiny.Printers', 'Shiny.Printing'],
                frameworks: ['maui', 'dotnet', 'blazor'],
                os: ['android', 'ios', 'windows', 'linux', 'macos', 'web'],
            },
            {
                label: 'Biometrics',
                tagline: 'Touch ID, Face ID, fingerprint and Windows Hello behind one prompt',
                summary: 'Verify the device owner with the platform\'s own biometric prompt - LocalAuthentication on Apple, AndroidX BiometricPrompt and Windows Hello - from one IBiometrics, with availability checks and a passcode / PIN fallback.',
                highlights: [
                    'Touch ID, Face ID and Optic ID on iOS, Mac Catalyst and macOS',
                    'Android fingerprint, face and iris with strong / weak classes',
                    'Windows Hello, parented to the app window',
                    'Enrollment, lockout and passcode checks with no UI',
                ],
                packages: ['Shiny.Biometrics'],
                frameworks: ['maui', 'dotnet'],
                os: ['android', 'ios', 'macos', 'windows'],
            },
            {
                label: 'NFC',
                tagline: 'Read and write NDEF tags on phones, desktop readers and the browser',
                summary: 'Read and write NDEF NFC tags - URLs, text, MIME payloads, smart posters and Android app records - from one INfcManager, with a scan session that lives exactly as long as your await foreach.',
                highlights: [
                    'Android reader mode and iOS CoreNFC',
                    'PC/SC readers on Windows, macOS and Linux, with NDEF spoken to Type 2 and Type 4 tags',
                    'Web NFC in Blazor WebAssembly',
                    'An NDEF codec that works on every platform',
                ],
                packages: ['Shiny.Nfc'],
                frameworks: ['maui', 'dotnet', 'blazor'],
                os: ['android', 'ios', 'windows', 'macos', 'linux', 'web'],
            },
        ],
    },
    {
        slug: 'device-data',
        topicId: 'device-data',
        accent: 'var(--topic-2)',
        accentDark: 'var(--topic-2)',
        headline: 'The data the OS already owns — music, health, contacts and calendars — with permissions handled for you.',
        intro: 'Your users already keep their music, health records, contacts and calendars on the device. These libraries put each store behind one cross-platform API, handle the permission dance, and — where it helps — expose it to an AI agent.',
        libraries: [
            {
                label: 'Music',
                tagline: 'Query, browse and play the device music library',
                summary: 'Query tracks, browse by genre, decade or playlist, and play music from the device library. Mobile-only: there is no equivalent of iOS `MediaPlayer` or Android `MediaStore` elsewhere.',
                highlights: [
                    'Browse by genre, decade and playlist',
                    'Playback and audio output selection',
                    'Lyrics, album art and audio analysis',
                    'AI tools for search, playback and playlists',
                ],
                packages: ['Shiny.Music'],
                frameworks: ['dotnet', 'maui'],
                os: ['android', 'ios'],
            },
            {
                label: 'Health',
                tagline: 'Apple HealthKit and Android Health Connect behind one API',
                summary: 'Unified access to HealthKit and Health Connect — read, write and observe 30+ metrics including steps, heart rate, blood pressure and sleep, and be told of changes while the app is closed.',
                highlights: [
                    '30+ metrics including steps, heart rate, blood pressure and sleep',
                    'Read, write and observe data, also in the background',
                    'AI tools with opt-in, read-only-by-default capabilities',
                ],
                packages: ['Shiny.Health', 'Shiny.Health.Extensions.AI'],
                frameworks: ['maui'],
                os: ['android', 'ios'],
            },
            {
                label: 'App Store',
                tagline: 'Store version checks, store and review deep links, and the in-app review prompt',
                summary: 'Ask the App Store, Google Play, the Microsoft Store or Flatpak/Snap whether a newer version of the running app is published, open its store or review page, and request the native in-app review prompt - all from one IAppStore.',
                highlights: [
                    'Apple App Store and Mac App Store, Google Play, Microsoft Store',
                    'Flatpak and Snap on Linux, with appstream:// software centre links',
                    'StoreKit, Play in-app review and StoreContext review prompts',
                ],
                packages: ['Shiny.AppStore'],
                frameworks: ['maui', 'dotnet'],
                os: ['android', 'ios', 'macos', 'windows', 'linux'],
            },
            {
                label: 'Age Signals',
                tagline: 'The store-shared age range for Texas SB 2420 and other app store age laws',
                summary: 'Read the user\'s age range as the app store shares it - Apple Declared Age Range and Google Play Age Signals - from one IAgeSignals, with nullable age checks that never mistake "unknown" for "no".',
                highlights: [
                    'Apple Declared Age Range on iOS and macOS 26+',
                    'Google Play Age Signals with verification tiers',
                    'Eligibility, regulatory flags and significant-change approval',
                ],
                packages: ['Shiny.AgeSignals'],
                frameworks: ['maui', 'dotnet'],
                os: ['android', 'ios', 'macos'],
            },
            {
                label: 'In-App Purchases',
                tagline: 'StoreKit 2 and Google Play Billing 9 behind one API, with the backend included',
                summary: 'Sell consumables, non-consumables and subscriptions through the App Store and Google Play from one `IInAppPurchaseManager`. The server package verifies purchases and turns App Store Server Notifications and Google Play RTDN into one stream of purchase events.',
                highlights: [
                    'StoreKit 2 on iOS, Play Billing 9 on Android',
                    'Subscriptions, offers, free trials and pending purchases',
                    'ASP.NET Core webhooks for renewals, refunds and cancellations',
                ],
                packages: ['Shiny.Mobile.InAppPurchases', 'Shiny.Mobile.InAppPurchases.Server'],
                frameworks: ['maui', 'aspnet'],
                os: ['android', 'ios'],
            },
            {
                label: 'Contact Store',
                tagline: 'Device contacts with full CRUD and LINQ queries',
                summary: "Access device contacts with full CRUD, a fluent async query builder with native translation, and Shiny's `AccessState` permission model. Runs in any Shiny host, with or without .NET MAUI.",
                highlights: [
                    'Full create, read, update and delete',
                    'LINQ queries translated to the native store',
                    'Photos and thumbnails',
                    'AI tools, read-only by default',
                ],
                packages: ['Shiny.Contacts'],
                frameworks: ['maui', 'dotnet'],
            },
            {
                label: 'Calendar Store',
                tagline: 'Device calendars and events with CRUD and LINQ queries',
                summary: 'Full CRUD on device calendars and events on iOS, Mac Catalyst, macOS, Android and Windows, with a LINQ query that pushes the calendar id and date window down to the native fetch.',
                highlights: [
                    'CRUD on calendars and events',
                    'Attendees, reminders and availability',
                    'iOS 17 write-only access support',
                    'AI tools with per-operation write opt-in',
                ],
                packages: ['Shiny.Calendar'],
                frameworks: ['maui', 'dotnet'],
            },
            {
                label: 'Call Directory',
                tagline: 'Block and identify incoming calls on iOS and Android from a list your app owns',
                summary: 'Your app keeps a list of numbers to block or label, and the phone applies it to every incoming call even when the app is not running — through a Call Directory extension on iOS (built during `dotnet build`, no Xcode project) and the call screening role on Android.',
                highlights: [
                    'Call blocking and caller ID labels',
                    'Call Directory extension built for you — no Xcode project',
                    'Android call screening with an allow list and block-unlisted mode',
                    'Phone number normalization helper',
                ],
                packages: ['Shiny.Mobile.CallDirectory'],
                frameworks: ['maui', 'dotnet'],
                os: ['ios', 'android'],
            },
        ],
    },
    {
        slug: 'ai',
        topicId: 'ai',
        accent: 'var(--topic-3)',
        accentDark: 'var(--topic-3)',
        headline: 'Conversation, speech, and on-device recognition of faces, voices and documents.',
        intro: 'The intelligence layer: a complete conversational service, speech in and out with pluggable cloud providers, and recognition that runs entirely on the device — so biometric data and scanned documents never have to leave it.',
        libraries: [
            {
                label: 'AI Conversations',
                tagline: 'Streaming, persistent AI sessions with voice, memory and a chat UI',
                summary: 'Session-based conversations over `Microsoft.Extensions.AI` - replies stream as they are written and can be interrupted, sessions persist and are searchable, and the assistant keeps its own long-term memory. Voice adds push-to-talk, wake word, barge-in and spoken replies on top of the same session.',
                highlights: [
                    'Swap OpenAI, Azure, Ollama or Copilot freely',
                    'Streaming turns, structured questions and images',
                    'Voice: push-to-talk, wake word and barge-in',
                    'SQLite sessions, memory, search and compaction',
                    'A MAUI chat UI and a camera tool',
                ],
                packages: ['Shiny.AiConversation', 'Shiny.AiConversation.Voice', 'Shiny.AiConversation.Maui'],
                frameworks: ['dotnet', 'maui'],
                os: ['android', 'ios', 'windows', 'web'],
            },
            {
                label: 'Speech',
                tagline: 'Speech-to-text, text-to-speech, audio capture and playback',
                summary: 'One API for speech-to-text, text-to-speech, audio capture and playback across Android, iOS, Windows, the browser and Linux, with pluggable cloud providers.',
                highlights: [
                    'Azure AI Speech, OpenAI, ElevenLabs and Typecast providers',
                    'Emotion and tone that carry across providers',
                    'Full-duplex calls, recording and real-time mic effects',
                    'On-device Whisper and audio on Linux',
                ],
                packages: ['Shiny.Speech', 'Shiny.Audio', 'Shiny.Speech.Cloud', 'Shiny.Speech.Azure', 'Shiny.Speech.OpenAI'],
                frameworks: ['dotnet', 'maui'],
                os: ['android', 'ios', 'windows', 'web', 'linux'],
            },
            {
                label: 'Face Intelligence',
                tagline: 'On-device face enrollment and recognition',
                summary: 'Face enrollment and recognition entirely on-device, using ArcFace embeddings and nearest-neighbour vector search — a dependency-free core with swappable models and stores.',
                highlights: [
                    'ArcFace embeddings with vector search',
                    'Swappable ONNX embedder/detector and vector-store packages',
                    'MAUI controls for live recognition',
                    'Guided multi-shot enrollment with quality and novelty gates',
                ],
                packages: ['Shiny.FaceIntelligence'],
                frameworks: ['dotnet', 'maui'],
                os: ['android', 'ios', 'macos', 'windows', 'linux'],
            },
            {
                label: 'Voice Intelligence',
                tagline: 'On-device speaker recognition from voiceprints',
                summary: 'Speaker enrollment and recognition built on the same architecture as Face Intelligence. Capture stays in your app, so it works with any audio pipeline.',
                highlights: [
                    'ECAPA / CAM++ voiceprints with cosine-distance matching',
                    'Guided enrollment checks level, clipping, SNR and agreement',
                    'Never opens a microphone itself',
                    'A MAUI enrollment control',
                ],
                packages: ['Shiny.VoiceIntelligence'],
                frameworks: ['dotnet', 'maui'],
                os: ['android', 'ios', 'macos', 'windows', 'linux'],
            },
            {
                label: 'Document Intelligence',
                tagline: 'Native document scanning plus on-device data extraction',
                summary: 'The native document scanner (VisionKit, ML Kit, Vision) behind one `IDocumentScanner`, plus on-device extraction of structured data from what it scans.',
                highlights: [
                    'Receipts and invoices',
                    "Driver's licenses (AAMVA PDF417) and passports (ICAO 9303 MRZ)",
                    'Payment cards — Luhn-validated, CVV never read, PAN masked in logs',
                    'Everything runs on the device',
                ],
                packages: ['Shiny.DocumentIntelligence'],
                frameworks: ['dotnet', 'maui'],
                os: ['android', 'ios', 'macos'],
            },
        ],
    },
    {
        slug: 'background',
        topicId: 'background',
        accent: 'var(--topic-4)',
        accentDark: 'var(--topic-4)',
        headline: "Work that keeps running when your app isn't on screen, and the notifications that bring users back.",
        intro: 'Every platform has its own rules for what may run in the background and for how long. These libraries follow those rules for you — scheduled jobs, transfers that survive suspension, and local, push and live notifications.',
        libraries: [
            {
                label: 'Jobs',
                tagline: 'Periodic and one-shot background tasks that survive app restarts',
                summary: 'Run periodic background tasks with platform-aware scheduling: WorkManager on Android, BGTaskScheduler on iOS, COM-activated background tasks on Windows, and an in-process manager everywhere else.',
                highlights: [
                    'WorkManager on Android, BGTaskScheduler on iOS',
                    'COM-activated background tasks on Windows',
                    'In-process JobManager on Linux, macOS, Blazor and plain .NET',
                    'Battery-aware scheduling',
                ],
                packages: ['Shiny.Jobs'],
                frameworks: ['dotnet', 'maui', 'blazor'],
                os: ['android', 'ios', 'tvos', 'macos', 'linux', 'windows', 'web'],
            },
            {
                label: 'App Functions',
                tagline: 'Expose app functions to Siri, Shortcuts, Apple Intelligence and Gemini',
                summary: 'Declare functions once in C# and a source generator turns them into App Intents on iOS and Android AppFunctions — no Swift, Kotlin, Info.plist or manifest entries.',
                highlights: [
                    'App Intents for Siri, Spotlight, Shortcuts and Apple Intelligence',
                    'Android AppFunctions for Gemini',
                    'Source-generated registration, binding and native schemas',
                    'Hosted on Shiny.Core with no MAUI dependency',
                ],
                packages: ['Shiny.AppFunctions'],
                frameworks: ['dotnet', 'maui'],
                os: ['android', 'ios'],
            },
            {
                label: 'Local Notifications',
                tagline: 'Rich local notifications with channels and scheduling',
                summary: 'Alert users even when your app is not in the foreground — for completed background work, BLE events, geofence triggers and more.',
                highlights: [
                    'Channels and platform-specific customization',
                    'Scheduling triggers',
                    'Handle notification taps',
                    'AI reminder tools',
                ],
                packages: ['Shiny.Notifications', 'Shiny.Notifications.Linux'],
                frameworks: ['dotnet', 'maui'],
                os: ['android', 'ios', 'macos', 'windows', 'linux'],
            },
            {
                label: 'Push Notifications',
                tagline: 'APNs, FCM, WNS and Web Push behind one delegate model',
                summary: 'Server-driven notifications through the platform services, with a unified API that still gives you native capabilities. To send from a .NET backend, pair it with Push (Server).',
                highlights: [
                    'Native, Firebase and Azure Notification Hubs providers',
                    'One push delegate for every provider',
                    'Tags, plus iOS and Android customization',
                    'Web Push on Blazor',
                ],
                packages: ['Shiny.Push'],
                frameworks: ['dotnet', 'maui', 'blazor'],
                os: ['android', 'ios', 'tvos', 'macos', 'windows'],
            },
            {
                label: 'Live Activities',
                tagline: 'The live, updating status surface on iOS and Android — from C#',
                summary: 'Both phone platforms grew a persistent, updating status surface independently. This library drives both from one C# API, locally or from your server.',
                highlights: [
                    'Start, update and end from C#',
                    'Push tokens and server-side updates',
                    'iOS widget built for you — no Xcode project',
                    'HTTP transfer progress, already wired up',
                ],
                packages: ['Shiny.Mobile.LiveActivities'],
                os: ['ios', 'android'],
            },
            {
                label: 'HTTP Transfers',
                tagline: 'Resumable background uploads and downloads',
                summary: 'Uploads and downloads that keep going when your app is suspended — managed by the OS through `NSURLSession` on iOS, and by a managed client with a foreground service elsewhere.',
                highlights: [
                    'Background `NSURLSession` on iOS, resumed after restarts',
                    'Android foreground service integration',
                    'Azure Blob Storage, AWS S3 and resumable tus uploads',
                    'Progress monitoring',
                ],
                packages: ['Shiny.Net.Http'],
                os: ['android', 'ios', 'tvos', 'windows', 'macos', 'linux', 'web'],
            },
        ],
    },
    {
        slug: 'maui',
        topicId: 'maui',
        accent: 'var(--topic-5)',
        accentDark: 'var(--topic-5)',
        headline: 'Navigation, modular hosting, configuration and permissions — the plumbing of a .NET MAUI app.',
        intro: 'The things every MAUI app needs and nobody enjoys writing: typed navigation with a real ViewModel lifecycle, a `MauiProgram.cs` that stays readable, configuration from the platform and the network, and permissions declared once.',
        libraries: [
            {
                label: 'MAUI Shell',
                tagline: 'Typed Shell navigation with a proper ViewModel lifecycle',
                summary: 'Opinionated Shell navigation with source-generated routes, strongly-typed parameters and ViewModel lifecycle management — no magic strings, no manual wiring, and testable.',
                highlights: [
                    'Source-generated routes and strongly-typed parameters',
                    'ViewModel lifecycle management',
                    'Navigation interceptors, dialogs and tab badges',
                    'App links, app shortcuts and AI navigation tools',
                ],
                packages: ['Shiny.Maui.Shell', 'Shiny.Maui.Shell.UxDiversDialogs'],
                frameworks: ['maui'],
            },
            {
                label: 'Orbit (Watch, TV, Car & Widgets)',
                tagline: 'Elm-style watch, TV and car apps, widgets and notification views in C#',
                summary: 'An Elm-style MVU framework for the screens around the phone: one C# project builds a watchOS and a Wear OS app, another a tvOS and an Android TV app, one program renders CarPlay and Android Auto, and the same programs draw widgets, complications, tiles and rich notifications, with native UI everywhere (SwiftUI, Compose). Beta on NuGet.',
                highlights: [
                    'watchOS and Wear OS from one project, with native UI on each',
                    'tvOS and Android TV from one project, with focus modifiers for the remote (preview)',
                    'CarPlay and Android Auto as one model-driven program',
                    'Widgets, complications and tiles for iPhone, Apple Watch, Android and Wear OS',
                    'Custom notification views that run your Update while on screen',
                    'Typed phone ⇄ watch messaging, live mode with Hot Reload, one-line MAUI integration',
                ],
                packages: ['Shiny.Orbit.Mvu', 'Shiny.Orbit.Watch', 'Shiny.Orbit.Car', 'Shiny.Orbit.Companion', 'Shiny.Orbit.Widgets', 'Shiny.Orbit.Notifications', 'Shiny.Orbit.Maui'],
                frameworks: ['dotnet', 'maui'],
                os: ['ios', 'android'],
            },
            {
                label: 'Configuration',
                tagline: 'Platform preferences, JSON bundles and remote configuration',
                summary: '`Microsoft.Extensions.Configuration` providers for mobile apps: platform preference stores, JSON bundled per platform, and configuration fetched from a server. Works without any other Shiny module.',
                highlights: [
                    'JSON platform bundles',
                    'Platform preferences',
                    'Remote configuration',
                    'No other Shiny module required',
                ],
                packages: ['Shiny.Extensions.Configuration'],
                frameworks: ['dotnet'],
                os: ['android', 'ios', 'windows'],
            },
            {
                label: 'MSBuild Permissions',
                tagline: 'Declare permissions once; MSBuild writes the manifest and Info.plist',
                summary: 'Declare permissions in your project file and let MSBuild generate the Android manifest entries and iOS Info.plist entries. No more editing XML by hand.',
                highlights: [
                    'Android manifest entries generated',
                    'iOS Info.plist entries generated',
                    'MAUI permission classes',
                ],
                packages: ['Shiny.Permissions.MSBuild'],
                frameworks: ['maui'],
                os: ['android', 'ios'],
            },
            {
                label: 'App Device Bridge',
                tagline: 'A web app inside a MAUI app, with typed access to the device',
                summary: 'Ship Blazor, React or any static web app inside a .NET MAUI app — served from the device, updated over the air from a signed release server, and calling native features through bridges with generated C# and TypeScript clients.',
                highlights: [
                    'Served offline from its zip on a loopback server',
                    'Signed over-the-air updates',
                    'Typed C# and TypeScript clients for every bridge',
                    'Location, Bluetooth, maps and directions, screen recording, notifications, folders and more',
                ],
                packages: ['Shiny.AppDeviceBridge.Maui', 'Shiny.AppDeviceBridge.WebView', 'Shiny.AppDeviceBridge.Blazor', 'Shiny.AppDeviceBridge.AspNetCore'],
                frameworks: ['maui', 'blazor'],
                os: ['android', 'ios', 'macos', 'windows', 'linux'],
            },
        ],
    },
    {
        slug: 'mauiplatforms',
        topicId: 'mauiplatforms',
        accent: 'var(--topic-6)',
        accentDark: 'var(--topic-6)',
        headline: 'Your .NET MAUI app on platforms MAUI doesn\'t support — the browser, Apple TV — and drawn by Skia, Impeller or Microsoft.Maui.Graphics.',
        intro: 'Write a normal MAUI app (XAML or C# pages, `Shell`, bindings, styles) and swap the backend underneath it. The web and tvOS backends map each control to the platform\'s own UI; the drawn backends render the whole window themselves, so you get the same pixels everywhere. The macOS (AppKit) backend has moved to dotnet/maui-labs.',
        resources: [
            { label: 'Overview', href: '/mauiplatforms/' },
            { label: 'Performance', href: '/mauiplatforms/performance/' },
            { label: 'Web Sample', href: 'https://shinyorg.github.io/mauiplatforms/' },
        ],
        libraries: [
            {
                label: 'Web (WebAssembly)',
                tagline: 'Run your MAUI app in the browser — real DOM elements, no Blazor',
                summary: 'Runs a MAUI app in the browser on WebAssembly. Every control is a real DOM element positioned by MAUI\'s own layout engine — no Blazor, no Razor components, no canvas-drawn UI — and the result deploys to any static host.',
                highlights: [
                    'Every control is a real DOM element',
                    'A `dotnet new maui-browser` template and an MSBuild SDK',
                    'SkiaSharp and Maps add-ons',
                    'Deployable to any static host',
                ],
                packages: ['Platform.Maui.Web', 'Platform.Maui.Web.Essentials', 'Platform.Maui.Web.Sdk', 'Platform.Maui.Web.Templates'],
                frameworks: ['maui'],
                os: ['web'],
            },
            {
                label: 'Apple TV (tvOS)',
                tagline: 'Run your MAUI app on Apple TV with native UIKit views',
                summary: 'Runs a MAUI app on Apple TV. Every control is a native UIKit view, and the Siri Remote moves the tvOS focus engine between them.',
                highlights: [
                    'Native UIKit views',
                    'Siri Remote and the tvOS focus engine',
                    'XAML, Shell, bindings and Essentials as usual',
                ],
                packages: ['Platform.Maui.TvOS', 'Platform.Maui.Essentials.TvOS'],
                frameworks: ['maui'],
                os: ['tvos'],
            },
            {
                label: 'LG webOS TV',
                tagline: 'Run your MAUI Web app on LG TVs, driven by the remote',
                summary: 'Packages a MAUI Web app as an LG webOS TV app: publishing builds the .ipk and can install it on a TV, the remote moves focus between views, and it runs on webOS 6 (2021 TVs) and later.',
                highlights: [
                    'dotnet publish builds the .ipk',
                    'Arrows, OK, Back, colour and media keys',
                    'webOS 6 (2021 TVs) and later',
                ],
                packages: ['Platform.Maui.Web.WebOS'],
                frameworks: ['maui'],
                os: ['web'],
            },
            {
                label: 'Skia',
                tagline: 'MAUI drawn by Skia — the same pixels on every platform',
                summary: 'Draws a MAUI app itself instead of using native controls. Each window is one GPU surface (Metal, OpenGL ES, WebGPU) and Skia draws the whole UI into it, from MAUI\'s own layout and your existing pages.',
                highlights: [
                    'One GPU surface per window',
                    'One multitargeted package, six hosts plus Apple TV (preview)',
                    'Maps and SkiaSharp add-ons',
                ],
                packages: ['Platform.Maui.Skia', 'Platform.Maui.Skia.Linux', 'Platform.Maui.Drawn.Essentials', 'Platform.Maui.Drawn.Linux.Essentials', 'Platform.Maui.Skia.Maps', 'Platform.Maui.Skia.SkiaSharp'],
                frameworks: ['maui'],
                os: ['macos', 'ios', 'android', 'web', 'linux', 'windows', 'tvos'],
            },
            {
                label: 'Impeller',
                tagline: 'MAUI drawn by Flutter\'s Impeller renderer, with no SkiaSharp',
                summary: 'Draws a MAUI app with Flutter\'s Impeller renderer through its C interop API. It shares the Skia backend\'s design (scene tree, layout, input, focus, accessibility, text) with its own drawing layer, so an Impeller app ships no SkiaSharp.',
                highlights: [
                    'Metal, OpenGL ES 3 and WebGL2',
                    'No SkiaSharp in the app',
                    'One multitargeted package, six hosts',
                ],
                packages: ['Platform.Maui.Impeller', 'Platform.Maui.Impeller.Linux', 'Platform.Maui.Drawn.Essentials', 'Platform.Maui.Drawn.Linux.Essentials', 'Platform.Maui.Impeller.Maps'],
                frameworks: ['maui'],
                os: ['macos', 'ios', 'android', 'web', 'linux', 'windows'],
            },
            {
                label: 'Microsoft.Maui.Graphics',
                tagline: 'MAUI drawn through ICanvas on each platform\'s own 2D API',
                summary: 'Draws a MAUI app through Microsoft.Maui.Graphics\' `ICanvas` on each platform\'s own 2D API — Canvas 2D, CoreGraphics, Android Canvas, Cairo, GDI+ — with no bundled graphics engine. HarfBuzz is the only native dependency.',
                highlights: [
                    'No SkiaSharp, no native graphics library',
                    'One multitargeted package, six hosts',
                ],
                packages: ['Platform.Maui.Graphics', 'Platform.Maui.Graphics.Linux', 'Platform.Maui.Drawn.Essentials', 'Platform.Maui.Drawn.Linux.Essentials', 'Platform.Maui.Graphics.Maps'],
                frameworks: ['maui'],
                os: ['web', 'macos', 'ios', 'android', 'linux', 'windows'],
            },
            {
                label: 'Drawn Controls',
                tagline: 'Write a control once for Skia, Impeller, Maui.Graphics and stock MAUI',
                summary: 'A layer for controls of your own, or third-party controls that only ship native handlers: drawn once through Microsoft.Maui.Graphics\' `ICanvas`, with pointer, keyboard, focus, cursor and screen reader support on every drawn backend, and on stock .NET MAUI inside its GraphicsView.',
                highlights: [
                    'One control for Skia, Impeller and Microsoft.Maui.Graphics',
                    'Draws third-party views that only have native handlers',
                    'Backdrop blur and other effects ICanvas has no words for',
                    'Preview — 0.1.0-beta.4 on NuGet',
                ],
                packages: ['Platform.Maui.Drawn', 'Platform.Maui.Drawn.Skia', 'Platform.Maui.Drawn.Impeller', 'Platform.Maui.Drawn.Graphics', 'Platform.Maui.Drawn.DevFlow', 'Platform.Maui.Drawn.Essentials', 'Platform.Maui.Drawn.Linux.Essentials'],
                frameworks: ['maui'],
                os: ['web', 'macos', 'ios', 'android', 'linux', 'windows'],
            },
            {
                label: 'Shiny Controls',
                tagline: 'Shiny.Maui.Controls, CameraView, MediaElement and Office on the web, drawn and tvOS backends',
                summary: 'Handlers for the Shiny controls that only ship native ones: the grids and carousel, `CameraView`, `MediaElement` and `VideoText`, and the Office editors, in the browser and on every drawn backend, plus TV controls for Apple TV. One version of their own, released apart from the backends.',
                highlights: [
                    'One drawn package for Skia, Impeller and Microsoft.Maui.Graphics',
                    'Video and camera drawn inside the scene',
                    'Office editors with the browser\'s file dialogs',
                    'Preview — 1.0.0-beta.1 on NuGet',
                ],
                packages: ['Shiny.Maui.Controls.Web', 'Shiny.Maui.Controls.Drawn', 'Shiny.Maui.Controls.Camera.Drawn', 'Shiny.Maui.Controls.MediaElement.Drawn', 'Shiny.Maui.Controls.TvOS'],
                frameworks: ['maui'],
                os: ['web', 'tvos', 'macos', 'ios', 'android', 'linux', 'windows'],
            },
        ],
    },
    {
        slug: 'controls',
        topicId: 'controls',
        accent: 'var(--topic-9)',
        accentDark: 'var(--topic-9)',
        page: '/controls/',
        headline: '85+ native controls for .NET MAUI and Blazor, sharing one theme system — no WebViews.',
        intro: 'One package per host and a shared theme contract across both.',
        featured: [
            { label: 'TableView', href: '/controls/tableview/' },
            { label: 'Scheduler', href: '/controls/scheduler/' },
            { label: 'ChatView', href: '/controls/chatview/' },
            { label: 'DataGrid', href: '/controls/datagrid/' },
            { label: 'Gantt', href: '/controls/gantt/' },
            { label: 'Kanban', href: '/controls/kanban/' },
            { label: 'Timeline', href: '/controls/timeline/' },
            { label: 'Notebook', href: '/controls/notebook/' },
            { label: 'Diagram', href: '/controls/diagram/' },
            { label: 'CameraView', href: '/controls/cameraview/' },
            { label: 'Spreadsheet', href: '/controls/spreadsheet/' },
            { label: 'Document Editor', href: '/controls/document-editor/' },
            { label: 'Slide Editor', href: '/controls/slide-editor/' },
            { label: 'Office Shell', href: '/controls/office-shell/' },
            { label: 'Gamepad', href: '/controls/gamepad/' },
            { label: 'YogaLayout', href: '/controls/yoga-layout/' },
            { label: 'Floor Plan', href: '/controls/floorplan/' },
            { label: 'MediaElement', href: '/controls/mediaelement/' },
            { label: 'VideoText', href: '/controls/video-text/' },
            { label: 'Border Animations', href: '/controls/border-animations/' },
            { label: 'Keyboard Shortcuts', href: '/controls/keyboard-shortcuts/' },
            { label: 'Foldables', href: '/controls/foldables/' },
            { label: 'Theming', href: '/controls/theming/' },
        ],
        libraries: [],
    },
    {
        slug: 'data',
        topicId: 'data',
        accent: 'var(--topic-7)',
        accentDark: 'var(--topic-7)',
        headline: 'Store, query, sync and persist data — on the device and in the cloud, with or without an ORM.',
        intro: 'Lightweight data libraries that run everywhere .NET does: a document database over twenty backends, feature packages that fill the gaps in EF Core, a two-way sync engine, and a key/value store abstraction.',
        libraries: [
            {
                label: 'Document DB',
                tagline: 'A schema-free JSON document store on 20 databases — from SQLite to Cosmos DB',
                summary: 'Turn the database you already run into a schema-free document store: save whole object graphs, query them with LINQ, and never write a migration. One API across SQLite, PostgreSQL, SQL Server, Cosmos DB, MongoDB and fifteen more.',
                highlights: [
                    'LINQ over nested object graphs, no migrations',
                    'Vector, full-text and spatial search on native indexes',
                    'Temporal history, field encryption and a transactional outbox',
                    'Orleans, Aspire, REST, MCP and an admin UI',
                ],
                packages: ['Shiny.DocumentDb'],
                frameworks: ['dotnet', 'maui', 'blazor', 'aspnet'],
                os: ['android', 'ios', 'windows'],
            },
            {
                label: 'EF Core Extensions',
                tagline: 'Mobile SQLite search, an outbox, temporal history and AI tools for EF Core 10',
                summary: 'Feature packages that fill the gaps in EF Core 10, ported from Shiny DocumentDb. Each one plugs in through EF\'s own extension points — interceptors, conventions, the migrations SQL generator and query translation — and never asks you to derive from a base `DbContext`.',
                highlights: [
                    'Spatial (R*Tree), vector (sqlite-vec) and FTS5 search on SQLite — on iOS and Android too',
                    'A transactional outbox delivered with retries, dead letters and ordered partitions',
                    'Temporal history on SQLite, PostgreSQL, SQL Server and MySQL',
                    'Scoped AI tools and an MCP server over a `DbContext`',
                    'Versioned seeding and an Aspire seed gate',
                ],
                packages: ['Shiny.EntityFrameworkCore.Sqlite.Mobile', 'Shiny.EntityFrameworkCore.Outbox', 'Shiny.EntityFrameworkCore.Temporal', 'Shiny.EntityFrameworkCore.AI', 'Shiny.EntityFrameworkCore.Mcp', 'Shiny.EntityFrameworkCore.Seeding', 'Shiny.EntityFrameworkCore.Aspire.Hosting'],
                frameworks: ['dotnet', 'maui', 'aspnet'],
                os: ['android', 'ios', 'windows'],
            },
            {
                label: 'Data Sync',
                tagline: 'Reliable, bidirectional JSON record sync with an HTTP backend',
                summary: 'A background-capable sync engine between your app and an HTTP backend. A persistent outbox queues creates, updates and deletes; an inbox pulls cursor-based deltas; platform-tier transports drain both.',
                highlights: [
                    'Background `NSURLSession` on iOS, foreground service on Android',
                    'Coalesced batching, tombstones and soft-delete predicates',
                    'Conflict resolution and exponential-backoff retries',
                    'Custom transports and sync interceptors',
                ],
                packages: ['Shiny.Data.Sync'],
                frameworks: ['dotnet', 'maui', 'blazor'],
                os: ['android', 'ios', 'tvos', 'macos', 'windows', 'linux'],
            },
            {
                label: 'Stores',
                tagline: 'One key/value API over Preferences, Secure Storage and browser storage',
                summary: 'Persist class properties across sessions with a single line. Swap between Preferences, Secure Storage, Local Storage and more, all behind the same API.',
                highlights: [
                    'Preferences and Secure Storage',
                    'Local and Session Storage on Blazor',
                    'Persistent services that save their own properties',
                    'Custom stores',
                ],
                packages: ['Shiny.Extensions.Stores'],
                frameworks: ['dotnet', 'blazor'],
                os: ['android', 'ios', 'windows'],
            },
        ],
    },
    {
        slug: 'server',
        topicId: 'server',
        accent: 'var(--topic-8)',
        accentDark: 'var(--topic-8)',
        headline: 'An HTTP server that runs anywhere .NET does, push dispatch from your backend, and .NET Aspire integrations.',
        intro: 'Server-side .NET without the weight: an embeddable HTTP stack that even runs inside a MAUI app, modular startup for ASP.NET and Blazor, push delivery from your own backend, and Aspire resources for Orleans, VPNs and tunnels.',
        includeLabels: ['Aspire'],
        libraries: [
            {
                label: 'HTTP Server',
                tagline: 'An AOT-clean HTTP/1.1, HTTP/2 and HTTP/3 server — even inside a MAUI app',
                summary: 'ASP.NET Core is heavyweight and does not run on .NET MAUI. This does: a dependency-light server with routing, middleware and typed endpoints generated at compile time, so a route that cannot bind fails your build rather than your deployment.',
                highlights: [
                    'Routing, middleware, DI scopes and compile-time typed endpoints',
                    'WebSockets, Server-Sent Events, OpenAPI, API versioning, JSON Patch and idempotency keys',
                    'Automatic HTTPS with ACME, webhooks, OAuth loopback sign-in and PROXY protocol',
                    'Reach it from the internet over SSH, quick tunnels or Azure Relay',
                    'gRPC, MCP, WebDAV, CalDAV/CardDAV, tus uploads, Mediator and DocumentDb add-ons',
                ],
                packages: ['Shiny.Net.HttpServer', 'Shiny.Net.HttpServer.Jwt', 'Shiny.Net.HttpServer.AzureRelay', 'Shiny.Net.HttpServer.Ssh'],
                frameworks: ['dotnet', 'maui'],
                os: ['android', 'ios', 'tvos', 'macos', 'windows', 'linux'],
            },
            {
                label: 'ASP.NET Extensions',
                tagline: 'WebDAV, CalDAV, tus, NuGet and npm feeds, ACME, webhooks and tunnels for ASP.NET Core',
                summary: 'The Shiny HTTP Server add-ons, re-hosted on Kestrel: one package per concern, registered the ASP.NET way, and every `Map…` returns a convention builder so `RequireAuthorization`, `RequireCors` and rate limiting just apply. All trim and Native AOT clean.',
                highlights: [
                    'WebDAV, CalDAV/CardDAV, tus resumable uploads and Dropbox-style file sync',
                    'A private NuGet feed and npm registry inside your app',
                    'Automatic HTTPS for Kestrel from Let\'s Encrypt or any ACME CA',
                    'Webhook verification, idempotency keys, Content-Digest and JSON Patch',
                    'Publish over SSH quick tunnels, cloudflared, ngrok or Tailscale; advertise on mDNS',
                    'Modular `IWebModule` startup for a clean `Program.cs`',
                ],
                packages: ['Shiny.AspNet.WebHosting', 'Shiny.AspNet.WebDav', 'Shiny.AspNet.Acme', 'Shiny.AspNet.NuGet', 'Shiny.AspNet.Ssh'],
                frameworks: ['aspnet'],
            },
            {
                label: 'Push (Server)',
                tagline: 'Send push from your backend to APNs, FCM and Web Push',
                summary: 'Server-side push dispatch through one provider-agnostic API — structured targeting, topics, interceptors, automatic dead-token pruning and multi-app keyed registration.',
                highlights: [
                    'APNs direct (.p8 / ES256), FCM and Web Push (VAPID)',
                    'Structured targeting and topics',
                    'Interceptors and automatic dead-token pruning',
                    'Live Activity updates, DocumentDb persistence and metrics',
                ],
                packages: ['Shiny.Extensions.Push', 'Shiny.Extensions.Push.DocumentDb'],
                frameworks: ['dotnet', 'aspnet'],
            },
            {
                label: 'Aspire',
                tagline: 'Orleans, Gluetun VPN and public tunnels as .NET Aspire resources',
                summary: 'Aspire integrations for the pieces that are fiddly to orchestrate: an Orleans cluster with provisioned ADO.NET storage, a VPN container other resources route through, and public addresses for webhooks and demos.',
                highlights: [
                    'Orleans clustering, grain storage and reminders with schema provisioning',
                    'Gluetun VPN with Docker Compose publish support',
                    'Tunnels: quick, SSH, Shiny relay, Azure Relay, Cloudflare and ngrok',
                    'DocumentDb stores and admin UI',
                ],
                packages: ['Shiny.Aspire.Orleans.Hosting', 'Shiny.Aspire.Orleans.Server', 'Shiny.Aspire.Orleans.Client', 'Shiny.Aspire.Hosting.Gluetun', 'Shiny.Aspire.Hosting.Tunnel'],
                frameworks: ['dotnet'],
            },
        ],
    },
];

// ── join with the sidebar ──────────────────────────────────────────────

export interface LibraryLink {
    label: string;
    href: string;
}

export interface Library extends LibraryCopy {
    href: string;
    /** First-level sub-pages from the sidebar, minus the boilerplate ones */
    links: LibraryLink[];
}

export interface Category extends Omit<CategoryCopy, 'libraries'> {
    label: string;
    icon: string;
    page: string;
    libraries: Library[];
}

type SidebarNode = { label?: string; link?: string; items?: SidebarNode[]; jumpTo?: boolean; attrs?: unknown };

const toHref = (link: string) =>
    /^https?:\/\//.test(link) ? link : `/${link.replace(/^\/+/, '').replace(/\/?$/, '/')}`;

const firstLink = (node: SidebarNode): string | undefined =>
    node.link ?? node.items?.map(firstLink).find(Boolean);

const BOILERPLATE = /^(getting started|release notes|blazor playground)$/i;

export function getCatalog(): Category[] {
    return categories.map((cat) => {
        const topic = (sidebarTopics as (SidebarNode & { id?: string; icon: string })[]).find((t) => t.id === cat.topicId);
        if (!topic)
            throw new Error(`libraryCatalog: no sidebar topic with id '${cat.topicId}'`);

        const copyByLabel = new Map(cat.libraries.map((l) => [l.label, l]));
        const sidebarLibs = cat.libraries.length === 0
            ? []
            : (topic.items ?? []).filter((i) => i.label && (i.jumpTo === true || cat.includeLabels?.includes(i.label)));

        for (const node of sidebarLibs) {
            if (!copyByLabel.has(node.label!))
                throw new Error(`libraryCatalog: '${node.label}' is in the '${topic.label}' sidebar but has no entry in src/data/libraryCatalog.ts`);
        }
        for (const copy of cat.libraries) {
            if (!sidebarLibs.some((n) => n.label === copy.label))
                throw new Error(`libraryCatalog: '${copy.label}' has catalog copy but is not a library in the '${topic.label}' sidebar`);
        }

        const libraries = sidebarLibs.map((node) => {
            const copy = copyByLabel.get(node.label!)!;
            const links = (node.items ?? [])
                .filter((c) => c.label && !BOILERPLATE.test(c.label))
                .map((c) => ({ label: c.label!, link: firstLink(c) }))
                .filter((c): c is { label: string; link: string } => !!c.link && !/^https?:/.test(c.link))
                .slice(0, 5)
                .map((c) => ({ label: c.label, href: toHref(c.link) }));
            return { ...copy, href: toHref(firstLink(node)!), links };
        });

        return {
            ...cat,
            label: topic.label!,
            icon: topic.icon,
            page: cat.page ?? `/libraries/${cat.slug}/`,
            libraries,
        };
    });
}

/** Catalog copy is plain text with `backtick` code spans — escape it and render the spans. */
export const inlineCode = (text: string) =>
    text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/`([^`]+)`/g, '<code>$1</code>');

export const getCategory = (slug: string) => {
    const c = getCatalog().find((x) => x.slug === slug);
    if (!c)
        throw new Error(`libraryCatalog: unknown category '${slug}'`);
    return c;
};
