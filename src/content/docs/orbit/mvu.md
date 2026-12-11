---
title: Programs, Commands & Subscriptions
---

Every Shiny.Orbit app, whether watch or car, is a `Program<TModel, TMsg>`. The surface adds only its view: `WatchProgram` returns a view tree, and `CarProgram` returns a car stack.

## Model and messages

Use an immutable record for the model, and an abstract record with nested records for the messages.

```csharp
public sealed record Model(IReadOnlyList<Station> Stations, string? Selected, bool Loading);

public abstract record Msg
{
    public sealed record Refresh : Msg;
    public sealed record Loaded(IReadOnlyList<Station> Stations) : Msg;
    public sealed record Failed(string Message) : Msg;
    public sealed record Open(string Id) : Msg;
    public sealed record Back(int Depth) : Msg;
}
```

## Init and Update

```csharp
public override (Model, Cmd<Msg>) Init() => (new Model([], null, true), Load());

public override (Model, Cmd<Msg>) Update(Msg msg, Model model) => msg switch
{
    Msg.Refresh => (model with { Loading = true }, Load()),
    Msg.Loaded m => (model with { Stations = m.Stations, Loading = false }, Cmd.None),
    Msg.Open m => (model with { Selected = m.Id }, Cmd.None),
    Msg.Back => (model with { Selected = null }, Cmd.None),
    _ => (model, Cmd.None),
};

Cmd<Msg> Load() => Perform(ct => api.GetStationsAsync(ct), s => new Msg.Loaded(s), ex => new Msg.Failed(ex.Message));
```

- `Update` must be **pure**. It never awaits or touches a service; it returns a command that does.
- Returning the **same model instance** means nothing changed, and the re-render is skipped.
- Messages are processed one at a time, on the main thread. A message sent from another thread is posted there. Several messages processed together cause one render.

## Commands

`Cmd` (no messages) converts implicitly to any `Cmd<TMsg>`, so platform helpers such as `WatchCmd.Haptic` can be returned from any program. Combine commands with `+` or `Batch`.

| Helper | Does |
|---|---|
| `Cmd.None` | Nothing |
| `Cmd.Run(() => …)` / `Cmd.Run(async ct => …)` | A side effect with no result (save, log, call a service) |
| `Send(msg)` | Sends a message right after this update |
| `Perform(ct => task, ok => msg, ex => msg)` | Runs a task and sends the result (or the error) as a message |
| `Perform(ct => task, () => msg)` | Runs a task, then sends a message |
| `Delay(TimeSpan, msg)` | Sends a message later |
| `Cmd<TMsg>.Batch(...)`, `a + b` | Runs several commands |
| `cmd.Map(m => new Msg.Child(m))` | Wraps a child program's messages |

Inside a program, use the protected helpers (`Send`, `Perform`, `Delay`, `Every`, …). They fix the message type to the program's own, so you never write `Cmd.OfMsg<Msg>(...)`. When the program is disposed (a car disconnects, for example), running commands are cancelled through their `CancellationToken`, and no messages are sent.

## Subscriptions

Subscriptions are long-running message sources: timers, .NET events, observables, companion messages. `Subscriptions(model)` is evaluated after every change, and subscriptions are matched **by key**:
- a key that appears starts;
- a key that disappears is disposed;
- an unchanged key keeps running.

```csharp
public override Sub<Msg> Subscriptions(Model model) =>
    (model.AutoRefresh ? Every("refresh", TimeSpan.FromMinutes(5), _ => new Msg.Refresh()) : Sub.None)
    + FromEvent("stations", h => stations.Changed += h, h => stations.Changed -= h, () => new Msg.Refresh());
```

| Helper | Source |
|---|---|
| `Every(key, interval, at => msg)` | A timer |
| `FromEvent(key, add, remove, () => msg)` | A .NET `EventHandler` event |
| `FromObservable(key, observable, value => msg)` | An `IObservable<T>` |
| `Subscribe(key, dispatch => IDisposable)` | Anything else |

Put everything that should restart a subscription into its key. For example, `$"poll:{interval}"` restarts the timer when the interval changes.

## Composing programs

A child program's messages are wrapped into the parent's with `Cmd.Map` and `Sub.Map`. On the watch, render the child with `Embed(child, childModel, m => new Msg.Child(m))`, and route `Msg.Child` to `child.Update` in the parent's `Update`.

## Testing

`ProgramTester` (in `Shiny.Orbit.Testing`) runs a program inline, with no device and no UI thread. By default it holds commands until you run them.

```csharp
using var t = new ProgramTester<Model, Msg>(new WeatherApp(fakeService));

t.Send(new Msg.Refresh());
Assert.True(t.Model.Loading);
Assert.Equal(1, t.PendingCommands);

await t.RunCommandsAsync();
Assert.False(t.Model.Loading);
Assert.Equal(["refresh"], t.Subscriptions);
```

Use `Renders` to count re-renders and `Errors` to read exceptions from `Update`, commands or subscriptions. Pass `runCommands: true` to start commands as they're produced.

## Hosting a program yourself

`ProgramRuntime<TModel, TMsg>` is what the watch and car hosts use. `Start()` runs `Init` on the current `SynchronizationContext`, `Dispatch(msg)` is thread-safe, and `ModelChanged` fires once per batch of changes. Use it to drive a renderer of your own.
