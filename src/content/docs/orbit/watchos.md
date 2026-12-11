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
| `device` | `-p:WatchTarget=device` | NativeAOT for a real Apple Watch (arm64, watchOS 26+) |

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
| `WatchMinimumOSVersion` | Default 10.0 on the simulator. Devices need 26.0 or later, which the SDK enforces. |
| `WatchLivePort` | Live mode's loopback port; the default is derived from `ApplicationId` |
| `CodesignKey`, `CodesignProvision`, `CodesignEntitlements` | Device signing |
| `<WatchSwift Include="*.swift" />` | Your own Swift, compiled into the app (see [custom controls](/orbit/custom-controls)) |
| `<WatchResource Include="…" />` | Files copied into the bundle |
| `Info.plist`, `Entitlements.plist`, `Assets.xcassets` | Picked up automatically from the project folder. Your `Info.plist` keys win. |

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

- **Unsupported toolchain.** Restamping iOS objects as watchOS works because the ABI is identical, but the runtime was never tested on watchOS by its authors, and App Store acceptance is unproven. Submit a TestFlight build early.
- **arm64 only, watchOS 26+.** NativeAOT can't target `arm64_32`, the ABI older watches use.
- **Networking:** use `WatchHttp.CreateClient()`. Real watches restrict BSD sockets for most apps, so `SocketsHttpHandler` works in the simulator only.
- **Runtime identity:** `OperatingSystem.IsWatchOS()` is false and `RuntimeInformation` reports iOS. Use `WatchDevice.Current.Platform`.
- **Globalization is invariant:** there's no ICU on the watch.
