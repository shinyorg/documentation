---
title: Widgets, Complications & Tiles
---

Widgets use the same MVU programs as the rest of Orbit, for the small surfaces around an app:

- iPhone home-screen and Lock Screen widgets;
- Apple Watch complications and Smart Stack widgets;
- Android home-screen widgets;
- Wear OS tiles and complications;
- the Windows Widgets Board.

Widgets differ from apps in one way: they don't keep running. The OS asks for a **timeline** (what to show, and when to ask again), and a tap in the widget is a **message**. So a widget is a program with a model, `Update` and a view, and nothing that needs a long-lived process.

| Surface | Head | Rendered by | Taps |
|---|---|---|---|
| iPhone widgets, Lock Screen | WidgetKit extension, C# compiled with NativeAOT | SwiftUI | App Intent → your message |
| Apple Watch complications, Smart Stack | the same extension, inside the watch app | SwiftUI | open the app |
| Android home screen | `AppWidgetProvider` per widget, generated | `RemoteViews` | broadcast → your message |
| Wear OS tiles | `TileService` per widget, generated | ProtoLayout | clickable → your message |
| Wear OS complications | complication data source per widget, generated | the watch face | open the app |
| Windows Widgets Board | `OrbitWidgetProvider` (COM) | Adaptive Cards | `Action.Execute` → your message |

## Widget programs

A `WidgetProgram<TModel, TMsg>` draws a view. Each widget is drawn as one view tree; the controls it may use are listed below.

```csharp
public sealed record NearbyModel(StationData Data, int Index);

public abstract record NearbyMsg
{
    public sealed record Next : NearbyMsg;
    public sealed record Reload : NearbyMsg;
}

public sealed class NearbyWidget : WidgetProgram<NearbyModel, NearbyMsg>
{
    public override (NearbyModel, Cmd<NearbyMsg>) Init() => (new NearbyModel(StationData.Load(), 0), Cmd<NearbyMsg>.None);

    // keep the station index between taps and timeline reloads
    protected override JsonTypeInfo<NearbyModel> ModelJson => WidgetJsonContext.Default.NearbyModel;

    // every timeline reload picks up what the app wrote since
    protected override NearbyMsg? Refresh(NearbyModel model, WidgetContext context) => new NearbyMsg.Reload();

    protected override WidgetTimeline Timeline(NearbyModel model, WidgetContext context) =>
        WidgetTimeline.Refresh(TimeSpan.FromMinutes(15));

    public override (NearbyModel, Cmd<NearbyMsg>) Update(NearbyMsg msg, NearbyModel model) => msg switch
    {
        NearbyMsg.Next => (model with { Index = (model.Index + 1) % model.Data.Stations.Count }, Cmd<NearbyMsg>.None),
        NearbyMsg.Reload => (model with { Data = StationData.Load() }, Cmd<NearbyMsg>.None),
        _ => (model, Cmd<NearbyMsg>.None),
    };

    public override View View(NearbyModel model, WidgetContext context)
    {
        var s = model.Data.Stations[model.Index];
        return new VStack(
                new Text(s.Name).Font(Font.Headline),
                new Text($"{s.Available} of {s.Total} free").Font(Font.Caption).ForegroundColor(Color.Green),
                new Spacer(),
                Button("Next", new NearbyMsg.Next(), "arrow.right.circle.fill"))
            .Alignment(HorizontalAlignment.Leading)
            .WidgetUrl($"voltfinder://station/{s.Id}");
    }
}
```

- **Each request may be a new process.** `Init` runs, then `Refresh` (if you return a message), then `View` for each timeline entry. Return `ModelJson` (a source-generated `JsonTypeInfo`) to keep the model between requests: without it, a tap's result is lost on the next reload.
- **A tap runs `Update`**, then its commands (with a timeout, `CommandTimeout`, 15 s by default), then the widget is drawn again.
- **`WidgetContext`** gives the family, the size in points, the platform, the entry date, and `IsPreview` (the widget gallery). Draw differently per family by checking `context.Family`.
- **`Preview(model, context)`** substitutes sample data for the widget gallery.

**What a widget view can use:** `VStack`, `HStack`, `ZStack`, `Spacer`, `Divider`, `Text`, `Label`, `Image` (SF Symbol, bytes, file), `ProgressView`, `Gauge`, `Button`, `Toggle`, `Link`, and shapes. The modifiers are padding, font, foreground color, background (color or gradient), frame, alignment, corner radius, opacity, border, `.WidgetUrl(url)` and `.WidgetAccentable()`. `WidgetValidator` reports anything else. Where a host can't draw something, the renderer leaves it out: Adaptive Cards have no frames or shapes. SF Symbols become emoji outside Apple platforms.

## Complications

A `ComplicationProgram<TModel, TMsg>` returns a small template rather than a view. This suits watch faces and Lock Screen accessories, which give a few points and fixed styles:

