---
title: Region Monitoring
---

Monitoring tells you when the device **enters or leaves** a beacon region, including while the app is
backgrounded or has been restarted by the OS. It never reports distance — range the region in the
foreground when you need that.

## Setting up

```csharp
public class MyBeaconMonitorDelegate(
    INotificationManager notifications
) : IBeaconMonitorDelegate
{
    public Task OnStatusChanged(BeaconRegionState newStatus, BeaconRegion region)
        => notifications.Send("Beacons", $"{region.Identifier}: {newStatus}");
}
```

```csharp
services.AddBeaconMonitoring<MyBeaconMonitorDelegate>();
```

```csharp
var access = await monitoring.RequestAccess();
if (access != AccessState.Available)
    return;

await monitoring.StartMonitoring(new BeaconRegion("store-front", uuid, Major: 1));
```

Monitored regions are persisted and re-armed on the next launch. `GetMonitoredRegions()` lists them,
`StopMonitoring(identifier)` drops one, `StopAllMonitoring()` clears everything.

`NotifyOnEntry` and `NotifyOnExit` on the region control which transitions reach your delegate.
Setting both to `false` throws — there would be nothing to monitor.

## Asking for state directly

```csharp
var state = await monitoring.RequestState(region);
// BeaconRegionState.Entered / Exited / Unknown
```

`Unknown` means the region has not been evaluated yet, which is the honest answer on a cold start
before any advertisement has arrived.

## How it works per platform

### iOS and Mac Catalyst

On **iOS 18 / Mac Catalyst 18 and above** monitoring uses `CLMonitor` with
`CLBeaconIdentityCondition` — the same path `Shiny.Locations` takes for geofences, including the
`CLServiceSession` that background delivery requires and the cold-start replay suppression that
stops a re-attached condition from firing a spurious entry. A region added by `StartMonitoring` is
not a replay: if the device is already inside it, your delegate gets `Entered` straight away, as it
does on Android.

**Below 18** it uses `CLLocationManager.StartMonitoring(CLBeaconRegion)`. iOS only reports
transitions there, so a region the device is already inside stays quiet until it leaves and comes
back - call `RequestState(region)` if the starting state matters.

Either way the OS does the work, so monitoring keeps running with the app closed and iOS will
relaunch the app to deliver a transition.

:::caution[iOS monitors at most 20 regions per app]
That cap is across **every** region type — beacons and geofences share it. On iOS 18+ CoreLocation
manages the limit itself; below that Shiny throws a named error when you cross it, rather than
letting iOS silently drop the excess.
:::

### macOS

CoreLocation on the Mac has beacon *ranging* but **no beacon region API at all**. The monitoring
manager still registers so shared startup code runs, but it reports
`AccessState.NotSupported` and `StartMonitoring` throws `PlatformNotSupportedException`.

Branch on `monitoring.CurrentStatus`, not on `OperatingSystem.IsMacOS()`.

### Android, Windows, Linux and Blazor

None of these has an OS-level beacon region API, so monitoring is a low-power BLE scan with a state
machine on top. **BLE never reports a departure** — all a scanner ever learns is that a beacon was
seen — so exits are inferred from silence: a region that goes `RegionExitTimeout` (30 seconds by
default) without a matching advertisement is treated as exited.

On **Android** a foreground service with a visible notification keeps that scan alive once the app
leaves the foreground. Its service type is `connectedDevice`, not `location`: Android 14 requires the
declared type to match what the service actually does, and a BLE scan is not a location activity.
Monitoring keeps running after the app is swiped away, and when the app is relaunched in the background
(push, job, broadcast) the scan comes back up in-process, because Android 12+ refuses to start the
foreground service from there.

Ranging, monitoring and Eddystone scanning share **one** BLE scan on these platforms. It switches to the
low-latency configuration as soon as anything ranges or reads Eddystone, and back to low power about 10
seconds after the last one leaves; restarts are rate limited to stay under Android's 5 scan starts per 30
seconds, past which Android silently delivers nothing.

