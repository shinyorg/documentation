---
title: Notifications
---

A notification can show more than a title and a body. With Orbit, its view is an MVU program: it starts from the notification, and its buttons run your `Update` while the notification is on screen.

| Platform | Head | Rendered by | Taps |
|---|---|---|---|
| iOS | Notification Content Extension, C# compiled with NativeAOT | SwiftUI | your message, live, while the notification is expanded |
| Android | the app itself, through `Shiny.Notifications` | `RemoteViews` in a decorated custom view | broadcast → your message; the notification is re-posted |

The notification's **category** picks the program. With [Shiny.Notifications](/client/notifications/) the category is the channel identifier, so a notification sent on the `charging` channel shows the program registered for `charging`.

## Notification programs

A `NotificationProgram<TModel, TMsg>` is a program with a notification to start from:

```csharp
public sealed record ChargingModel(string Station, int Percent, int Target, bool Stopped);

public abstract record ChargingMsg
{
    public sealed record RaiseTarget : ChargingMsg;
    public sealed record Stop : ChargingMsg;
    public sealed record Close : ChargingMsg;
}

[JsonSerializable(typeof(ChargingModel))]
public sealed partial class ChargingJsonContext : JsonSerializerContext;

public sealed class ChargingNotification : NotificationProgram<ChargingModel, ChargingMsg>
{
    // the payload is the notification's (Shiny's Payload, or the push's custom keys)
    public override (ChargingModel, Cmd<ChargingMsg>) Init(NotificationContext n) =>
        (new ChargingModel(n.Get("station", "Charger"), n.Get("percent", 0), 80, false), Cmd<ChargingMsg>.None);

    // keep the model between taps (Android runs each tap in a fresh session)
    protected override JsonTypeInfo<ChargingModel> ModelJson => ChargingJsonContext.Default.ChargingModel;

    public override (ChargingModel, Cmd<ChargingMsg>) Update(ChargingMsg msg, ChargingModel model) => msg switch
    {
        ChargingMsg.RaiseTarget => (model with { Target = model.Target + 10 }, Cmd<ChargingMsg>.None),
        ChargingMsg.Stop => (model with { Stopped = true }, Cmd.Delay(TimeSpan.FromSeconds(1.5), new ChargingMsg.Close())),
        ChargingMsg.Close => (model, NotificationCmd.Dismiss()),
        _ => (model, Cmd<ChargingMsg>.None),
    };

    public override View View(ChargingModel m) => new VStack(
        new Text($"{m.Station}: {m.Percent}%"),
        m.Stopped
            ? new Text("Charging stopped")
            : new HStack(
                Button($"Target {m.Target}%", new ChargingMsg.RaiseTarget()),
                new Spacer(),
                Button("Stop", new ChargingMsg.Stop())));

    // Android's collapsed row (optional)
    public override View? CollapsedView(ChargingModel m) => new Text($"⚡ {m.Station}: {m.Percent}%");
}
```

| Member | What it does |
|---|---|
| `Init(NotificationContext)` | The first model, from the notification: `Title`, `Subtitle`, `Message`, `Category`, `Identifier`, `Payload`, and `Get(key, fallback)` for strings, numbers and integers |
| `View(model)` | The expanded view. The controls are the widgets' ones: stacks, text, labels, images, progress, buttons, toggles, links, shapes |
| `CollapsedView(model)` | Android's collapsed row; without it Android shows the title and body |
| `ModelJson` | Keeps the model between taps. Without it every tap starts from `Init` |
| `Received(notification, model)` | iOS: a new notification with the same category while the view is open. Return a message, or `null` to start again from `Init` |
| `Action(actionId, text, model)` | iOS: a notification action button. Return a message to handle it in the view (the notification stays), or `null` to send it to the app |
| `CommandTimeout` | How long commands may run after a tap (8 seconds) |

`Button`, `Toggle`, `On` and `Bind` connect controls to messages, like in a watch program.

### Notification commands

| Command | iOS | Android |
|---|---|---|
| `NotificationCmd.Dismiss()` | closes the expanded notification | cancels the notification |
| `NotificationCmd.OpenApp()` | opens the app with the notification's default action | best effort: Android 12+ doesn't let a notification start an activity from a tap receiver |
| `NotificationCmd.OpenUrl(url)` | opens the URL (or a deep link into the app) | best effort, as above |

