package me.mindfulpath.app;

import android.app.Notification;
import android.app.NotificationManager;
import android.os.SystemClock;
import android.service.notification.StatusBarNotification;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import org.junit.Test;
import org.junit.runner.RunWith;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.TimeUnit;
import static org.junit.Assert.*;
import static org.junit.Assume.assumeTrue;

/** Device opt-in is confined to the disposable emulator in CI. */
@RunWith(AndroidJUnit4.class)
public final class ReminderDeviceTest {
    private static final int PREVIEW_ID = 1620377002;

    private void awaitFlag(ActivityScenario<MainActivity> scenario, String expression) throws Exception {
        long deadline = SystemClock.elapsedRealtime() + 20000;
        while (SystemClock.elapsedRealtime() < deadline) {
            ArrayBlockingQueue<String> value = new ArrayBlockingQueue<>(1);
            scenario.onActivity(a -> a.getBridge().getWebView().evaluateJavascript(
                "Boolean(" + expression + ")", value::offer));
            if ("true".equals(value.poll(3, TimeUnit.SECONDS))) return;
            SystemClock.sleep(150);
        }
        fail("Timed out waiting for " + expression);
    }

    @Test public void previewReachesAndroidAndPreservesDailySchedule() throws Exception {
        assumeTrue("true".equals(InstrumentationRegistry.getArguments().getString("reminderEmulator")));
        android.app.Instrumentation test = InstrumentationRegistry.getInstrumentation();
        assertEquals("me.mindfulpath.app.diagnostic", test.getTargetContext().getPackageName());
        NotificationManager manager = test.getTargetContext().getSystemService(NotificationManager.class);
        assertTrue(manager.areNotificationsEnabled());
        for (StatusBarNotification entry : manager.getActiveNotifications()) {
            assertNotEquals(PREVIEW_ID, entry.getId());
        }
        try (ActivityScenario<MainActivity> scenario = ActivityScenario.launch(MainActivity.class);
             InputStream input = test.getContext().getAssets().open("reminder.js");
             ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
            byte[] chunk = new byte[8192];
            int count;
            while ((count = input.read(chunk)) > 0) bytes.write(chunk, 0, count);
            String script = new String(bytes.toByteArray(), StandardCharsets.UTF_8);
            awaitFlag(scenario, "location.origin==='https://localhost' && document.readyState==='complete' && window.Capacitor");
            scenario.onActivity(a -> a.getBridge().getWebView().evaluateJavascript(script, null));
            awaitFlag(scenario, "window.reminderQa==='passed'");
            long deadline = SystemClock.elapsedRealtime() + 6000;
            while (SystemClock.elapsedRealtime() < deadline) {
                for (StatusBarNotification entry : manager.getActiveNotifications()) {
                    if (entry.getId() != PREVIEW_ID) continue;
                    assertEquals("Mindful Path", entry.getNotification().extras.getString(Notification.EXTRA_TITLE));
                    assertEquals("זוהי התראת ניסיון מ־Mindful Path", entry.getNotification().extras.getString(Notification.EXTRA_TEXT));
                    return;
                }
                SystemClock.sleep(150);
            }
            fail("No visible preview in Android notification manager");
        } finally {
            manager.cancel(PREVIEW_ID);
        }
    }
}
