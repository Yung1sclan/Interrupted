# Hushpop

Hushpop plays your own sound clips at random during stretches of silence. Set up a one-hour session, leave it running in the background, and let each sound roll independently.

## Download

From **Releases**, download **Hushpop.exe** for Windows x64. Open it directly. Hushpop uses Microsoft Edge WebView2 and offers to open the Microsoft download page if the runtime is missing. Once installed, the app works offline.

## Start a session

1. Click **Add sound**, choose an audio file, and give it a display name. The filename is suggested automatically.
2. Select any number of cards. Use the round play buttons to preview clips.
3. Choose the duration, odds, and roll interval, then click **Start session**. Leave the window open or minimized.

Each selected sound gets its own roll every 1–60 seconds. At **2/10** odds, each roll has a 20% chance of playing that clip. With two sounds and a 10-second interval, the rolls are five seconds apart. Changing the selection redistributes the rolls.

Different sounds can overlap. Repeated rolls stack copies of clips shorter than five seconds. Longer clips and clips exactly five seconds long restart. The stop button on a card stops all copies of that sound.

## Local data

The library starts empty. Imported files are copied into the WebView2 profile under `%LOCALAPPDATA%\Hushpop`. Removing a sound leaves the original file untouched. Sharing the executable keeps your library private.

## Build from source

Use Rust stable x64 MSVC with Visual Studio C++ build tools and the Windows SDK. From the project directory in PowerShell, run

```powershell
.\package.ps1
```

The script builds `dist/Hushpop.exe` with the Visual C++ runtime linked statically and prints the SHA-256 checksum.

For a muted test with an isolated profile, run `cargo run --release --features smoke` and check `target/smoke.txt` for `RESULT PASS`. Use the packaging script for release builds.

## Fonts

Hushpop includes [Inter](fonts/LICENSE) and [HK Grotesk](fonts/HKGrotesk-OFL.txt) under the SIL Open Font License.
