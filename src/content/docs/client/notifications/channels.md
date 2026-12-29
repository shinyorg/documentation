---
title: Channels
---

## Overview

Channels group notifications by type and control their behavior (sound, importance, actions). On Android, channels map directly to system notification channels. On iOS, Shiny manages channels internally.

## Channel Properties

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `Identifier` | `string` | required | Unique channel ID |
| `Description` | `string?` | `null` | Human-readable description |
| `Importance` | `ChannelImportance` | `Normal` | Priority level |
| `Sound` | `ChannelSound` | `Default` | Sound setting |
| `CustomSoundPath` | `string?` | `null` | Path for custom sounds |
| `Actions` | `List<ChannelAction>` | empty | Action buttons |

## Default Channel

Shiny provides a built-in default channel.

```csharp
var defaultChannel = Channel.Default;
// Identifier: "Notifications", Importance: Low
```

## Creating Channels

```csharp
INotificationManager notifications; // injected

// Simple channel
notifications.AddChannel(new Channel
{
    Identifier = "orders",
    Description = "Order notifications",
    Importance = ChannelImportance.High,
    Sound = ChannelSound.Default
});

// Channel with action buttons
var channel = Channel.Create("messages",
    ChannelAction.Create("reply", "Reply", ChannelActionType.TextReply),
    ChannelAction.Create("dismiss", "Dismiss", ChannelActionType.Destructive)
);
notifications.AddChannel(channel);
```

## ChannelImportance

| Value | Description | Apple interruption level |
|-------|-------------|---|
| `Low` | No sound, minimal visual | Passive |
| `Normal` | Default sound and visual | Active |
| `High` | Sound, may peek on screen | Time Sensitive |
| `Critical` | Urgent, may override DND | Critical |

