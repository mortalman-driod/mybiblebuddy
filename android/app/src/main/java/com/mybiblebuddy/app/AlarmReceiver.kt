package com.mybiblebuddy.app

import android.Manifest
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.RingtoneManager
import android.os.Build
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat

class AlarmReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val alarmId = intent.getStringExtra(AlarmScheduler.EXTRA_ALARM_ID) ?: "mbb-alarm"
        val label = intent.getStringExtra(AlarmScheduler.EXTRA_ALARM_LABEL) ?: "Bible Reading Reminder"
        val actionType = intent.getStringExtra(AlarmScheduler.EXTRA_ALARM_ACTION) ?: "read-bible"
        val route = intent.getStringExtra(AlarmScheduler.EXTRA_ALARM_ROUTE)
            ?: AlarmScheduler.routeForAction(actionType)

        // Acquire short wake lock while posting alarm notification
        val pm = context.getSystemService(PowerManager::class.java)
        val wl = pm?.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "MyBibleBuddy:AlarmWake")
        try {
            wl?.acquire(5000L)
            showAlarmNotification(context, alarmId, label, actionType, route)

            // Reschedule next repeating occurrence for this alarm
            val matching = AlarmScheduler.loadAlarms(context).find { it.id == alarmId && it.enabled }
            if (matching != null) {
                AlarmScheduler.scheduleSingle(context, matching)
            }
        } finally {
            if (wl?.isHeld == true) {
                wl.release()
            }
        }
    }

    companion object {
        fun showAlarmNotification(
            context: Context,
            alarmId: String,
            label: String,
            actionType: String,
            route: String
        ) {
            AlarmScheduler.ensureNotificationChannel(context)

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                val perm = ContextCompat.checkSelfPermission(
                    context,
                    Manifest.permission.POST_NOTIFICATIONS
                )
                if (perm != PackageManager.PERMISSION_GRANTED) return
            }

            val openIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
                putExtra(AlarmScheduler.EXTRA_ALARM_ROUTE, route)
                putExtra(AlarmScheduler.EXTRA_ALARM_LABEL, label)
            }

            val pendingIntent = PendingIntent.getActivity(
                context,
                alarmId.hashCode(),
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )

            val soundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
                ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)

            val builder = NotificationCompat.Builder(context, AlarmScheduler.CHANNEL_ID)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle("My Bible Buddy: $label")
                .setContentText(AlarmScheduler.bodyForAction(actionType))
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setAutoCancel(true)
                .setSound(soundUri)
                .setVibrate(longArrayOf(0, 400, 250, 400, 250, 500))
                .setContentIntent(pendingIntent)

            val nm = context.getSystemService(NotificationManager::class.java)
            nm?.notify(alarmId.hashCode(), builder.build())
        }
    }
}
