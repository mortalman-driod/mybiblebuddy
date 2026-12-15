package com.mybiblebuddy.app

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat

/**
 * Foreground Media Playback Service that keeps My Bible Buddy's WebView,
 * YouTube worship streams, ambient pads, and Bible/Book TTS running when
 * the screen turns off or the user switches apps (Brave-style background play).
 */
class BackgroundMediaService : Service() {

    companion object {
        const val CHANNEL_ID = "mybiblebuddy_media_playback"
        const val NOTIF_ID = 7701

        const val ACTION_UPDATE = "com.mybiblebuddy.app.MEDIA_UPDATE"
        const val ACTION_STOP_SERVICE = "com.mybiblebuddy.app.MEDIA_STOP"

        const val EXTRA_TITLE = "media_title"
        const val EXTRA_ARTIST = "media_artist"
        const val EXTRA_IS_PLAYING = "media_is_playing"

        const val ACTION_BRIDGE_COMMAND = "com.mybiblebuddy.app.MEDIA_BRIDGE_CMD"
        const val EXTRA_COMMAND = "bridge_cmd"

        @Volatile
        var isBackgroundPlayActive: Boolean = false

        fun updateState(context: Context, isPlaying: Boolean, title: String, artist: String) {
            isBackgroundPlayActive = isPlaying
            val intent = Intent(context, BackgroundMediaService::class.java).apply {
                action = if (isPlaying) ACTION_UPDATE else ACTION_STOP_SERVICE
                putExtra(EXTRA_IS_PLAYING, isPlaying)
                putExtra(EXTRA_TITLE, title)
                putExtra(EXTRA_ARTIST, artist)
            }
            try {
                if (isPlaying) {
                    ContextCompat.startForegroundService(context, intent)
                } else {
                    context.startService(intent)
                }
            } catch (_: Exception) {
            }
        }
    }

    private var wakeLock: PowerManager.WakeLock? = null
    private var audioFocusRequest: AudioFocusRequest? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val action = intent?.action ?: ACTION_UPDATE

        if (action == ACTION_STOP_SERVICE) {
            isBackgroundPlayActive = false
            abandonMediaAudioFocus()
            releaseWakeLock()
            stopForeground(STOP_FOREGROUND_REMOVE)
            stopSelf()
            return START_NOT_STICKY
        }

        val title = intent?.getStringExtra(EXTRA_TITLE)?.takeIf { it.isNotBlank() }
            ?: "Sanctuary Audio & Study"
        val artist = intent?.getStringExtra(EXTRA_ARTIST)?.takeIf { it.isNotBlank() }
            ?: "Playing in background"
        val isPlaying = intent?.getBooleanExtra(EXTRA_IS_PLAYING, true) ?: true

        isBackgroundPlayActive = isPlaying
        ensureChannel()
        acquireWakeLock()
        if (isPlaying) {
            requestMediaAudioFocus()
        }

        val notification = buildNotification(title, artist, isPlaying)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(
                NOTIF_ID,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
            )
        } else {
            startForeground(NOTIF_ID, notification)
        }

        return START_STICKY
    }

    private fun ensureChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val nm = getSystemService(NotificationManager::class.java) ?: return
            if (nm.getNotificationChannel(CHANNEL_ID) != null) return
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Background Audio & YouTube Play",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Keeps worship streams, Bible audio, and books playing in the background"
                setShowBadge(false)
            }
            nm.createNotificationChannel(channel)
        }
    }

    private fun buildNotification(title: String, artist: String, isPlaying: Boolean): Notification {
        val openIntent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP
        }
        val contentPi = PendingIntent.getActivity(
            this,
            100,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val playPauseCmd = if (isPlaying) "pause" else "play"
        val playPausePi = commandPendingIntent(101, playPauseCmd)
        val nextPi = commandPendingIntent(102, "next")
        val stopPi = commandPendingIntent(103, "stop")

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(title)
            .setContentText(artist)
            .setOngoing(isPlaying)
            .setOnlyAlertOnce(true)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setContentIntent(contentPi)
            .addAction(
                if (isPlaying) android.R.drawable.ic_media_pause else android.R.drawable.ic_media_play,
                if (isPlaying) "Pause" else "Play",
                playPausePi
            )
            .addAction(
                android.R.drawable.ic_media_next,
                "Next",
                nextPi
            )
            .addAction(
                android.R.drawable.ic_menu_close_clear_cancel,
                "Stop",
                stopPi
            )
            .build()
    }

    private fun commandPendingIntent(requestCode: Int, command: String): PendingIntent {
        val intent = Intent(this, MediaCommandReceiver::class.java).apply {
            action = ACTION_BRIDGE_COMMAND
            putExtra(EXTRA_COMMAND, command)
        }
        return PendingIntent.getBroadcast(
            this,
            requestCode,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }

    private fun requestMediaAudioFocus() {
        val am = getSystemService(AudioManager::class.java) ?: return
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val req = audioFocusRequest ?: AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                    .setAudioAttributes(
                        AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_MEDIA)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                            .build()
                    )
                    .setAcceptsDelayedFocusGain(true)
                    .setOnAudioFocusChangeListener { _ -> }
                    .build()
                audioFocusRequest = req
                am.requestAudioFocus(req)
            } else {
                @Suppress("DEPRECATION")
                am.requestAudioFocus(null, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN)
            }
        } catch (_: Exception) {
        }
    }

    private fun abandonMediaAudioFocus() {
        val am = getSystemService(AudioManager::class.java) ?: return
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                audioFocusRequest?.let { am.abandonAudioFocusRequest(it) }
            } else {
                @Suppress("DEPRECATION")
                am.abandonAudioFocus(null)
            }
        } catch (_: Exception) {
        }
    }

    private fun acquireWakeLock() {
        if (wakeLock?.isHeld == true) return
        val pm = getSystemService(PowerManager::class.java) ?: return
        wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "MyBibleBuddy:MediaBgWake").apply {
            setReferenceCounted(false)
            acquire(6 * 60 * 60 * 1000L) // Up to 6h background soak/study session
        }
    }

    private fun releaseWakeLock() {
        try {
            if (wakeLock?.isHeld == true) {
                wakeLock?.release()
            }
        } catch (_: Exception) {
        }
        wakeLock = null
    }

    override fun onDestroy() {
        isBackgroundPlayActive = false
        abandonMediaAudioFocus()
        releaseWakeLock()
        super.onDestroy()
    }
}