On **Windows, Linux and Blazor** there is no service to keep the scan alive, so monitoring runs while
the app does: it resumes at startup for any regions still registered, and a scan that fails is retried
rather than leaving monitoring stopped.

#### Scan filter

On **Android**, a scan with no filter stops delivering results while the screen is off. Without a
filter, a beacon lying right next to the phone goes quiet a minute after the screen turns off and its
region reports a false exit. So on Android the scan is always filtered: by default on Apple's iBeacon
identifier (company `0x004C`, payload starting `0x02 0x15`), which matches every iBeacon and needs no
setup. Windows, Linux and Blazor scan unfiltered by default.

On any of these platforms you can filter on service UUIDs instead with `ServiceUuids`. An iBeacon
advertises no service UUID: the whole packet is Apple manufacturer data, and the region's UUID is a
field inside it. Use this only if your beacons also advertise a service UUID of their own in the same
packet, as some vendors do. Only advertisements carrying one of these UUIDs are then reported, so a
beacon that sends its service UUID in a separate packet from the iBeacon data is never seen:

```csharp
services.AddBeaconMonitoring<MyDelegate>(new BeaconRangingOptions
{
    ServiceUuids = ["<your vendor service uuid>"]
});
```

With `AllowNonAppleCompanyId = true` and no `ServiceUuids`, the Android scan is unfiltered, because
those payloads arrive under other company identifiers, so it pauses while the screen is off.

On desktop, the process simply has to keep running.

## Tuning exit detection

```csharp
services.AddBeaconMonitoring<MyDelegate>(new BeaconRangingOptions
{
    RegionExitTimeout = TimeSpan.FromSeconds(45),
    RegionEvaluationInterval = TimeSpan.FromSeconds(5)
});
```

If regions flap in and out, **raise** the exit timeout rather than lowering it. The 30-second default
already tolerates a beacon advertising at 1 Hz through a throttled background scan; flapping usually
means the beacon's own interval is slower than that, or the scan is being aggressively power-managed.

These settings do nothing on iOS and Mac Catalyst — CoreLocation owns the transition there.

## Permissions

**iOS / Mac Catalyst** — background monitoring needs **always** authorization, so `Info.plist` needs
both `NSLocationWhenInUseUsageDescription` and `NSLocationAlwaysAndWhenInUseUsageDescription`.

Authorization escalates: iOS grants when-in-use first and only offers the "always" upgrade
afterwards, and it presents that prompt **once**. Call `RequestAccess()` from the feature that needs
it — the moment the user turns beacon monitoring on is the only moment you can explain why. Word the
"always" string for what background monitoring actually does rather than reusing the when-in-use
sentence.

`RequestAccess()` returns `Restricted` while only when-in-use is granted. The first request for
the upgrade waits up to 30 seconds for the user's answer, because the app gets no signal while the
prompt is up and "Keep Only While Using" changes nothing. iOS won't show that prompt again, so later
calls return straight away and the user has to switch to "Always" in Settings. `RequestAccess()`
reads the current status on every call, so it picks that up.

**Android**

```xml
<!-- no neverForLocation: Android filters beacon advertisements out of a scan declared that way -->
<uses-permission android:name="android.permission.BLUETOOTH_SCAN" />
<uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />
<!-- without neverForLocation, Android 12+ withholds scan results until fine location is granted -->
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE_CONNECTED_DEVICE" />
```

Don't add `android:usesPermissionFlags="neverForLocation"` to `BLUETOOTH_SCAN` in a beacon app, even though
the generic BLE guidance recommends it: Android documents that it filters beacons out of the scan.
`BLUETOOTH_CONNECT` is required as well - `RequestAccess()` returns `NotSetup` (and `StartMonitoring` throws)
without both. When `ACCESS_FINE_LOCATION` is declared, `RequestAccess()` requests it on Android 12+ along with
the Bluetooth permissions.

`POST_NOTIFICATIONS` is not strictly required, but without it the foreground service's notification
is invisible, which is a poor experience and looks like the feature is not running.
