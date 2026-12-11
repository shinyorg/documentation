---
title: CarPlay & Android Auto
---

A `CarProgram<TModel, TMsg>` is the whole car UI, written once for both CarPlay and Android Auto. `View` returns a `CarStack`: the navigation stack (root first) plus an optional alert or action sheet. Shiny.Orbit compares it with what's on the head unit:

- a page with a **new key** is pushed;
- a page whose key **disappeared** is popped;
- a page with the **same key** is updated in place (`UpdateSections`, `UpdateGridButtons` and so on on CarPlay; `Screen.Invalidate` on Android Auto).

```csharp
public sealed class VoltCar(StationService stations) : CarProgram<Model, Msg>
{
    public override (Model, Cmd<Msg>) Init() => (new Model(stations.Snapshot(), null), Cmd.None);

    public override (Model, Cmd<Msg>) Update(Msg msg, Model model) => msg switch
    {
        Msg.Refresh => (model with { Data = stations.Snapshot() }, Cmd.None),
        Msg.Open m => (model with { Selected = m.Id }, Cmd.None),
        Msg.Back => (model with { Selected = null }, Cmd.None),
        Msg.ToggleFavorite m => (model, Cmd.Run(() => stations.ToggleFavorite(m.Id))),
        _ => (model, Cmd.None),
    };

    public override Sub<Msg> Subscriptions(Model model) =>
        FromEvent("stations", h => stations.Changed += h, h => stations.Changed -= h, () => new Msg.Refresh());

    public override CarStack View(Model model) => CarStack.Of(
        CarListTemplate.Create("Stations", model.Data.Stations.Select(s => (CarListItemBase)new CarListItem
        {
            Title = s.Name,
            Detail = $"{s.Available}/{s.Total} free",
            Image = CarImage.Symbol("bolt.fill", "ic_bolt"),
            Accessory = CarAccessory.Disclosure,
            OnSelect = On(new Msg.Open(s.Id)),
        })).Keyed("stations"),
        model.Selected is { } id ? Detail(model, id).Keyed($"station:{id}") : null);

    // the driver pressed back on the head unit
    public override Msg? OnPopped(string key, int depth) => new Msg.Back();
}
```

## Navigation and alerts

- `CarStack.Of(pages…)` skips `null` entries, so optional pages can be written inline. Give every page a key with `.Keyed("…")`.
- `stack.WithModal(alert.AsModal("key"))` presents a `CarAlertTemplate` or `CarActionSheetTemplate`. A modal is presented once per key. After it's dismissed, it isn't shown again until the model drops it or uses another key.
- **Back:** when the platform pops (the CarPlay back button or Android Auto's back), `OnPopped(key, depth)` returns the message that drops those pages from your model.
- **Modal dismissal:**
  - Tapping an action with a handler sends that handler's message, which should clear the modal from the model.
  - A handler-less action (a plain Cancel), or the platform closing the modal, calls `OnModalDismissed(key)` instead.
- Template events take callbacks; turn messages into them with `On(msg)` and `On<T>(v => msg)`.

A program runs **once per car connection**. `Init` runs when the head unit connects, and commands and subscriptions stop when it disconnects. Keep state that must outlive a connection (or be shared with the phone UI) in a service, and snapshot it into the model.

## Templates

| Shiny.Orbit | CarPlay | Android Auto |
|---|---|---|
| `CarListTemplate` (sections, `CarListItem`, `CarToggleItem`) | `CPListTemplate` | `ListTemplate` |
| `CarGridTemplate` | `CPGridTemplate` | `GridTemplate` |
| `CarTabsTemplate` | `CPTabBarTemplate` | `TabTemplate` |
| `CarInfoTemplate` | `CPInformationTemplate` | `PaneTemplate` |
| `CarAlertTemplate` / `CarActionSheetTemplate` | `CPAlertTemplate` / `CPActionSheetTemplate` | `MessageTemplate` |
| `CarSearchTemplate` | `CPSearchTemplate` | `SearchTemplate` |
| `CarPointOfInterestTemplate` | `CPPointOfInterestTemplate` | `PlaceListMapTemplate` |
| `CarMapTemplate` (an `IDrawable` from `Microsoft.Maui.Graphics`) | `CPMapTemplate` + window | `MapWithContentTemplate` + surface |

`CarImage.Symbol("bolt.fill", "ic_bolt")` names an SF Symbol for CarPlay and a vector drawable for Android Auto. `.WithTint(color)` colours it.

## Limits and categories

Templates are checked against `CarLimits.Portable` by default, the stricter of the two platforms' driving limits. For example: 6 list items, 6 grid items, 2–4 tabs, 4 info items with 2 actions, and a stack depth of 5. Both platforms then render the same thing.

| `CarOptions` | Meaning |
|---|---|
| `Category` | Your app's car category (`Charging`, `Parking`, `Fueling`, `QuickFood`, `PointOfInterest`, `Navigation`, …). It must match your CarPlay entitlement and your Android intent filter. Templates the category may not use are rejected up front, because CarPlay crashes on them otherwise. |
| `ConstraintMode` | `Truncate` (default; logs what was dropped) or `Throw` |
| `LimitsSource` | `Portable` (default), or `Platform` to use what the head unit reports |
| `Log` | Receives truncation and renderer messages |
| `AndroidAllowAllHosts` | Host validation; debuggable builds allow all hosts by default |

Use `Navigator.Supports<TTemplate>()` (on `ICarConnection.Navigator`) to adapt to the category on each platform.

## Platform setup

**Register** with `builder.UseCarProgram<VoltCar>(o => o.Category = CarAppCategory.Charging)` in MAUI (see [MAUI integration](/orbit/maui)), or with `services.AddCarProgram<VoltCar>(...)` plus `OrbitCarHost.Services = provider` without MAUI.

**iOS:**
- The MAUI targets merge a scene manifest with the CarPlay scene (`OrbitCarSceneDelegate`). If you declare your own `UIApplicationSceneManifest`, set `OrbitAddSceneManifest=false`.
- Add the category entitlement, for example `com.apple.developer.carplay-charging`. The simulator accepts it without approval; device builds need a profile that includes it.

**Android:** declare the car app service with your category:

```csharp
[Service(Exported = true, Name = "com.mycompany.app.CarService")]
[IntentFilter(["androidx.car.app.CarAppService"], Categories = ["androidx.car.app.category.CHARGING"])]
public class CarService : OrbitCarAppService;
```

Add a vector drawable for every icon. `CarMapTemplate` also needs the `androidx.car.app.MAP_TEMPLATES` and `ACCESS_SURFACE` permissions.

## Testing

- **CarPlay:** run on an iPhone simulator, then open its CarPlay external display in Device Hub. The app appears on the CarPlay home screen.
- **Android Auto without a head unit:** `CarAndroidDiagnostics.Validate` runs pages through the real `androidx.car.app` builders on the phone. Feed it the pages your program produces for a few models (`program.View(model).Pages`), as the VoltFinder sample's `CarTemplateCheck` does.
- **Android Auto on a desktop head unit:** install the full Android Auto app, enable developer mode and unknown sources, then `adb forward tcp:5277 tcp:5277` and run `desktop-head-unit`.
- **Unit tests:** connect the program to a fake renderer with `CarSession.Start(...)` and assert on the navigator's stack.

Not covered: audio and media apps, messaging, and turn-by-turn guidance. None of those are template-based on either platform.
