---
title: Services, Characteristics, & Descriptors
---

## Overview

GATT (Generic Attribute Profile) defines how BLE devices exchange data. The hierarchy is:

| Concept | Description |
| --- | --- |
| **Service** | A collection of related characteristics |
| **Characteristic** | A data value with read/write/notify properties |
| **Descriptor** | Metadata about a characteristic |

In Shiny v4, all GATT operations are performed directly on `IPeripheral` using service and characteristic UUIDs — no need to dig through nested GATT objects.

## Service Discovery

```csharp
IPeripheral peripheral; // connected peripheral

// Get all services
var services = await peripheral.GetServicesAsync();
foreach (var svc in services)
{
    Console.WriteLine($"Service: {svc.Uuid}");
}

// Get a specific service
var service = await peripheral.GetServiceAsync("180D");
```

You don't need to discover services before reading, writing or subscribing. The first operation that needs a service
discovers them, and later operations reuse the result until the peripheral disconnects. `GetService` and
`GetCharacteristic` read the discovered list. `GetServices` and `GetAllCharacteristics` always run a fresh discovery,
so keep them out of hot paths.

:::note[Android]
Discovery runs once per peripheral and is shared by every operation waiting on it. Your timeout (`.Timeout(...)` or
a cancellation token) applies to it. When the last operation waiting on it times out or is cancelled, the discovery
is torn down and the next operation starts again. With no timeout of your own, discovery gives up after 30 seconds.
Some peripherals take several seconds to discover, so give the first operation after connecting enough time, or
await `GetServiceAsync` once before your reads. If discovery comes back with an empty service list, which can happen
right after a reconnect, a lookup rediscovers once before it throws `No service found`.
:::

## Characteristics

### Discovering Characteristics

```csharp
// Get all characteristics for a service
var characteristics = await peripheral.GetCharacteristicsAsync("180D");
foreach (var ch in characteristics)
{
    Console.WriteLine($"Char: {ch.Uuid}, Properties: {ch.Properties}");
}

// Get all characteristics across all services
var all = await peripheral.GetAllCharacteristicsAsync();
```

### Reading

```csharp
// Reactive
peripheral
    .ReadCharacteristic("180F", "2A19")
    .Subscribe(result =>
    {
        var data = result.Data;
    });

// Async
var result = await peripheral.ReadCharacteristicAsync("180F", "2A19");
var data = result.Data;
```

### Writing

```csharp
var data = new byte[] { 0x01, 0x02 };

// Write with response (default)
peripheral
    .WriteCharacteristic("service-uuid", "char-uuid", data, withResponse: true)
    .Subscribe(result => { });

// Write without response
peripheral
    .WriteCharacteristic("service-uuid", "char-uuid", data, withResponse: false)
    .Subscribe(result => { });

// Async
await peripheral.WriteCharacteristicAsync("service-uuid", "char-uuid", data);
```

On iOS, tvOS, Mac Catalyst and macOS a write without response goes through CoreBluetooth's flow control: if
the peripheral's send buffer is full, the write waits for CoreBluetooth to report it is ready before sending.
Back-to-back writes are paced for you rather than dropped - await each one in turn, with no delay of your own.

That wait happens in a queue of its own for each peripheral, outside the queue every other GATT operation goes
through, so a peripheral that stops draining its buffer holds up only its own writes without response - reads,
notifications and writes with response keep working. A write completes as soon as its value is handed to
CoreBluetooth. Disposing the subscription (or cancelling the token passed to `WriteCharacteristicAsync`) before
then cancels it. If CoreBluetooth does not report it is ready within 5 seconds, the write fails with a
`BleException`. For a shorter limit, dispose or cancel the write yourself.

On Android a write without response completes once the Bluetooth stack has accepted the packet
(`onCharacteristicWrite`). Android runs one GATT operation at a time, so awaiting each write in turn is all the
pacing a long stream needs - again, no delay of your own. On Android 13+ a write the stack refuses up front (for
example because it is busy) fails with a `BleOperationException` whose `GattStatusCode` is the Android
`BluetoothStatusCodes` value.

### BLOB Writes

