---
title: watchOS
---

.NET has no watchOS runtime, so Shiny.Orbit builds watch apps the way the [Shiny.Wearables and SwiftDotNet prototypes](/orbit/#how-it-works) proved out:

1. **Compile.** Your app is compiled with NativeAOT using the **iOS** runtime packs, into a static library.
2. **Restamp.** The machine code is identical to watchOS (arm64, the same `libSystem`). Only the Mach-O `LC_BUILD_VERSION` platform stamp differs, and the linker refuses to mix platforms, so `retarget-macho.py` rewrites the stamp.
3. **Link.** The result is linked with the SwiftUI renderer and the watch host into a watch `.app`. The build then writes `Info.plist`, compiles assets, signs the app and makes a dSYM.

All of this runs from `dotnet build` with no Xcode project. You need Xcode installed; in Xcode 27 and later the simulators are shown in **Device Hub**.

## Build targets

| `WatchTarget` | Default for | What you get |
|---|---|---|
| `live` | Debug | Your C# runs **on the Mac** under CoreCLR, and a thin SwiftUI shell on the watch simulator renders it over loopback. You get the full .NET debugger and Hot Reload. |
| `simulator` | Release | NativeAOT, linked into a watch simulator app |
| `device` | `-p:WatchTarget=device` | NativeAOT for a real Apple Watch (arm64, watchOS 27+) |

```bash
dotnet run -f net11.0                                   # live mode
dotnet build -f net11.0 -c Release                      # → bin/Release/watch-simulator/<App>.app
dotnet run -f net11.0 -c Release                        # build, install and launch on a watch simulator
dotnet build -f net11.0 -p:WatchTarget=device -p:CodesignKey="Apple Development: …" -p:CodesignProvision=watch.mobileprovision
```

### Live mode

- **What runs where:** the shell on the simulator renders the UI and runs the native services (haptics, preferences, URLSession, WatchConnectivity). Your C# and its timers run on the Mac.
- **Debugging:** set breakpoints in Rider, VS Code or the `dotnet` tooling. `dotnet watch` applies Hot Reload, and the model is kept.
- **Differences:** `OperatingSystem` reports macOS. Real watches restrict raw sockets, so live mode works with the simulator only.

## Properties and items

| Name | Meaning |
|---|---|
| `WatchTarget` | `live`, `simulator` or `device` |
| `WatchSimulator` | Name or UDID of the simulator to run on |
| `WatchMinimumOSVersion` | Default 10.0 on the simulator. Devices need 27.0 or later, which the SDK enforces (see [caveats](#caveats)). |
| `WatchLivePort` | Live mode's loopback port; the default is derived from `ApplicationId` |
| `CodesignKey`, `CodesignProvision`, `CodesignEntitlements` | Device signing. The entitlements are taken from the profile (application id, team, `get-task-allow`) plus yours, and the build fails if the profile doesn't grant one of yours. |
| `WidgetCodesignProvision` | Device signing for the complications extension (`<ApplicationId>.widgets`) |
| `WatchContainerAppId`, `WatchContainerProvision` | [App Store](#publishing-to-the-app-store): the iOS container's bundle id and profile |
| `<WatchSwift Include="*.swift" />` | Your own Swift, compiled into the app (see [custom controls](/orbit/custom-controls)) |
| `<WatchResource Include="…" />` | Files copied into the bundle |
| `Info.plist`, `Entitlements.plist`, `Assets.xcassets`, `PrivacyInfo.xcprivacy` | Picked up automatically from the project folder. Your `Info.plist` keys win; your privacy manifest is merged with the one the SDK writes. |

## Publishing to the App Store

A watch app inside a [MAUI phone app](/orbit/maui#embedding-the-watch-app) ships with the phone app: archive that. A standalone watch app ships in an iOS container that is never launched, the one Xcode makes for watch-only apps. `OrbitWatchArchive` builds it:

```bash
dotnet build -f net11.0 -c Release -p:WatchTarget=device -t:OrbitWatchArchive \
  -p:CodesignKey="Apple Distribution: …" -p:CodesignProvision=watch.mobileprovision \
  -p:WatchContainerProvision=container.mobileprovision
# → bin/Release/watch-device/AppStore/<App>.ipa and <App>.xcarchive
```

- **Bundle ids:** the container's id is `WatchContainerAppId`, by default your `ApplicationId` without a `.watchkitapp` suffix. The App Store record uses the container's id.
- **Required:** an `Assets.xcassets` with an `AppIcon` (one 1024×1024 image is enough), an Apple Distribution identity and App Store profiles. The target checks for them before it packages.
- **Upload:** the `.ipa` goes through Transporter, or run `-t:OrbitWatchValidate` (App Store Connect's checks, no upload) and `-t:OrbitWatchUpload` with `-p:AppStoreApiKey=<key id> -p:AppStoreApiIssuer=<issuer id>`. The key file goes in `~/.appstoreconnect/private_keys/`. The `.xcarchive` opens in Xcode's Organizer.

Every build also does what Xcode would for App Store Connect:

- **Privacy manifest:** each bundle gets a `PrivacyInfo.xcprivacy` declaring the APIs the .NET runtime calls: file timestamps, system boot time, disk space and `UserDefaults`.
- **Toolchain keys:** each Info.plist gets the keys App Store Connect uses to check the SDK and Xcode version (`DTSDKName`, `DTXcode`, …).
- **Import check:** the build fails with ORBIT0001 if the binary imports anything the watchOS SDK marks prohibited.

## Testing on the simulator

There's no command-line tap for the watch simulator. To script a run, set `ORBIT_WATCH_AUTOMATION`, and the host replays UI events through the renderer's own event callback:

```bash
SIMCTL_CHILD_ORBIT_WATCH_AUTOMATION='wait;0.0.0;0.1.1.1;0.1$0=42;0=1' \
SIMCTL_CHILD_ORBIT_WATCH_AUTOMATION_INTERVAL=1 \
xcrun simctl launch <watch udid> <bundle id>
```

- **Steps:** each is a node id, optionally `=value`; `wait` skips a beat.
- **Node ids:** structural paths. In a `Navigation` root, `0` is the stack, `0.N` is page N, and `0.N.i` is its i-th child.
- **Modifier events:** `node$index`, for example the crown or a gesture.
- **Back:** the stack id with the wanted depth (`0=1`).

## Caveats

- **Unsupported toolchain.** Restamping iOS objects as watchOS works because the ABI is identical, but the runtime was never tested on watchOS by its authors. The one call the runtime makes that watchOS prohibits (a debugger-only exception port) is replaced at link time, and every build is checked against the watchOS SDK, but App Store acceptance is unproven: submit a TestFlight build early.
- **arm64 only, watchOS 27+.** NativeAOT can't target `arm64_32`. watchOS 26 still runs on arm64_32 watches (Series 8, SE 2nd generation, the first Ultra); watchOS 27 runs only on arm64 ones (Series 9 and later, Ultra 2 and later, SE 3).
- **No processes:** `Process.Start` throws `PlatformNotSupportedException`.
- **Networking:** use `WatchHttp.CreateClient()`. Real watches restrict BSD sockets for most apps, so `SocketsHttpHandler` works in the simulator only.
- **Runtime identity:** `OperatingSystem.IsWatchOS()` is false and `RuntimeInformation` reports iOS. Use `WatchDevice.Current.Platform`.
- **Globalization is invariant:** there's no ICU on the watch.
