package cl.vectorsa.cotizador;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.core.content.FileProvider;
import androidx.webkit.WebSettingsCompat;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewFeature;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;

/**
 * Cotizador Vector · app nativa Android.
 * La interfaz web (index.html, app.js, core.js, docs.js, pdf.js) va empaquetada en assets/www
 * y se sirve con WebViewAssetLoader desde https://appassets.androidplatform.net (origen seguro:
 * IndexedDB y localStorage funcionan). Funciona sin conexión. Los datos quedan en el teléfono.
 */
public class MainActivity extends Activity {

    private static final String INICIO = "https://appassets.androidplatform.net/assets/www/index.html";
    private static final int REQ_ARCHIVO = 11;
    private static final int MAX_BYTES = 80 * 1024 * 1024;

    private WebView web;
    private ValueCallback<Uri[]> archivoCallback;
    private boolean cargada = false;
    private Intent pendiente;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        web = new WebView(this);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        if (WebViewFeature.isFeatureSupported(WebViewFeature.ALGORITHMIC_DARKENING)) {
            WebSettingsCompat.setAlgorithmicDarkeningAllowed(s, false); // sin modo oscuro forzado
        }

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return loader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if ("appassets.androidplatform.net".equals(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { /* sin app para abrirlo */ }
                return true;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                cargada = true;
                if (pendiente != null) { Intent i = pendiente; pendiente = null; recibir(i); }
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (archivoCallback != null) archivoCallback.onReceiveValue(null);
                archivoCallback = callback;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                try {
                    startActivityForResult(Intent.createChooser(i, "Archivo de datos del cotizador"), REQ_ARCHIVO);
                } catch (ActivityNotFoundException e) {
                    archivoCallback = null;
                    return false;
                }
                return true;
            }
        });

        web.addJavascriptInterface(new Puente(), "AndroidBridge");
        pendiente = getIntent();
        web.loadUrl(INICIO);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (cargada) recibir(intent); else pendiente = intent;
    }

    /** Archivo recibido con Compartir → Cotizador o Abrir con → Cotizador: se entrega a la app web. */
    private void recibir(Intent it) {
        if (it == null) return;
        Uri u = null;
        String accion = it.getAction();
        if (Intent.ACTION_SEND.equals(accion)) {
            Object x = it.getParcelableExtra(Intent.EXTRA_STREAM);
            if (x instanceof Uri) u = (Uri) x;
        } else if (Intent.ACTION_VIEW.equals(accion)) {
            u = it.getData();
        }
        if (u == null) return;
        final Uri uri = u;
        it.setAction(Intent.ACTION_MAIN); // no volver a procesarlo al rotar o volver
        new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    final String nombre = nombreDe(uri);
                    InputStream in = getContentResolver().openInputStream(uri);
                    if (in == null) throw new Exception("no se pudo abrir");
                    ByteArrayOutputStream out = new ByteArrayOutputStream();
                    byte[] buf = new byte[65536];
                    int n, total = 0;
                    while ((n = in.read(buf)) > 0) {
                        total += n;
                        if (total > MAX_BYTES) throw new Exception("archivo demasiado grande");
                        out.write(buf, 0, n);
                    }
                    in.close();
                    final String b64 = Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
                    runOnUiThread(new Runnable() {
                        @Override
                        public void run() {
                            web.evaluateJavascript("window._cotRecibir&&window._cotRecibir('" + b64 + "','" + js(nombre) + "')", null);
                        }
                    });
                } catch (final Exception e) {
                    runOnUiThread(new Runnable() {
                        @Override
                        public void run() {
                            Toast.makeText(MainActivity.this, "No pude leer el archivo: " + e.getMessage(), Toast.LENGTH_LONG).show();
                        }
                    });
                }
            }
        }).start();
    }

    private String nombreDe(Uri u) {
        String n = null;
        try (Cursor c = getContentResolver().query(u, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst()) n = c.getString(0);
        } catch (Exception e) { /* sin nombre */ }
        if (n == null) n = u.getLastPathSegment();
        return n == null ? "archivo" : n;
    }

    private static String js(String s) {
        return s.replace("\\", "\\\\").replace("'", "\\'").replace("\n", " ").replace("\r", " ");
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_ARCHIVO && archivoCallback != null) {
            archivoCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data));
            archivoCallback = null;
        }
    }

    @Override
    public void onBackPressed() {
        // Atrás: primero cierra la ficha o vuelve a Cliente; recién después sale de la app
        web.evaluateJavascript("(window._cotBack&&window._cotBack())?'1':'0'", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String v) {
                if (v == null || !v.contains("1")) MainActivity.super.onBackPressed();
            }
        });
    }

    @Override
    protected void onDestroy() {
        if (web != null) { web.destroy(); web = null; }
        super.onDestroy();
    }

    /** Funciones nativas disponibles para la app web como window.AndroidBridge */
    private class Puente {
        @JavascriptInterface
        public void sharePdf(String b64, String nombre) {
            try {
                byte[] b = Base64.decode(b64, Base64.DEFAULT);
                File dir = new File(getCacheDir(), "pdf");
                if (!dir.exists() && !dir.mkdirs()) throw new Exception("sin espacio");
                String limpio = nombre.replaceAll("[^A-Za-z0-9._-]+", "_");
                if (!limpio.toLowerCase().endsWith(".pdf")) limpio += ".pdf";
                File f = new File(dir, limpio);
                FileOutputStream fo = new FileOutputStream(f);
                fo.write(b);
                fo.close();
                Uri u = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".files", f);
                Intent s = new Intent(Intent.ACTION_SEND);
                s.setType("application/pdf");
                s.putExtra(Intent.EXTRA_STREAM, u);
                s.putExtra(Intent.EXTRA_SUBJECT, limpio.replace(".pdf", "").replace('_', ' '));
                s.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                Intent ch = Intent.createChooser(s, "Compartir PDF");
                ch.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                startActivity(ch);
            } catch (final Exception e) {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        Toast.makeText(MainActivity.this, "No pude compartir el PDF: " + e.getMessage(), Toast.LENGTH_LONG).show();
                    }
                });
            }
        }

        @JavascriptInterface
        public String version() {
            return BuildConfig.VERSION_NAME + " (" + BuildConfig.VERSION_CODE + ")";
        }

        @JavascriptInterface
        public String plataforma() {
            return "Android " + Build.VERSION.RELEASE;
        }
    }
}
