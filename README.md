<h1 align="center">Hushpop</h1>

<p align="center">An hour of silence, occasionally interrupted by your own sounds.</p>

<p align="center">
  <a href="https://github.com/Yung1sclan/Hushpop/releases/latest/download/Hushpop.exe"><img src="docs/download.svg" width="312" alt="Download the latest Hushpop.exe for Windows x64"></a>
</p>

<p align="center">
  <a href="https://github.com/Yung1sclan/Hushpop/releases/latest">Release notes</a> &nbsp; · &nbsp;
  <a href="#quick-start">Quick start</a> &nbsp; · &nbsp;
  <a href="#build-from-source">Build from source</a>
</p>

![Hushpop showing seven example sounds, four selected, with a one-hour session and 2/10 odds every 15 seconds](docs/hushpop.jpg)

*The screenshot shows an example library. Hushpop starts empty so you can choose your own clips.*

## Quick start

1. **Open [Hushpop.exe](https://github.com/Yung1sclan/Hushpop/releases/latest/download/Hushpop.exe)** on 64-bit Windows. You can skip the source archive and `package.ps1`. If Microsoft Edge WebView2 is missing, Hushpop offers to open the [runtime download page](https://developer.microsoft.com/en-us/microsoft-edge/webview2/).
2. **Add your sounds.** Click **Add sound**, choose an audio file, and give it a name. Use the play button on any card to preview it.
3. **Start a session.** Select one or more cards, choose your settings, and click **Start session**. You can minimize the window while it plays.

## How often will I hear a sound?

Each selected sound gets its own chance to play. For example, with two sounds and a 10-second roll interval, Hushpop checks one sound at five seconds and the other at ten seconds. Each sound gets another chance every ten seconds.

| Setting | What it controls |
| --- | --- |
| **Duration** | Run for 30 seconds to 2 hours, or choose **Endless**. |
| **Odds** | The chance that a sound plays on its turn. **2/10** means 20% each time. |
| **Roll interval** | How often each sound gets a turn, from 1 to 60 seconds. |

Different sounds can overlap. If a clip plays again before it ends, clips under five seconds stack. Clips lasting five seconds or more restart. The stop button on a card silences every copy of that sound.

## Your library

Hushpop works offline. It stores copies of your imports in `%LOCALAPPDATA%\Hushpop`. Removing a sound leaves the original file untouched. Sharing the executable keeps your library private.

## Build from source

Only developers building a new executable need `package.ps1`. Install Rust stable for x64 MSVC, the Visual Studio C++ build tools, and the Windows SDK. From the project directory, run the following in PowerShell.

```powershell
.\package.ps1
```

The script creates `dist/Hushpop.exe` and prints its SHA-256 checksum.

For a muted playback test with an isolated profile, run `cargo run --release --features smoke` and check `target/smoke.txt` for `RESULT PASS`.

## Credits

Hushpop uses [Inter](fonts/LICENSE) and [HK Grotesk](fonts/HKGrotesk-OFL.txt) under the SIL Open Font License.
