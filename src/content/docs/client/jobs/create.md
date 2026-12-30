---
title: Create a Job
---

## Implementing IJob

Create a class that implements `IJob`. The `Run` method receives only a `CancellationToken` — there is no per-run info argument. Inject any configuration or services your job needs through the constructor.

```csharp
public class MyJob : IJob
{
    readonly ILogger<MyJob> logger;
    readonly IConnectivity connectivity;

    public MyJob(ILogger<MyJob> logger, IConnectivity connectivity)
    {
        // Full dependency injection support
        this.logger = logger;
        this.connectivity = connectivity;
    }

    public async Task Run(CancellationToken cancelToken)
    {
        this.logger.LogInformation("MyJob running");

        // Do your work here
        await Task.Delay(1000, cancelToken);
    }
}
```

A job's identity is its CLR `Type` — there is no separate string identifier.

## JobRegistration

`JobRegistration` is the record that describes how and when a job runs.

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `JobType` | `Type` | required | The `IJob` implementation type (the unique identity) |
| `RunOnForeground` | `bool` | `false` | Also run on a foreground timer while the app is active |
| `RequiredInternetAccess` | `InternetAccess` | `None` | `None`, `Any`, or `Unmetered` (WorkManager `NetworkType.Unmetered` on Android; "not cellular" for foreground runs) |
| `DeviceCharging` | `bool` | `false` | Only run while the device is charging |
| `BatteryNotLow` | `bool` | `false` | Only run when the battery is above 20% |

## Registration at Startup

Register jobs during service configuration using the generic `AddJob<TJob>` extension. The optional configure delegate uses fluent extension methods to refine the `JobRegistration`.

```csharp
using Shiny;
using Shiny.Jobs;

services.AddJob<MyJob>(r => r
    .WithInternet(InternetAccess.Any)
    .WithBatteryNotLow()
);
```

The first `AddJob<...>` call also wires up the job manager infrastructure (and, on platform builds, the foreground `JobLifecycleTask` plus `IBattery`/`IConnectivity`).

### Fluent Extensions

| Method | Effect |
|--------|--------|
| `WithForeground(bool = true)` | Allow the job to run while the app is in the foreground |
| `WithInternet(InternetAccess)` | Require connectivity (`Any`, `Unmetered`, or `None`) |
| `WithCharging(bool = true)` | Only run while the device is charging |
| `WithBatteryNotLow(bool = true)` | Only run when the battery is adequate |

## Foreground Jobs

When `WithForeground()` is applied, the job also runs periodically while your app is in the foreground. The foreground driver is `JobLifecycleTask` on platform builds (default interval 1 minute, range 15s–5min via `JobLifecycleTask.Interval`); on plain .NET it is the in-process `JobManager` timer (default 30s, range 15s–5min via `JobManager.Interval`). On platform builds the foreground timer stops while the app is in the background, and foreground jobs do not run at start when the OS launched the process in the background (an iOS `BGTask`, silent push or location launch, or an Android WorkManager / service start) - that launch is already running jobs through the OS scheduler. They run, and the timer starts, the first time the app comes to the foreground.

```csharp
services.AddJob<MySyncJob>(r => r
    .WithForeground()
    .WithInternet(InternetAccess.Any)
);
```

## The `Job` Base Class

For jobs that should not fire more often than a minimum interval, inherit from the abstract `Job` base class. Override `RunJob(CancellationToken)` (not `Run`) and set `MinimumTime`. Last-run tracking is in-memory and resets on process restart.

```csharp
public class CleanupJob : Job
{
    readonly IMyLocalDb db;

    public CleanupJob(ILogger<CleanupJob> logger, IMyLocalDb db) : base(logger)
    {
        this.db = db;
        this.MinimumTime = TimeSpan.FromHours(6);
    }

    protected override Task RunJob(CancellationToken cancelToken)
        => this.db.PurgeOldRecords(cancelToken);
}
```

## User-Initiated Jobs

Some work isn't periodic at all: the user taps **Export**, **Render** or **Sync now** and waits for it. That work should keep running when they switch apps, with progress the OS shows for you. Implement `IUserInitiatedJob` and start it with `RunUserInitiated`:

```csharp
using Shiny.Jobs;

public class ExportVideoJob(IVideoExporter exporter) : IUserInitiatedJob
{
    public async Task Run(IUserInitiatedJobContext context, CancellationToken cancelToken)
    {
        var frames = exporter.FrameCount;
        for (var i = 0; i < frames; i++)
        {
            cancelToken.ThrowIfCancellationRequested();
            await exporter.RenderFrame(i, cancelToken);
            context.ReportProgress(i + 1, frames);
        }
        context.UpdateText("Export complete", exporter.OutputName);
    }
}
```

```csharp
// from a button handler - the app must be in the foreground
var result = await jobManager.RunUserInitiated<ExportVideoJob>(
    new UserInitiatedJobRequest("export-video", "Exporting video", "Preparing…")
);

if (!result.Success)
    logger.LogWarning(result.Exception, "The export failed or was stopped");
```