```csharp
public sealed class CounterComplication : ComplicationProgram<int, object>
{
    public override (int, Cmd<object>) Init() => (WidgetData.Get("count", 0), Cmd<object>.None);

    public override (int, Cmd<object>) Update(object msg, int model) => (model, Cmd<object>.None);

    public override Complication Complication(int count, WidgetContext context) =>
        Shiny.Orbit.Widgets.Complication.ForGauge(count, 0, 999, text: $"{count}", title: "Count", icon: "plus.circle") with
        {
            LongText = $"Counted {count} so far",
            Tint = OrbitColor.Green,
        };
}
```

`Complication` has `Text`, `Title`, `LongText`, `Icon` (an SF Symbol), `Gauge`, `Tint`, `Url` and `Description` (for screen readers). The factories are `ForText`, `ForGauge` and `ForIcon`. Each platform picks what fits its slot:

| Family | watchOS / iPhone | Wear OS |
|---|---|---|
| `AccessoryCircular` | circular gauge, or icon + text | ranged value or short text |
| `AccessoryCorner` | corner gauge with a label (watchOS) | ranged value or short text |
| `AccessoryInline` | one line of text | short text |
| `AccessoryRectangular` | icon, title and text, or a bar | long text |

## Timelines

`Timeline(model, context)` says which dates to draw, and when to ask for a new timeline:

| | |
|---|---|
| `WidgetTimeline.Now()` | one entry now; reload when the system decides (the default) |
| `WidgetTimeline.Refresh(TimeSpan)` | one entry now; reload after the interval |
| `WidgetTimeline.Every(TimeSpan, count)` | `count` entries at that spacing, then reload |
| `WidgetTimeline.At(dates…)` | entries at those dates |
| `WidgetTimeline.Static()` | one entry; never reload on its own |

`View` and `Complication` are called once per entry, with the entry's date in `context.Date`. Systems budget reloads (WidgetKit allows a few dozen a day), so prefer entries computed ahead over frequent reloads.

## Sharing data with the app

The app and its widgets run in different processes, and on iOS in different bundles. `WidgetData` is the store they share:

| Platform | Store |
|---|---|
| iOS, watchOS | App Group `UserDefaults` (`group.<app id>`, set up by the build) |
| Android, Wear OS | SharedPreferences `orbit.widgets` |
| Windows | a JSON file in the app's local data folder |

```csharp
// in the app, when something the widgets show changes
WidgetData.Set(WidgetKeys.Snapshot, JsonSerializer.Serialize(snapshot, AppJson.Default.Snapshot));
OrbitWidgets.Reload("nearby");      // or OrbitWidgets.ReloadAll()

// or from an Update, as commands
Msg.Increment => (model with { Count = n }, WidgetCmd.Set("count", n) + WidgetCmd.Reload("counter")),
```

`WidgetData` stores strings, plus `int`, `double`, `bool` and `DateTimeOffset` overloads. Serialize records with source-generated JSON.

## Project setup

Widgets live in their own project, built by the widget SDK. Declare each widget with an `<OrbitWidget>` item:

```xml
<Project Sdk="Shiny.Orbit.Widgets/1.0.0-beta">
  <PropertyGroup>
    <TargetFrameworks>net11.0;net11.0-android</TargetFrameworks>
    <ApplicationId>com.mycompany.app.gallery</ApplicationId>
  </PropertyGroup>
  <ItemGroup>
    <OrbitWidget Include="MyApp.Widgets.NearbyWidget" Kind="nearby" DisplayName="Nearby chargers"
                 Description="The closest free charger, one tap to the next."
                 Families="small;medium;accessoryRectangular" />
    <OrbitWidget Include="MyApp.Widgets.BatteryComplication" Kind="battery" DisplayName="Battery"
                 Families="accessoryCircular;accessoryInline;small" UpdatePeriodMinutes="60" />
  </ItemGroup>
</Project>
```

| Metadata | |
|---|---|
| `Include` | the program type |
| `Kind` | the widget's id (WidgetKit `kind`, the Android receiver, the Windows definition id). Defaults to the type name. |
| `DisplayName`, `Description` | shown in the widget gallery |
| `Families` | `small`, `medium`, `large`, `extraLarge`, `accessoryCircular`, `accessoryRectangular`, `accessoryInline`, `accessoryCorner`, `tile`. Defaults to `small;medium`. |
| `UpdatePeriodMinutes` | the Android / Wear update period (at least 30). Defaults to 30. |
| `Factory` | a static method returning the program, when it needs constructor arguments |

The target framework picks the head:

- **`net11.0`** builds the WidgetKit extension (`.appex`), plus a gallery app around it. `dotnet build -f net11.0 -t:Run` installs the gallery on the booted iPhone simulator. It shows every widget in every family, and buttons work. Set `-p:WidgetTarget=device` for a device build.
- **`net11.0-android`** builds a library with one generated receiver and `appwidget-provider` per widget, sized from the families.
- **`net11.0-windows10.0.19041.0`** builds a library and writes the widget definitions for the package manifest to `obj/shiny-orbit/OrbitWidgets.appxmanifest.xml`.

