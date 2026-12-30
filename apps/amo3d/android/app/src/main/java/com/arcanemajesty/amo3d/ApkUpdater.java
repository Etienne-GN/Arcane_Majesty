package com.arcanemajesty.amo3d;

import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;

// In-app updates: download a release APK from GitHub, or a build from the player's own game server, into the app's cache (with progress events), then hand it
// to Android's package installer — no browser. Android still asks the player to confirm, and the first time to
// allow this app to install updates ("install unknown apps").
@CapacitorPlugin(name = "ApkUpdater")
public class ApkUpdater extends Plugin {

    @PluginMethod
    public void canInstall(PluginCall call) {
        JSObject r = new JSObject();
        r.put("allowed", Build.VERSION.SDK_INT < Build.VERSION_CODES.O || getContext().getPackageManager().canRequestPackageInstalls());
        call.resolve(r);
    }

    @PluginMethod
    public void openInstallSettings(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Intent i = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName()));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
        }
        call.resolve();
    }

    @PluginMethod
    public void downloadAndInstall(PluginCall call) {
        String url = call.getString("url");
        String sha = call.getString("sha256");
        boolean github = url != null && url.startsWith("https://github.com/");
        if (!github && !(fromServer(url) && sha != null)) { call.reject("Only GitHub releases, or your own server"); return; }
        new Thread(() -> {
            try {
                File dir = new File(getContext().getCacheDir(), "updates");
                dir.mkdirs();
                for (File old : dir.listFiles()) old.delete();
                File apk = new File(dir, "update.apk");
                HttpURLConnection c = open(url);
                long total = c.getContentLengthLong(), done = 0;
                try (InputStream in = c.getInputStream(); FileOutputStream out = new FileOutputStream(apk)) {
                    byte[] buf = new byte[65536];
                    int n, lastPct = -1;
                    while ((n = in.read(buf)) > 0) {
                        out.write(buf, 0, n);
                        done += n;
                        int pct = total > 0 ? (int) (done * 100 / total) : -1;
                        if (pct != lastPct) { lastPct = pct; JSObject p = new JSObject(); p.put("percent", pct); p.put("bytes", done); notifyListeners("progress", p); }
                    }
                }
                if (sha != null && !sha.equalsIgnoreCase(sha256(apk))) { apk.delete(); throw new Exception("the file is damaged, nothing was installed"); }
                if (!github) checkApk(apk);
                Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", apk);
                Intent i = new Intent(Intent.ACTION_VIEW);
                i.setDataAndType(uri, "application/vnd.android.package-archive");
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(i);
                call.resolve();
            } catch (Exception e) {
                call.reject("Download failed: " + e.getMessage());
            }
        }).start();
    }

    // The player's own game server: https anywhere, plain http only on a private network (home, VPN).
    private static boolean fromServer(String url) {
        if (url == null) return false;
        Uri u = Uri.parse(url);
        String host = u.getHost();
        if (host == null || !"/app/latest.apk".equals(u.getPath())) return false;
        if ("https".equals(u.getScheme())) return true;
        return "http".equals(u.getScheme()) && host.matches("(10\\.\\d+|192\\.168|172\\.(1[6-9]|2\\d|3[01])|100\\.(6[4-9]|[7-9]\\d|1[01]\\d|12[0-7]))\\.\\d+\\.\\d+");
    }

    private static String sha256(File f) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        try (InputStream in = new java.io.FileInputStream(f)) {
            byte[] buf = new byte[65536];
            int n;
            while ((n = in.read(buf)) > 0) md.update(buf, 0, n);
        }
        StringBuilder s = new StringBuilder();
        for (byte b : md.digest()) s.append(String.format("%02x", b));
        return s.toString();
    }

    // Is it this game, and not older than what is installed? (Android itself checks that it is signed with the same key.)
    @SuppressWarnings("deprecation")
    private void checkApk(File apk) throws Exception {
        PackageManager pm = getContext().getPackageManager();
        String me = getContext().getPackageName();
        PackageInfo got = pm.getPackageArchiveInfo(apk.getPath(), 0), have = pm.getPackageInfo(me, 0);
        if (got == null || !me.equals(got.packageName)) throw new Exception("this file is not Arcane Majesty");
        if (got.versionCode < have.versionCode) throw new Exception("the server's build is older than yours");
    }

    // GitHub answers a release download with redirects to its file host: follow them (https only).
    private HttpURLConnection open(String url) throws Exception {
        for (int hops = 0; hops < 6; hops++) {
            HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
            c.setInstanceFollowRedirects(false);
            c.setConnectTimeout(15000);
            c.setReadTimeout(30000);
            int code = c.getResponseCode();
            if (code >= 300 && code < 400) {
                String next = c.getHeaderField("Location");
                c.disconnect();
                if (next == null || !next.startsWith("https://")) throw new Exception("bad redirect");
                url = next;
                continue;
            }
            if (code != 200) throw new Exception("HTTP " + code);
            return c;
        }
        throw new Exception("too many redirects");
    }
}
