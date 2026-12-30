---
title: Transfers
---

## Overview

`IHttpTransferManager` manages background upload and download operations. Each transfer is defined by an `HttpTransferRequest`.

## HttpTransferRequest

| Property | Type | Description |
|----------|------|-------------|
| `Identifier` | `string` | Unique ID for this transfer |
| `Uri` | `string` | The remote URL |
| `Type` | `TransferType` | `Download`, `UploadRaw`, or `UploadMultipart` |
| `LocalFilePath` | `string` | Path to the local file |
| `UseMeteredConnection` | `bool` | Allow transfer on metered networks (default: `true`) |
| `HttpContent` | `TransferHttpContent?` | Additional content for uploads |
| `Headers` | `IDictionary<string, string>?` | Custom HTTP headers |

## Downloading a File

```csharp
IHttpTransferManager manager; // injected

var request = new HttpTransferRequest(
    Identifier: "download-1",
    Uri: "https://example.com/largefile.zip",
    Type: TransferType.Download,
    LocalFilePath: Path.Combine(FileSystem.AppDataDirectory, "largefile.zip")
);

var transfer = await manager.Queue(request);
```

## Uploading a File (Raw)

```csharp
var request = new HttpTransferRequest(
    Identifier: "upload-1",
    Uri: "https://example.com/upload",
    Type: TransferType.UploadRaw,
    LocalFilePath: "/path/to/file.dat"
);

await manager.Queue(request);
```

## Uploading a File (Multipart)

Send a file with additional form data and headers.

```csharp
var request = new HttpTransferRequest(
    Identifier: "upload-2",
    Uri: "https://example.com/upload",
    Type: TransferType.UploadMultipart,
    LocalFilePath: "/path/to/photo.jpg",
    Headers: new Dictionary<string, string>
    {
        { "Authorization", "Bearer your-token" }
    },
    HttpContent: TransferHttpContent.FromFormData(
        ("description", "My photo"),
        ("category", "images")
    )
);

await manager.Queue(request);
```

### TransferHttpContent Helpers

```csharp
// JSON content - source-generated metadata keeps it trim/AOT safe
var content = TransferHttpContent.FromJson(new Payload("test", 42), AppJsonContext.Default.Payload);

// or by reflection, for apps that are not trimmed ([RequiresUnreferencedCode])
var content = TransferHttpContent.FromJson(new { name = "test", value = 42 });

// Form data
var content = TransferHttpContent.FromFormData(
    ("field1", "value1"),
    ("field2", "value2")
);

// Form data from dictionary
var dict = new Dictionary<string, string> { { "key", "value" } };
var content = TransferHttpContent.FromFormData(dict);
```

## Getting Pending Transfers

```csharp
var transfers = await manager.GetTransfers();
foreach (var transfer in transfers)
{
    Console.WriteLine($"{transfer.Identifier}: {transfer.Status}");
}
```

## Cancelling Transfers

```csharp
// Cancel a specific transfer
await manager.Cancel("upload-1");

// Cancel all transfers
await manager.CancelAll();
```

`Cancel` **removes** the transfer from the queue and deletes a download's partial file. If you want to stop a transfer but keep it for later, use `Pause` instead.

## Pausing & Resuming Transfers

`Pause` stops a transfer **without cancelling it** - the transfer stays in the queue, reports `HttpTransferState.Paused`, and is not auto-resumed when the app relaunches or the network returns. Call `Resume` to continue it.

```csharp
// Stop a transfer but keep it queued
await manager.Pause("download-1");

// Continue it later
await manager.Resume("download-1");
```

Both are no-ops if the transfer doesn't exist, and `Resume` only acts on a transfer that is currently in a paused state.

### Downloads vs. uploads

- **Downloads** resume from where they left off. The partial file on disk is preserved while paused (it is only deleted by `Cancel`), and the transfer continues via an HTTP `Range` request (or native session resume on Apple). Only a partial file the transfer itself wrote is resumed - a file that was already at `LocalFilePath` before the download was queued is overwritten. On the managed platforms the resume also checks that the server file hasn't changed - see [Changed server files](#changed-server-files).
- **Uploads** are stopped but are **not resumable** in general - resuming an upload **restarts it from the beginning**. The exception is iOS/Mac Catalyst, where the native `NSUrlSessionTask` is suspended and resumed in place.
- **tus uploads** (`TransferType.UploadTus`) resume from the offset the server reports on every platform except Blazor. See [Resumable Uploads (tus)](/client/httptransfers/tus/).

### Platform support

| Platform | Pause / Resume | Interrupts an in-flight transfer? | Download resumes from partial? | Upload on resume |
|----------|----------------|-----------------------------------|-------------------------------|------------------|
| iOS / Mac Catalyst | ✅ native `NSUrlSessionTask.Suspend()`/`Resume()` | ✅ | ✅ (native background session) | ▶️ resumes in place |
| Android | ✅ | ✅ (foreground-service loop) | ✅ HTTP `Range` + `If-Range` | 🔁 restarts |
| Windows | ✅ | ✅ | ✅ HTTP `Range` + `If-Range` | 🔁 restarts |
| Linux / macOS / plain .NET | ✅ | ✅ | ✅ HTTP `Range` + `If-Range` | 🔁 restarts |
| Blazor WASM | ⚠️ best-effort | ❌ (a running Service Worker `fetch()` cannot be aborted) | ❌ (whole-`Blob` fetch → restarts) | 🔁 restarts |

