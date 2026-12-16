package com.arcanemajesty.workshop;

import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;

// The Arcane Majesty Workshop (the Sculptor as an app, 2026-12-16). Not full screen (the user: "make it less
// full-screen, I can't use the menu at the top"): the page sits between the status bar and the navigation bar —
// Android draws apps edge to edge, so the WebView is given margins of the bars' (and the camera cutout's) size.
public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(ApkUpdater.class);   // updates from the GitHub releases (workshop-v…)
        super.onCreate(savedInstanceState);
        clearCacheAfterUpdate();
        getWindow().getDecorView().setBackgroundColor(Color.parseColor("#1d140c"));   // (behind the bars)
        WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView()).setAppearanceLightStatusBars(false);
        View web = getBridge().getWebView();
        ViewCompat.setOnApplyWindowInsetsListener(web, (v, insets) -> {
            Insets b = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime());
            ViewGroup.MarginLayoutParams lp = (ViewGroup.MarginLayoutParams) v.getLayoutParams();
            if (lp.leftMargin != b.left || lp.topMargin != b.top || lp.rightMargin != b.right || lp.bottomMargin != b.bottom) {
                lp.setMargins(b.left, b.top, b.right, b.bottom); v.setLayoutParams(lp);
            }
            return WindowInsetsCompat.CONSUMED;
        });
        ViewCompat.requestApplyInsets(web);
    }

    // The first start after an install or an update: the WebView's cache emptied, so nothing of the old version is served
    // (the models are in the WebView's storage: kept).
    private void clearCacheAfterUpdate() {
        try {
            long installed = getPackageManager().getPackageInfo(getPackageName(), 0).lastUpdateTime;
            android.content.SharedPreferences prefs = getSharedPreferences("workshop", MODE_PRIVATE);
            if (prefs.getLong("cacheClearedFor", 0) != installed) {
                if (getBridge() != null && getBridge().getWebView() != null) getBridge().getWebView().clearCache(true);
                prefs.edit().putLong("cacheClearedFor", installed).apply();
            }
        } catch (Exception e) { /* never stop the app for this */ }
    }
}
