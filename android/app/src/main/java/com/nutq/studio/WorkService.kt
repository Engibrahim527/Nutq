package com.nutq.studio

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.os.PowerManager

/**
 * Keeps the app alive while a video is being made, even when the user leaves the app:
 * a foreground service with a progress notification, plus a CPU wake lock (the screen may turn off).
 * The video itself is still made by the web engine in MainActivity's WebView; this only stops Android
 * from pausing or killing it.
 */
class WorkService : Service() {
    private var lock: PowerManager.WakeLock? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val n = build(this, intent?.getIntExtra("pct", 0) ?: 0, intent?.getStringExtra("text") ?: "جارٍ إنتاج الفيديو…")
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) startForeground(ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC)
        else startForeground(ID, n)
        if (lock == null) {
            lock = (getSystemService(Context.POWER_SERVICE) as PowerManager)
                .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "nutq:make").apply { acquire(60 * 60 * 1000L) }
        }
        return START_NOT_STICKY
    }

    override fun onDestroy() {
        runCatching { lock?.release() }; lock = null
        super.onDestroy()
    }

    companion object {
        const val ID = 7
        const val DONE_ID = 8
        private const val CH = "work"
        private const val CH_DONE = "done"

        private fun channels(ctx: Context) {
            val nm = ctx.getSystemService(NotificationManager::class.java)
            nm.createNotificationChannel(NotificationChannel(CH, "إنتاج الفيديو", NotificationManager.IMPORTANCE_LOW))
            nm.createNotificationChannel(NotificationChannel(CH_DONE, "الفيديو جاهز", NotificationManager.IMPORTANCE_DEFAULT))
        }

        private fun open(ctx: Context): PendingIntent = PendingIntent.getActivity(
            ctx, 0, Intent(ctx, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_REORDER_TO_FRONT),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )

        fun build(ctx: Context, pct: Int, text: String): Notification {
            channels(ctx)
            return Notification.Builder(ctx, CH)
                .setSmallIcon(android.R.drawable.stat_sys_download)
                .setContentTitle("استوديو نُطق")
                .setContentText(text)
                .setProgress(100, pct.coerceIn(0, 100), pct <= 0)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setContentIntent(open(ctx))
                .build()
        }

        fun update(ctx: Context, pct: Int, text: String) {
            runCatching { ctx.getSystemService(NotificationManager::class.java).notify(ID, build(ctx, pct, text)) }
        }

        fun done(ctx: Context, text: String) {
            channels(ctx)
            val n = Notification.Builder(ctx, CH_DONE)
                .setSmallIcon(android.R.drawable.stat_sys_download_done)
                .setContentTitle("استوديو نُطق")
                .setContentText(text)
                .setAutoCancel(true)
                .setContentIntent(open(ctx))
                .build()
            runCatching { ctx.getSystemService(NotificationManager::class.java).notify(DONE_ID, n) }
        }
    }
}
