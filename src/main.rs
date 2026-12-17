#![windows_subsystem = "windows"]

use std::{borrow::Cow, time::Duration};
use tao::{
    dpi::LogicalSize,
    event::{Event, WindowEvent},
    event_loop::{ControlFlow, EventLoop},
    window::WindowBuilder,
};
use wry::{http::Response, WebContext, WebViewBuilder};

#[cfg(windows)]
fn show_startup_error() {
    use std::ptr::null_mut;
    use windows_sys::{
        core::w,
        Win32::UI::{Shell::ShellExecuteW, WindowsAndMessaging::*},
    };
    // All strings are static, NUL-terminated UTF-16. No window owns this startup dialog.
    unsafe {
        if wry::webview_version().is_err() {
            let answer = MessageBoxW(null_mut(),
                w!("Interrupted needs the Microsoft Edge WebView2 Runtime. Open Microsoft's download page? After installation, launch Interrupted again."),
                w!("Interrupted"), MB_YESNO | MB_ICONINFORMATION);
            if answer == IDYES {
                ShellExecuteW(
                    null_mut(),
                    w!("open"),
                    w!("https://developer.microsoft.com/en-us/microsoft-edge/webview2/"),
                    std::ptr::null(),
                    std::ptr::null(),
                    SW_SHOWNORMAL,
                );
            }
        } else {
            MessageBoxW(null_mut(), w!("Interrupted could not start WebView2. Check that your local app data folder is writable and try again."), w!("Interrupted"), MB_OK | MB_ICONERROR);
        }
    }
}

#[cfg(all(windows, feature = "bundled"))]
mod runtime;
fn main() {
    #[cfg(all(windows, feature = "bundled"))]
    if let Err(error) = runtime::prepare() {
        runtime::report(error);
        return;
    }
    #[cfg(windows)]
    use tao::{platform::windows::IconExtWindows, window::Icon};
    let events = EventLoop::new();
    let builder = WindowBuilder::new();
    #[cfg(windows)]
    let builder = builder.with_window_icon(Icon::from_resource(1, None).ok());
    let window = builder
        .with_theme(Some(tao::window::Theme::Dark))
        .with_title("Interrupted")
        .with_inner_size(LogicalSize::new(1170., 878.))
        .with_min_inner_size(LogicalSize::new(430., 480.))
        .build(&events)
        .unwrap();
    #[cfg(all(windows, not(feature = "smoke")))]
    let dir =
        std::path::PathBuf::from(std::env::var_os("LOCALAPPDATA").unwrap()).join("Interrupted");
    #[cfg(all(not(windows), not(feature = "smoke")))]
    let dir = std::path::PathBuf::from(std::env::var_os("HOME").unwrap()).join(
        if cfg!(target_os = "macos") {
            "Library/Application Support/Interrupted"
        } else {
            ".local/share/interrupted"
        },
    );
    // Retain the old browser profile when upgrading, without moving user files.
    #[cfg(not(feature = "smoke"))]
    let dir = {
        let legacy = dir.with_file_name(if cfg!(target_os = "linux") {
            "hushpop"
        } else {
            "Hushpop"
        });
        if !dir.exists() && legacy.is_dir() {
            legacy
        } else {
            dir
        }
    };
    #[cfg(feature = "smoke")]
    let dir = std::env::current_dir()
        .unwrap()
        .join("target/roll-test-profile");
    std::fs::create_dir_all(&dir).unwrap();
    let mut context = WebContext::new(Some(dir));
    let active = std::sync::Arc::new(std::sync::atomic::AtomicBool::new(false));
    let flag = active.clone();
    let builder = WebViewBuilder::new_with_web_context(&mut context).with_ipc_handler(move |req| {
        #[cfg(feature = "smoke")]
        if req.body().starts_with("RESULT") {
            std::fs::write("target/smoke.txt", req.body()).unwrap();
            std::process::exit(0)
        }
        flag.store(req.body() == "start", std::sync::atomic::Ordering::Relaxed);
    });
    #[cfg(feature = "smoke")]
    let builder = builder.with_initialization_script(include_str!("../smoke.js"));
    // Keep the original origin so IndexedDB and settings remain accessible.
    let builder = builder
        .with_autoplay(true)
        .with_custom_protocol("hush".into(), |_, req| {
            let path = req.uri().path();
            let (mime, data): (_, Cow<'static, [u8]>) = match path {
                "" | "/" => (
                    "text/html; charset=utf-8",
                    Cow::Borrowed(include_bytes!("../index.html")),
                ),
                "/app.js" => (
                    "text/javascript; charset=utf-8",
                    Cow::Borrowed(include_bytes!("../app.js")),
                ),
                "/inter" => (
                    "font/woff2",
                    Cow::Borrowed(include_bytes!("../fonts/inter-latin-wght-normal.woff2")),
                ),
                "/hk" => (
                    "font/woff2",
                    Cow::Borrowed(include_bytes!("../fonts/HKGrotesk-Medium.woff2")),
                ),
                "/licenses" => (
                    "text/plain; charset=utf-8",
                    Cow::Borrowed(
                        concat!(
                            include_str!("../fonts/LICENSE"),
                            "\n",
                            include_str!("../fonts/HKGrotesk-OFL.txt")
                        )
                        .as_bytes(),
                    ),
                ),
                _ => {
                    return Response::builder()
                        .status(404)
                        .body(Cow::Borrowed(&[][..]))
                        .unwrap()
                }
            };
            Response::builder()
                .header("Content-Type", mime)
                .header("Cache-Control", "no-store")
                .body(data)
                .unwrap()
        })
        .with_url("hush://localhost/");
    #[cfg(target_os = "linux")]
    let result = {
        use tao::platform::unix::WindowExtUnix;
        use wry::WebViewBuilderExtUnix;
        builder.build_gtk(window.default_vbox().unwrap())
    };
    #[cfg(not(target_os = "linux"))]
    let result = builder.build(&window);
    let view = match result {
        Ok(view) => view,
        Err(err) => {
            eprintln!("Interrupted: {err}");
            #[cfg(windows)]
            show_startup_error();
            return;
        }
    };
    // Native clock keeps the session moving when background web timers are throttled.
    let proxy = events.create_proxy();
    std::thread::spawn(move || loop {
        std::thread::sleep(Duration::from_millis(50));
        if active.load(std::sync::atomic::Ordering::Relaxed) && proxy.send_event(()).is_err() {
            break;
        }
    });
    events.run(move |event, _, flow| {
        let _keep_alive = &window;
        if let Event::WindowEvent {
            event: WindowEvent::CloseRequested,
            ..
        } = event
        {
            *flow = ControlFlow::Exit;
            return;
        }
        if let Event::UserEvent(()) = event {
            let _ = view.evaluate_script("window.tick?.()");
        }
        *flow = ControlFlow::Wait;
    });
}
