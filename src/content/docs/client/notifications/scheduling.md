---
title: Scheduling & Triggers
---

## Overview

Notifications can be triggered at a specific time, on a repeating schedule, or when the user enters a geographic area.

:::note
A notification can only have **one** trigger type. You cannot combine `ScheduleDate`, `RepeatInterval`, and `Geofence` on the same notification.

Sending a notification with the `Id` of one that is already scheduled or showing replaces it on every platform - the earlier one's alarm, repeat or geofence no longer fires.
:::

## Scheduled Notifications

Display a notification at a specific date and time.

```csharp
INotificationManager notifications; // injected

await notifications.Send(new Notification
{
    Title = "Reminder",
    Message = "Don't forget your meeting!",
    ScheduleDate = DateTimeOffset.Now.AddHours(1)
});

// Or using the extension method
await notifications.Send(
    "Reminder",
    "Don't forget your meeting!",
    scheduleDate: DateTime.Now.AddHours(1)
);
```

## Repeating Notifications

Use `IntervalTrigger` to create repeating notifications.

```csharp
// Repeat every 4 hours
await notifications.Send(new Notification
{
    Title = "Check In",
    Message = "Time for your health check-in",
    RepeatInterval = new IntervalTrigger
    {
        Interval = TimeSpan.FromHours(4)
    }
});

// Repeat at a specific time of day
await notifications.Send(new Notification
{
    Title = "Daily Digest",
    Message = "Your daily summary is ready",
    RepeatInterval = new IntervalTrigger
    {
        TimeOfDay = new TimeSpan(9, 0, 0)  // 9:00 AM
    }
});

// Repeat on a specific day and time
await notifications.Send(new Notification
{
    Title = "Weekly Report",
    Message = "Your weekly report is ready",
    RepeatInterval = new IntervalTrigger
    {
        DayOfWeek = DayOfWeek.Monday,
        TimeOfDay = new TimeSpan(8, 0, 0)  // Monday at 8:00 AM
    }
});
```

`TimeOfDay` is **local** time (the device time zone, DST-aware) on every platform, and fires today if that time is still ahead, otherwise on the next day (or the next matching `DayOfWeek`). Use either `Interval` or `TimeOfDay`, never both.

- **iOS / Mac Catalyst / macOS:** a repeating `Interval` must be at least 1 minute - `Send` throws `InvalidOperationException` otherwise.
- **Android:** scheduled and repeating notifications are re-armed after a reboot (the library declares `RECEIVE_BOOT_COMPLETED`), every time the app starts, and when exact alarm access is granted - so a force-stop or turning "Alarms & reminders" off doesn't stop them until the next reboot. Any that came due while the device was off are shown at boot.
- **Windows:** there is no repeating toast, so Shiny schedules the next 30 occurrences and tops them up each time the app starts - a short `Interval` runs out if the app is not opened.

:::note[Linux]
Linux has no OS-level scheduler, so repeating notifications fire from an in-process timer that checks every 30 seconds while the host is running - expect up to ~30 seconds of lateness. An `Interval` repeats every interval from the moment you call `Send` (or from `StartAt`). `TimeOfDay` is local time and fires today if that time is still ahead, otherwise on the next day (or the next matching `DayOfWeek`).
:::

### Monthly and Yearly

With `TimeOfDay`, set `DayOfMonth` (1-31) for a monthly repeat, and add `Month` (1-12) for a yearly one.

```csharp
// The 1st of every month at 9:00 AM
RepeatInterval = new IntervalTrigger
{
    DayOfMonth = 1,
    TimeOfDay = new TimeSpan(9, 0, 0)
}

// Every April 15 at 8:00 AM
RepeatInterval = new IntervalTrigger
{
    Month = 4,
    DayOfMonth = 15,
    TimeOfDay = new TimeSpan(8, 0, 0)
}
```

Months without that day are skipped (a `DayOfMonth = 31` rule fires seven times a year), as iOS and cron do.
`DayOfMonth` requires `TimeOfDay` and can't be combined with `DayOfWeek` or `Interval`; `Month` requires `DayOfMonth`,
and a month that never has the day (February 30) is rejected.

### StartAt and EndAt

`StartAt` and `EndAt` bound any repeat:

