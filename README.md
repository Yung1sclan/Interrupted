<h1 align="center">Interrupted</h1>

<p align="center">Interrupted is inspired by the “Silence for one hour occasionally interrupted by ___” genre of YouTube videos. It brings that same unpredictable experience to your desktop, giving you complete control over the sounds, frequency, and randomness of each interruption.</p>

<p align="center">
  <a href="https://github.com/Yung1sclan/Interrupted/releases/latest/download/Interrupted.exe"><img src="docs/download.svg" width="312" alt="Download the latest Interrupted.exe for Windows x64"></a>
</p>

<p align="center">
  <a href="https://github.com/Yung1sclan/Interrupted/releases/latest/download/Interrupted-macOS-universal.zip">macOS</a> &nbsp; · &nbsp;
  <a href="https://github.com/Yung1sclan/Interrupted/releases/latest/download/Interrupted-Linux-amd64.deb">Linux</a> &nbsp; · &nbsp;
  <a href="https://github.com/Yung1sclan/Interrupted/releases/latest">Release notes</a> &nbsp; · &nbsp;
  <a href="#quick-start">Quick start</a> &nbsp; · &nbsp;
  <a href="#build-from-source">Build from source</a>
</p>

![Interrupted showing seven example sounds, four selected, with a one-hour session and 2/10 odds every 15 seconds](docs/interrupted.jpg)

*The screenshot shows an example library. Interrupted starts empty so you can choose your own clips.*

## Downloads

| Platform | Download | Getting started |
| --- | --- | --- |
| Windows x64 | [Interrupted.exe](https://github.com/Yung1sclan/Interrupted/releases/latest/download/Interrupted.exe) · 418 MiB | Open the EXE. WebView2 is included. |
| macOS 13+ | [Universal ZIP](https://github.com/Yung1sclan/Interrupted/releases/latest/download/Interrupted-macOS-universal.zip) | Unzip and move Interrupted to Applications. Supports Apple silicon and Intel. This build is ad-hoc signed and has no Apple notarization, so macOS may block launch. |
| Ubuntu 24.04 x64 | [Linux package](https://github.com/Yung1sclan/Interrupted/releases/latest/download/Interrupted-Linux-amd64.deb) | Open with your package manager or run `sudo apt install ./Interrupted-Linux-amd64.deb` from the download folder. APT installs WebKitGTK and audio dependencies. |

On Windows, Interrupted prefers the installed WebView2 runtime. If it's missing, the EXE extracts a private copy under `%LOCALAPPDATA%\InterruptedRuntime` on first use. Allow about 1.5 GB of free space for extraction. The bundled runtime is updated through new Interrupted releases.

## Quick start

1. **Open Interrupted** using the download for your platform. No build scripts or source files are required.
2. **Add your sounds.** Click **Add sound**, choose an audio file, and give it a name. Use the play button on any card to preview it.
3. **Start a session.** Select one or more cards, choose your settings, and click **Start session**. You can minimize the window while it plays.

## How often will I hear a sound?

Each selected sound gets its own chance to play. For example, with two sounds and a 10-second roll interval, Interrupted checks one sound at five seconds and the other at ten seconds. Each sound gets another chance every ten seconds.

| Setting | What it controls |
| --- | --- |
| **Duration** | Run for 30 seconds to 2 hours, or choose **Endless**. |
| **Odds** | The chance that a sound plays on its turn. **2/10** means 20% each time. |
| **Roll interval** | How often each sound gets a turn, from 1 to 60 seconds. |

Different sounds can overlap. If a clip plays again before it ends, clips under five seconds stack. Clips lasting five seconds or more restart. The stop button on a card silences every copy of that sound.

## Your library

Interrupted works offline. It stores copies of your imports in a local app profile. On new Windows installations this is `%LOCALAPPDATA%\Interrupted`. Upgrades reuse the original profile. Removing a sound leaves the original file untouched. Sharing the executable keeps your library private.

## Build from source

Only developers building a new executable need `package.ps1`. Install Rust stable for x64 MSVC, the Visual Studio C++ build tools, and the Windows SDK. From the project directory, run the following in PowerShell.

```powershell
.\package.ps1
```

The script builds `dist/Interrupted.exe` with WebView2 included. It checks the Microsoft signature and SHA-256 of the fixed WebView2 archive before embedding it.

For macOS and Linux, run `bash packaging/desktop.sh` on the target operating system. The [build workflow](.github/workflows/desktop.yml) lists the required Rust targets and system packages.

For a muted playback test with an isolated profile, run `cargo run --release --features smoke` and check `target/smoke.txt` for `RESULT PASS`.

## Credits

Interrupted uses [Inter](fonts/LICENSE) and [HK Grotesk](fonts/HKGrotesk-OFL.txt) under the SIL Open Font License.
