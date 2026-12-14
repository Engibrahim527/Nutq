package com.nutq.studio

import android.annotation.SuppressLint
import android.content.ContentValues
import android.content.Intent
import org.json.JSONObject
import java.security.MessageDigest
import java.net.HttpURLConnection
import java.net.URL
import java.io.FileInputStream
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.Manifest
import android.content.pm.PackageManager
import android.os.Environment
import android.provider.MediaStore
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.util.Base64
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.webkit.WebViewAssetLoader
import java.io.File
import java.io.FileOutputStream
import java.util.Locale
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.atomic.AtomicInteger

/**
 * Nutq Studio for Android.
 * The video engine (drawing, music, encoding to MP4) is the same web engine as the online studio, bundled
 * inside the APK and run offline in a WebView. Kotlin adds what only the phone can do:
 *  - the phone's own text-to-speech in English and Arabic (for words outside the built-in bank),
 *  - saving videos to the gallery (Movies/Nutq) and sharing them to Facebook or any app,
 *  - picking photos and recordings from the phone.
 */
class MainActivity : ComponentActivity() {

    private lateinit var web: WebView
    private var tts: TextToSpeech? = null
    @Volatile private var ttsReady = false
    private val pendingTts = mutableListOf<Triple<String, String, String>>()
    private var fileCallback: ValueCallback<Array<Uri>>? = null