```csharp
// Every 8 hours, starting tomorrow at 6:00 AM, for two weeks
var start = DateTimeOffset.Now.Date.AddDays(1).AddHours(6);
RepeatInterval = new IntervalTrigger
{
    Interval = TimeSpan.FromHours(8),
    StartAt = start,
    EndAt = start.AddDays(14)
}
```

- With `Interval`, `StartAt` is the first fire, and every later one is a whole number of intervals after it - a late
  wake-up doesn't shift the rest. Without it, the interval counts from `Send`.
- With a time-of-day rule (daily, weekly, monthly, yearly), nothing fires before `StartAt`.
- Nothing fires after `EndAt`. Once the last occurrence has fired, the notification is no longer pending.
- `EndAt` must be in the future and after `StartAt`.

`IntervalTrigger.GetNextOccurrence()` returns the next fire time, or `null` once the trigger is finished.
`CalculateNextAlarm()` still exists but throws after `EndAt`, so prefer `GetNextOccurrence()`.

### Occurrence Expansion

Each platform repeats what it can natively and schedules the rest one occurrence at a time:

| Platform | Monthly / yearly | `StartAt` / `EndAt` |
|---|---|---|
| Android | Next alarm computed each time it fires | Same |
| iOS / Mac Catalyst / macOS | Native repeating calendar trigger when open-ended | **Occurrence expansion** (below) |
| Windows | Within the 30 occurrences scheduled ahead | Same |
| Linux | In-process timer | Same |

On Apple platforms a trigger with `EndAt`, an `Interval` anchored with `StartAt`, or a calendar rule with a future
`StartAt` can't be expressed as one repeating request. Shiny schedules the next occurrences as individual requests -
`MaxExpandedOccurrences` of them, 16 by default - and tops them up when the app starts, becomes active, receives a
notification in the foreground or the user taps one. `GetPendingNotifications` still shows one entry per notification.

:::caution[Expanded repeats stop if the app is never opened]
The top-up needs the app to run. If the user never opens it, an expanded repeat stops after the occurrences already
scheduled. iOS also allows only **64 pending requests per app**, counted across every notification - Shiny logs a
warning when it has to schedule fewer. Raise or lower the look-ahead with the configuration:

```csharp
#if IOS || MACCATALYST
services.AddNotifications<MyNotificationDelegate>(new IosConfiguration { MaxExpandedOccurrences = 32 });
#elif MACOS
services.AddSingleton(new MacConfiguration { MaxExpandedOccurrences = 32 });   // before AddNotifications
services.AddNotifications<MyNotificationDelegate>();
#endif
```
:::

## Geofence Notifications

Trigger a notification when the user enters or leaves a geographic area. Requires `AccessRequestFlags.LocationAware`. Geofence notifications work on iOS and Android only - Mac Catalyst, macOS and Windows have no location trigger, so `Send` throws `NotSupportedException` there.

```csharp
// First, request location-aware access
await notifications.RequestAccess(
    AccessRequestFlags.Notification | AccessRequestFlags.LocationAware
);

await notifications.Send(new Notification
{
    Title = "Welcome!",
    Message = "You've arrived at the store",
    Geofence = new GeofenceTrigger
    {
        Center = new Position(43.6532, -79.3832),  // latitude, longitude
        Radius = Distance.FromMeters(200),
        Repeat = false  // Fire only once
    }
});
```

### Exit and Expiry

```csharp
Geofence = new GeofenceTrigger
{
    Center = new Position(43.6532, -79.3832),
    Radius = Distance.FromMeters(200),
    NotifyOnEntry = false,                        // default true
    NotifyOnExit = true,                          // default false
    ExpiresAt = DateTimeOffset.Now.AddDays(7),    // stop watching after a week
    Repeat = true
}
```

At least one of `NotifyOnEntry` / `NotifyOnExit` must be set, and `ExpiresAt` must be in the future - `Send` throws
otherwise.

| | Android | iOS |
|---|---|---|
| `NotifyOnExit` | Fires on leaving the region | `CLCircularRegion.NotifyOnExit` |
| `ExpiresAt` | Monitoring stops; checked when the geofence fires and at start / boot, so an expired trigger never shows | **Best effort**: iOS has no expiring location trigger, so it is removed the next time the app is active and can still fire until then |

## iOS Time Sensitive Notifications

For time-critical notifications on iOS, request the `TimeSensitivity` flag.

:::warning
Time Sensitive notifications require the **Time Sensitive Notifications** entitlement in your Apple Developer account and proper provisioning profile configuration.
:::

