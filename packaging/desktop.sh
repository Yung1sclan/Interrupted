#!/bin/bash
set -euo pipefail
mkdir -p dist
version=$(awk -F'"' '/^version =/{print $2;exit}' Cargo.toml)
case "$(uname)" in
Linux)
  cargo build --release --locked
  root=$(mktemp -d)
  mkdir -p "$root/DEBIAN"
  install -Dm755 target/release/Hushpop "$root/usr/bin/hushpop"
  install -Dm644 packaging/hushpop.png "$root/usr/share/pixmaps/hushpop.png"
  install -Dm644 packaging/hushpop.desktop "$root/usr/share/applications/hushpop.desktop"
  cat > "$root/DEBIAN/control" <<EOF
Package: hushpop
Version: $version
Section: sound
Priority: optional
Architecture: amd64
Maintainer: Hushpop <174091342+Yung1sclan@users.noreply.github.com>
Depends: libc6 (>= 2.39), libgtk-3-0t64, libwebkit2gtk-4.1-0, gstreamer1.0-plugins-good
Description: Play personal sound clips at random intervals
EOF
  dpkg-deb --root-owner-group --build "$root" dist/Hushpop-Linux-amd64.deb
  dpkg-deb --info dist/Hushpop-Linux-amd64.deb
  ;;
Darwin)
  export MACOSX_DEPLOYMENT_TARGET=13.0
  cargo build --release --locked --target aarch64-apple-darwin --target x86_64-apple-darwin
  app=target/Hushpop.app
  mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources" target/hush.iconset
  lipo -create target/{aarch64,x86_64}-apple-darwin/release/Hushpop -output "$app/Contents/MacOS/Hushpop"
  lipo -info "$app/Contents/MacOS/Hushpop"
  for n in 16 32 128 256 512; do
    sips -z $n $n packaging/hushpop.png --out "target/hush.iconset/icon_${n}x${n}.png" >/dev/null
    sips -z $((2*n)) $((2*n)) packaging/hushpop.png --out "target/hush.iconset/icon_${n}x${n}@2x.png" >/dev/null
  done
  iconutil -c icns target/hush.iconset -o "$app/Contents/Resources/hush.icns"
  cat > "$app/Contents/Info.plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>CFBundleExecutable</key><string>Hushpop</string>
<key>CFBundleName</key><string>Hushpop</string>
<key>CFBundleIdentifier</key><string>io.github.yung1sclan.hushpop</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleIconFile</key><string>hush.icns</string>
<key>CFBundleShortVersionString</key><string>$version</string>
<key>CFBundleVersion</key><string>$version</string>
<key>LSMinimumSystemVersion</key><string>13.0</string>
<key>NSHighResolutionCapable</key><true/>
</dict></plist>
EOF
  plutil -lint "$app/Contents/Info.plist"
  codesign --force --sign - "$app"
  codesign --verify --strict "$app"
  ditto -c -k --keepParent "$app" dist/Hushpop-macOS-universal.zip
  ;;
*) exit 1 ;;
esac