From a source checkout, use `Microsoft.NET.Sdk` and import `sdk/Shiny.Orbit.Widgets.props` and `.targets`, as the samples do.

### In the app

With `Shiny.Orbit.Maui`, add the widget project to the phone app:

```xml
<WidgetExtension Include="../MyApp.Widgets/MyApp.Widgets.csproj" />
```

- **iOS:** the extension is built for the app's runtime (simulator or device), embedded in `YourApp.app/PlugIns/` with the id `<app id>.widgets`, and signed with the app. The App Group `group.<app id>` is added to both entitlements, and the app's Info.plist gets `OrbitAppGroup`. Set a different group with `%(WidgetExtension.AppGroup)`. Device builds need the group in both provisioning profiles; pass `%(WidgetExtension.CodesignKey)` and `CodesignProvision` for the extension.
- **Android:** the project is referenced, and its receivers and resources merge into the app. `AndroidWidgetPlatform.RequestPin(context, "nearby")` asks the launcher to add a widget (Android 8+).
- **Windows:** the project is referenced; add `net11.0-windows10.0.19041.0` to its target frameworks. See [Windows](#windows).

### In a watch app

Put `<OrbitWidget>` items in the watch project itself (`Shiny.Orbit.Watch` includes the widget SDK):

```xml
<OrbitWidget Include="CounterComplication" Kind="counter" DisplayName="Count"
             Families="accessoryCircular;accessoryCorner;accessoryInline;accessoryRectangular" />
<OrbitWidget Include="CounterStackWidget" Kind="counter-stack" DisplayName="Orbit Counter"
             Families="accessoryRectangular;tile" />
```

- **watchOS:** the NativeAOT build embeds a WidgetKit extension at `Watch.app/PlugIns/`, so the widgets show up as complications and in the Smart Stack. The watch app writes `WidgetData` to the App Group.
- **Wear OS:** a widget with the `tile` family becomes a tile (`TileService`). Accessory families become a complication data source, offering ranged value, short text or long text. Both read the same SharedPreferences as the app, and `OrbitWidgets.Reload` asks them to update.

## Windows

Windows widgets are served by a COM server in your packaged app. `OrbitWidgetProvider` renders each widget's current entry as an Adaptive Card. A button's `Action.Execute` comes back as your message. Register it when Windows starts the app as a COM server:

```csharp
// Program.cs / App startup on Windows
if (args.Contains("-RegisterProcessAsComServer"))
{
    using var registration = OrbitWindowsWidgets.RegisterProvider(new Guid("YOUR-CLSID"));
    exitEvent.WaitOne();   // keep the process alive while the widget host uses it
}
```

Then declare the COM server and the widget provider in `Package.appxmanifest`. The definitions come from the generated `OrbitWidgets.appxmanifest.xml`:

```xml
<com:Extension Category="windows.comServer">
  <com:ComServer>
    <com:ExeServer Executable="MyApp.exe" Arguments="-RegisterProcessAsComServer" DisplayName="MyApp widgets">
      <com:Class Id="YOUR-CLSID" DisplayName="MyApp widgets" />
    </com:ExeServer>
  </com:ComServer>
</com:Extension>
<uap3:Extension Category="windows.appExtension">
  <uap3:AppExtension Name="com.microsoft.windows.widgets" DisplayName="MyApp" Id="MyAppWidgets" PublicFolder="Public">
    <uap3:Properties>
      <WidgetProvider>
        <ProviderIcons><Icon Path="Assets\StoreLogo.png" /></ProviderIcons>
        <Activation><CreateInstance ClassId="YOUR-CLSID" /></Activation>
        <!-- paste <Definitions> from obj/shiny-orbit/OrbitWidgets.appxmanifest.xml -->
      </WidgetProvider>
    </uap3:Properties>
  </uap3:AppExtension>
</uap3:Extension>
```

:::caution
The Windows head compiles, and its card renderer is covered by tests, but it hasn't been run on Windows yet.
:::

## Testing

`WidgetHost` is the whole engine, so widgets test like any program:

```csharp
WidgetHost.Register("nearby", () => new NearbyWidget(), WidgetFamily.Small);
OrbitWidgets.Platform = new InMemoryWidgetPlatform();

var context = WidgetContext.For(WidgetFamily.Small, WidgetPlatform.Android);
var snapshot = await WidgetHost.TimelineAsync("nearby", context);
await WidgetHost.ActionAsync("nearby", context, "0.3");   // the Next button's node id (its structural path)
```

To see the pixels:

- **iOS:** run the gallery app (`-t:Run`). `SIMCTL_CHILD_ORBIT_WIDGET_SNAPSHOT=1` writes a PNG of every widget to the app's Documents folder.
- **Android:** `AndroidWidgetPlatform.RequestPin` puts a widget on the emulator's home screen without dragging.
- **Wear OS:** add a tile with the `DEBUG_SURFACE` broadcast (`--es operation add-tile`).
