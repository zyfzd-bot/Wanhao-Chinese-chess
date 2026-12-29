package com.wanhao.chess;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Log;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;
import android.widget.Toast;

public class MainActivity extends Activity {

    private static final String TAG = "WanhaoChess";
    private static final String ASSET_URL = "file:///android_asset/index.html";
    private WebView web;
    private long lastBack = 0L;
    private boolean failed = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setBackgroundDrawableResource(android.R.color.black);
        try {
            if (Build.VERSION.SDK_INT >= 11) {
                getWindow().setFlags(
                        WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED,
                        WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED);
            }
        } catch (Throwable ignore) {
        }
        try {
            buildWebView();
        } catch (Throwable t) {
            Log.e(TAG, "webview init failed", t);
            showFallback(t);
        }
    }

    private void buildWebView() {
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#1b1210"));

        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#1b1210"));
        web.setLayoutParams(new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setBuiltInZoomControls(false);
        s.setSupportZoom(false);
        s.setDisplayZoomControls(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setSupportMultipleWindows(false);
        s.setSaveFormData(false);
        s.setSavePassword(false);
        s.setAllowFileAccess(true);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);

        if (Build.VERSION.SDK_INT >= 16) {
            try {
                s.setAllowFileAccessFromFileURLs(true);
                s.setAllowUniversalAccessFromFileURLs(true);
            } catch (Throwable ignore) {
            }
        }
        if (Build.VERSION.SDK_INT >= 17) {
            try {
                s.setMediaPlaybackRequiresUserGesture(false);
            } catch (Throwable ignore) {
            }
        }
        if (Build.VERSION.SDK_INT >= 21) {
            try {
                s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
            } catch (Throwable ignore) {
            }
        }
        if (Build.VERSION.SDK_INT >= 33) {
            try {
                s.setAlgorithmicDarkeningAllowed(false);
            } catch (Throwable ignore) {
            }
        }

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return openExternal(url);
            }

            @Override
            public void onReceivedError(WebView view, int errorCode, String description, String failingUrl) {
                Log.w(TAG, "load error " + errorCode + " " + description + " " + failingUrl);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                Log.i(TAG, "page finished " + url);
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage cm) {
                if (cm != null) {
                    Log.i(TAG, "console " + cm.message() + " @" + cm.lineNumber());
                }
                return true;
            }
        });

        root.addView(web);
        setContentView(root);
        web.loadUrl(ASSET_URL);
    }

    private boolean openExternal(String url) {
        if (url == null) {
            return false;
        }
        if (url.startsWith("file://")) {
            return false;
        }
        if (url.startsWith("http://") || url.startsWith("https://")) {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
            } catch (ActivityNotFoundException e) {
                Toast.makeText(this, "没有可用的浏览器", Toast.LENGTH_SHORT).show();
            }
            return true;
        }
        return true;
    }

    private void showFallback(Throwable t) {
        failed = true;
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#1b1210"));
        TextView tv = new TextView(this);
        tv.setTextColor(Color.parseColor("#f5e9d0"));
        tv.setTextSize(16f);
        tv.setPadding(48, 96, 48, 48);
        tv.setText("婉皓象棋没能启动。\n\n"
                + "这台设备的系统 WebView 组件版本过旧或已被禁用。\n\n"
                + "解决办法：在应用商店或设置里更新「Android System WebView」\n"
                + "（或「Chrome」），然后重新打开本应用。\n\n"
                + "系统版本：" + Build.VERSION.RELEASE + "  SDK " + Build.VERSION.SDK_INT
                + "\n错误：" + (t == null ? "unknown" : t.getClass().getSimpleName()));
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        tv.setLayoutParams(lp);
        root.addView(tv);
        setContentView(root);
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_BACK && !failed) {
            if (web != null && web.canGoBack()) {
                web.goBack();
                return true;
            }
            long now = System.currentTimeMillis();
            if (now - lastBack < 2000L) {
                finish();
                return true;
            }
            lastBack = now;
            Toast.makeText(this, "再按一次退出", Toast.LENGTH_SHORT).show();
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (web != null) {
            web.onPause();
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) {
            web.onResume();
        }
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            try {
                web.loadUrl("about:blank");
                web.stopLoading();
                web.setWebChromeClient(null);
                web.setWebViewClient(null);
                ViewGroup parent = (ViewGroup) web.getParent();
                if (parent != null) {
                    parent.removeView(web);
                }
                web.destroy();
            } catch (Throwable ignore) {
            }
            web = null;
        }
        super.onDestroy();
    }
}