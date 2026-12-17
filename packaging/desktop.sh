#!/bin/bash
set -euo pipefail
mkdir -p dist
version=$(awk -F'"' '/^version =/{print $2;exit}' Cargo.toml)
case "$(uname)" in
Linux)
  cargo build --release --locked
  root=$(mktemp -d)
  mkdir -p "$root/DEBIAN"
  install -Dm755 target/release/Interrupted "$root/usr/bin/interrupted"
  install -Dm644 packaging/interrupted.png "$root/usr/share/pixmaps/interrupted.png"
  install -Dm644 packaging/interrupted.desktop "$root/usr/share/applications/interrupted.desktop"
  cat > "$root/DEBIAN/control" <<EOF
Package: interrupted
Version: $version
Section: sound
Priority: optional
Architecture: amd64
Maintainer: Interrupted <174091342+Yung1sclan@users.noreply.github.com>
Depends: libc6 (>= 2.39), libgtk-3-0t64, libwebkit2gtk-4.1-0, gstreamer1.0-plugins-good
Description: Play personal sound clips at random intervals
EOF
  dpkg-deb --root-owner-group --build "$root" dist/Interrupted-Linux-amd64.deb
  dpkg-deb --info dist/Interrupted-Linux-amd64.deb
  ;;
Darwin)
  export MACOSX_DEPLOYMENT_TARGET=13.0
  cargo build --release --locked --target aarch64-apple-darwin --target x86_64-apple-darwin
  app=target/Interrupted.app
  mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources" target/interrupted.iconset
  lipo -create target/{aarch64,x86_64}-apple-darwin/release/Interrupted -output "$app/Contents/MacOS/Interrupted"
  lipo -info "$app/Contents/MacOS/Interrupted"
  for n in 16 32 128 256 512; do
    sips -z $n $n packaging/interrupted.png --out "target/interrupted.iconset/icon_${n}x${n}.png" >/dev/null
    sips -z $((2*n)) $((2*n)) packaging/interrupted.png --out "target/interrupted.iconset/icon_${n}x${n}@2x.png" >/dev/null
  done
  iconutil -c icns target/interrupted.iconset -o "$app/Contents/Resources/interrupted.icns"
  cat > "$app/Contents/Info.plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>CFBundleExecutable</key><string>Interrupted</string>
<key>CFBundleName</key><string>Interrupted</string>
<!-- Keep the original identifier for WebKit storage on upgrade. -->
<key>CFBundleIdentifier</key><string>io.github.yung1sclan.hushpop</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleIconFile</key><string>interrupted.icns</string>
<key>CFBundleShortVersionString</key><string>$version</string>
<key>CFBundleVersion</key><string>$version</string>
<key>LSMinimumSystemVersion</key><string>13.0</string>
<key>NSHighResolutionCapable</key><true/>
</dict></plist>
EOF
  plutil -lint "$app/Contents/Info.plist"
  codesign --force --sign - "$app"
  codesign --verify --strict "$app"
  ditto -c -k --keepParent "$app" dist/Interrupted-macOS-universal.zip
  ;;
*) exit 1 ;;
esac