On Apple platforms, `AppleNotification.InterruptionLevel` overrides this mapping for one notification
([AppleNotification](/client/notifications/platform/#applenotification)). Before 7.5, `Critical` channels were
delivered as Active because of wrong enum values in the binding.

## ChannelSound

| Value | Description |
|-------|-------------|
| `None` | Silent |
| `Default` | System default sound |
| `High` | High-priority sound |
| `Custom` | Custom sound file (set `CustomSoundPath`) |

On Android, a `CustomSoundPath` that is a real file (rather than a raw resource name) is copied into Shiny's own folder
and served to the system through Shiny's content provider (`content://`), with read access granted to the system UI.
No manifest change is needed. Earlier versions handed the channel a `file://` URI that the system couldn't read.
To play a different sound for a single notification, see
[Per-notification sound](/client/notifications/sending/#per-notification-sound) (not on Android, where the channel
owns the sound).

## Channel Actions

Action buttons appear on the notification, allowing quick interaction.

```csharp
// Text reply action
ChannelAction.Create("reply", "Reply", ChannelActionType.TextReply);

// Destructive action (red on iOS)
ChannelAction.Create("delete", "Delete", ChannelActionType.Destructive);

// Opens the app
ChannelAction.Create("open", "View", ChannelActionType.OpenApp);

// Default (no special behavior)
ChannelAction.Create("ack", "OK", ChannelActionType.None);
```

### Icons and reply options

```csharp
notifications.AddChannel(new Channel
{
    Identifier = "chat",
    Actions =
    {
        new ChannelAction
        {
            Identifier = "reply",
            Title = "Reply",
            ActionType = ChannelActionType.TextReply,
            Icon = "arrowshape.turn.up.left",              // see the table below
            TextInputPlaceholder = "Write a message",
            TextInputButtonTitle = "Send",
            ReplyChoices = ["On my way", "Running late"],
            AllowFreeFormInput = true
        },
        new ChannelAction { Identifier = "mute", Title = "Mute", Icon = "bell.slash" }
    }
});
```

| Property | Android | iOS / Mac Catalyst / macOS | Windows | Linux |
|---|---|---|---|---|
| `Icon` | A drawable resource name (falls back to a drawable named like the `Identifier`) | iOS 15 / macOS 12+: an SF Symbol name, or `asset:<name>` for a template image in the asset catalog | An image path (the `imageUri` attribute) | Ignored |
| `TextInputPlaceholder` | The `RemoteInput` label | The reply field's placeholder | The input's placeholder | - |
| `TextInputButtonTitle` | - | The send button's title | - | - |
| `ReplyChoices` | `RemoteInput` choices (also smart replies on Wear OS and Android Auto) | Ignored | Ignored | Ignored |
| `AllowFreeFormInput` | `false` allows only `ReplyChoices` (ignored, with a log, when there are none) | - | - | - |

`TextInputPlaceholder` and `TextInputButtonTitle` default to the action's `Title`. A chosen reply arrives in
`NotificationResponse.Text`, like a typed one. Text replies aren't supported on Linux.

### Requiring an unlock

An action runs straight from the lock screen by default. For an action with a real-world effect, such as "Close Garage" or "Disarm", set `RequiresUnlock`. The user has to unlock the device before the action reaches your `INotificationDelegate`, and the app is not brought to the foreground. It combines with any action type.

```csharp
var channel = Channel.Create("garage",
    ChannelAction.Create("close", "Close Garage", ChannelActionType.None, requiresUnlock: true),
    ChannelAction.Create("ignore", "Ignore")
);
notifications.AddChannel(channel);
```

| Platform | Behavior |
|----------|----------|
| iOS / Mac Catalyst / macOS | `UNNotificationActionOptions.AuthenticationRequired` |
| Android 12+ (API 31) | `NotificationCompat.Action.Builder.setAuthenticationRequired(true)` |
| Android 11 and below | Not supported - the action runs without prompting |
| Windows / Linux | Ignored |

:::caution
On Android 11 and below the action still runs from a locked device. If it must never run while the device is locked, check for that in your delegate.
:::

## Managing Channels

```csharp
// Get a specific channel
var channel = notifications.GetChannel("orders");

// Get all channels
var channels = notifications.GetChannels();

// Remove a channel
notifications.RemoveChannel("orders");

// Clear all channels
notifications.ClearChannels();
```

:::caution
On Android, once a channel is created with a certain importance level, the user controls it. Your app cannot programmatically change the importance after creation - unless you opt into `AndroidChannel.RecreateOnChange` (below).
:::

## Android Channel Options

`AndroidChannel` adds vibration patterns, lights, the audio usage and channel groups. The full property list is on
[Platform Specific](/client/notifications/platform/#androidchannel).

```csharp
#if ANDROID
notifications.AddChannelGroup(new AndroidChannelGroup("work", "Work", "Notifications from work accounts"));

notifications.AddChannel(new AndroidChannel
{
    Identifier = "work-alarms",
    Description = "Pager alerts",
    Group = "work",                                   // listed under "Work" in the system settings
    Importance = ChannelImportance.Critical,
    VibrationPattern = [0, 500, 250, 500],            // delay, on, off, on... (ms) - turns vibration on
    LightColorResourceName = "alert_red",             // a color resource - turns the light on
    AudioUsage = Android.Media.AudioUsageKind.Alarm,  // null: Alarm for Critical, otherwise Notification
    RecreateOnChange = true
});

var groups = notifications.GetChannelGroups();        // what Android has for the app
notifications.RemoveChannelGroup("work");             // Android deletes its channels too - Shiny drops them as well
#endif
```

### RecreateOnChange

Android fixes a channel's sound, vibration, lights, importance and audio usage when the channel is first created, and
ignores later changes. With `RecreateOnChange = true`, adding the channel again with different values deletes the
Android channel and creates a new one with the id `<Identifier>.<hash>`. Shiny keeps using your `Identifier` everywhere
(sending, `GetChannel`, `OpenSettings`), so nothing else changes in your code.

:::caution
Recreating a channel throws away the user's own settings for it, and Android's settings screen shows a count of deleted
channels. Channels created before 7.5 start recreating from their next change.
:::