    private val pickFile = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { res ->
        val data = res.data
        val uris: Array<Uri>? = when {
            res.resultCode != RESULT_OK || data == null -> null
            data.clipData != null -> Array(data.clipData!!.itemCount) { data.clipData!!.getItemAt(it).uri }
            data.data != null -> arrayOf(data.data!!)
            else -> null
        }
        fileCallback?.onReceiveValue(uris)
        fileCallback = null
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

        // serve the bundled web app from https://appassets.androidplatform.net/assets/web/ so ES modules and fetch() work
        dropStaleUpdate()
        val loader = WebViewAssetLoader.Builder().addPathHandler("/assets/", AssetHandler()).build()

        web = WebView(this)
        setContentView(web)
        // keep the web engine at full priority even when the app is in the background (video production)
        web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false)
        with(web.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            mediaPlaybackRequiresUserGesture = false
            allowFileAccess = false
            allowContentAccess = true
            textZoom = 100
        }
        web.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
                loader.shouldInterceptRequest(request.url)

            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val u = request.url
                if (u.host == "appassets.androidplatform.net") return false
                runCatching { startActivity(Intent(Intent.ACTION_VIEW, u)) }
                return true
            }
        }
        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(view: WebView, cb: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
                fileCallback?.onReceiveValue(null)
                fileCallback = cb
                val types = params.acceptTypes.flatMap { it.split(',') }.map { it.trim() }.filter { it.isNotEmpty() }.toTypedArray()
                val intent = Intent(Intent.ACTION_GET_CONTENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = if (types.size == 1) types[0] else "*/*"
                    if (types.size > 1) putExtra(Intent.EXTRA_MIME_TYPES, types)
                }
                return try { pickFile.launch(intent); true } catch (e: Exception) { fileCallback = null; false }
            }
        }
        web.addJavascriptInterface(Bridge(), "NutqAndroid")
        Thread { runUpdate() }.start()
        if (savedInstanceState == null) web.loadUrl("https://appassets.androidplatform.net/assets/web/index.html#words")
        else web.restoreState(savedInstanceState)

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() { if (web.canGoBack()) web.goBack() else finish() }
        })

        tts = TextToSpeech(this) { status ->
            ttsReady = status == TextToSpeech.SUCCESS
            synchronized(pendingTts) { pendingTts.forEach { (id, text, lang) -> speakToFile(id, text, lang) }; pendingTts.clear() }
        }
    }

    override fun onSaveInstanceState(outState: Bundle) { super.onSaveInstanceState(outState); web.saveState(outState) }

    @Volatile private var visible = false
    @Volatile private var working = false
    override fun onStart() { super.onStart(); visible = true }
    override fun onStop() { visible = false; super.onStop() }

    override fun onDestroy() { runCatching { stopService(Intent(this, WorkService::class.java)) }; tts?.shutdown(); web.destroy(); super.onDestroy() }

    /** Serves assets with the right MIME types (JavaScript modules need text/javascript). */
    // ---------- over-the-air updates of the web app (no reinstall) ----------
    private val raw = "https://raw.githubusercontent.com/Engibrahim527/Nutq/main/app/"
    private fun bundledManifest() = JSONObject(assets.open("web/manifest.json").bufferedReader().use { it.readText() })
    private fun localManifest(): JSONObject { val f = File(filesDir, "web/manifest.json"); return if (f.isFile) JSONObject(f.readText()) else bundledManifest() }
    // a newer APK brings newer files than an old download: forget the download
    private fun dropStaleUpdate() = runCatching {
        val f = File(filesDir, "web/manifest.json")
        if (f.isFile && JSONObject(f.readText()).getLong("v") < bundledManifest().getLong("v")) File(filesDir, "web").deleteRecursively()
    }
    private fun fetchOnce(url: String): ByteArray {
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = 20000; c.readTimeout = 120000; c.useCaches = false
        try { if (c.responseCode != 200) throw IllegalStateException("http ${c.responseCode}"); return c.inputStream.use { it.readBytes() } } finally { c.disconnect() }
    }
    // a weak connection: try each file a few times before giving up
    private fun fetch(url: String): ByteArray {
        var last: Exception? = null
        repeat(4) { i -> try { return fetchOnce(url) } catch (e: Exception) { last = e; Thread.sleep(2000L * (i + 1)) } }
        throw last ?: IllegalStateException("fetch")
    }
    private fun js(code: String) = runOnUiThread { runCatching { web.evaluateJavascript(code, null) } }
    @Volatile private var updating = false
    private fun runUpdate() {
        if (updating) return
        updating = true
        try { if (!checkUpdate()) js("window.__nutqUpdNone && window.__nutqUpdNone()") }
        catch (e: Exception) { js("window.__nutqUpdFail && window.__nutqUpdFail()") }
        finally { updating = false }
    }
    private fun sha256(b: ByteArray) = MessageDigest.getInstance("SHA-256").digest(b).joinToString("") { "%02x".format(it) }
    /** Downloads what changed on GitHub. Files already fetched by an interrupted try are kept and reused. */
    private fun checkUpdate(): Boolean {
        val local = localManifest()
        val remote = JSONObject(String(fetch(raw + "manifest.json?t=" + System.currentTimeMillis() / 60000), Charsets.UTF_8))
        if (remote.getLong("v") <= local.getLong("v")) return false
        val rf = remote.getJSONObject("files"); val lf = local.getJSONObject("files")
        val stage = File(filesDir, "web-stage"); stage.mkdirs()
        val need = rf.keys().asSequence().filter { k -> !k.contains("..") && !k.startsWith("/") && lf.optString(k) != rf.getString(k) }.toList()
        val changed = ArrayList<String>()
        need.forEachIndexed { i, key ->
            js("window.__nutqUpdProg && window.__nutqUpdProg(${i}, ${need.size})")
            val want = rf.getString(key)
            val sf = File(stage, key)
            if (!(sf.isFile && sha256(sf.readBytes()) == want)) {
                // GitHub's cache can lag a few minutes after a push: retry a mismatched file before failing
                var bytes = fetch(raw + key.split('/').joinToString("/") { Uri.encode(it) } + "?v=" + remote.getLong("v"))
                if (sha256(bytes) != want) { Thread.sleep(20000); bytes = fetch(raw + key.split('/').joinToString("/") { Uri.encode(it) } + "?r=" + System.currentTimeMillis()) }
                if (sha256(bytes) != want) throw IllegalStateException("bad file $key")
                sf.apply { parentFile?.mkdirs(); writeBytes(bytes) }
            }
            changed.add(key)
        }
        js("window.__nutqUpdProg && window.__nutqUpdProg(${need.size}, ${need.size})")
        // everything arrived and checked out: put it in place, then record the new version
        val root = File(filesDir, "web")
        for (key in changed) { val dst = File(root, key); dst.parentFile?.mkdirs(); dst.delete(); File(stage, key).renameTo(dst) }
        File(root, "manifest.json").writeText(remote.toString())
        stage.deleteRecursively()
        runOnUiThread { web.evaluateJavascript("window.__nutqUpdated && window.__nutqUpdated(${changed.size})", null) }
        return true
    }

    private inner class AssetHandler : WebViewAssetLoader.PathHandler {
        override fun handle(path: String): WebResourceResponse? = try {
            val mime = when (path.substringAfterLast('.', "").lowercase()) {
                "html" -> "text/html"; "js", "mjs" -> "text/javascript"; "css" -> "text/css"; "json" -> "application/json"
                "mp3" -> "audio/mpeg"; "woff2" -> "font/woff2"; "png" -> "image/png"; "jpg", "jpeg" -> "image/jpeg"
                "svg" -> "image/svg+xml"; "webp" -> "image/webp"; "mp4" -> "video/mp4"; "wasm" -> "application/wasm"; else -> "application/octet-stream"
            }
            // an updated copy downloaded from GitHub wins over the one packed in the APK
            val upd = if (path.startsWith("web/")) File(filesDir, path) else null
            val stream = if (upd != null && upd.isFile) FileInputStream(upd) else assets.open(path)
            WebResourceResponse(mime, if (mime.startsWith("text") || mime.endsWith("json")) "utf-8" else null, stream)
        } catch (e: Exception) { null }
    }

    // ---------- text-to-speech to a WAV file, handed back to the page as base64 ----------
    private fun speakToFile(id: String, text: String, lang: String) {
        val engine = tts
        if (!ttsReady || engine == null) { reply(id, ""); return }
        val locale = if (lang == "ar") Locale("ar") else Locale.US
        val ok = engine.setLanguage(locale)
        if (ok == TextToSpeech.LANG_MISSING_DATA || ok == TextToSpeech.LANG_NOT_SUPPORTED) {
            runOnUiThread {
                Toast.makeText(this, if (lang == "ar") "ثبّت الصوت العربي من إعدادات «تحويل النص إلى كلام» في هاتفك" else "English voice is not installed", Toast.LENGTH_LONG).show()
            }
            reply(id, ""); return
        }
        engine.setSpeechRate(if (lang == "ar") 0.95f else 0.9f)
        val out = File(cacheDir, "tts-$id.wav")
        engine.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
            override fun onStart(utteranceId: String) {}
            override fun onDone(utteranceId: String) {
                val f = File(cacheDir, "tts-$utteranceId.wav")
                val b64 = runCatching { Base64.encodeToString(f.readBytes(), Base64.NO_WRAP) }.getOrDefault("")
                f.delete(); reply(utteranceId, b64)
            }
            @Deprecated("Deprecated in Java")
            override fun onError(utteranceId: String) { reply(utteranceId, "") }
            override fun onError(utteranceId: String, errorCode: Int) { reply(utteranceId, "") }
        })
        engine.synthesizeToFile(text, Bundle(), out, id)
    }

    private fun reply(id: String, b64: String) {
        runOnUiThread { web.evaluateJavascript("window.__nutqTts && window.__nutqTts('$id', '$b64')", null) }
    }

    // ---------- the JavaScript bridge ----------
    private val files = ConcurrentHashMap<String, Pair<File, FileOutputStream>>()
    private val names = ConcurrentHashMap<String, Pair<String, String>>()
    private val seq = AtomicInteger()

    inner class Bridge {
        @JavascriptInterface fun hasModel(): Boolean = false
        /** The page's «check for updates» button. */
        @JavascriptInterface fun update() { Thread { runUpdate() }.start() }
        @JavascriptInterface fun appVersion(): Int = 6

        /** Video production started / progressed / ended: keeps the app running in the background with a notification. */
        @JavascriptInterface fun work(on: Boolean, pct: Int, text: String) {
            val ctx = this@MainActivity
            if (on) {
                if (!working) {
                    working = true
                    if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
                        runOnUiThread { requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 3) }
                    runCatching { startForegroundService(Intent(ctx, WorkService::class.java).putExtra("pct", pct).putExtra("text", text)) }
                } else WorkService.update(ctx, pct, text)
            } else {
                working = false
                runCatching { stopService(Intent(ctx, WorkService::class.java)) }
                if (!visible && text.isNotBlank()) WorkService.done(ctx, text)
            }
        }

        @JavascriptInterface fun tts(id: String, text: String, lang: String) {
            runOnUiThread {
                if (ttsReady) speakToFile(id, text, lang) else synchronized(pendingTts) { pendingTts.add(Triple(id, text, lang)) }
            }
        }

        /** Saving a video: begin → chunk (base64 pieces) → end. */
        @JavascriptInterface fun begin(name: String, mime: String): String {
            val id = "f" + seq.incrementAndGet()
            val f = File(cacheDir, "out-$id")
            files[id] = f to FileOutputStream(f)
            names[id] = name to (if (mime.isBlank()) "video/mp4" else mime.substringBefore(';'))
            return id
        }

        @JavascriptInterface fun chunk(id: String, b64: String) {
            files[id]?.second?.write(Base64.decode(b64, Base64.DEFAULT))
        }

        @JavascriptInterface fun end(id: String, share: Boolean, text: String): Boolean {
            val (file, os) = files.remove(id) ?: return false
            val (name, mime) = names.remove(id) ?: return false
            os.close()
            return try {
                val values = ContentValues().apply {
                    put(MediaStore.Video.Media.DISPLAY_NAME, name)
                    put(MediaStore.Video.Media.MIME_TYPE, mime)
                    put(MediaStore.Video.Media.RELATIVE_PATH, Environment.DIRECTORY_MOVIES + "/Nutq")
                }
                val uri = contentResolver.insert(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, values) ?: return false
                contentResolver.openOutputStream(uri)?.use { out -> file.inputStream().use { it.copyTo(out) } }
                file.delete()
                if (share) runOnUiThread {
                    val send = Intent(Intent.ACTION_SEND).apply {
                        type = mime
                        putExtra(Intent.EXTRA_STREAM, uri)
                        if (text.isNotBlank()) putExtra(Intent.EXTRA_TEXT, text)
                        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                    }
                    startActivity(Intent.createChooser(send, "مشاركة الفيديو"))
                }
                true
            } catch (e: Exception) { false }
        }
    }
}
