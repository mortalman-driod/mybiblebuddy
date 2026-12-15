package com.mybiblebuddy.app

import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.os.Build
import org.json.JSONArray
import org.json.JSONObject
import java.util.Calendar

data class NativeAlarmSpec(
    val id: String,
    val label: String,
    val timeOfDay: String,
    val daysOfWeek: List<Int>,
    val enabled: Boolean,
    val actionType: String,
    val soundId: String
)

object AlarmScheduler {
    private const val PREFS_NAME = "mybiblebuddy_native_alarms"
    private const val KEY_ALARMS_JSON = "alarms_json"
    const val CHANNEL_ID = "mybiblebuddy_reading_alarms"
    const val EXTRA_ALARM_ID = "alarm_id"
    const val EXTRA_ALARM_LABEL = "alarm_label"
    const val EXTRA_ALARM_ACTION = "alarm_action"
    const val EXTRA_ALARM_ROUTE = "alarm_route"

    fun ensureNotificationChannel(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val nm = context.getSystemService(NotificationManager::class.java) ?: return
            if (nm.getNotificationChannel(CHANNEL_ID) != null) return

            val alarmUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
                ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)

            val audioAttrs = AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build()

            val channel = NotificationChannel(
                CHANNEL_ID,
                "Bible & Study Alarms",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Daily Bible reading, audiobook study, and sanctuary meditation alarms"
                enableVibration(true)
                vibrationPattern = longArrayOf(0, 400, 250, 400, 250, 500)
                setSound(alarmUri, audioAttrs)
                setBypassDnd(true)
            }
            nm.createNotificationChannel(channel)
        }
    }

    fun routeForAction(actionType: String): String {
        return when (actionType) {
            "read-bible" -> "/bible"
            "listen-book" -> "/library"
            "growth-track" -> "/tracks"
            "meditate" -> "/meditate"
            else -> "/bible"
        }
    }

    fun bodyForAction(actionType: String): String {
        return when (actionType) {
            "read-bible" -> "Time for your Scripture reading & audio Bible."
            "listen-book" -> "Time to resume listening to your Christian classics book."
            "growth-track" -> "Time for today's Spiritual Growth Track & Daily Confession."
            "meditate" -> "Time to pause for quiet sanctuary meditation."
            else -> "Time for your daily spiritual walk in My Bible Buddy."
        }
    }

    fun getAlarmsJson(context: Context): String {
        return context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getString(KEY_ALARMS_JSON, "[]") ?: "[]"
    }

    fun saveAndScheduleAll(context: Context, alarmsJson: String) {
        val previous = loadAlarms(context)
        for (old in previous) {
            cancelAlarmIntent(context, old.id)
        }

        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_ALARMS_JSON, alarmsJson)
            .apply()

        val current = parseAlarms(alarmsJson)
        for (alarm in current) {
            if (alarm.enabled) {
                scheduleSingle(context, alarm)
            }
        }
    }

    fun rescheduleSavedAlarms(context: Context) {
        val alarms = loadAlarms(context)
        for (alarm in alarms) {
            if (alarm.enabled) {
                scheduleSingle(context, alarm)
            }
        }
    }

    fun loadAlarms(context: Context): List<NativeAlarmSpec> {
        val raw = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getString(KEY_ALARMS_JSON, "[]") ?: "[]"
        return parseAlarms(raw)
    }

    private fun parseAlarms(raw: String): List<NativeAlarmSpec> {
        val list = mutableListOf<NativeAlarmSpec>()
        try {
            val arr = JSONArray(raw)
            for (i in 0 until arr.length()) {
                val obj = arr.optJSONObject(i) ?: continue
                if (obj.has("deletedAt") && !obj.isNull("deletedAt")) continue
                val id = obj.optString("id", "").trim()
                val timeOfDay = obj.optString("timeOfDay", "").trim()
                if (id.isEmpty() || !timeOfDay.contains(":")) continue

                val daysArr = obj.optJSONArray("daysOfWeek")
                val days = mutableListOf<Int>()
                if (daysArr != null) {
                    for (d in 0 until daysArr.length()) {
                        days.add(daysArr.optInt(d))
                    }
                }
                if (days.isEmpty()) {
                    days.addAll(listOf(0, 1, 2, 3, 4, 5, 6))
                }

                list.add(
                    NativeAlarmSpec(
                        id = id,
                        label = obj.optString("label", "Daily Bible Reading"),
                        timeOfDay = timeOfDay,
                        daysOfWeek = days,
                        enabled = obj.optBoolean("enabled", true),
                        actionType = obj.optString("actionType", "read-bible"),
                        soundId = obj.optString("soundId", "morning-chime")
                    )
                )
            }
        } catch (_: Exception) {
        }
        return list
    }

    fun scheduleSingle(context: Context, alarm: NativeAlarmSpec) {
        ensureNotificationChannel(context)
        val nextMillis = computeNextTriggerMillis(alarm.timeOfDay, alarm.daysOfWeek) ?: return
        val am = context.getSystemService(AlarmManager::class.java) ?: return

        val receiverIntent = Intent(context, AlarmReceiver::class.java).apply {
            putExtra(EXTRA_ALARM_ID, alarm.id)
            putExtra(EXTRA_ALARM_LABEL, alarm.label)
            putExtra(EXTRA_ALARM_ACTION, alarm.actionType)
            putExtra(EXTRA_ALARM_ROUTE, routeForAction(alarm.actionType))
        }

        val reqCode = alarm.id.hashCode()
        val pi = PendingIntent.getBroadcast(
            context,
            reqCode,
            receiverIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val showIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra(EXTRA_ALARM_ROUTE, routeForAction(alarm.actionType))
        }
        val showPi = PendingIntent.getActivity(
            context,
            reqCode + 1000,
            showIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                if (am.canScheduleExactAlarms()) {
                    am.setAlarmClock(AlarmManager.AlarmClockInfo(nextMillis, showPi), pi)
                } else {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, nextMillis, pi)
                }
            } else {
                am.setAlarmClock(AlarmManager.AlarmClockInfo(nextMillis, showPi), pi)
            }
        } catch (_: SecurityException) {
            try {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, nextMillis, pi)
            } catch (_: Exception) {
            }
        }
    }

    private fun cancelAlarmIntent(context: Context, alarmId: String) {
        val am = context.getSystemService(AlarmManager::class.java) ?: return
        val intent = Intent(context, AlarmReceiver::class.java)
        val pi = PendingIntent.getBroadcast(
            context,
            alarmId.hashCode(),
            intent,
            PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
        )
        if (pi != null) {
            am.cancel(pi)
            pi.cancel()
        }
    }

    private fun computeNextTriggerMillis(timeOfDay: String, jsDaysOfWeek: List<Int>): Long? {
        val parts = timeOfDay.split(":")
        if (parts.size != 2) return null
        val hour = parts[0].toIntOrNull() ?: return null
        val minute = parts[1].toIntOrNull() ?: return null

        val now = Calendar.getInstance()
        for (offsetDays in 0..7) {
            val candidate = Calendar.getInstance().apply {
                add(Calendar.DAY_OF_YEAR, offsetDays)
                set(Calendar.HOUR_OF_DAY, hour)
                set(Calendar.MINUTE, minute)
                set(Calendar.SECOND, 0)
                set(Calendar.MILLISECOND, 0)
            }
            if (candidate.timeInMillis <= now.timeInMillis + 1500L) continue
            // Calendar.DAY_OF_WEEK: Sunday = 1 .. Saturday = 7; JS getDay(): Sunday = 0 .. Saturday = 6
            val jsDay = candidate.get(Calendar.DAY_OF_WEEK) - 1
            if (jsDaysOfWeek.contains(jsDay)) {
                return candidate.timeInMillis
            }
        }
        return null
    }
}