There is nothing to register for the job itself: it is created for each run with constructor injection, and disposed afterwards if it implements `IDisposable`. The job manager has to be registered - `AddJob<T>()` does it, or call `services.AddUserInitiatedJobs()` in an app with no scheduled jobs.

| Platform | How it runs | `IsUserInitiatedSupported` |
|----------|-------------|----------------------------|
| iOS 26+ | A `BGContinuedProcessingTask` with the system's progress UI. Expiration (the user stopping it, or iOS reclaiming resources) cancels the token | `true` (needs the Info.plist entry below) |
| iOS < 26, Mac Catalyst, tvOS | In process, inside `UIApplication.BeginBackgroundTask` - roughly 30 seconds once backgrounded | `false` |
| Android 14+ | A user-initiated job (`JobInfo.Builder.setUserInitiated`) with its own progress notification. Stopping it from Task Manager cancels the token | `true` |
| Android 8 - 13 | In process, while a foreground service keeps the app in the foreground | `false` |
| Windows, Linux, macOS, Blazor, plain .NET | In process, no system UI | `false` |

Things to know:

- **Tell a user stop from an OS stop.** When the token fires, `context.IsStoppedByUser` is `true` if the user stopped the job from the system UI - abandon the work - and `false` if the OS took its time back or the caller cancelled - keep it for later. Android 14+ reports it from the stop reason (`USER`). On iOS 26+ it is set when the continued processing task expires and `ReportProgress` moved `completed` forward within the last 10 seconds: iOS doesn't say who ended it, but while the job keeps reporting progress, that is almost always the user. An expiry without recent progress counts as the system's, so report real, advancing progress. Jobs run in process never see it.
- **Know what this run got.** `IsUserInitiatedSupported` says what the platform can do. `context.IsSystemSupervised` says what this run actually got: `true` when the OS runs it with its own progress UI (an iOS 26+ `BGContinuedProcessingTask`, an Android 14+ JobScheduler job), and `false` when it runs in process. On iOS 26 that includes the simulator and devices with Background App Refresh turned off, where iOS reports continued processing as unavailable.
- **Start it from the foreground.** iOS and Android only accept the request from a visible app, so `RunUserInitiated` throws `InvalidOperationException` otherwise. It also throws when the same `Identifier` is already running, or when iOS has no room and `Strategy` is `UserInitiatedSubmitStrategy.Fail` (use `Queue` to let iOS start it later). Anything that goes wrong *inside* the job, cancellation included, comes back as the `JobRunResult`.
- **`Identifier`** takes letters, digits, `.`, `-` and `_` only. `Title` must not be empty.
- **Report progress often.** iOS expires a continued processing task that stops reporting. `ReportProgress(completed, total)` clamps `completed` to `0..total`, and a `total` of 0 shows indeterminate progress. Android notification updates are rate limited for you.
- **`RequiresNetwork: true`** puts a network constraint on the Android job. Android 14 insists on one for every user-initiated job, so Shiny adds it even when you don't ask, if the OS rejects the job without it. A job that loses its network isn't cancelled: the run continues, and Android restarts the job when the network returns.

### iOS setup

Add `<your bundle id>.userjob.*` to `BGTaskSchedulerPermittedIdentifiers`. iOS only accepts continued processing identifiers that start with the app's bundle ID, so for an app whose bundle ID is `com.mycompany.myapp` the entry is `com.mycompany.myapp.userjob.*`. Every request is submitted as `<bundle id>.userjob.<Identifier>`, and the one entry covers every request - [user-initiated HTTP transfers](/client/httptransfers/transfers/#user-initiated-transfers) included. No background mode is needed.

```xml
<key>BGTaskSchedulerPermittedIdentifiers</key>
<array>
    <!-- the four com.shiny.job* entries, if you also schedule jobs -->
    <string>com.mycompany.myapp.userjob.*</string>
</array>
```

Without it, iOS 26 runs the job in process inside `BeginBackgroundTask` and `IsUserInitiatedSupported` is `false`.

:::caution[Upgrading from 7.4.0]
7.4.0 documented `com.shiny.userjob.*`, which iOS refuses, so user-initiated jobs never ran as continued processing tasks. If you use user-initiated jobs or transfers, replace it with your bundle ID entry - when one runs in process because of the Info.plist, Shiny logs a warning naming the entry to add. Apps that don't use them need no change.
:::

On the iOS simulator, and on a device with Background App Refresh turned off, iOS reports continued processing as unavailable. The job then runs in process inside `BeginBackgroundTask`, as on older iOS.

### Android setup

Nothing. `Shiny.Jobs` adds `RUN_USER_INITIATED_JOBS` and `FOREGROUND_SERVICE` to your merged manifest. The foreground service used on Android 13 and lower has no `foregroundServiceType`, so it adds no Google Play foreground service declaration. Ask for `POST_NOTIFICATIONS` on Android 13+ if you want the progress notification to be visible; the job runs either way.

## Stateful Jobs

For jobs that need to persist state between runs, see [Stateful Services](../other/statefulservices).
