---
title: .NET MAUI Integration
---

`Shiny.Orbit.Maui` adds the car program, the watch connection and the watch app to a .NET MAUI app.

```csharp
builder
    .UseMauiApp<App>()
    .UseCarProgram<VoltCar>(o =>
    {
        o.Category = CarAppCategory.Charging;
        o.Log = m => Debug.WriteLine(m);
    })
    .UseWatchCompanion();

builder.Services.AddSingleton<StationService>();
```

- **`UseCarProgram<T>()`:** registers the [car program](/orbit/car). It's resolved from the MAUI container, so it shares services and state with your phone UI.
- **`UseWatchCompanion()`:** registers [`ICompanionConnection`](/orbit/companion) and activates it at startup, so messages the watch sent while the app was closed arrive.

## Project

```xml
<ItemGroup>
  <PackageReference Include="Shiny.Orbit.Maui" Version="1.0.0-beta.1" />
  <ProjectReference Include="../MyApp.Contracts/MyApp.Contracts.csproj" />
  <WatchApp Include="../MyApp.Watch/MyApp.Watch.csproj" />
</ItemGroup>
```

The package's `buildTransitive` targets add `<WatchApp>` and the CarPlay scene manifest. From a source checkout, reference the project and import `src/Shiny.Orbit.Maui/buildTransitive/Shiny.Orbit.Maui.targets` yourself.

## Embedding the watch app

The `<WatchApp>` project is a normal [Shiny.Orbit watch app](/orbit/watch). It needs no changes to become the phone app's companion.

**iOS:**
- Its watchOS head is built with NativeAOT, for the simulator or a device to match the phone build's runtime identifier.
- It's copied into `YourApp.app/Watch/` before the phone app is signed.
- Its bundle id becomes `<your app id>.watchkitapp`, with `WKCompanionAppBundleIdentifier` set and `WKRunsIndependentlyOfCompanionApp` defaulting to true.
- It gets your app's `ApplicationDisplayVersion` and `ApplicationVersion`, because App Store Connect requires an embedded app's versions to match. The same goes for `<WidgetExtension>` and `<NotificationExtension>`.
- Installing the phone app installs the watch app on the paired watch. On a simulator run, the watch app is installed on the paired watch simulator, and the phone app launches next to it.

**Android:**
- Its Wear OS head is built as a separate APK with **your app's package name**, which the Data Layer requires. Google Play takes both APKs in one listing; phone APKs no longer embed watch apps.
- On `-t:Run` or `-t:Install`, it's installed on the first connected Wear OS device or emulator, or on `-p:OrbitWearDevice=<adb serial>`.

| `%(WatchApp)` metadata | Meaning |
|---|---|
| `ApplicationId` | iOS: overrides `<app id>.watchkitapp` (it must start with your app id) |
| `RunsIndependently` | iOS: `false` to require the phone app |
| `CodesignKey`, `CodesignProvision`, `CodesignEntitlements` | iOS device builds: the watch app's own signing |
| `WidgetCodesignProvision` | iOS device builds: the profile for the watch app's complications (`<watch app id>.widgets`) |

| Property | Meaning |
|---|---|
| `OrbitBuildWearApp` | `false` to skip building the Wear OS app |
| `OrbitWearDevice` | The adb serial to install the Wear OS app on |
| `OrbitAddSceneManifest` | `false` if you declare your own iOS scene manifest (copy the CarPlay entry from `Shiny.Orbit.Maui.Scene.plist`) |

## Widgets

Add the widget project to the phone app:

```xml
<WidgetExtension Include="../MyApp.Widgets/MyApp.Widgets.csproj" />
```

On iOS it's built as a WidgetKit extension for the app's runtime and embedded in `YourApp.app/PlugIns/`, and the App Group `group.<app id>` is added to the app and the extension. On Android the project is referenced. The app writes what the widgets show with `WidgetData` and calls `OrbitWidgets.Reload`. See [Widgets, Complications & Tiles](/orbit/widgets).

## Without MAUI

A .NET iOS or .NET Android app gets the same features through `IServiceCollection` and the same MSBuild targets:

```csharp
var services = new ServiceCollection()
    .AddCarProgram<VoltCar>(o => o.Category = CarAppCategory.Charging)
    .AddCompanion()
    .BuildServiceProvider();
OrbitCarHost.Services = services;   // before a head unit can connect
```

On iOS, declare your scene manifest yourself, including the `CPTemplateApplicationSceneSessionRoleApplication` entry that points at `OrbitCarSceneDelegate`.

## Sample

The VoltFinder sample in the Shiny.Orbit repository (`samples/VoltFinder`) shows all of this in one app:
- a MAUI phone app, with a CarPlay / Android Auto `CarProgram` over a shared station service;
- an embedded watch app (watchOS and Wear OS);
- favourites and reservations synced both ways between the phone and the watch.
