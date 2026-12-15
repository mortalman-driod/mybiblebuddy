package com.mybiblebuddy.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/**
 * Receives Lockscreen/Notification media action clicks (Pause, Play, Next, Stop)
 * without forcing MainActivity back into the foreground.
 */
class MediaCommandReceiver : BroadcastReceiver() {

    companion object {
        @Volatile
        private var commandListener: ((String) -> Unit)? = null

        fun setCommandListener(listener: ((String) -> Unit)?) {
            commandListener = listener
        }
    }

    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != BackgroundMediaService.ACTION_BRIDGE_COMMAND) return
        val cmd = intent.getStringExtra(BackgroundMediaService.EXTRA_COMMAND) ?: return
        val listener = commandListener
        if (listener != null) {
            listener(cmd)
        } else if (cmd == "stop") {
            BackgroundMediaService.updateState(context, false, "", "")
        }
    }
}
