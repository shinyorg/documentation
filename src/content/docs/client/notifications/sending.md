---
title: Sending Notifications
---

## Overview

The `INotificationManager` provides methods to send, query, and cancel notifications.

## Sending a Notification

```csharp
INotificationManager notifications; // injected

// Simple notification
await notifications.Send(
    title: "Hello",
    message: "This is a notification"
);

// Full notification with all options
await notifications.Send(new Notification
{
    Id = 1,
    Title = "Order Shipped",
    Message = "Your order #12345 has shipped!",
    Channel = "Orders",
    BadgeCount = 3,
    Thread = "order-updates",
    Payload = new Dictionary<string, string>
    {
        { "orderId", "12345" },
        { "action", "shipped" }
    }
});
```

## Notification Properties

| Property | Type | Description |
|----------|------|-------------|
| `Id` | `int` | Unique notification ID |
| `Title` | `string?` | Notification title |
| `Message` | `string?` | Notification body (required) |
| `Channel` | `string?` | Channel identifier |
| `Payload` | `IDictionary<string, string>` | Custom key/value data |
| `ImageUri` | `string?` | Image to show: an https URL, a `file://` URI or a local path ([Images](#images)) |
| `BadgeCount` | `int?` | App icon badge number |
| `Thread` | `string?` | Thread ID for grouping ([Grouping](#grouping-and-android-group-summaries)) |
| `ScheduleDate` | `DateTimeOffset?` | When to display |
| `RepeatInterval` | `IntervalTrigger?` | Repeating schedule |
| `Geofence` | `GeofenceTrigger?` | Location-based trigger |
| `Sender` | `NotificationPerson?` | Makes it a communication (messaging) notification ([Communication notifications](#communication-notifications)) |
| `ConversationId` | `string?` | The conversation the message belongs to - defaults to `Sender.Id` |
| `ConversationTitle` | `string?` | A group conversation's name |
| `Recipients` | `IReadOnlyList<NotificationPerson>?` | The other members of a group conversation |

## Images

Set `ImageUri` to show an image with the notification:

```csharp
await notificationManager.Send(new Notification
{
    Title = "Your order shipped",
    Message = "Arriving Thursday",
    ImageUri = "https://cdn.example.com/orders/1234.jpg",
    ScheduleDate = DateTimeOffset.Now.AddHours(1)
});
```

`ImageUri` takes an http(s) URL, a `file://` URI or a local file path. The image is downloaded or copied into the app's
own storage when `Send` runs, so a scheduled, repeating or geofence notification needs no network when it fires. It
shows the image as it was at send time. Your source file is never moved or changed.

| Platform | How it appears |
|---|---|
| iOS / Mac Catalyst / macOS | An attachment: a thumbnail that expands when long-pressed (JPEG, PNG, GIF, HEIC, up to 10 MB) |
| Android | A big picture with the image as the large icon. This takes the place of `UseBigTextStyle` |
| Windows | The toast's hero image |
| Linux | Ignored |

If the image can't be read (a missing file, an HTTP error, an unrecognized type, more than 10 MB), a warning is logged
and the notification is sent without it. `Send` never fails because of the image. For an image that needs
authentication, download it yourself and pass the local path.

For images on push notifications, see [Push Images](/client/push/images/).

## Communication Notifications

Chat and messaging apps can send a notification **from a person**. Set `Sender` and Shiny does the platform work: an
`INSendMessageIntent` on Apple platforms, a `MessagingStyle` conversation on Android.

```csharp
await notificationManager.Send(new Notification
{
    Title = "Ada Lovelace",              // shown where communication notifications aren't supported
    Message = "Lunch at noon?",          // the message text
    Thread = "team-chat",
    Sender = new NotificationPerson(
        Id: "user-42",                   // your stable user id
        DisplayName: "Ada Lovelace",
        AvatarUri: "https://cdn.example.com/users/42.png",
        Handle: "ada@example.com",
        HandleType: NotificationPersonHandleType.EmailAddress
    ),
    ConversationId = "team-chat",        // optional - defaults to Sender.Id (a one-to-one conversation)
    ConversationTitle = "Team",          // optional - shows it as a group conversation
    Recipients = [new("user-7", "Bo"), new("user-9", "Cy")]
});
```

### NotificationPerson

| Property | Description |
|---|---|
| `Id` | Your stable identifier for the person. Required |
| `DisplayName` | The name shown with the message. Required |
| `AvatarUri` | The person's picture - an http(s) URL, a `file://` URI or a local path, read the same way as [`ImageUri`](#images). Only the sender's avatar is shown |
| `Handle` | An email address or phone number the system can match against the user's contacts |
| `HandleType` | `Unknown` (an app-specific handle), `EmailAddress` or `PhoneNumber` |

`ConversationId`, `ConversationTitle` and `Recipients` require a `Sender`, and every person needs an `Id` and a
`DisplayName` - `Send` throws otherwise. A notification counts as a group conversation when it has a
`ConversationTitle` or more than one recipient.

### iOS, Mac Catalyst and macOS

Shiny donates an incoming `INSendMessageIntent` (the sender as an `INPerson` with the avatar as its `INImage`) and
updates the notification content from it before scheduling. iOS then shows the sender's avatar in place of the app
icon, and Focus can let the notification through for people the user allows. Requires iOS 15, Mac Catalyst 15 or macOS 12.

iOS only accepts that update when the app has the **communication notifications entitlement** and lists
`INSendMessageIntent` in `NSUserActivityTypes`. Turn the entitlement on in your csproj:

```xml
<PropertyGroup>
    <ShinyNotificationsCommunication>true</ShinyNotificationsCommunication>
</PropertyGroup>
```

This adds `com.apple.developer.usernotifications.communication` to the app's entitlements, so the App ID and
provisioning profile need the **Communication Notifications** capability. Then add the activity type to `Info.plist`:

```xml
<key>NSUserActivityTypes</key>
<array>
    <string>INSendMessageIntent</string>
</array>
```

The build warns when `ShinyNotificationsCommunication` is on and `Info.plist` lacks it. Set
`ShinyNotificationsCommunicationEntitlement` to `false` if the entitlement is already in your own `Entitlements.plist`.

If either piece is missing, iOS refuses the update. Shiny logs a warning and sends the notification as an ordinary one,
so `Send` never fails because of it.

:::note
The intent is donated when `Send` runs, so a scheduled notification is donated at scheduling time.
`GetPendingNotifications` does not return the `Sender` or conversation fields on Apple platforms.
:::

### Android

The notification uses `NotificationCompat.MessagingStyle`: the message comes from the sender's `Person` (with the
avatar as its icon), and a group conversation gets its title. Shiny also publishes a **long-lived dynamic conversation
shortcut** for the conversation (`ConversationId`) and attaches it with `SetShortcutId`, so Android 11+ lists the
notification in the **Conversations** section, and the user can mark it as a priority conversation. A `mailto:` or `tel:`
person URI built from the handle lets Do Not Disturb match the sender against the user's contacts.

`MessagingStyle` takes the place of `ImageUri` and `UseBigTextStyle`. The category defaults to `msg`.

Send the next message with the **same `Id`** while the notification is on screen and it continues the conversation: the
earlier messages (and the user's replies) stay above the new one, up to the 25 that `MessagingStyle` keeps. A new `Id`
posts a separate notification. iOS always shows each message as its own notification, so group them with `Thread`.

When a channel has a `ChannelActionType.TextReply` action and the user replies from the notification, the reply is
added to the conversation and the notification stays on screen, quietly updated. Without that update, Android would keep
a spinner on the notification. `INotificationDelegate.OnEntry` still receives the reply text. Configure this with
[`AndroidConfiguration`](/client/notifications/platform/#androidconfiguration):

| Property | Default | Description |
|---|---|---|
| `AppendRepliesToConversation` | `true` | Add a text reply to the conversation instead of removing the notification |
| `MessagingUserDisplayName` | `"You"` | The name shown next to the user's own replies - set it from your resources to localize it |

### Windows and Linux

The conversation fields are ignored and the notification shows `Title` and `Message`.

For communication **push** notifications, see [Push Images](/client/push/images/#communication-pushes).

## Grouping and Android Group Summaries

`Thread` groups related notifications: it is the thread identifier on iOS and macOS, which group notifications by
themselves, and the group key on Android.

Android bundles a group consistently only when it has a **summary notification**. When two or more notifications on
screen share a `Thread`, Shiny posts one: an `InboxStyle` summary listing the newest notifications, which alerts
silently because its children already did. Shiny updates it as notifications in the group are sent or cancelled and
removes it when the last one goes.

```csharp
#if ANDROID
services.AddNotifications<MyNotificationDelegate>(new AndroidConfiguration
{
    AutoGroupSummary = true,                      // false turns summaries off
    GroupSummaryTextFormat = "{0} new messages",  // {0} is the count - set it from your resources to localize it
    GroupSummaryMaxLines = 5
});
#endif
```

| Property | Default | Description |
|---|---|---|
| `AutoGroupSummary` | `true` | Post and maintain group summaries |
| `GroupSummaryTextFormat` | `"{0} new notifications"` | The summary's title, formatted with the number of notifications in the group |
| `GroupSummaryMaxLines` | `5` | How many notifications the summary lists, newest first |

Shiny only learns about the notifications it sends and cancels. A summary left behind after the user swipes away
every notification in a group is removed the next time a notification in that thread is sent or cancelled.

## Getting Pending Notifications

```csharp
var pending = await notifications.GetPendingNotifications();
foreach (var notification in pending)
{
    Console.WriteLine($"{notification.Id}: {notification.Title}");
}

// Get a specific notification
var notification = await notifications.GetNotification(1);
```

## Cancelling Notifications

```csharp
// Cancel a specific notification
await notifications.Cancel(1);

// Cancel by scope
await notifications.Cancel(CancelScope.All);            // Everything
await notifications.Cancel(CancelScope.DisplayedOnly);   // Only displayed notifications
await notifications.Cancel(CancelScope.Pending);          // Only pending (scheduled/triggered)
```

## Badge Management

Badge count management is platform-dependent. iOS and Mac Catalyst set the app icon badge, and macOS sets the Dock tile badge. Android and Windows have no app-wide badge to set, so `TrySetBadge` returns `false` and `TryGetBadge` returns `(false, null)` there.

```csharp
// Check if badges are supported and set
var success = await notifications.TrySetBadge(5);

// Get current badge count
var (supported, count) = await notifications.TryGetBadge();
if (supported)
    Console.WriteLine($"Badge: {count}");
```
