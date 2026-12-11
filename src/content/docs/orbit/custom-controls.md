---
title: Custom Controls
---

## Composing views (both watches, no native code)

Most custom controls are just functions returning views. They render natively on both platforms:

```csharp
View StationRow(StationInfo s) => new HStack(
        Image.System("bolt.fill"),
        new VStack(new Text(s.Name), new Text($"{s.Available}/{s.Total}").Font(OrbitFont.Caption)))
    .OnTapGesture(On(new Msg.Open(s.Id)));
```

For a reusable piece with its own model and messages, write a child `WatchProgram` and render it with `Embed(child, childModel, m => new Msg.Child(m))`.

## Native controls

When you need something the built-in views can't express (Swift Charts, a map, a custom drawing), subclass `CustomView`. It emits a node under your type name, with props and an event callback:

```csharp
public sealed class RingChart(double value, Action<string?>? onTap = null) : CustomView
{
    protected override string TypeName => "RingChart";

    protected override void Configure(CustomNode node)
    {
        node.Prop("value", value);
        if (onTap is not null)
            node.OnEvent(onTap);
    }
}

// in a program
new RingChart(model.Progress, On<string?>(_ => new Msg.RingTapped()))
```

### watchOS: a SwiftUI renderer

Add Swift to the project and register a renderer for the type name:

```xml
<ItemGroup Condition="'$(TargetFramework)' == 'net11.0'">
  <WatchSwift Include="Platforms/Apple/*.swift" />
</ItemGroup>
```

```swift
func orbitWatchConfigure(_ registry: OrbitWatchRegistry) {
    registry.renderer("RingChart") { props in
        AnyView(RingView(value: props.number("value") ?? 0)
            .onTapGesture { props.emit() })   // → the CustomView's OnEvent callback
    }
    // native services: WatchHost.CallNative("battery.history") in C#
    registry.service("battery.history") { args in ["levels": [0.8, 0.6]] }
}
```

The watch build compiles your Swift into the app. Nodes without a registered renderer show a placeholder.

### Wear OS

- **Native services** need no native code: write them in C# against .NET Android, behind `#if WEAROS`.
- **Native Compose renderers** aren't supported yet. The Compose bridge has a renderer registry, but Shiny.Orbit can't yet compile your own Kotlin into the Wear OS app. A `<WearKotlin>` item with a matching `orbitWearConfigure` hook is planned. Until then, compose built-in views for Wear OS, or render the custom view only on watchOS with `#if WATCHOS`.
