#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
export JAVA_HOME=${JAVA_HOME:-$(dirname "$(dirname "$(readlink -f "$(command -v javac)")")")}
export PATH="$JAVA_HOME/bin:$PATH"
export JAVA_TOOL_OPTIONS='-Xms16m -Xmx384m -XX:ActiveProcessorCount=2 -XX:-UsePerfData'
SDK=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
KEYDIR=${KEYDIR:-$PWD/../.prism-signing}
APK="${APK:-$PWD/../TenonCAD-1.0.0-beta.7.apk}"
umask 077
mkdir -p assets "$KEYDIR"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
aapt package -f -M AndroidManifest.xml -S res -A assets -I "$SDK" -F "$work/app.apk"
mkdir "$work/classes"
javac -encoding UTF-8 -source 8 -target 8 -Xlint:-options -bootclasspath "$SDK" -d "$work/classes" $(find src -name "*.java")
java -cp "${TOOL_JARS:-/usr/share/java}/com.android.dx.jar" com.android.dx.command.Main --dex --output="$work/classes.dex" "$work/classes"
(cd "$work" && aapt add app.apk classes.dex)
zipalign -f 4 "$work/app.apk" "$work/aligned.apk"
if [ ! -e "$KEYDIR/release.p12" ];then
  if [ "${REQUIRE_SIGNING:-0}" = 1 ] || [ -e "$KEYDIR/pass" ];then echo 'Expected signing key missing; refusing to replace it.' >&2;exit 1;fi
  openssl rand -hex 32 > "$KEYDIR/pass"
  keytool -genkeypair -alias prism -keystore "$KEYDIR/release.p12" -storetype PKCS12 -storepass:file "$KEYDIR/pass" -keyalg RSA -keysize 3072 -validity 10000 -dname 'CN=TenonCAD Local App'
fi
java -cp "${TOOL_JARS:-/usr/share/java}/*" com.android.apksigner.ApkSignerTool sign --ks "$KEYDIR/release.p12" --ks-pass "file:$KEYDIR/pass" --v4-signing-enabled false --out "$work/result.apk" "$work/aligned.apk"
java -cp "${TOOL_JARS:-/usr/share/java}/*" com.android.apksigner.ApkSignerTool verify --verbose "$work/result.apk"
zipalign -c 4 "$work/result.apk"
unzip -p "$work/result.apk" assets/index.html | cmp - assets/index.html
aapt dump badging "$work/result.apk" | head -12 || true
cp "$work/result.apk" "$APK"
ls -lh "$APK"
