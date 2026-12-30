package com.hejanburo.frostline;

import android.app.Activity;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClient.BillingResponseCode;
import com.android.billingclient.api.BillingClient.ProductType;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.ConsumeParams;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Google Play satın alma. Teslimi ve tek sefer sayımını oyun yapar (src/core/store.js), burası yalnız Play ile konuşur. */
final class Store {
    private final Activity a;
    private final BillingClient c;
    private final Map<String, ProductDetails> items = new HashMap<>();
    private MainActivity.Reply buying;
    private String buyingId;

    Store(Activity a, Runnable late) {
        this.a = a;
        c = BillingClient.newBuilder(a).enableAutoServiceReconnection()
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .setListener((res, list) -> a.runOnUiThread(() -> updated(res, list, late))).build();
    }

    private void connected(MainActivity.Reply r, Runnable f) {
        if (c.isReady()) { f.run(); return; }
        final boolean[] once = {false};
        c.startConnection(new BillingClientStateListener() {
            @Override public void onBillingSetupFinished(BillingResult res) {
                a.runOnUiThread(() -> { if (once[0]) return; once[0] = true; if (ok(res)) f.run(); else fail(r, res); });
            }
            @Override public void onBillingServiceDisconnected() { a.runOnUiThread(() -> { if (once[0]) return; once[0] = true; r.done(false, "disconnected"); }); }
        });
    }
    private static boolean ok(BillingResult r) { return r.getResponseCode() == BillingResponseCode.OK; }
    private static void fail(MainActivity.Reply r, BillingResult b) { r.done(false, "billing " + b.getResponseCode()); }

    void products(JSONArray ids, MainActivity.Reply r) throws JSONException {
        List<QueryProductDetailsParams.Product> q = new ArrayList<>();
        for (int i = 0; i < ids.length(); i++) q.add(QueryProductDetailsParams.Product.newBuilder().setProductId(ids.getString(i)).setProductType(ProductType.INAPP).build());
        connected(r, () -> c.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(q).build(), (res, out) -> a.runOnUiThread(() -> {
            if (!ok(res)) { fail(r, res); return; }
            JSONArray j = new JSONArray();
            for (ProductDetails d : out.getProductDetailsList()) {
                ProductDetails.OneTimePurchaseOfferDetails o = d.getOneTimePurchaseOfferDetails();
                if (o == null) continue;
                items.put(d.getProductId(), d);
                try { j.put(new JSONObject().put("id", d.getProductId()).put("price", o.getFormattedPrice())); } catch (JSONException ignored) { }
            }
            r.done(true, j);
        })));
    }

    void buy(String id, MainActivity.Reply r) {
        ProductDetails d = items.get(id);
        if (d == null || buying != null) { r.done(false, "not available"); return; }
        BillingFlowParams.ProductDetailsParams.Builder p = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(d);
        ProductDetails.OneTimePurchaseOfferDetails o = d.getOneTimePurchaseOfferDetails();
        if (o != null && o.getOfferToken() != null && !o.getOfferToken().isEmpty()) p.setOfferToken(o.getOfferToken());
        buying = r; buyingId = id;
        BillingResult res = c.launchBillingFlow(a, BillingFlowParams.newBuilder().setProductDetailsParamsList(Collections.singletonList(p.build())).build());
        if (!ok(res)) { buying = null; fail(r, res); }
    }
    // Sonradan onaylanan (ör. nakit) ödemeler de buraya düşer: oyuna haber verilir, oyun pending() ile teslim alır
    private void updated(BillingResult res, List<Purchase> list, Runnable late) {
        MainActivity.Reply r = buying;
        buying = null;
        if (r != null && ok(res) && list != null) {
            for (Purchase p : list) if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED && p.getProducts().contains(buyingId)) { r.done(true, one(buyingId, p)); return; }
            r.done(true, "pending");
        } else if (r != null && res.getResponseCode() == BillingResponseCode.USER_CANCELED) r.done(true, null);
        else if (r != null) fail(r, res);
        if (ok(res)) late.run();
    }
    private static JSONObject one(String id, Purchase p) {
        try { return new JSONObject().put("id", id).put("token", p.getPurchaseToken()); } catch (JSONException e) { return new JSONObject(); }
    }

    void pending(MainActivity.Reply r) {
        connected(r, () -> c.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(ProductType.INAPP).build(), (res, list) -> a.runOnUiThread(() -> {
            if (!ok(res)) { fail(r, res); return; }
            JSONArray j = new JSONArray();
            for (Purchase p : list) if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) for (String id : p.getProducts()) j.put(one(id, p));
            r.done(true, j);
        })));
    }
    void consume(String token, MainActivity.Reply r) {
        connected(r, () -> c.consumeAsync(ConsumeParams.newBuilder().setPurchaseToken(token).build(), (res, t) -> a.runOnUiThread(() -> { if (ok(res)) r.done(true, null); else fail(r, res); })));
    }
    void close() { c.endConnection(); }
}
