use std::{
    env, fs, io,
    os::windows::process::CommandExt,
    path::{Path, PathBuf},
    process::Command,
    ptr::null_mut,
};
use windows_sys::Win32::{System::LibraryLoader::*, UI::WindowsAndMessaging::*};

const VERSION: &str = "159.0.4402.55";

fn cabinet() -> io::Result<&'static [u8]> {
    // The resource belongs to this executable and stays mapped for its lifetime.
    unsafe {
        let item = FindResourceW(
            null_mut(),
            101usize as *const u16,
            10usize as *const u16, /* RT_RCDATA */
        );
        if item.is_null() {
            return Err(io::Error::last_os_error());
        }
        let size = SizeofResource(null_mut(), item);
        let data = LoadResource(null_mut(), item);
        if size == 0 || data.is_null() {
            return Err(io::Error::last_os_error());
        }
        let ptr = LockResource(data);
        if ptr.is_null() {
            return Err(io::Error::last_os_error());
        }
        Ok(std::slice::from_raw_parts(ptr.cast(), size as usize))
    }
}

fn unpack(temp: &Path, dest: &Path) -> io::Result<()> {
    let system = PathBuf::from(
        env::var_os("SystemRoot").ok_or_else(|| io::Error::other("Missing SystemRoot"))?,
    )
    .join("System32");
    let cab = temp.join("runtime.cab");
    fs::write(&cab, cabinet()?)?;
    let files = temp.join("files");
    fs::create_dir(&files)?;
    let result = Command::new(system.join("expand.exe"))
        .creation_flags(0x08000000)
        .arg(&cab)
        .arg("-F:*")
        .arg(&files)
        .output()?;
    if !result.status.success() {
        return Err(io::Error::other(
            "WebView2 extraction failed. Check free disk space.",
        ));
    }
    let nested = files.join(format!(
        "Microsoft.WebView2.FixedVersionRuntime.{VERSION}.x64"
    ));
    let root = if nested.is_dir() { nested } else { files };
    if !root.join("msedgewebview2.exe").is_file() {
        return Err(io::Error::other("Incomplete WebView2 archive"));
    }
    // Microsoft's Windows 10 AppContainer requirement applies only to the runtime.
    let acl = Command::new(system.join("icacls.exe"))
        .creation_flags(0x08000000)
        .arg(&root)
        .args([
            "/grant",
            "*S-1-15-2-2:(OI)(CI)(RX)",
            "*S-1-15-2-1:(OI)(CI)(RX)",
        ])
        .output()?;
    if !acl.status.success() {
        return Err(io::Error::other(
            "Could not grant WebView2 renderer read access",
        ));
    }
    if let Err(e) = fs::rename(root, dest) {
        if !dest.join("msedgewebview2.exe").is_file() {
            return Err(e);
        }
    }
    Ok(())
}

pub fn prepare() -> io::Result<()> {
    if !cfg!(feature = "smoke") && wry::webview_version().is_ok() {
        return Ok(());
    }
    let base = PathBuf::from(
        env::var_os("LOCALAPPDATA").ok_or_else(|| io::Error::other("Missing local app data"))?,
    )
    .join("InterruptedRuntime");
    let dest = base.join(VERSION);
    if !dest.join("msedgewebview2.exe").is_file() {
        fs::create_dir_all(&base)?;
        let temp = base.join(format!(
            "extract-{}-{}",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        fs::create_dir(&temp)?;
        let result = unpack(&temp, &dest);
        let _ = fs::remove_dir_all(&temp);
        result?;
    }
    env::set_var("WEBVIEW2_BROWSER_EXECUTABLE_FOLDER", dest);
    Ok(())
}

pub fn report(error: io::Error) {
    let message: Vec<u16> = format!("Could not prepare the bundled WebView2 runtime. {error}\0")
        .encode_utf16()
        .collect();
    unsafe {
        MessageBoxW(
            null_mut(),
            message.as_ptr(),
            windows_sys::core::w!("Interrupted"),
            MB_OK | MB_ICONERROR,
        );
    }
}
