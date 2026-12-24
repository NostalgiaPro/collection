package com.thenostalgiapro.shelf;

import android.content.Intent;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Bundle;
import android.util.Log;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
import android.view.MenuItem;
import android.view.ViewGroup;
import android.webkit.WebView;
import android.widget.ImageButton;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;
import com.google.android.material.bottomnavigation.BottomNavigationView;

public class MainActivity extends BridgeActivity {
    private static final int DARK = Color.parseColor("#101219");
    private static final int CREAM = Color.parseColor("#F6E1C6");
    private static final int RED = Color.parseColor("#A81622");
    private static final int DIM = Color.parseColor("#9A9488");

    private BottomNavigationView tabs;
    private TextView section;
    private WebView webView;
    private boolean suppressTab;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        installChrome();
        if (getBridge() != null) {
            getBridge().addWebViewListener(new WebViewListener() {
                @Override
                public void onPageStarted(WebView view) {
                    String url = view.getUrl();
                    if (url != null && (url.contains("daily.html") || url.contains("/data/daily.json"))) {
                        loadLocal("/index.html");
                    }
                }

                @Override
                public void onPageLoaded(WebView view) {
                    String url = view.getUrl() == null ? "" : view.getUrl();
                    Log.i("ShelfShell", "loaded " + url);
                    System.out.println("ShelfShell loaded " + url);
                    runOnUiThread(() -> syncTab(url));
                }
            });
        }
        routeIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        routeIntent(intent);
    }

    private void installChrome() {
        webView = findViewById(com.getcapacitor.android.R.id.webview);
        if (webView == null) return;
        ViewGroup parent = (ViewGroup) webView.getParent();
        parent.removeView(webView);
        parent.setBackgroundColor(DARK);

        LinearLayout column = new LinearLayout(this);
        column.setOrientation(LinearLayout.VERTICAL);
        column.setBackgroundColor(DARK);
        column.setLayoutParams(new ViewGroup.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        bar.setBackgroundColor(DARK);
        bar.setPadding(dp(4), dp(4), dp(4), dp(4));

        ImageButton back = iconButton(android.R.drawable.ic_media_previous, "Back");
        back.setOnClickListener(v -> {
            v.performHapticFeedback(HapticFeedbackConstants.CONTEXT_CLICK);
            if (webView.canGoBack()) webView.goBack();
        });
        bar.addView(back, new LinearLayout.LayoutParams(dp(44), dp(44)));

        section = new TextView(this);
        section.setText("Arcade");
        section.setTextColor(CREAM);
        section.setTypeface(Typeface.DEFAULT_BOLD);
        section.setTextSize(16);
        section.setPadding(dp(8), 0, dp(8), 0);
        bar.addView(section, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));

        ImageButton share = iconButton(android.R.drawable.ic_menu_share, "Share");
        share.setOnClickListener(v -> {
            v.performHapticFeedback(HapticFeedbackConstants.CONTEXT_CLICK);
            shareCurrent();
        });
        bar.addView(share, new LinearLayout.LayoutParams(dp(44), dp(44)));
        column.addView(bar);

        webView.setBackgroundColor(DARK);
        webView.setLayoutParams(new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
        column.addView(webView);

        tabs = new BottomNavigationView(this);
        tabs.setBackgroundColor(DARK);
        tabs.setItemIconTintList(tabColors());
        tabs.setItemTextColor(tabColors());
        tabs.getMenu().add(0, 0, 0, "Arcade").setIcon(R.drawable.ic_tab_arcade);
        tabs.getMenu().add(0, 1, 1, "Shelf").setIcon(R.drawable.ic_tab_shelf);
        tabs.getMenu().add(0, 2, 2, "Rankings").setIcon(R.drawable.ic_tab_lists);
        tabs.getMenu().add(0, 3, 3, "Demo").setIcon(R.drawable.ic_tab_demo);
        tabs.setSelectedItemId(0);
        tabs.setOnItemSelectedListener(this::onTab);
        column.addView(tabs);

        parent.addView(column);
        webView.post(() -> loadLocal("/arcade/index.html"));
        ViewCompat.setOnApplyWindowInsetsListener(column, (view, insets) -> {
            Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            view.setPadding(0, bars.top, 0, bars.bottom);
            return insets;
        });
    }

    private boolean onTab(MenuItem item) {
        if (suppressTab) return true;
        tabs.performHapticFeedback(HapticFeedbackConstants.CONTEXT_CLICK);
        switch (item.getItemId()) {
            case 1:
                section.setText("Shelf");
                loadLocal("/index.html");
                break;
            case 2:
                section.setText("Rankings");
                loadLocal("/rankings.html");
                break;
            case 3:
                section.setText("Demo");
                loadLocal("/play/index.html");
                break;
            default:
                section.setText("Arcade");
                loadLocal("/arcade/index.html");
                break;
        }
        return true;
    }

    private void syncTab(String url) {
        if (url.contains("offline.html")) {
            Log.i("ShelfShell", "error " + url);
            System.out.println("ShelfShell error " + url);
            return;
        }
        int id = 0;
        String title = "Arcade";
        if (url.contains("/play")) {
            id = 3;
            title = "Demo";
        } else if (url.contains("lists") || url.contains("reviews") || url.contains("rankings") || url.contains("overrated")) {
            id = 2;
            title = "Rankings";
        } else if (!url.contains("/arcade")) {
            id = 1;
            title = "Shelf";
        }
        suppressTab = true;
        tabs.setSelectedItemId(id);
        suppressTab = false;
        section.setText(title);
    }

    private void loadLocal(String pathAndQuery) {
        if (webView == null || getBridge() == null) return;
        String path = pathAndQuery.startsWith("/") ? pathAndQuery : "/" + pathAndQuery;
        String base = getBridge().getLocalUrl();
        if (base.endsWith("/")) base = base.substring(0, base.length() - 1);
        String url = base + path;
        if (!url.contains("app=")) url += url.contains("?") ? "&app=android" : "?app=android";
        webView.loadUrl(url);
    }

    private void routeIntent(Intent intent) {
        if (intent == null || intent.getData() == null) return;
        Uri uri = intent.getData();
        if (uri == null || !"nostalgiapro".equals(uri.getScheme())) return;
        String host = uri.getHost() == null ? "" : uri.getHost();
        String path;
        switch (host) {
            case "shelf":
                path = "/index.html";
                break;
            case "lists":
                path = "/rankings.html";
                break;
            case "demo":
                path = "/play/index.html";
                break;
            case "anniversaries":
                path = "/anniversaries.html";
                break;
            case "onthisday":
                path = "/onthisday.html";
                break;
            case "reviews":
                path = "/reviews.html";
                break;
            case "game":
                String slug = uri.getPath() == null ? "" : uri.getPath().replace("/", "");
                path = slug.isEmpty() ? "/arcade/index.html" : "/arcade/" + slug + "/index.html?npstart=1";
                break;
            default:
                path = "/arcade/index.html";
                break;
        }
        loadLocal(path);
    }

    private void shareCurrent() {
        if (webView == null) return;
        webView.evaluateJavascript("document.title", value -> {
            String title = value == null ? "Nostalgia Pro" : value.replaceAll("^\"|\"$", "");
            String current = webView.getUrl() == null ? "/" : webView.getUrl();
            String path = "/";
            int scheme = current.indexOf("://");
            if (scheme >= 0) {
                int slash = current.indexOf('/', scheme + 3);
                if (slash >= 0) path = current.substring(slash);
            }
            int query = path.indexOf('?');
            if (query >= 0) path = path.substring(0, query);
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType("text/plain");
            send.putExtra(Intent.EXTRA_SUBJECT, title);
            send.putExtra(Intent.EXTRA_TEXT, title + "\nhttps://thenostalgiapro.com" + path);
            startActivity(Intent.createChooser(send, "Share"));
        });
    }

    private ImageButton iconButton(int drawable, String description) {
        ImageButton button = new ImageButton(this);
        button.setImageResource(drawable);
        button.setBackgroundColor(DARK);
        button.setColorFilter(CREAM);
        button.setContentDescription(description);
        return button;
    }

    private ColorStateList tabColors() {
        return new ColorStateList(
            new int[][] { new int[] { android.R.attr.state_checked }, new int[] {} },
            new int[] { RED, DIM }
        );
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }
}
