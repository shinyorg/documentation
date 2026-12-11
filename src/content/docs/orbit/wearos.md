---
title: Wear OS
---

Wear OS is Android, so the Wear OS head is an ordinary .NET Android app. It renders with a Jetpack Compose interpreter plus a Wear skin, both prebuilt AARs inside `Shiny.Orbit.Watch`. You don't need Kotlin, Gradle or Android Studio.

## What the SDK does for the Wear OS head

- **Settings:** sets `OutputType=Exe` and `SupportedOSPlatformVersion=30` (Wear OS 3, the floor for Compose for Wear OS).
- **Launcher activity:** generates one (`OrbitWearMainActivity : OrbitWearActivity`) that hosts your program.
- **Manifest entries:**
  - `uses-feature android.hardware.type.watch`, so Play offers the app only to watches;
  - `com.google.android.wearable.standalone`, from `OrbitWearStandalone` (default `true`);
  - the `INTERNET` and `VIBRATE` permissions.

| Property | Meaning |
|---|---|
| `OrbitGenerateWearActivity` | `false` to write your own activity (derive from `OrbitWearActivity`) |
| `OrbitWearStandalone` | `false` when the watch app needs its phone app |

```bash
dotnet build -f net11.0-android -t:Run "-p:AdbTarget=-s emulator-5554"
```

Debugging and Hot Reload work as in any .NET Android app.

## How views map

| View | Wear OS |
|---|---|
| `List` / `Form` / vertical `ScrollView` | `ScalingLazyColumn` with a position indicator and rotary scrolling |
| `Section` | A list header followed by its rows, flattened |
| `Button` / `Row` | A chip in a list; a round button for short glyph titles like `+` |
| `Toggle` | A `ToggleChip` with a switch |
| `Navigation` | A back stack with no app bar; system back sends your back message |
| `TabView` / `Pages` | `VerticalPager` |
| `Slider` / `Stepper` | `InlineSlider` / round −/+ buttons |
| `Gauge` | `CircularProgressIndicator` |
| `.DigitalCrownRotation` | Rotary input, one step per detent |

The root gets a Wear `Scaffold` with `TimeText`, and round screens centre the content. Everything else (text, stacks, shapes, images, modifiers) renders through the standard Compose interpreter in a dark Material theme.

## Testing on the emulator

```bash
SDK=~/Library/Android/sdk
$SDK/cmdline-tools/latest/bin/sdkmanager "system-images;android-36;android-wear-signed;arm64-v8a"
echo no | $SDK/cmdline-tools/latest/bin/avdmanager create avd -n Wear_OS_Large_Round \
  -k "system-images;android-36;android-wear-signed;arm64-v8a" -d wearos_large_round
$SDK/emulator/emulator -avd Wear_OS_Large_Round
```

On the emulator, the mouse wheel is the rotary crown. You can also drive it with adb:

```bash
adb -s <serial> shell input tap 227 228
adb -s <serial> shell input rotaryencoder scroll --axis SCROLL,-1   # one crown detent
adb -s <serial> shell input keyevent KEYCODE_BACK
```

## Rebuilding the AARs

Only needed when changing the renderers in `native/compose`. You need Java 17+; the Gradle wrapper fetches everything else.

```bash
native/compose/build-aars.sh    # builds both AARs and stages them in Shiny.Orbit.Watch
```

## Known gaps

- The Wear skin uses **Wear Material 2**, because there's no .NET binding for Wear Material 3 yet.
- `Picker`, `DatePicker`, `Sheet` and `Alert` fall back to the phone's Material 3 components. Wear dialogs, confirmations and a Wear picker are planned.
- There's no swipe-to-dismiss animation (back works, but the screen doesn't follow your finger).
- Tiles and complications aren't supported yet.
