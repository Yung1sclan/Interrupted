use std::{env, path::PathBuf, process::Command};
fn main() {
    if env::var("CARGO_CFG_TARGET_OS").as_deref() != Ok("windows") {
        return;
    }
    println!("cargo:rerun-if-changed=interrupted.ico");
    println!("cargo:rerun-if-changed=interrupted.rc");
    let sdk = PathBuf::from(env::var_os("ProgramFiles(x86)").unwrap()).join("Windows Kits/10/bin");
    let rc = std::fs::read_dir(sdk)
        .unwrap()
        .flatten()
        .map(|e| e.path().join("x64/rc.exe"))
        .filter(|p| p.exists())
        .max()
        .expect("Windows SDK required");
    let res = PathBuf::from(env::var_os("OUT_DIR").unwrap()).join("interrupted.res");
    let mut input = PathBuf::from("interrupted.rc");
    if env::var_os("CARGO_FEATURE_BUNDLED").is_some() {
        println!("cargo:rerun-if-changed=target/runtime.cab");
        let mut source = std::fs::read_to_string(&input).unwrap();
        source.push_str("\n101 RCDATA \"target/runtime.cab\"\n");
        input = res.with_extension("rc");
        std::fs::write(&input, source).unwrap();
    }
    assert!(Command::new(rc)
        .args(["/nologo", "/fo"])
        .arg(&res)
        .arg(input)
        .status()
        .unwrap()
        .success());
    println!("cargo:rustc-link-arg={}", res.display());
}
