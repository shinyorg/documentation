---
title: Watch Apps
---

A Shiny.Orbit watch app is one project with two heads:

- `net11.0` builds the **watchOS** app;
- `net11.0-android` builds the **Wear OS** app.

The C# is shared, and most apps contain no platform code at all.

## Project setup

A watch app's project SDK is `Shiny.Orbit.Sdk`. It wraps `Microsoft.NET.Sdk`, sees `OrbitWatchProgram` (or `OrbitWatchAppFactory`), adds the watch build, and references the `Shiny.Orbit.Watch` library at the same version:

```xml
<Project Sdk="Shiny.Orbit.Sdk/1.0.0-beta.1">
  <PropertyGroup>
    <TargetFrameworks>net11.0;net11.0-android</TargetFrameworks>
    <RootNamespace>Counter.Watch</RootNamespace>
    <OrbitWatchProgram>CounterApp</OrbitWatchProgram>
    <ApplicationTitle>Counter</ApplicationTitle>
    <ApplicationId>com.mycompany.counter</ApplicationId>
  </PropertyGroup>
</Project>
```

`ImplicitUsings` and `Nullable` default to `enable`. To keep the version in one place for several projects, leave it out of the `Sdk` attribute and pin it in `global.json` instead: `"msbuild-sdks": { "Shiny.Orbit.Sdk": "1.0.0-beta.1" }`.

<details>
<summary>From a source checkout</summary>

```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFrameworks>net11.0;net11.0-android</TargetFrameworks>
    <OrbitWatchProgram>CounterApp</OrbitWatchProgram>
  </PropertyGroup>

  <Import Project="path/to/sdk/Shiny.Orbit.Watch.props" />

  <ItemGroup>
    <ProjectReference Include="path/to/src/Shiny.Orbit.Watch/Shiny.Orbit.Watch.csproj" />
  </ItemGroup>

  <Import Project="path/to/sdk/Shiny.Orbit.Watch.targets" />
</Project>
```

</details>

| Property | Meaning |
|---|---|
| `OrbitWatchProgram` | Your `WatchProgram` type, resolved in `RootNamespace`. It's created by the DI container, so its constructor can take services. |
| `OrbitWatchAppFactory` | Instead of the above: a static method returning `OrbitApp`, for registering services |
| `ApplicationId`, `ApplicationTitle`, `ApplicationDisplayVersion`, `ApplicationVersion` | Same meaning as in MAUI. When a phone app embeds the watch app, it overrides the id. |

Registering services with a factory:

```csharp
public static class WeatherStartup
{
    public static OrbitApp CreateApp() => WatchHostingExtensions.CreateApp<WeatherApp>(builder =>
        builder.Services.AddSingleton(_ => new WeatherService(WatchHttp.CreateClient())));
}
```

```xml
<OrbitWatchAppFactory>WeatherStartup.CreateApp</OrbitWatchAppFactory>
```

The SDK defines `WATCHOS` or `WEAROS`, so code for one platform goes behind `#if`.

## Running

```bash
dotnet run   -f net11.0                   # watchOS, live mode: C# on the Mac (debugger, Hot Reload)
dotnet build -f net11.0 -c Release        # watchOS, NativeAOT, for the simulator
dotnet build -f net11.0-android -t:Run    # Wear OS emulator or device
```

See [watchOS](/orbit/watchos) and [Wear OS](/orbit/wearos) for the details of each head.

## WatchProgram

`WatchProgram<TModel, TMsg>` is a [program](/orbit/mvu) with `View(TModel model)`. Views are plain C# objects (`new VStack(...)`, `new Text(...)`), with SwiftUI-style modifiers (`.Font(...)`, `.Padding(...)`, `.NavigationTitle(...)`).

**Controls take values and messages, not state.** These factories on `WatchProgram` send messages:

| Factory | Shows |
|---|---|
| `Button(title, msg, systemImage?)` | A button. On Wear OS: a round button for a one- or two-character title, a chip otherwise, and a chip with an icon when there's a symbol. |
| `Row(title, msg, systemImage?)` | A list row that sends a message (for example, one that pushes a page) |
| `Toggle(label, isOn, on => msg)` | A switch (a toggle chip on Wear OS) |
| `Slider(value, v => msg, min, max)` | A slider (an inline slider on Wear OS) |
| `Stepper(label, value, v => msg, min, max)` | −/+ buttons |
| `Picker(label, index, i => msg, options…)` | A picker |
| `TextField(placeholder, text, t => msg)` | Text input (the system input sheet) |
| `Navigation(pages, depth => msg)` | A page stack owned by the model |
| `Sheet(body, isPresented, content, onDismiss)` | A modal sheet |
| `Pages(selected, i => msg, pages…)` | Vertical pages (a vertical pager on Wear OS) |
| `Embed(child, childModel, m => msg)` | A child program's view |

For any API that takes a callback (gestures, the crown, custom views), turn a message into a callback with `On(msg)` or `On<T>(value => msg)`:

```csharp
new Text("Tap me").OnTapGesture(On(new Msg.Tapped()))
view.DigitalCrownRotation(model.Volume, On<double>(v => new Msg.SetVolume(v)), 0, 10, 0.5)
```

`.DigitalCrownRotation` is the Digital Crown on watchOS and the rotary bezel or crown on Wear OS, one step per detent.

### Other views

| Group | Views |
|---|---|
| Text and images | `Text`, `Image.System(sfSymbol)`, `Label(title, systemImage)`, `Link` |
| Status | `ProgressView`, `Gauge` (a circular indicator on Wear OS) |
| Layout | `VStack`, `HStack`, `ZStack`, `Grid`, `ScrollView`, `List`, `Section`, `Form`, `Spacer`, `Divider` |
| Shapes | `Rectangle`, `Circle`, `Capsule`, `RoundedRectangle` |
| Dialogs | `Alert`, `ActionSheet` (bound with `Bind(value, v => msg)`) |

SF Symbol names are mapped to glyphs on Wear OS. Common watch symbols are covered; unknown names show `•`.

## Navigation

The page stack is part of the model. Pushing a page is a message, and so is going back.

```csharp
public override View View(Model model)
{
    var pages = new List<View> { Home(model) };
    if (model.Selected is { } id)
        pages.Add(Detail(model, id));
    return Navigation(pages, depth => new Msg.PopTo(depth));
}
```

The system back gesture (a swipe right, or the back button) doesn't pop on its own. It sends `onBack` with the number of pages that should remain, and the next render drops them.
- **watchOS:** a `NavigationStack(path:)`.
- **Wear OS:** a back stack with no app bar; each page's `.NavigationTitle` becomes its list header.

## Watch services

The same static API on both platforms:

| Service | watchOS | Wear OS |
|---|---|---|
| `Haptics.Play(HapticType)` | `WKInterfaceDevice.play` | `Vibrator` predefined effects |
| `Preferences.Get/Set/Remove` | `UserDefaults` | `SharedPreferences` |
| `WatchDevice.Current` | `WKInterfaceDevice` (with `Platform = WatchOS`) | `Build` and the display (with `Platform = WearOS`) |
| `WatchHttp.CreateClient()` | An `HttpClient` over URLSession (real watches restrict sockets) | A plain `HttpClient` |
| `WatchCompanion.Connection` | WatchConnectivity | The Data Layer. See [messaging](/orbit/companion). |

Use them from `Update` through message-free commands:

```csharp
Msg.Increment => (model with { Count = model.Count + 1 },
    WatchCmd.Haptic(HapticType.Click) + WatchCmd.SetPreference("count", model.Count + 1)),
```

Read preferences in `Init`, for example `Preferences.Get("count", 0)`.
