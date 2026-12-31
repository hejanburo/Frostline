package com.hejanburo.frostline;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.webkit.WebViewAssetLoader;
import org.json.JSONArray;
import org.json.JSONObject;

/** Oyunu uygulama içindeki dosyalardan açar; reklam ve satın alma isteklerini oyuna bağlar. */
public class MainActivity extends Activity {
    private static final String HOST = WebViewAssetLoader.DEFAULT_DOMAIN;
    private WebView web;
    private Ads ads;
    private Store store;

    /** İsteğin cevabı: tek sefer, her zaman ana iş parçacığında. */
    interface Reply { void done(boolean ok, Object value); }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        // 90/120 Hz ekranlar oyunda 60'a sabitlenir: kareler eşit aralıkla gelir, telefon ısınıp yavaşlamaz
        WindowManager.LayoutParams lp = getWindow().getAttributes();
        lp.preferredRefreshRate = 60f;
        getWindow().setAttributes(lp);
        if (BuildConfig.DEBUG) WebView.setWebContentsDebuggingEnabled(true);
        web = new WebView(this);
        web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, true);
        web.setBackgroundColor(0xFF050912);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        final WebViewAssetLoader files = new WebViewAssetLoader.Builder().addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return files.shouldInterceptRequest(r.getUrl()); }
            // Köprü yalnız oyunun kendi sayfasına açıktır: başka adrese gidilmez
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !HOST.equals(r.getUrl().getHost()); }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }
        });
        web.addJavascriptInterface(new Bridge(), "FrostNative");
        setContentView(web);
        immersive();
        ads = new Ads(this, () -> event("ads", ads.state()));
        store = new Store(this, () -> event("store", null));
        web.loadUrl("https://" + HOST + "/www/index.html");
        ads.start();
    }

    private final class Bridge {
        @JavascriptInterface public void call(String id, String method, String arg) {
            runOnUiThread(() -> {
                if (isDestroyed()) return;
                Reply r = (ok, v) -> runOnUiThread(() -> js("window.__native&&__native.reply(" + JSONObject.quote(id) + "," + ok + "," + json(v) + ")"));
                try { handle(method, arg, r); } catch (Exception e) { r.done(false, String.valueOf(e.getMessage())); }
            });
        }
    }

    private void handle(String m, String arg, Reply r) throws Exception {
        switch (m) {
            case "ride": ads.ride("1".equals(arg)); r.done(true, null); break;
            case "info": r.done(true, new JSONObject().put("debug", BuildConfig.DEBUG).put("heat", heat())); break;
            case "ads": r.done(true, ads.state()); break;
            case "rewarded": ads.rewarded(r); break;
            case "interstitial": ads.interstitial(r); break;
            case "privacy": ads.privacy(r); break;
            case "products": store.products(new JSONArray(arg), r); break;
            case "buy": store.buy(arg, r); break;
            case "pending": store.pending(r); break;
            case "consume": store.consume(arg, r); break;
            case "policy": startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://hejanburo.github.io/gizlilik.html"))); r.done(true, null); break;
            default: r.done(false, "unknown " + m);
        }
    }

    // Telefon ısınınca oyun haber alır ve yükünü kademeli azaltır (Android 10+)
    private Object heatWatch;
    private int heat() { return Build.VERSION.SDK_INT >= 29 ? Math.min(4, getSystemService(PowerManager.class).getCurrentThermalStatus()) : 0; }
    private void watchHeat(boolean on) {
        if (Build.VERSION.SDK_INT < 29) return;
        PowerManager pm = getSystemService(PowerManager.class);
        if (on && heatWatch == null) {
            PowerManager.OnThermalStatusChangedListener l = s -> event("heat", Math.min(4, s));
            heatWatch = l;
            pm.addThermalStatusListener(l);
        } else if (!on && heatWatch != null) {
            pm.removeThermalStatusListener((PowerManager.OnThermalStatusChangedListener) heatWatch);
            heatWatch = null;
        }
    }
    @Override public void onTrimMemory(int level) { super.onTrimMemory(level); event("mem", level); }

    private static String json(Object v) {
        if (v == null) return "null";
        return v instanceof String ? JSONObject.quote((String) v) : v.toString();
    }
    private void event(String n, Object v) { runOnUiThread(() -> js("window.__native&&__native.event(" + JSONObject.quote(n) + "," + json(v) + ")")); }
    private void js(String code) { if (web != null) web.evaluateJavascript(code, null); }

    private void immersive() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getDecorView().getWindowInsetsController();
            if (c != null) { c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); c.hide(WindowInsets.Type.systemBars()); }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }
    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) immersive(); }
    @Override protected void onPause() { watchHeat(false); web.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); watchHeat(true); event("resume", null); }
    @Override protected void onDestroy() { store.close(); ads.close(); WebView w = web; web = null; w.destroy(); super.onDestroy(); }

    // Geri tuşu: önce oyun karar verir (duraklat, önceki ekran); ana menüdeyse uygulama arka plana gider
    private void goBack() { web.evaluateJavascript("!!(window.__native&&__native.back&&__native.back())", v -> { if (!"true".equals(v)) moveTaskToBack(true); }); }
    @Override protected void onStart() {
        super.onStart();
        if (Build.VERSION.SDK_INT >= 33 && back == null) { android.window.OnBackInvokedCallback k = this::goBack; back = k; getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, k); }
    }
    private Object back;
    // Android 13+ yukarıdaki geri çağrısını kullanır; bu yalnız eski sürümler için
    @android.annotation.SuppressLint("GestureBackNavigation") @SuppressWarnings("deprecation") @Override public void onBackPressed() { goBack(); }
}