For writing data larger than a single GATT operation, use blob writes, which automatically chunk the
stream to `peripheral.Mtu` (the usable payload). Do not pre-chunk the data yourself. When the peripheral
needs to know where the data ends, send a [framed message](#messages-longer-than-one-operation) instead.

```csharp
using var stream = File.OpenRead("data.bin");

peripheral
    .WriteCharacteristicBlob("service-uuid", "char-uuid", stream)
    .Subscribe(segment =>
    {
        Console.WriteLine($"Sent {segment.Position}/{segment.TotalLength}");
    });
```

### Notifications

Subscribe to characteristic value changes.

```csharp
// Subscribe to notifications (auto-reconnects if observable stays hooked)
peripheral
    .NotifyCharacteristic("180D", "2A37")
    .Subscribe(result =>
    {
        var data = result.Data;
        // Process incoming notification data
    });
```

:::note
Notifications auto-reconnect if the connection drops and the observable subscription is still active.
:::

### Subscription Changes

Watch when notification subscriptions change on a characteristic.

```csharp
peripheral
    .WhenCharacteristicSubscriptionChanged("service-uuid", "char-uuid")
    .Subscribe(info =>
    {
        Console.WriteLine($"IsNotifying: {info.IsNotifying}");
    });
```

### Checking Characteristic Properties

```csharp
var ch = await peripheral.GetCharacteristicAsync("service-uuid", "char-uuid");

if (ch.CanRead()) { /* read supported */ }
if (ch.CanWrite()) { /* write supported */ }
if (ch.CanWriteWithoutResponse()) { /* write without response */ }
if (ch.CanNotifyOrIndicate()) { /* notifications supported */ }
```

## Messages Longer Than One Operation

A blob write chunks a stream, but nothing on the far side knows where it ends. When a command, reply or event can be longer than one GATT operation — a JSON command, a certificate, a scan result — and the peripheral needs it whole, use the message helpers. Each message is split to `peripheral.Mtu` with a one-byte header per fragment and put back together on the far side.

The peripheral must speak the same format — a [Shiny BluetoothLE Hosting](../blehosting/gatt#messages-longer-than-one-operation) service using `NotifyMessage` and a `BleMessageReassembler`.

```csharp
using Shiny.BluetoothLE;

// subscribe first - a request/response reply comes back as notifications
using var replies = peripheral
    .NotifyCharacteristicMessages("service-uuid", "char-uuid")
    .Subscribe(message =>
    {
        // one emission per complete message
    });

await peripheral.WriteCharacteristicMessageAsync(
    "service-uuid",
    "char-uuid",
    JsonSerializer.SerializeToUtf8Bytes(command, AppJsonContext.Default.Command)
);
```

### Writing

`WriteCharacteristicMessageAsync(serviceUuid, characteristicUuid, message, withResponse, cancellationToken, timeoutMs)` writes the fragments in order. Messages to the same characteristic are sent one at a time, so concurrent callers cannot interleave fragments. `timeoutMs` (3 seconds by default) applies to each fragment's write, not the whole message. Leave `withResponse` on unless the peripheral only accepts commands.

If a write fails part way through, the peripheral discards the partial message when the next message's first fragment arrives.

### Receiving

`NotifyCharacteristicMessages(serviceUuid, characteristicUuid, useIndicationsIfAvailable, maxMessageBytes)` is a cold observable. Each subscription subscribes to the characteristic and gets its own reassembler. A message with a dropped or reordered fragment, or one larger than `maxMessageBytes` (64 KB by default), is discarded rather than emitted, and the stream carries on with the next one.

:::caution
Don't mix these with `WriteCharacteristicAsync` or `NotifyCharacteristic` on the same characteristic. A plain write is not a valid fragment, and a plain notification subscriber sees raw fragments, header bytes included.
:::

### The Format

Every fragment starts with one header byte — bit 7 START, bit 6 END, bits 0-5 a sequence number that counts fragments within the message and wraps at 64. A message that fits in one fragment has both START and END set, so a short message costs one byte. `BleMessageFraming.Encode` and `BleMessageReassembler` are public in `Shiny.BluetoothLE.Common` if you need to frame over another transport.

## Descriptors

```csharp
// Get descriptors for a characteristic
var descriptors = await peripheral.GetDescriptorsAsync("service-uuid", "char-uuid");

// Read a descriptor
var result = await peripheral.ReadDescriptorAsync("service-uuid", "char-uuid", "descriptor-uuid");
var data = result.Data;

// Write a descriptor
await peripheral.WriteDescriptorAsync("service-uuid", "char-uuid", "descriptor-uuid", new byte[] { 0x01 });
```

## Standard Services

Shiny provides built-in helpers for common BLE services.

```csharp
// Read device information (service 180A)
var deviceInfo = await peripheral.ReadDeviceInformationAsync();
Console.WriteLine($"Manufacturer: {deviceInfo.ManufacturerName}");
Console.WriteLine($"Model: {deviceInfo.ModelNumber}");
Console.WriteLine($"Firmware: {deviceInfo.FirmwareRevision}");

// Read battery level (service 180F)
var battery = await peripheral.ReadBatteryInformation().ToTask();
Console.WriteLine($"Battery: {battery}%");

// Heart rate sensor (service 180D) - subscribes to Heart Rate Measurement (2A37) notifications
// and emits the beats per minute (8 or 16-bit) of each measurement; 2A37 is notify-only and can't be read
peripheral
    .HeartRateSensor()
    .Subscribe(bpm => Console.WriteLine($"Heart Rate: {bpm} BPM"));
```

## Reliable Write Transactions (Android Only)

```csharp
var transaction = peripheral.TryBeginTransaction();
if (transaction != null)
{
    await transaction
        .Write(peripheral, "service-uuid", "char-uuid", data1)
        .ToTask();
    await transaction
        .Write(peripheral, "service-uuid", "char-uuid2", data2)
        .ToTask();

    // Commit all writes atomically
    await transaction.Commit().ToTask();

    // Or abort
    // transaction.Abort();

    transaction.Dispose();
}
```
