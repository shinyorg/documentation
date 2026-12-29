---
title: Platform Specific
---

## Overview

Shiny provides platform-specific notification and channel classes that extend the base types with additional capabilities. Use `AndroidNotification` / `AndroidChannel` on Android and `AppleNotification` / `AppleChannel` on iOS for full platform control.

## AndroidNotification

Extends `Notification` with Android-specific display and behavior options.

```csharp
await notifications.Send(new AndroidNotification
{
    Title = "Download Complete",
    Message = "Your file has been downloaded",
    Channel = "downloads",
    AutoCancel = true,
    UseBigTextStyle = true,
    SmallIconResourceName = "ic_download",
    LargeIconResourceName = "ic_download_large",
    ColorResourceName = "colorPrimary",
    Category = "progress"
});
```

### Properties

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `AutoCancel` | `bool` | `true` | Dismiss notification when tapped |
| `OnGoing` | `bool` | `false` | Persistent notification that cannot be swiped away |
| `UseBigTextStyle` | `bool` | `false` | Use expanded text style for long messages |
| `SmallIconResourceName` | `string?` | `null` | Android resource name for the small icon |
| `LargeIconResourceName` | `string?` | `null` | Android resource name for the large icon |
| `ColorResourceName` | `string?` | `null` | Android resource name for the accent color |
| `Category` | `string?` | `null` | Notification category (e.g. `"alarm"`, `"email"`, `"progress"`) |
| `Ticker` | `string?` | `null` | Ticker text shown briefly in the status bar |
| `LaunchActivityType` | `Type?` | `null` | Specific activity to launch when tapped. `null` uses the `AndroidConfiguration` value. For a scheduled, repeating or geofence notification it is stored by its Java class name and opened when the notification fires |
| `LaunchActivityFlags` | `ActivityFlags?` | `null` | Intent flags for the launch activity. `null` uses the `AndroidConfiguration` value |
| `LaunchAppOnTap` | `bool` | `true` | `false`: a tap goes to Shiny's broadcast receiver instead of opening the app - `OnEntry` still runs, in the background |
| `Progress` | `AndroidProgress?` | `null` | A progress bar - `new AndroidProgress(Max, Current, Indeterminate = false)` ([Progress](#progress-notifications)) |
| `FullScreenIntent` | `bool` | `false` | Launch the activity full screen on a locked or idle device ([Full-screen intents](#full-screen-intents)) |
| `UsesChronometer` | `bool` | `false` | Show a running timer from `When` (or the post time) instead of the time |
| `ChronometerCountDown` | `bool` | `false` | With `UsesChronometer`, count down to `When` (Android 7+) |
| `When` | `DateTimeOffset?` | `null` | The time shown on the notification and the chronometer base; `null` uses the post time |
| `ShowWhen` | `bool` | `true` | Show the time |
| `Colorized` | `bool` | `false` | Fill the background with `ColorResourceName` (Android honours it for foreground-service and media notifications) |
| `InboxLines` | `List<string>?` | `null` | Show the lines as an `InboxStyle` notification |
| `Visibility` | `NotificationVisibility?` | `null` | How it shows on a secure lock screen; `null` uses the channel's |
| `Tag` | `string?` | `null` | The Android tag - posted and cancelled as (tag, id); Shiny still treats it as its own |
| `OnlyAlertOnce` | `bool` | `false` | Sound and vibrate only the first time, not when re-posted with the same id |
| `ShortcutId` | `string?` | `null` | A published shortcut the notification belongs to. Ignored for a conversation (`Sender`), which publishes its own |
| `AlarmMode` | `AndroidAlarmMode` | `Auto` | How `AlarmManager` schedules it ([Alarm modes](/client/notifications/scheduling/#alarm-modes)) |
| `WakeDevice` | `bool` | `true` | `RTC_WAKEUP` when the alarm fires; `false` uses `RTC` |
| `MaxDeliveryDelay` | `TimeSpan?` | `null` | Drop a scheduled notification whose alarm fires later than its schedule date plus this |

When more than one style applies, the precedence is `Sender` (MessagingStyle), then an image (BigPictureStyle), then
`InboxLines`, then `UseBigTextStyle`; the ignored one is logged. `Notification.Subtitle` becomes the sub-text, `ExpiresAfter` the timeout,
and `Notification.Sound` is ignored (the channel owns the sound).

:::tip
Use `OnGoing = true` for notifications that represent ongoing tasks like music playback or active downloads. The user won't be able to swipe them away.
:::

### Progress notifications

Show a progress bar with `Progress`, then move it with the `UpdateProgress` extension:

```csharp
#if ANDROID
await notifications.Send(new AndroidNotification
{
    Id = 20,
    Title = "Uploading",
    Message = "holiday.mp4",
    OnGoing = true,
    OnlyAlertOnce = true,
    Progress = new AndroidProgress(Max: 100, Current: 0)
});

await notifications.UpdateProgress(20, current: 45);            // max: null keeps the notification's Max
await notifications.UpdateProgress(20, current: 3, max: 10);
#endif
```

A notification that is showing is re-posted quietly (alerting only once) from what is on screen. For a pending one the
progress is stored and used when it fires. `Indeterminate: true` shows an animated bar and ignores `Max` / `Current`.

### Foreground service

`StartForeground` starts a foreground service that shows an `AndroidNotification` as its ongoing notification, keeping
the app running in the background until `StopForeground`:

```csharp
#if ANDROID
await notifications.StartForeground(
    new AndroidNotification
    {
        Id = 30,
        Title = "Syncing",
        Message = "Starting...",
        Progress = new AndroidProgress(100, 0, Indeterminate: true)
    },
    Android.Content.PM.ForegroundService.TypeDataSync
);

// update it with UpdateProgress, or by sending the same Id again
await notifications.UpdateProgress(30, current: 60);

notifications.StopForeground();                         // removeNotification: false leaves it as an ordinary notification
#endif
```

On Android 10+ the app manifest must declare Shiny's service with the type you pass, plus the matching permission:

```xml
<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE_DATA_SYNC" />

<application>
    <service android:name="com.shiny.notifications.ShinyNotificationForegroundService"
             android:foregroundServiceType="dataSync"
             android:exported="false" />
</application>
```

Before starting the service, `StartForeground` checks that the manifest declares `FOREGROUND_SERVICE` (Shiny adds it),
that the service's declared `foregroundServiceType` covers the type you pass, that the type is not `None` on Android 14+,
and that each type's `FOREGROUND_SERVICE_*` permission is declared. When a check fails, or Android refuses the start
(for example from the background on Android 12+), it throws an `InvalidOperationException` carrying the reason.

On Android 15, `dataSync` and `mediaProcessing` services may run for 6 hours a day. Shiny stops the service when Android
reports the timeout; pick another type for longer work. The service notification does not go through `OnPresenting` or
`OnReceived`.

### Full-screen intents

`FullScreenIntent = true` launches your activity full screen when the notification arrives on a locked or idle device -
an alarm or incoming-call screen. It also sets high priority and, when `Category` is empty, the alarm category.

```csharp
#if ANDROID
await notifications.RequestAccess(AccessRequestFlags.Notification | AccessRequestFlags.FullScreenIntent);

await notifications.Send(new AndroidNotification
{
    Title = "Alarm",
    Message = "07:00",
    Channel = "alarms",
    ScheduleDate = tomorrowAt7,
    FullScreenIntent = true,
    AlarmMode = AndroidAlarmMode.AlarmClock
});
#endif
```

The app must declare the permission itself (Shiny doesn't add it):

```xml
<uses-permission android:name="android.permission.USE_FULL_SCREEN_INTENT" />
```

On Android 14+ the user must also allow it - `AccessRequestFlags.FullScreenIntent` opens that settings screen, and
`GetAccessStatus().FullScreenIntent` reports it. Without the permission the notification is posted as a normal heads-up
with a warning. The full-screen launch is not reported as a tap: the activity receives the notification id as the
`ShinyFullScreenNotificationId` int extra (`AndroidNotificationProcessor.IntentFullScreenNotificationIdKey`).

`AccessRequestFlags.DoNotDisturbAccess` works the same way: declare
`<uses-permission android:name="android.permission.ACCESS_NOTIFICATION_POLICY" />` and request the flag to open the
Do Not Disturb access screen.

## AndroidConfiguration

App-wide Android options: how a notification tap launches your app, group summaries and communication
(MessagingStyle) notifications. Register it alongside the notification services; any `AndroidNotification` can still
override the launch values for a single send.

```csharp
#if ANDROID
services.AddNotifications<MyNotificationDelegate>(new AndroidConfiguration
{
    LaunchActivityFlags = ActivityFlags.NewTask | ActivityFlags.ClearTop | ActivityFlags.SingleTop,
    GroupSummaryTextFormat = "{0} new messages",
    MessagingUserDisplayName = "Me"
});
#endif
```

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `LaunchActivityFlags` | `ActivityFlags` | `NewTask \| ClearTask` | Intent flags applied to the activity launched on tap |
| `LaunchActivityType` | `Type?` | `null` | Activity to launch on tap; `null` uses the package's launcher activity |
| `AutoGroupSummary` | `bool` | `true` | Post, update and remove a summary notification for each `Thread` with two or more notifications on screen ([Grouping](/client/notifications/sending/#grouping-and-android-group-summaries)) |
| `GroupSummaryTextFormat` | `string` | `"{0} new notifications"` | The summary's title; `{0}` is the number of notifications. Set it from your resources to localize it |
| `GroupSummaryMaxLines` | `int` | `5` | How many notifications the summary lists, newest first |
| `MessagingUserDisplayName` | `string` | `"You"` | The name a [communication notification](/client/notifications/sending/#communication-notifications) gives the user's own replies |
| `AppendRepliesToConversation` | `bool` | `true` | A text reply to a communication notification joins its conversation instead of removing the notification |

### Tapping opens a new copy of the app

The default `NewTask | ClearTask` routes the tap through a `TaskStackBuilder` that clears the app's existing task and starts the activity fresh. If your app is already running, the live activity is destroyed and the app cold starts - splash screen, lost page state, and a second entry in Recents.

To have the tap resume what is already running instead, declare your activity `LaunchMode.SingleTop`:

```csharp
[Activity(
    Theme = "@style/Maui.SplashTheme",
    MainLauncher = true,
    LaunchMode = LaunchMode.SingleTop,
    ConfigurationChanges = ...)]
public class MainActivity : MauiAppCompatActivity { }
```

and register these flags:

```csharp
services.AddNotifications<MyNotificationDelegate>(new AndroidConfiguration
{
    LaunchActivityFlags = ActivityFlags.NewTask | ActivityFlags.ClearTop | ActivityFlags.SingleTop
});
```

The tap now brings the existing task forward and the payload arrives through `OnNewIntent`, which `UseShiny()` already forwards to Shiny's notification processor - so `INotificationDelegate.OnEntry` fires exactly as before.

## AndroidChannel

Extends `Channel` with Android notification channel settings. These map directly to Android's [NotificationChannel](https://developer.android.com/reference/android/app/NotificationChannel) API.

```csharp
notifications.AddChannel(new AndroidChannel
{
    Identifier = "alerts",
    Description = "Important alerts",
    Importance = ChannelImportance.High,
    EnableVibration = true,
    EnableLights = true,
    ShowBadge = true,
    BypassDnd = false,
    LockscreenVisibility = NotificationVisibility.Public
});
```

### Properties

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `AllowBubbles` | `bool?` | `null` | Allow bubble notifications (Android 10+, ignored on older versions) |
| `ShowBadge` | `bool?` | `null` | Show badge on app icon for this channel |
| `EnableLights` | `bool?` | `null` | Enable LED indicator |
| `EnableVibration` | `bool?` | `null` | Enable vibration |
| `BypassDnd` | `bool?` | `null` | Bypass Do Not Disturb mode |
| `LockscreenVisibility` | `NotificationVisibility?` | `null` | Visibility on the lock screen |
| `VibrationPattern` | `long[]?` | `null` | Off/on durations in milliseconds, starting with a delay - also turns vibration on |
| `LightColorResourceName` | `string?` | `null` | A color resource for the notification light - also turns the light on |
| `AudioUsage` | `AudioUsageKind?` | `null` | The audio usage the channel's sound plays as; `null` is `Alarm` for a `Critical` channel, otherwise `Notification` |
| `Group` | `string?` | `null` | The channel group (`AddChannelGroup`) it is listed under in the system settings |
| `RecreateOnChange` | `bool` | `false` | Recreate the Android channel when its fixed settings change ([RecreateOnChange](/client/notifications/channels/#recreateonchange)) |

### Channel groups

```csharp
notifications.AddChannelGroup(new AndroidChannelGroup("work", "Work", "Work accounts")); // Description: Android 9+
IList<AndroidChannelGroup> groups = notifications.GetChannelGroups();
notifications.RemoveChannelGroup("work");   // Android deletes the group's channels; Shiny removes them too
```

### NotificationVisibility

| Value | Description |
|-------|-------------|
| `Public` | Full notification content shown on lock screen |
| `Private` | Icon shown but content hidden on lock screen |
| `Secret` | Notification not shown on lock screen at all |

:::caution
Android notification channels are immutable after creation. Once a channel is created with certain settings, the user controls those settings. Your app cannot programmatically change channel behavior after initial creation. To apply new settings, create a new channel with a different identifier, or set `RecreateOnChange` and let Shiny do it.
:::

## AppleNotification

Extends `Notification` with iOS-specific features including interruption levels, media attachments, thumbnails and
relevance scoring.

```csharp
await notifications.Send(new AppleNotification
{
    Title = "New Photo",
    Subtitle = "From John",              // now a base Notification property
    Message = "Check out this sunset!",
    Channel = "photos",
    ImageUri = "https://cdn.example.com/sunset.jpg",
    ThumbnailClippingRect = new AppleClipRect(0.25, 0.25, 0.5, 0.5),
    RelevanceScore = 0.8,
    TargetContentIdentifier = "photo-123",
    FilterCriteria = "photos"
});
```

### Properties

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `RelevanceScore` | `double` | `0.0` | Relevance score (0.0 to 1.0) for notification summary ranking |
| `FilterCriteria` | `string?` | `null` | Criteria for filtering in Notification Service Extensions |
| `TargetContentIdentifier` | `string?` | `null` | Identifier for the content the notification references |
| `Attachments` | `UNNotificationAttachment[]?` | `null` | Media attachments (images, audio, video). Not persisted - occurrences scheduled later for an expanded repeat don't carry them |
| `InterruptionLevel` | `UNNotificationInterruptionLevel?` | `null` | Overrides the level mapped from the channel's importance |
| `CriticalSoundVolume` | `float?` | `null` | Volume (0-1) of a critical alert's sound - only when the notification is critical and critical alerts are authorized |
| `HideThumbnail` | `bool?` | `null` | Hide the image attachment's thumbnail in the collapsed notification |
| `ThumbnailClippingRect` | `AppleClipRect?` | `null` | The part of the image used for the thumbnail, as a unit rectangle (0-1 on each axis) |

:::caution[Subtitle moved]
`AppleNotification.Subtitle` is gone - `Subtitle` is now on the base `Notification` and works on every platform. Source
that sets it on an `AppleNotification` compiles unchanged; assemblies compiled against the old property must be rebuilt.
:::

### Interruption level and critical alerts

```csharp
await notifications.Send(new AppleNotification
{
    Title = "Tornado warning",
    Message = "Take shelter now",
    InterruptionLevel = UNNotificationInterruptionLevel.Critical2,
    CriticalSoundVolume = 0.8f
});
```

:::warning[Use the `*2` members]
Use `Active2`, `Passive2`, `TimeSensitive2` and `Critical2`. The binding's original `UNNotificationInterruptionLevel`
members carry the wrong native values.
:::

Without `InterruptionLevel` the channel decides: `Low` is Passive, `High` Time Sensitive, `Critical` Critical, anything
else Active. Until 7.5, a `Critical` channel was delivered as Active because of those wrong values. Time Sensitive
needs the Time Sensitive Notifications entitlement; Critical needs the Critical Alerts entitlement and
`UNAuthorizationOptions.CriticalAlert` in `IosConfiguration`. A `Presentation` without `Banner` becomes Passive unless
`InterruptionLevel` is set.
:::note
`RelevanceScore` is used by iOS to rank notifications in the notification summary (Focus modes). Higher values (closer to 1.0) are more likely to be featured.
:::

## AppleChannel

Extends `Channel` with iOS-specific category options.

```csharp
notifications.AddChannel(new AppleChannel
{
    Identifier = "messages",
    Description = "Chat messages",
    Importance = ChannelImportance.High,
    IntentIdentifiers = new[] { "INSendMessageIntent" },
    CategoryOptions = UNNotificationCategoryOptions.CustomDismissAction
});
```

### Properties

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `IntentIdentifiers` | `string[]?` | `null` | SiriKit intent identifiers for this category |
| `CategoryOptions` | `UNNotificationCategoryOptions` | `None` | Category behavior options |

### UNNotificationCategoryOptions

| Value | Description |
|-------|-------------|
| `None` | No special behavior |
| `CustomDismissAction` | Send dismiss actions to your app. Shiny now adds it to every category so dismissals reach `OnDismissed` |
| `AllowInCarPlay` | Show notifications in CarPlay |
| `HiddenPreviewsShowTitle` | Show title even when previews are hidden |
| `HiddenPreviewsShowSubtitle` | Show subtitle even when previews are hidden |
| `AllowAnnouncement` | Allow Siri to announce notifications |

## Cross-Platform Usage

Use `#if` directives to provide platform-specific configuration while keeping shared logic.

```csharp
Notification notification;

#if ANDROID
notification = new AndroidNotification
{
    Title = "Update Available",
    Message = "A new version is ready to install",
    Channel = "updates",
    SmallIconResourceName = "ic_update",
    UseBigTextStyle = true
};
#elif IOS
notification = new AppleNotification
{
    Title = "Update Available",
    Subtitle = "Version 2.0",
    Message = "A new version is ready to install",
    Channel = "updates",
    RelevanceScore = 0.5
};
#else
notification = new Notification
{
    Title = "Update Available",
    Message = "A new version is ready to install",
    Channel = "updates"
};
#endif

await notifications.Send(notification);
```