```csharp
var access = await notifications.RequestAccess(
    AccessRequestFlags.Notification | AccessRequestFlags.TimeSensitivity
);
```

## Android Exact Alarms

Scheduled notifications on Android are delivered through the OS `AlarmManager`. Since Android 12 (API 31), firing an alarm at an **exact** time requires the special-access exact alarm permission. Without it, calling for an exact alarm throws a `SecurityException` - which previously meant your scheduled notification was silently dropped and never appeared.

Shiny now degrades gracefully: if exact alarm access has **not** been granted, the notification is scheduled as an **inexact** alarm instead. It will still fire, but the OS may batch or delay it slightly to save power. A warning is logged so you can see this happen during development.

To get exact, on-time delivery, request the `TimeSensitivity` flag. On Android this checks `AlarmManager.CanScheduleExactAlarms()` and, when needed, sends the user to the system settings screen to grant exact alarm access:

```csharp
var access = await notifications.RequestAccess(
    AccessRequestFlags.Notification | AccessRequestFlags.TimeSensitivity
);
```

Declare the matching permission in your `AndroidManifest.xml`. There are two valid setups - pick **one** based on what kind of app you ship.

**Most apps** (notifications are a feature, not the core purpose) - declare `SCHEDULE_EXACT_ALARM` on **all** API levels so the `TimeSensitivity` settings prompt can grant it:

```xml
<uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />
```

On API 31-32 this is auto-granted; on API 33+ it is user-grantable through the "Alarms & reminders" settings screen that `TimeSensitivity` navigates to.

**Genuine alarm-clock / reminder apps** (core function is alarms, timers, or calendar reminders) - cap `SCHEDULE_EXACT_ALARM` at API 32 and add `USE_EXACT_ALARM`, which is auto-granted and non-revocable on API 33+ without sending the user to settings:

```xml
<uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" android:maxSdkVersion="32" />
<uses-permission android:name="android.permission.USE_EXACT_ALARM" />
```

:::caution
Do **not** cap `SCHEDULE_EXACT_ALARM` with `android:maxSdkVersion="32"` *unless* you also declare `USE_EXACT_ALARM`. If you do, your app has **no** exact-alarm permission on Android 13+ (API 33+): `CanScheduleExactAlarms()` returns `false`, the "Alarms & reminders" toggle appears **greyed out and unchecked** (the user cannot enable it), and every scheduled notification silently uses the delayed inexact fallback.
:::

:::note
`USE_EXACT_ALARM` is restricted by Google Play to apps whose core function is alarms, timers, or calendar reminders. If your app does not qualify, use the first (uncapped `SCHEDULE_EXACT_ALARM`) setup and rely on the `TimeSensitivity` settings prompt or the inexact fallback.
:::

### Alarm Modes

`AndroidNotification.AlarmMode` picks the `AlarmManager` call for a scheduled or repeating notification:

| `AndroidAlarmMode` | `AlarmManager` | Exact alarm access |
|---|---|---|
| `Auto` (default) | `setExactAndAllowWhileIdle` when granted, otherwise `setAndAllowWhileIdle` (the behavior above) | Optional |
| `Inexact` | `set` - batched, deferred while the device dozes | No |
| `InexactAllowWhileIdle` | `setAndAllowWhileIdle` | No |
| `Exact` | `setExact` - deferred while dozing | Yes |
| `ExactAllowWhileIdle` | `setExactAndAllowWhileIdle` | Yes |
| `AlarmClock` | `setAlarmClock` - a user-visible alarm in the status bar and lock screen, exempt from doze | Yes |

An exact mode without exact alarm access falls back to `Auto`, with a warning. `WakeDevice` (default `true`) uses
`RTC_WAKEUP`; `false` uses `RTC` and waits for the device to wake. `MaxDeliveryDelay` drops a notification whose alarm
fires later than its schedule date plus that delay (the device was off, dozing or force-stopped) - logged, and a
repeating one moves to its next occurrence.

```csharp
#if ANDROID
await notifications.Send(new AndroidNotification
{
    Title = "Wake up",
    Message = "07:00",
    ScheduleDate = tomorrowAt7,
    AlarmMode = AndroidAlarmMode.AlarmClock,
    MaxDeliveryDelay = TimeSpan.FromMinutes(10)
});
#endif
```