### Changed server files

If the file changes on the server between attempts, appending the rest of the new file to the start of the old one would leave a corrupt download. On Android, Windows, Linux, macOS and plain .NET the managed loop guards against this with `If-Range`:

1. The response that starts a download (from byte 0) has its validator stored beside the transfer: its strong `ETag`, or its `Last-Modified` date when there is no strong one. Weak ETags (`W/"..."`) are ignored because they can't be used with ranges.
2. A resume sends `Range: bytes=N-` together with `If-Range: <ETag or date>`.
3. A `206 Partial Content` means the file is unchanged, and the download continues from the partial file. A `200 OK` means it changed: the partial file is truncated and the download restarts from byte 0, storing the new file's validator.

A server that sends neither header gets a plain `Range` request, as before (a `200` there still restarts the download). The stored validator is removed with the transfer - when it completes, fails or is cancelled. No app code is involved; for safe resumes, have your server send a strong `ETag`. iOS / Mac Catalyst resume through `NSURLSession`, which validates on its own, and Blazor doesn't resume.

:::caution[Blazor is best-effort]
On Blazor WASM, transfers are executed by a Service Worker via `fetch()`. `Pause` marks the queued entry so the Service Worker's drain skips it, and `Resume` re-queues it - but a transfer that has **already started** cannot be interrupted (it runs to completion), and because the Service Worker receives a whole response `Blob`, downloads are **not** resumable and restart on resume.
:::

### From the monitor

`HttpTransferMonitor` exposes the same operations, so you can wire pause/resume buttons straight to the bound `HttpTransferObject` (whose `Status` reflects `Paused`):

```csharp
await monitor.Pause(item.Identifier);
await monitor.Resume(item.Identifier);
```


## User-Initiated Transfers

When the user starts a transfer and waits for it - an upload from a share button, a large download they asked for - set `UserInitiated`:

```csharp
var request = new HttpTransferRequest(
    "upload-" + Guid.NewGuid(),
    "https://api.example.com/videos",
    TransferType.UploadMultipart,
    videoPath
)
{
    UserInitiated = true
};

await transferManager.Queue(request);
```

| Platform | What changes |
|----------|--------------|
| iOS 26+ | The background `NSURLSession` transfer runs as before, wrapped in a `BGContinuedProcessingTask`. The system shows its own progress UI, fed from the transfer's progress, and keeps your app running until the transfer ends. |
| Android 14+ | A user-initiated data transfer job moves the bytes with its own progress notification, instead of the shared foreground service. |
| Everything else | A regular transfer. |

It is built on [Shiny.Jobs user-initiated jobs](/client/jobs/create/#user-initiated-jobs), which `Shiny.Net.Http` references, so the setup is the same: on iOS add `<your bundle id>.userjob.*` (for example `com.mycompany.myapp.userjob.*`) to `BGTaskSchedulerPermittedIdentifiers` (one entry covers jobs and transfers), and on Android there is nothing to do.

- **Queue it from the foreground.** iOS and Android only accept the request from a visible app. Queued from the background, or refused by the OS, the transfer simply runs the regular way - `Queue` doesn't throw for it.
- The title and subtitle use the same wording as [transfer progress](/client/httptransfers/progress/) (file name, direction, percent, bytes, speed, time left), and a registered `ITransferProgressDelegate` can localize them.
- While the OS shows a user-initiated transfer, `AddTransferProgress()` leaves it off the Live Activity and the foreground-service notification. Those stay the right choice for batches and background sync; `UserInitiated` is for the one transfer the user is watching.
- A failed transfer fails the system task too, and `IHttpTransferDelegate.OnError` runs as usual. When the user stops the task from the system UI (the stop button on iOS 26+, Task Manager on Android 14+), the transfer is **cancelled**, just as if you had called `Cancel`. iOS doesn't say whether the user or the system ended a continued task, so a rare iOS resource reclaim cancels it too. Any other stop (background time running out on older iOS, Android's quota or constraints) leaves the transfer running: on iOS the background session carries on, and on Android it goes back to the foreground service - or waits for the next app start when Android won't start one from the background.
- On iOS, stopping the transfer from the system UI cancels it only when its progress was advancing. A paused or indeterminate transfer that iOS expires is handed back to the regular path, not cancelled.
- On Android, losing the network doesn't end the job: the transfer waits, and Android restarts the job when the network returns.
- A failed connection is retried with backoff - the poll interval, doubled per failure, capped at 2 minutes - and a missing or unreadable upload file fails the transfer through `OnError`.
- `CancelAll` stops user-initiated transfers too.
- The flag is saved with the transfer, but a transfer picked up again after the app restarts runs the regular way.
