package com.mybiblebuddy.app

import android.Manifest
import android.annotation.SuppressLint
import android.app.AlarmManager
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.graphics.Color
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Message
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.updatePadding

class BackgroundPlayWebView(context: android.content.Context) : WebView(context) {
    override fun onWindowVisibilityChanged(visibility: Int) {
        if (visibility != View.GONE || !BackgroundMediaService.isBackgroundPlayActive) {
            super.onWindowVisibilityChanged(visibility)
        } else {
            // Brave Browser method: keep Blink/YouTube media pipeline active while screen locks or app backgrounds
            super.onWindowVisibilityChanged(View.VISIBLE)
        }
    }
}

class MainActivity : AppCompatActivity() {

    companion object {
        private const val BASE_URL = "https://mybiblebuddy.vercel.app"
        private const val OFFLINE_ASSET_URL = "file:///android_asset/offline.html"
    }

    private lateinit var rootContainer: FrameLayout
    private lateinit var webView: WebView
    private lateinit var splashOverlay: LinearLayout
    private lateinit var splashProgress: ProgressBar
    private lateinit var nativeMediaBridge: NativeMediaBridge

    private var fileUploadCallback: ValueCallback<Array<Uri>>? = null
    private var pendingWebPermissionRequest: PermissionRequest? = null
    private var splashHidden = false
    private var micPermissionRequestedFromJs = false
    private var notifPermissionRequestedFromJs = false

    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val callback = fileUploadCallback ?: return@registerForActivityResult
        fileUploadCallback = null
        val uris = WebChromeClient.FileChooserParams.parseResult(result.resultCode, result.data)
        callback.onReceiveValue(uris)
    }

    private val multiPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { results ->
        val micGranted = results[Manifest.permission.RECORD_AUDIO]
            ?: hasMicPermission()

        val webReq = pendingWebPermissionRequest
        if (webReq != null) {
            pendingWebPermissionRequest = null
            if (micGranted) {
                webReq.grant(webReq.resources)
            } else {
                webReq.deny()
            }
        }

        if (micPermissionRequestedFromJs) {
            micPermissionRequestedFromJs = false
            runJs("window.__mbbOnMicPermissionResult && window.__mbbOnMicPermissionResult($micGranted);")
        }

        if (notifPermissionRequestedFromJs) {
            notifPermissionRequestedFromJs = false
            val status = if (hasNotificationPermission()) "granted" else "denied"
            runJs("window.__mbbOnNotificationPermissionResult && window.__mbbOnNotificationPermissionResult('$status');")
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        AlarmScheduler.ensureNotificationChannel(this)
        nativeMediaBridge = NativeMediaBridge(this) {
            if (::webView.isInitialized) webView else null
        }

        val isDark = (resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) ==
            Configuration.UI_MODE_NIGHT_YES
        val bgColor = if (isDark) Color.parseColor("#16120E") else Color.parseColor("#F8F4EC")
        val textColor = if (isDark) Color.parseColor("#F5EDE1") else Color.parseColor("#2B2118")
        val mutedColor = if (isDark) Color.parseColor("#B8A694") else Color.parseColor("#6E5B49")

        rootContainer = FrameLayout(this).apply {
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
            setBackgroundColor(bgColor)
        }

        webView = BackgroundPlayWebView(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
            setBackgroundColor(bgColor)
            overScrollMode = View.OVER_SCROLL_NEVER
        }

        splashOverlay = LinearLayout(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(bgColor)
            val pad = dpToPx(32)
            setPadding(pad, pad, pad, pad)

            val logo = ImageView(this@MainActivity).apply {
                setImageResource(R.drawable.splash_logo)
                val size = dpToPx(96)
                layoutParams = LinearLayout.LayoutParams(size, size).apply {
                    bottomMargin = dpToPx(18)
                }
            }

            val title = TextView(this@MainActivity).apply {
                text = getString(R.string.app_name)
                textSize = 24f
                setTextColor(textColor)
                gravity = Gravity.CENTER
                layoutParams = LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.WRAP_CONTENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT
                ).apply {
                    bottomMargin = dpToPx(6)
                }
            }

            val subtitle = TextView(this@MainActivity).apply {
                text = getString(R.string.app_tagline)
                textSize = 13f
                setTextColor(mutedColor)
                gravity = Gravity.CENTER
                layoutParams = LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.WRAP_CONTENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT
                ).apply {
                    bottomMargin = dpToPx(24)
                }
            }

            splashProgress = ProgressBar(this@MainActivity).apply {
                isIndeterminate = true
                val pSize = dpToPx(28)
                layoutParams = LinearLayout.LayoutParams(pSize, pSize)
            }

            addView(logo)
            addView(title)
            addView(subtitle)
            addView(splashProgress)
        }

        rootContainer.addView(webView)
        rootContainer.addView(splashOverlay)
        setContentView(rootContainer)

        ViewCompat.setOnApplyWindowInsetsListener(rootContainer) { view, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars())
            view.updatePadding(
                left = bars.left,
                top = bars.top,
                right = bars.right,
                bottom = bars.bottom
            )
            insets
        }

        configureWebView()
        setupBackNavigation()

        val targetRoute = intent?.getStringExtra(AlarmScheduler.EXTRA_ALARM_ROUTE)
        val initialUrl = if (!targetRoute.isNullOrBlank() && targetRoute.startsWith("/")) {
            "$BASE_URL$targetRoute"
        } else {
            "$BASE_URL/"
        }

        if (savedInstanceState != null && targetRoute.isNullOrBlank()) {
            webView.restoreState(savedInstanceState)
            hideSplash()
        } else {
            webView.loadUrl(initialUrl)
        }

        // Request Microphone and Notification permissions cleanly on first run
        requestInitialPermissionsIfNeeded()

        rootContainer.postDelayed({ hideSplash() }, 5500L)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        if (intent.action == BackgroundMediaService.ACTION_BRIDGE_COMMAND) {
            val cmd = intent.getStringExtra(BackgroundMediaService.EXTRA_COMMAND) ?: ""
            if (cmd.isNotBlank()) {
                runJs("window.__mbbDispatchMediaCommand && window.__mbbDispatchMediaCommand(${org.json.JSONObject.quote(cmd)});")
            }
            return
        }
        val targetRoute = intent.getStringExtra(AlarmScheduler.EXTRA_ALARM_ROUTE)
        if (!targetRoute.isNullOrBlank() && targetRoute.startsWith("/")) {
            webView.loadUrl("$BASE_URL$targetRoute")
        }
    }

    private fun requestInitialPermissionsIfNeeded() {
        val needed = mutableListOf<String>()
        if (!hasMicPermission()) {
            needed.add(Manifest.permission.RECORD_AUDIO)
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && !hasNotificationPermission()) {
            needed.add(Manifest.permission.POST_NOTIFICATIONS)
        }
        if (needed.isNotEmpty()) {
            multiPermissionLauncher.launch(needed.toTypedArray())
        }
    }

    private fun hasMicPermission(): Boolean {
        return ContextCompat.checkSelfPermission(
            this,
            Manifest.permission.RECORD_AUDIO
        ) == PackageManager.PERMISSION_GRANTED
    }

    private fun hasNotificationPermission(): Boolean {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ContextCompat.checkSelfPermission(
                this,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
        } else {
            true
        }
    }

    @SuppressLint("SetJavaScriptEnabled", "JavascriptInterface")
    private fun configureWebView() {
        val settings = webView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.allowFileAccess = true
        settings.allowContentAccess = true
        settings.mediaPlaybackRequiresUserGesture = false
        settings.mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
        settings.setSupportMultipleWindows(true)
        settings.javaScriptCanOpenWindowsAutomatically = true
        settings.useWideViewPort = true
        settings.loadWithOverviewMode = true
        settings.cacheMode = if (isOnline()) {
            WebSettings.LOAD_DEFAULT
        } else {
            WebSettings.LOAD_CACHE_ELSE_NETWORK
        }
        settings.userAgentString = settings.userAgentString.replace("; wv", "")

        val cookieManager = CookieManager.getInstance()
        cookieManager.setAcceptCookie(true)
        cookieManager.setAcceptThirdPartyCookies(webView, true)

        webView.addJavascriptInterface(AndroidAppBridge(), "MyBibleBuddyNative")

        webView.webViewClient = object : WebViewClient() {
            override fun onPageStarted(view: WebView?, url: String?, favicon: android.graphics.Bitmap?) {
                super.onPageStarted(view, url, favicon)
                injectNativeBridgePolyfills()
            }

            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val url = request?.url ?: return false
                val scheme = url.scheme?.lowercase() ?: return false
                if (scheme == "http" || scheme == "https") {
                    val host = url.host?.lowercase() ?: ""
                    if (isInternalHost(host)) {
                        return false
                    }
                    openExternalUrl(url)
                    return true
                }
                if (scheme == "file") return false
                openExternalUrl(url)
                return true
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                hideSplash()
                injectNativeBridgePolyfills()
            }

            override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest?,
                error: WebResourceError?
            ) {
                super.onReceivedError(view, request, error)
                if (request?.isForMainFrame == true) {
                    hideSplash()
                    val current = request.url?.toString() ?: ""
                    if (!current.startsWith("file:///android_asset/")) {
                        view?.loadUrl(OFFLINE_ASSET_URL)
                    }
                }
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onProgressChanged(view: WebView?, newProgress: Int) {
                if (newProgress >= 85) {
                    hideSplash()
                }
            }

            override fun onPermissionRequest(request: PermissionRequest?) {
                if (request == null) return
                runOnUiThread {
                    val needsAudio = request.resources.contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE)
                    if (needsAudio && !hasMicPermission()) {
                        pendingWebPermissionRequest = request
                        multiPermissionLauncher.launch(arrayOf(Manifest.permission.RECORD_AUDIO))
                    } else {
                        request.grant(request.resources)
                    }
                }
            }

            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                fileUploadCallback?.onReceiveValue(null)
                fileUploadCallback = filePathCallback
                val intent = try {
                    fileChooserParams?.createIntent()
                } catch (_: Exception) {
                    null
                } ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = "*/*"
                }
                return try {
                    fileChooserLauncher.launch(intent)
                    true
                } catch (_: Exception) {
                    fileUploadCallback = null
                    false
                }
            }

            override fun onCreateWindow(
                view: WebView?,
                isDialog: Boolean,
                isUserGesture: Boolean,
                resultMsg: Message?
            ): Boolean {
                val transport = resultMsg?.obj as? WebView.WebViewTransport ?: return false
                val tempWebView = WebView(this@MainActivity)
                tempWebView.webViewClient = object : WebViewClient() {
                    override fun shouldOverrideUrlLoading(
                        v: WebView?,
                        request: WebResourceRequest?
                    ): Boolean {
                        val target = request?.url ?: return true
                        val host = target.host?.lowercase() ?: ""
                        if (isInternalHost(host)) {
                            webView.loadUrl(target.toString())
                        } else {
                            openExternalUrl(target)
                        }
                        return true
                    }
                }
                transport.webView = tempWebView
                resultMsg.sendToTarget()
                return true
            }
        }

        webView.setDownloadListener { url, _, _, _, _ ->
            if (!url.isNullOrBlank()) {
                openExternalUrl(Uri.parse(url))
            }
        }
    }

    /**
     * Injects WebView compatibility polyfills backed by native Android hardware:
     * 1. window.speechSynthesis & SpeechSynthesisUtterance -> Android TextToSpeech
     * 2. Resilient blob: Audio playback fallback -> Android MediaPlayer
     * 3. window.Notification + SelahDB alarms -> Android Notification & AlarmManager
     */
    private fun injectNativeBridgePolyfills() {
        val js = """
            (function() {
              if (window.__mbbBridgeInstalled) return;
              window.__mbbBridgeInstalled = true;
              var native = window.MyBibleBuddyNative;
              if (!native) return;

              // 1. Native Android TextToSpeech polyfill for window.speechSynthesis
              if (!('speechSynthesis' in window) || window.speechSynthesis.getVoices().length === 0) {
                var activeUtterances = {};
                var utterCounter = 0;

                window.__mbbOnTtsEnd = function(id) {
                  var u = activeUtterances[id];
                  if (u) {
                    delete activeUtterances[id];
                    if (typeof u.onend === 'function') u.onend({ type: 'end', utterance: u });
                  }
                };
                window.__mbbOnTtsError = function(id) {
                  var u = activeUtterances[id];
                  if (u) {
                    delete activeUtterances[id];
                    if (typeof u.onerror === 'function') u.onerror({ type: 'error', utterance: u });
                  }
                };

                if (typeof window.SpeechSynthesisUtterance !== 'function') {
                  window.SpeechSynthesisUtterance = function(text) {
                    this.text = text || '';
                    this.lang = 'en-NG';
                    this.rate = 1.0;
                    this.pitch = 1.0;
                    this.volume = 1.0;
                    this.voice = null;
                    this.onstart = null;
                    this.onend = null;
                    this.onerror = null;
                  };
                }

                window.speechSynthesis = {
                  speaking: false,
                  paused: false,
                  pending: false,
                  onvoiceschanged: null,
                  getVoices: function() {
                    try {
                      return JSON.parse(native.getTtsVoicesJson() || '[]');
                    } catch (e) {
                      return [{ name: 'Android Voice', voiceURI: 'android-native', lang: 'en-NG', localService: true, default: true }];
                    }
                  },
                  speak: function(utterance) {
                    if (!utterance || !utterance.text || !utterance.text.trim()) {
                      if (utterance && typeof utterance.onend === 'function') {
                        setTimeout(function() { utterance.onend({ type: 'end' }); }, 20);
                      }
                      return;
                    }
                    var id = 'utt_' + (++utterCounter);
                    activeUtterances[id] = utterance;
                    this.speaking = true;
                    if (typeof utterance.onstart === 'function') {
                      try { utterance.onstart({ type: 'start' }); } catch (e) {}
                    }
                    var ok = native.speakTts(
                      String(utterance.text),
                      Number(utterance.rate || 1.0),
                      Number(utterance.pitch || 1.0),
                      String(utterance.lang || 'en-NG'),
                      id
                    );
                    if (!ok) {
                      delete activeUtterances[id];
                      this.speaking = false;
                      if (typeof utterance.onerror === 'function') {
                        utterance.onerror({ type: 'error' });
                      }
                    }
                  },
                  cancel: function() {
                    activeUtterances = {};
                    this.speaking = false;
                    this.paused = false;
                    native.stopTts();
                  },
                  pause: function() {
                    this.paused = true;
                    native.stopTts();
                  },
                  resume: function() {
                    this.paused = false;
                  }
                };
              }

              // 2. Native MediaPlayer fallback if HTMLAudioElement blob: playback fails in WebView
              var nativeAudioListeners = {};
              var nativeAudioCounter = 0;

              window.__mbbOnNativeAudioEnded = function(id) {
                var el = nativeAudioListeners[id];
                if (el) {
                  delete nativeAudioListeners[id];
                  el.__mbbNativeActive = false;
                  if (typeof el.onended === 'function') el.onended(new Event('ended'));
                }
              };
              window.__mbbOnNativeAudioError = function(id) {
                var el = nativeAudioListeners[id];
                if (el) {
                  delete nativeAudioListeners[id];
                  el.__mbbNativeActive = false;
                  if (typeof el.onerror === 'function') el.onerror(new Event('error'));
                }
              };

              var origPlay = HTMLMediaElement.prototype.play;
              var origPause = HTMLMediaElement.prototype.pause;
              var origRemoveAttr = Element.prototype.removeAttribute;

              function playBlobViaNative(el) {
                var src = el.src || '';
                if (!src.startsWith('blob:')) return Promise.reject(new Error('Not a blob url'));
                return fetch(src)
                  .then(function(r) { return r.blob(); })
                  .then(function(blob) {
                    return new Promise(function(resolve, reject) {
                      var reader = new FileReader();
                      reader.onloadend = function() {
                        var dataUrl = reader.result;
                        var id = 'aud_' + (++nativeAudioCounter);
                        nativeAudioListeners[id] = el;
                        el.__mbbNativeActive = true;
                        el.__mbbNativeId = id;
                        var ok = native.playAudioBase64(String(dataUrl), Number(el.playbackRate || 1.0), id);
                        if (ok) resolve();
                        else reject(new Error('Native audio failed'));
                      };
                      reader.onerror = function() { reject(new Error('Blob read failed')); };
                      reader.readAsDataURL(blob);
                    });
                  });
              }

              HTMLMediaElement.prototype.play = function() {
                var self = this;
                if (self.__mbbNativeActive) {
                  native.resumeAudio();
                  return Promise.resolve();
                }
                if (self.src && self.src.startsWith('blob:')) {
                  return playBlobViaNative(self).catch(function() {
                    return origPlay.call(self);
                  });
                }
                try {
                  var p = origPlay.apply(self, arguments);
                  if (p && typeof p.catch === 'function') {
                    return p.catch(function(err) {
                      if (self.src && self.src.startsWith('blob:')) {
                        return playBlobViaNative(self);
                      }
                      throw err;
                    });
                  }
                  return p;
                } catch (err) {
                  if (self.src && self.src.startsWith('blob:')) {
                    return playBlobViaNative(self);
                  }
                  return Promise.reject(err);
                }
              };

              HTMLMediaElement.prototype.pause = function() {
                if (this.__mbbNativeActive) {
                  native.pauseAudio();
                  return;
                }
                return origPause.apply(this, arguments);
              };

              Element.prototype.removeAttribute = function(name) {
                if (name === 'src' && this.__mbbNativeActive) {
                  this.__mbbNativeActive = false;
                  if (this.__mbbNativeId) delete nativeAudioListeners[this.__mbbNativeId];
                  native.stopAudio();
                }
                return origRemoveAttr.apply(this, arguments);
              };

              // 3. Native Android Notification API polyfill (+ ServiceWorkerRegistration.showNotification)
              var pendingNotifResolvers = [];
              window.__mbbOnNotificationPermissionResult = function(status) {
                while (pendingNotifResolvers.length > 0) {
                  var r = pendingNotifResolvers.shift();
                  try { r(status); } catch (e) {}
                }
              };

              function dispatchNativeAlarmNotification(title, options) {
                var opts = options || {};
                var tag = opts.tag || ('mbb-' + Date.now());
                var action = 'read-bible';
                var body = String(opts.body || '');
                if (body.toLowerCase().includes('book')) action = 'listen-book';
                else if (body.toLowerCase().includes('track')) action = 'growth-track';
                else if (body.toLowerCase().includes('meditation')) action = 'meditate';
                native.showAlarmNotification(String(tag), String(title || 'Bible Reminder').replace(/^My Bible Buddy:\s*/i, ''), action);
              }

              function NativeNotification(title, options) {
                dispatchNativeAlarmNotification(title, options);
              }
              Object.defineProperty(NativeNotification, 'permission', {
                get: function() {
                  return native.getNotificationPermissionStatus();
                }
              });
              NativeNotification.requestPermission = function(cb) {
                return new Promise(function(resolve) {
                  pendingNotifResolvers.push(function(res) {
                    if (typeof cb === 'function') try { cb(res); } catch (e) {}
                    resolve(res);
                  });
                  native.requestNotificationPermission();
                });
              };
              window.Notification = NativeNotification;

              if (window.ServiceWorkerRegistration && window.ServiceWorkerRegistration.prototype) {
                window.ServiceWorkerRegistration.prototype.showNotification = function(title, options) {
                  dispatchNativeAlarmNotification(title, options);
                  return Promise.resolve();
                };
              }

              // 4. Sync SelahDB alarms automatically into Android AlarmManager
              var lastAlarmsHash = '';
              function syncDbAlarmsToNative() {
                try {
                  if (!('indexedDB' in window)) return;
                  var req = window.indexedDB.open('SelahDB');
                  req.onsuccess = function() {
                    try {
                      var db = req.result;
                      if (!db.objectStoreNames.contains('alarms')) return;
                      var tx = db.transaction('alarms', 'readonly');
                      var store = tx.objectStore('alarms');
                      var allReq = store.getAll();
                      allReq.onsuccess = function() {
                        var list = allReq.result || [];
                        var serialized = JSON.stringify(list);
                        if (serialized !== lastAlarmsHash) {
                          lastAlarmsHash = serialized;
                          native.syncAlarmsJson(serialized);
                        }
                      };
                    } catch (e) {}
                  };
                } catch (e) {}
              }
              setTimeout(syncDbAlarmsToNative, 1500);
              setInterval(syncDbAlarmsToNative, 6000);
              document.addEventListener('visibilitychange', function() {
                if (document.visibilityState === 'hidden') syncDbAlarmsToNative();
              });

              // 5. Brave Browser Background Play Bridge (keeps YouTube + Bible/Book Audio active when screen locks)
              window.__mbbBackgroundActive = false;
              var lastBgKey = '';

              // Override visibility getters & block hidden events when background playback is active
              try {
                var hiddenDesc = Object.getOwnPropertyDescriptor(Document.prototype, 'hidden') ||
                  Object.getOwnPropertyDescriptor(document, 'hidden');
                var visDesc = Object.getOwnPropertyDescriptor(Document.prototype, 'visibilityState') ||
                  Object.getOwnPropertyDescriptor(document, 'visibilityState');

                Object.defineProperty(document, 'hidden', {
                  configurable: true,
                  get: function() {
                    if (window.__mbbBackgroundActive) return false;
                    return hiddenDesc && hiddenDesc.get ? hiddenDesc.get.call(document) : false;
                  }
                });
                Object.defineProperty(document, 'visibilityState', {
                  configurable: true,
                  get: function() {
                    if (window.__mbbBackgroundActive) return 'visible';
                    return visDesc && visDesc.get ? visDesc.get.call(document) : 'visible';
                  }
                });
                document.addEventListener('visibilitychange', function(ev) {
                  if (window.__mbbBackgroundActive) {
                    ev.stopImmediatePropagation();
                  }
                }, true);
                window.addEventListener('pagehide', function(ev) {
                  if (window.__mbbBackgroundActive) {
                    ev.stopImmediatePropagation();
                  }
                }, true);
              } catch (e) {}

              function notifyBackgroundMediaState(active, title, artist) {
                window.__mbbBackgroundActive = Boolean(active);
                var key = (active ? '1' : '0') + '|' + (title || '') + '|' + (artist || '');
                if (key !== lastBgKey) {
                  lastBgKey = key;
                  native.setBackgroundMediaState(Boolean(active), String(title || 'My Bible Buddy'), String(artist || 'Sanctuary & Study'));
                }
              }

              window.__mbbSetBackgroundMedia = notifyBackgroundMediaState;

              // Auto-sync navigator.mediaSession state so Bible TTS, Books & YouTube stay alive even without app-specific calls
              setInterval(function() {
                try {
                  var ms = navigator.mediaSession;
                  var isPlayingMs = ms && ms.playbackState === 'playing';
                  var hasAudioPlaying = false;
                  var audios = document.querySelectorAll('audio, video');
                  for (var i = 0; i < audios.length; i++) {
                    if (!audios[i].paused && !audios[i].ended) {
                      hasAudioPlaying = true;
                      break;
                    }
                  }
                  var active = Boolean(isPlayingMs || hasAudioPlaying || native.isTtsSpeaking());
                  if (active) {
                    var title = (ms && ms.metadata && ms.metadata.title) ? ms.metadata.title : 'My Bible Buddy Audio';
                    var artist = (ms && ms.metadata && ms.metadata.artist) ? ms.metadata.artist : 'Playing in background';
                    notifyBackgroundMediaState(true, title, artist);
                  } else if (window.__mbbBackgroundActive) {
                    notifyBackgroundMediaState(false, '', '');
                  }
                } catch (e) {}
              }, 2000);

              window.__mbbDispatchMediaCommand = function(cmd) {
                if (typeof window.__mbbAppMediaCommand === 'function') {
                  try { window.__mbbAppMediaCommand(cmd); } catch (e) {}
                }
                var yt = document.getElementById('sanctuary-youtube-player');
                if (yt && yt.contentWindow) {
                  try {
                    var fn = cmd === 'pause' ? 'pauseVideo' : (cmd === 'play' ? 'playVideo' : (cmd === 'stop' ? 'stopVideo' : ''));
                    if (fn) {
                      yt.contentWindow.postMessage(JSON.stringify({ event: 'command', func: fn, args: [] }), '*');
                    }
                  } catch (e) {}
                }
                if (cmd === 'stop') {
                  native.stopAudio();
                  native.stopTts();
                  notifyBackgroundMediaState(false, '', '');
                }
              };
            })();
        """.trimIndent()
        runJs(js)
    }

    inner class AndroidAppBridge {
        @JavascriptInterface
        fun isAndroidApk(): Boolean = true

        @JavascriptInterface
        fun hasMicrophonePermission(): Boolean = hasMicPermission()

        @JavascriptInterface
        fun requestMicrophonePermission() {
            runOnUiThread {
                if (hasMicPermission()) {
                    runJs("window.__mbbOnMicPermissionResult && window.__mbbOnMicPermissionResult(true);")
                } else {
                    micPermissionRequestedFromJs = true
                    multiPermissionLauncher.launch(arrayOf(Manifest.permission.RECORD_AUDIO))
                }
            }
        }

        @JavascriptInterface
        fun getNotificationPermissionStatus(): String {
            return if (hasNotificationPermission()) "granted" else "default"
        }

        @JavascriptInterface
        fun requestNotificationPermission() {
            runOnUiThread {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    if (hasNotificationPermission()) {
                        checkAndPromptExactAlarmIfNeeded()
                        runJs("window.__mbbOnNotificationPermissionResult && window.__mbbOnNotificationPermissionResult('granted');")
                    } else {
                        notifPermissionRequestedFromJs = true
                        multiPermissionLauncher.launch(arrayOf(Manifest.permission.POST_NOTIFICATIONS))
                    }
                } else {
                    checkAndPromptExactAlarmIfNeeded()
                    runJs("window.__mbbOnNotificationPermissionResult && window.__mbbOnNotificationPermissionResult('granted');")
                }
            }
        }

        @JavascriptInterface
        fun syncAlarmsJson(alarmsJson: String) {
            AlarmScheduler.saveAndScheduleAll(this@MainActivity, alarmsJson)
        }

        @JavascriptInterface
        fun showAlarmNotification(alarmId: String, label: String, actionType: String) {
            AlarmReceiver.showAlarmNotification(
                this@MainActivity,
                alarmId,
                label,
                actionType,
                AlarmScheduler.routeForAction(actionType)
            )
        }

        @JavascriptInterface
        fun playAudioBase64(dataUrl: String, rate: Float, playbackId: String): Boolean {
            return nativeMediaBridge.playAudioBase64(dataUrl, rate, playbackId)
        }

        @JavascriptInterface
        fun pauseAudio() = nativeMediaBridge.pauseAudio()

        @JavascriptInterface
        fun resumeAudio() = nativeMediaBridge.resumeAudio()

        @JavascriptInterface
        fun stopAudio() = nativeMediaBridge.stopAudio()

        @JavascriptInterface
        fun setPlaybackRate(rate: Float) = nativeMediaBridge.setPlaybackRate(rate)

        @JavascriptInterface
        fun speakTts(text: String, rate: Float, pitch: Float, lang: String, utteranceId: String): Boolean {
            return nativeMediaBridge.speakTts(text, rate, pitch, lang, utteranceId)
        }

        @JavascriptInterface
        fun stopTts() = nativeMediaBridge.stopTts()

        @JavascriptInterface
        fun isTtsSpeaking(): Boolean = nativeMediaBridge.isTtsSpeaking()

        @JavascriptInterface
        fun getTtsVoicesJson(): String = nativeMediaBridge.getTtsVoicesJson()

        @JavascriptInterface
        fun setBackgroundMediaState(isPlaying: Boolean, title: String, artist: String) {
            BackgroundMediaService.updateState(this@MainActivity, isPlaying, title, artist)
        }
    }

    private fun checkAndPromptExactAlarmIfNeeded() {
        if (Build.VERSION.SDK_INT == Build.VERSION_CODES.S || Build.VERSION.SDK_INT == Build.VERSION_CODES.S_V2) {
            val am = getSystemService(AlarmManager::class.java) ?: return
            if (!am.canScheduleExactAlarms()) {
                try {
                    startActivity(Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM).apply {
                        data = Uri.parse("package:$packageName")
                    })
                } catch (_: Exception) {
                }
            }
        }
    }

    private fun setupBackNavigation() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                }
            }
        })
    }

    private fun hideSplash() {
        if (splashHidden) return
        splashHidden = true
        splashOverlay.animate()
            .alpha(0f)
            .setDuration(260L)
            .withEndAction {
                splashOverlay.visibility = View.GONE
            }
            .start()
    }

    private fun runJs(script: String) {
        if (::webView.isInitialized) {
            webView.post {
                webView.evaluateJavascript(script, null)
            }
        }
    }

    private fun isInternalHost(host: String): Boolean {
        return host == "mybiblebuddy.vercel.app" ||
            host.endsWith(".supabase.co") ||
            host == "accounts.google.com" ||
            host.endsWith(".google.com") ||
            host.endsWith(".googleusercontent.com")
    }

    private fun openExternalUrl(uri: Uri) {
        try {
            startActivity(Intent(Intent.ACTION_VIEW, uri))
        } catch (_: Exception) {
        }
    }

    private fun isOnline(): Boolean {
        val cm = getSystemService(ConnectivityManager::class.java) ?: return true
        val network = cm.activeNetwork ?: return false
        val caps = cm.getNetworkCapabilities(network) ?: return false
        return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
    }

    private fun dpToPx(dp: Int): Int {
        return (dp * resources.displayMetrics.density).toInt()
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    override fun onPause() {
        super.onPause()
        CookieManager.getInstance().flush()
        if (BackgroundMediaService.isBackgroundPlayActive && ::webView.isInitialized) {
            webView.onResume()
            webView.resumeTimers()
        }
    }

    override fun onStop() {
        super.onStop()
        if (BackgroundMediaService.isBackgroundPlayActive && ::webView.isInitialized) {
            webView.onResume()
            webView.resumeTimers()
        }
    }

    override fun onDestroy() {
        BackgroundMediaService.updateState(this, false, "", "")
        fileUploadCallback?.onReceiveValue(null)
        fileUploadCallback = null
        nativeMediaBridge.destroy()
        webView.destroy()
        super.onDestroy()
    }
}
