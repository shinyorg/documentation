---
title: Phone ⇄ Watch Messaging
---

`ICompanionConnection` carries typed messages between a phone app and its watch app, with the same API on both ends:
- **Apple:** WatchConnectivity, between an iPhone and an Apple Watch.
- **Android:** the Wear OS Data Layer, between an Android phone and a Wear OS watch.

## Contracts

Put the messages in a project both apps reference, with source-generated JSON (the watchOS app is NativeAOT, so no reflection):

```csharp
public sealed record StationsSnapshot(IReadOnlyList<StationInfo> Stations, IReadOnlyList<string> Favorites);
public sealed record ToggleFavorite(string StationId);

[JsonSerializable(typeof(StationsSnapshot))]
[JsonSerializable(typeof(ToggleFavorite))]
public sealed partial class AppJson : JsonSerializerContext;
```

## Delivery modes

| Method | Arrives | watchOS ⇄ iPhone | Wear OS ⇄ Android |
|---|---|---|---|
| `Send(msg, type)` | Now, only while the other app is reachable; returns `false` otherwise | `sendMessage` | `MessageClient` to each connected node |
| `UpdateContext(msg, type)` | The next time the other app runs. Only the latest value per type is kept. | `updateApplicationContext` | A data item per contract |
| `Transfer(msg, type)` | The next time the other app runs. Queued and guaranteed. | `transferUserInfo` | A unique data item, deleted once handled |

Receive with `On(AppJson.Default.ToggleFavorite, m => …)`; handlers run on the main thread. `IsReachable`, `IsCompanionInstalled` and `StateChanged` report the connection.

## Phone side

```csharp
builder.UseWatchCompanion();   // MAUI; or services.AddCompanion()
```

```csharp
public sealed class WatchBridge(ICompanionConnection watch, StationService stations)
{
    public void Start()
    {
        watch.On(AppJson.Default.ToggleFavorite, m => stations.ToggleFavorite(m.StationId));
        stations.Changed += (_, _) => Push();
    }

    void Push()
    {
        var snapshot = stations.Snapshot();
        if (!watch.Send(snapshot, AppJson.Default.StationsSnapshot))
            watch.UpdateContext(snapshot, AppJson.Default.StationsSnapshot);
    }
}
```

## Watch side

`WatchCompanion.Connection` is the watch's end. As MVU, it's a command and a subscription:

```csharp
Msg.ToggleFavorite m => (model, WatchCompanion.Connection.SendCmd(new ToggleFavorite(m.Id), AppJson.Default.ToggleFavorite)),

public override Sub<Msg> Subscriptions(Model model) =>
    WatchCompanion.Connection.Receive("snapshot", AppJson.Default.StationsSnapshot, s => (Msg)new Msg.Snapshot(s))
    + WatchCompanion.Connection.ReachabilityChanged("reachability", r => (Msg)new Msg.Reachability(r));
```

| Helper | |
|---|---|
| `SendCmd(msg, type)` | Sends now if reachable, otherwise updates the context |
| `UpdateContextCmd`, `TransferCmd` | Those delivery modes, as commands |
| `Receive(key, type, m => msg)` | A subscription for one contract |
| `ReachabilityChanged(key, r => msg)` | A subscription for connection changes |

The phone side can use the same helpers inside a `CarProgram` or any other program.

## Requirements

- **Apple:** the watch app must be the phone app's companion. Its bundle id is `<phone id>.watchkitapp` and its `Info.plist` has `WKCompanionAppBundleIdentifier`. [`<WatchApp>`](/orbit/maui#embedding-the-watch-app) sets both up.
- **Android:** the phone and Wear OS apps need the **same package name and the same signing key**, or the Data Layer won't connect them. `<WatchApp>` builds the Wear OS app with the phone's package name, and debug builds share the debug keystore.
- **Testing on Android emulators:** pairing a phone emulator with a Wear OS emulator needs Google's Wear OS app on the phone (and a Play sign-in).
