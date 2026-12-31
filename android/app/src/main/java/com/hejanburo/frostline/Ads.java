package com.hejanburo.frostline;

import android.app.Activity;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.RequestConfiguration;
import com.google.android.gms.ads.interstitial.InterstitialAd;
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;
import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;
import org.json.JSONException;
import org.json.JSONObject;

/** Reklam izni (UMP) ve AdMob. Reklam, izin durumu elverdiğinde yüklenir. */
final class Ads {
    private static final long LIFE = 55 * 60_000L; // yüklenen reklam 1 saat geçerlidir
    private final Activity a;
    private final Runnable changed;
    private final Handler h = new Handler(Looper.getMainLooper());
    private ConsentInformation consent;
    private RewardedAd rew;
    private InterstitialAd inter;
    private long rewAt, interAt;
    private int rewFail, interFail, askFail;
    private boolean started, showing, closed;
    private boolean riding, rewWait, interWait;

    Ads(Activity a, Runnable changed) { this.a = a; this.changed = changed; }

    void start() {
        consent = UserMessagingPlatform.getConsentInformation(a);
        askConsent();
        init(); // önceki oturumda verilmiş izin varsa bekleme
    }
    // Çevrimdışı açılışta izin bilgisi alınamaz: bağlantı gelene dek aralıklarla yeniden denenir
    private void askConsent() {
        if (closed) return;
        consent.requestConsentInfoUpdate(a, new ConsentRequestParameters.Builder().build(),
            () -> { if (!closed) UserMessagingPlatform.loadAndShowConsentFormIfRequired(a, e -> init()); },
            e -> { init(); h.postDelayed(this::askConsent, delay(askFail++)); });
    }
    private void init() {
        if (closed) return;
        changed.run();
        if (started || !consent.canRequestAds()) return;
        started = true;
        MobileAds.setRequestConfiguration(new RequestConfiguration.Builder().setMaxAdContentRating(RequestConfiguration.MAX_AD_CONTENT_RATING_T).build());
        new Thread(() -> MobileAds.initialize(a.getApplicationContext(), s -> h.post(() -> { loadRew(); loadInter(); }))).start();
    }

    private static long delay(int n) { return Math.min(300_000L, 15_000L << Math.min(n, 5)); }
    /** Reklam sayfası oyunla aynı işlemcide açılır: sürüşte yükleme beklemeye alınır, sürüş bitince yapılır. */
    void ride(boolean on) {
        riding = on;
        if (on) return;
        if (rewWait) { rewWait = false; loadRew(); }
        if (interWait) { interWait = false; loadInter(); }
    }
    private void loadRew() {
        if (closed || !consent.canRequestAds()) return;
        if (riding) { rewWait = true; return; }
        RewardedAd.load(a, BuildConfig.REWARDED, new AdRequest.Builder().build(), new RewardedAdLoadCallback() {
            @Override public void onAdLoaded(RewardedAd ad) { rew = ad; rewAt = SystemClock.elapsedRealtime(); rewFail = 0; changed.run(); }
            @Override public void onAdFailedToLoad(LoadAdError e) { rew = null; changed.run(); h.postDelayed(Ads.this::loadRew, delay(rewFail++)); }
        });
    }
    private void loadInter() {
        if (closed || !consent.canRequestAds()) return;
        if (riding) { interWait = true; return; }
        InterstitialAd.load(a, BuildConfig.INTERSTITIAL, new AdRequest.Builder().build(), new InterstitialAdLoadCallback() {
            @Override public void onAdLoaded(InterstitialAd ad) { inter = ad; interAt = SystemClock.elapsedRealtime(); interFail = 0; changed.run(); }
            @Override public void onAdFailedToLoad(LoadAdError e) { inter = null; changed.run(); h.postDelayed(Ads.this::loadInter, delay(interFail++)); }
        });
    }
    private static boolean fresh(long t) { return SystemClock.elapsedRealtime() - t < LIFE; }

    JSONObject state() {
        try {
            return new JSONObject().put("rewarded", rew != null).put("interstitial", inter != null)
                .put("privacy", consent != null && consent.getPrivacyOptionsRequirementStatus() == ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED);
        } catch (JSONException e) { return new JSONObject(); }
    }

    /** Ödül yalnız reklam sonuna kadar izlenirse verilir; cevap reklam kapanınca döner. */
    void rewarded(MainActivity.Reply r) {
        RewardedAd ad = rew;
        if (ad == null || showing) { r.done(true, false); return; }
        rew = null;
        if (!fresh(rewAt)) { changed.run(); loadRew(); r.done(true, false); return; }
        final boolean[] won = {false};
        showing = true;
        ad.setFullScreenContentCallback(new FullScreenContentCallback() {
            @Override public void onAdDismissedFullScreenContent() { end(); }
            @Override public void onAdFailedToShowFullScreenContent(AdError e) { end(); }
            private void end() { showing = false; changed.run(); loadRew(); r.done(true, won[0]); }
        });
        ad.show(a, item -> won[0] = true);
    }
    void interstitial(MainActivity.Reply r) {
        InterstitialAd ad = inter;
        if (ad == null || showing) { r.done(true, false); return; }
        inter = null;
        if (!fresh(interAt)) { changed.run(); loadInter(); r.done(true, false); return; }
        showing = true;
        ad.setFullScreenContentCallback(new FullScreenContentCallback() {
            @Override public void onAdDismissedFullScreenContent() { end(true); }
            @Override public void onAdFailedToShowFullScreenContent(AdError e) { end(false); }
            private void end(boolean shown) { showing = false; changed.run(); loadInter(); r.done(true, shown); }
        });
        ad.show(a);
    }
    void privacy(MainActivity.Reply r) {
        UserMessagingPlatform.showPrivacyOptionsForm(a, e -> {
            if (!consent.canRequestAds()) { rew = null; inter = null; } else init();
            changed.run();
            r.done(e == null, e == null ? null : e.getMessage());
        });
    }
    void close() { closed = true; h.removeCallbacksAndMessages(null); }
}
