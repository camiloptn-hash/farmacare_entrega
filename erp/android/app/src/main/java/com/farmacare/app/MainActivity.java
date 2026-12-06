package com.farmacare.app;

import android.os.Bundle;
import android.webkit.CookieManager;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {

        // Habilitar cookies antes de inicializar Capacitor.
        CookieManager cookieManager = CookieManager.getInstance();
        cookieManager.setAcceptCookie(true);

        // Registrar el componente nativo para guardar PDF.
        registerPlugin(PdfDownloadsPlugin.class);

        // Inicializar la aplicación.
        super.onCreate(savedInstanceState);

        // Habilitar cookies en el WebView.
        WebView webView = getBridge().getWebView();

        if (webView != null) {
            cookieManager.setAcceptThirdPartyCookies(webView, true);
        }
    }
}
