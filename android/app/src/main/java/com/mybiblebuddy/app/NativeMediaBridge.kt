package com.mybiblebuddy.app

import android.content.Context
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.media.PlaybackParams
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.util.Base64
import android.webkit.WebView
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.Locale

/**
 * Provides hardware-accelerated native Android MediaPlayer and TextToSpeech engines
 * so Bible chapters and Christian classics always read aloud reliably inside the APK.
 */
class NativeMediaBridge(
    private val context: Context,
    private val webViewProvider: () -> WebView?
) : TextToSpeech.OnInitListener {

    private val mainHandler = Handler(Looper.getMainLooper())
    private var mediaPlayer: MediaPlayer? = null
    private var currentPlaybackId: String = ""
    private var currentTempFile: File? = null

    private var tts: TextToSpeech? = null
    private var ttsReady = false
    private var currentUtteranceId: String = ""

    init {
        tts = TextToSpeech(context.applicationContext, this)
    }

    override fun onInit(status: Int) {
        if (status == TextToSpeech.SUCCESS) {
            ttsReady = true
            val engine = tts ?: return
            val ngResult = engine.setLanguage(Locale("en", "NG"))
            if (ngResult == TextToSpeech.LANG_MISSING_DATA || ngResult == TextToSpeech.LANG_NOT_SUPPORTED) {
                val ukResult = engine.setLanguage(Locale.UK)
                if (ukResult == TextToSpeech.LANG_MISSING_DATA || ukResult == TextToSpeech.LANG_NOT_SUPPORTED) {
                    engine.setLanguage(Locale.US)
                }
            }
            engine.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                override fun onStart(utteranceId: String?) {}

                override fun onDone(utteranceId: String?) {
                    val id = utteranceId ?: return
                    emitJs("window.__mbbOnTtsEnd && window.__mbbOnTtsEnd(${JSONObject.quote(id)});")
                }

                @Deprecated("Deprecated in Java")
                override fun onError(utteranceId: String?) {
                    val id = utteranceId ?: return
                    emitJs("window.__mbbOnTtsError && window.__mbbOnTtsError(${JSONObject.quote(id)});")
                }

                override fun onError(utteranceId: String?, errorCode: Int) {
                    val id = utteranceId ?: return
                    emitJs("window.__mbbOnTtsError && window.__mbbOnTtsError(${JSONObject.quote(id)});")
                }
            })
        }
    }

    fun playAudioBase64(dataUrlOrBase64: String, rate: Float, playbackId: String): Boolean {
        return try {
            val isWav = dataUrlOrBase64.startsWith("data:audio/wav", ignoreCase = true)
            val base64Part = if (dataUrlOrBase64.contains(",")) {
                dataUrlOrBase64.substringAfter(",")
            } else {
                dataUrlOrBase64
            }
            val bytes = Base64.decode(base64Part, Base64.DEFAULT)
            if (bytes.size < 64) return false

            val ext = if (isWav || (bytes.size >= 4 && bytes[0] == 'R'.code.toByte() && bytes[1] == 'I'.code.toByte())) {
                "wav"
            } else {
                "mp3"
            }

            mainHandler.post {
                stopAudioInternal()
                try {
                    val tempFile = File.createTempFile("mbb_audio_", ".$ext", context.cacheDir)
                    tempFile.writeBytes(bytes)
                    currentTempFile = tempFile
                    currentPlaybackId = playbackId

                    val player = MediaPlayer().apply {
                        setAudioAttributes(
                            AudioAttributes.Builder()
                                .setUsage(AudioAttributes.USAGE_MEDIA)
                                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                                .build()
                        )
                        setDataSource(tempFile.absolutePath)
                        setOnPreparedListener { mp ->
                            try {
                                val safeRate = rate.coerceIn(0.5f, 2.0f)
                                if (safeRate != 1.0f) {
                                    mp.playbackParams = PlaybackParams().setSpeed(safeRate)
                                }
                            } catch (_: Exception) {
                            }
                            mp.start()
                        }
                        setOnCompletionListener {
                            val finishedId = currentPlaybackId
                            stopAudioInternal()
                            emitJs("window.__mbbOnNativeAudioEnded && window.__mbbOnNativeAudioEnded(${JSONObject.quote(finishedId)});")
                        }
                        setOnErrorListener { _, _, _ ->
                            val failedId = currentPlaybackId
                            stopAudioInternal()
                            emitJs("window.__mbbOnNativeAudioError && window.__mbbOnNativeAudioError(${JSONObject.quote(failedId)});")
                            true
                        }
                        prepareAsync()
                    }
                    mediaPlayer = player
                } catch (_: Exception) {
                    emitJs("window.__mbbOnNativeAudioError && window.__mbbOnNativeAudioError(${JSONObject.quote(playbackId)});")
                }
            }
            true
        } catch (_: Exception) {
            false
        }
    }

    fun pauseAudio() {
        mainHandler.post {
            try {
                if (mediaPlayer?.isPlaying == true) {
                    mediaPlayer?.pause()
                }
            } catch (_: Exception) {
            }
        }
    }

    fun resumeAudio() {
        mainHandler.post {
            try {
                mediaPlayer?.start()
            } catch (_: Exception) {
            }
        }
    }

    fun stopAudio() {
        mainHandler.post {
            stopAudioInternal()
        }
    }

    fun setPlaybackRate(rate: Float) {
        mainHandler.post {
            try {
                val mp = mediaPlayer ?: return@post
                if (mp.isPlaying) {
                    mp.playbackParams = PlaybackParams().setSpeed(rate.coerceIn(0.5f, 2.0f))
                }
            } catch (_: Exception) {
            }
        }
    }

    private fun stopAudioInternal() {
        try {
            mediaPlayer?.stop()
        } catch (_: Exception) {
        }
        try {
            mediaPlayer?.release()
        } catch (_: Exception) {
        }
        mediaPlayer = null
        try {
            currentTempFile?.delete()
        } catch (_: Exception) {
        }
        currentTempFile = null
    }

    fun speakTts(text: String, rate: Float, pitch: Float, lang: String, utteranceId: String): Boolean {
        val engine = tts ?: return false
        if (!ttsReady) return false
        val clean = text.trim()
        if (clean.isEmpty()) return false

        mainHandler.post {
            try {
                if (lang.isNotBlank()) {
                    val parts = lang.split("-", "_")
                    val locale = if (parts.size >= 2) Locale(parts[0], parts[1]) else Locale(parts[0])
                    val support = engine.isLanguageAvailable(locale)
                    if (support >= TextToSpeech.LANG_AVAILABLE) {
                        engine.language = locale
                    }
                }
                engine.setSpeechRate(rate.coerceIn(0.5f, 2.0f))
                engine.setPitch(pitch.coerceIn(0.5f, 1.8f))
                currentUtteranceId = utteranceId
                val params = Bundle().apply {
                    putString(TextToSpeech.Engine.KEY_PARAM_UTTERANCE_ID, utteranceId)
                }
                engine.speak(clean, TextToSpeech.QUEUE_FLUSH, params, utteranceId)
            } catch (_: Exception) {
                emitJs("window.__mbbOnTtsError && window.__mbbOnTtsError(${JSONObject.quote(utteranceId)});")
            }
        }
        return true
    }

    fun stopTts() {
        mainHandler.post {
            try {
                tts?.stop()
            } catch (_: Exception) {
            }
        }
    }

    fun isTtsSpeaking(): Boolean {
        return try {
            tts?.isSpeaking == true
        } catch (_: Exception) {
            false
        }
    }

    fun getTtsVoicesJson(): String {
        val arr = JSONArray()
        try {
            val voices = tts?.voices
            if (voices != null) {
                for (v in voices) {
                    if (v.locale.language == "en") {
                        arr.put(
                            JSONObject().apply {
                                put("name", v.name)
                                put("voiceURI", v.name)
                                put("lang", v.locale.toLanguageTag())
                                put("localService", !v.isNetworkConnectionRequired)
                                put("default", false)
                            }
                        )
                    }
                }
            }
        } catch (_: Exception) {
        }
        if (arr.length() == 0) {
            arr.put(
                JSONObject().apply {
                    put("name", "Android Natural Voice")
                    put("voiceURI", "android-native-default")
                    put("lang", "en-NG")
                    put("localService", true)
                    put("default", true)
                }
            )
        }
        return arr.toString()
    }

    private fun emitJs(script: String) {
        mainHandler.post {
            webViewProvider()?.evaluateJavascript(script, null)
        }
    }

    fun destroy() {
        stopAudioInternal()
        try {
            tts?.stop()
            tts?.shutdown()
        } catch (_: Exception) {
        }
        tts = null
    }
}