On Android, a `Link` or `WidgetUrl` in the view opens the URL directly, and that works on every version.

## Project setup

The notification programs live in their own project, like widgets:

```xml
<Project Sdk="Shiny.Orbit.Sdk/1.0.0-beta.1">
  <PropertyGroup>
    <OrbitProjectType>Notifications</OrbitProjectType>
    <TargetFrameworks>net11.0;net11.0-android</TargetFrameworks>
    <ApplicationId>com.mycompany.myapp.notifications</ApplicationId>
  </PropertyGroup>

  <ItemGroup>
    <OrbitNotification Include="ChargingNotification" Categories="charging" />
  </ItemGroup>
</Project>
```

The SDK references `Shiny.Orbit.Notifications` at its own version. From a source checkout, use `Microsoft.NET.Sdk` and import `sdk/Shiny.Orbit.Notifications.props` and `.targets` around a `ProjectReference`, as the samples do.

`Categories` takes several, separated by `;`; it defaults to the type name. The SDK registers every program at startup.

- `net11.0` builds the iOS Notification Content Extension. `dotnet build -f net11.0 -t:Run` opens a gallery app on the booted simulator, which shows the first category with a sample notification. Set `ORBIT_NOTIFICATION_SAMPLE` to a notification context (JSON) to try another one.
- `net11.0-android` builds a library for the app.

| Property | Default | What it does |
|---|---|---|
| `NotificationMinimumOSVersion` | `17.0` | The extension's minimum iOS version |
| `NotificationInitialContentSizeRatio` | `0.5` | The view's height before the first render, as a ratio of its width |
| `NotificationHideDefaultContent` | `false` | Hides iOS's own title and body under the view |

## In the MAUI app

```xml
<ItemGroup>
  <NotificationExtension Include="..\MyApp.Notifications\MyApp.Notifications.csproj" />
  <PackageReference Include="Shiny.Orbit.Notifications" Version="1.0.0-beta.1" />
  <PackageReference Include="Shiny.Hosting.Maui" Version="7.3.2" />
</ItemGroup>
```

On iOS this builds the extension for the app's target, gives it the bundle id `<ApplicationId>.notificationcontent`, and embeds it in `PlugIns/`. On Android it references the project.

Register Shiny's notifications, then Orbit's:

```csharp
builder.UseShiny();
builder.Services.AddNotifications();
builder.Services.AddOrbitNotifications(); // Android: the custom view; iOS: nothing to do
```

Send the notification on a channel whose identifier is the category:

```csharp
notifications.AddChannel(new Channel { Identifier = "charging", Importance = ChannelImportance.High });

await notifications.Send(new Notification
{
    Channel = "charging",
    Title = "Charging",
    Message = "Union Station Garage, 38%",
    Payload = new Dictionary<string, string> { ["station"] = "Union Station Garage", ["percent"] = "38" },
});
```

Push notifications work too: on iOS set `aps.category`, and put the payload keys next to `aps`.

## How it runs

**iOS.** The extension hosts the same SwiftUI renderer as Orbit's watch apps. When the user expands the notification, the program starts, and it keeps running until the notification closes, so subscriptions and commands work as usual. A Notification **Service** Extension (to change the content before it's shown) is not part of Orbit: it has a 24 MB memory limit and no UI. Use Shiny.Push's.

**Android.** There's no process for a notification. The view is rendered to `RemoteViews` when the notification is posted, and each tap opens the program from the notification's extras, runs the message, re-renders, and re-posts the notification silently. Commands run after that, for up to `CommandTimeout`, and the notification is posted once more when they're done. That works when the app process was killed.

## Limits

- **The views are widget views.** On Android, `RemoteViews` draws a fixed set of controls; anything else is left out.
- **iOS:** the extension is a NativeAOT binary. Keep it small (Release build, `OptimizationPreference=Size`, the SDK's default): iOS stops extensions that use too much memory.
- **Android:** notification action buttons (Shiny's `ChannelAction`) aren't routed to the program; Shiny handles them as usual.
- iOS hasn't been run with a real notification yet; the gallery app runs the same code.
