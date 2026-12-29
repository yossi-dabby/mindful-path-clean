package me.mindfulpath.app;

import android.content.pm.ActivityInfo;
import android.content.res.Configuration;
import android.os.SystemClock;
import android.util.Base64;
import android.view.inputmethod.InputMethodManager;
import android.view.MotionEvent;
import android.view.InputDevice;
import android.webkit.WebView;
import androidx.lifecycle.Lifecycle;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import static org.junit.Assert.*;

/** Uses a synthetic surface in the diagnostic WebView. The camera and mic are
 * exercised only on an explicitly opted-in media run. No snapshots or uploads. */
@RunWith(AndroidJUnit4.class)
public final class MediaDeviceTest {
    private ActivityScenario<MainActivity> scenario;

    private byte[] asset(String name) throws Exception {
        try (InputStream in = InstrumentationRegistry.getInstrumentation().getContext().getAssets().open(name);
             ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
            byte[] chunk = new byte[8192];
            int n;
            while ((n = in.read(chunk)) > 0) bytes.write(chunk,0,n);
            return bytes.toByteArray();
        }
    }

    // Only a Boolean crosses the WebView boundary. Never return page content.
    private boolean check(String expression) throws Exception {
        ArrayBlockingQueue<Boolean> result = new ArrayBlockingQueue<>(1);
        scenario.onActivity(activity -> activity.getBridge().getWebView().evaluateJavascript(
            "(()=>{try{return !!(" + expression + ")}catch{return false}})()",
            value -> result.offer("true".equals(value))));
        return Boolean.TRUE.equals(result.poll(5,TimeUnit.SECONDS));
    }

    private void until(String expression) throws Exception {
        long deadline = SystemClock.elapsedRealtime()+20000;
        do {
            if (check(expression)) return;
            SystemClock.sleep(150);
        } while (SystemClock.elapsedRealtime()<deadline);
        fail("Diagnostic condition failed " + expression);
    }

    @Before public void openDiagnostic() throws Exception {
        assertEquals("me.mindfulpath.app.diagnostic",InstrumentationRegistry.getInstrumentation()
            .getTargetContext().getPackageName());
        scenario = ActivityScenario.launch(MainActivity.class);
        until("location.origin==='https://localhost' && document.readyState==='complete' && window.Capacitor");
        String code = new String(asset("surface.js"),StandardCharsets.UTF_8);
        scenario.onActivity(a -> a.getBridge().getWebView().evaluateJavascript(code,null));
        until("window.mpQA?.id('media-menu') && mpQA.isolated && mpQA.text()");
    }

    @After public void closeDiagnostic() { if (scenario!=null) scenario.close(); }

    @Test public void rotationKeyboardAndReturn() throws Exception {
        scenario.onActivity(a -> a.setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE));
        until("innerWidth>innerHeight && mpQA.text()");
        InstrumentationRegistry.getInstrumentation().waitForIdleSync();
        SystemClock.sleep(700); // Let rotation and the software input connection settle.
        until("mpQA.text() && document.elementFromPoint(innerWidth/2,60)===mpQA.id('fixture-text')");
        until("document.hasFocus()");
        AtomicBoolean landscape = new AtomicBoolean(false);
        float[] tap = new float[2];
        scenario.onActivity(a -> {
            landscape.set(a.getResources().getConfiguration().orientation == Configuration.ORIENTATION_LANDSCAPE);
            WebView view = a.getBridge().getWebView();
            assertTrue("Rotated window must own focus", view.hasWindowFocus());
            view.requestFocus();
            int[] origin = new int[2];
            view.getLocationOnScreen(origin);
            tap[0] = origin[0] + view.getWidth()/2f;
            tap[1] = origin[1] + 60 * view.getResources().getDisplayMetrics().density;
        });
        assertTrue(landscape.get());
        // Route the tap through Android's input dispatcher. Dispatching DOWN and
        // UP directly to the WebView in one UI callback can focus the DOM field
        // without giving the rotated window a chance to connect the keyboard.
        long down = SystemClock.uptimeMillis();
        for (int action : new int[]{MotionEvent.ACTION_DOWN, MotionEvent.ACTION_UP}) {
            MotionEvent event = MotionEvent.obtain(down, SystemClock.uptimeMillis(), action, tap[0], tap[1], 0);
            event.setSource(InputDevice.SOURCE_TOUCHSCREEN);
            try {
                InstrumentationRegistry.getInstrumentation().sendPointerSync(event);
            } finally {
                event.recycle();
            }
            if (action == MotionEvent.ACTION_DOWN) SystemClock.sleep(60); // A short finger press.
        }
        until("document.activeElement===mpQA.id('fixture-text')");
        AtomicBoolean visible = new AtomicBoolean(false);
        long deadline = SystemClock.elapsedRealtime()+6000;
        while (!visible.get() && SystemClock.elapsedRealtime()<deadline) {
            scenario.onActivity(a -> {
                androidx.core.view.WindowInsetsCompat insets = androidx.core.view.ViewCompat.getRootWindowInsets(a.getBridge().getWebView());
                visible.set(insets != null && insets.isVisible(androidx.core.view.WindowInsetsCompat.Type.ime()));
            });
            SystemClock.sleep(100);
        }
        assertTrue("Keyboard did not become visible",visible.get());
        until("mpQA.text()");
        until("document.activeElement===mpQA.id('fixture-text') && mpQA.text()");
        scenario.onActivity(a -> {
            WebView view = a.getBridge().getWebView();
            a.getSystemService(InputMethodManager.class).hideSoftInputFromWindow(view.getWindowToken(),0);
            a.setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        });
        until("innerWidth<innerHeight && mpQA.text()");
        scenario.moveToState(Lifecycle.State.CREATED);
        scenario.moveToState(Lifecycle.State.RESUMED);
        until("!document.hidden && mpQA.text() && mpQA.selected===0");
    }

    @Test public void localAudioCodec() throws Exception {
        for (String ext : new String[]{"amr","mp3","wav","ogg","opus","webm","m4a","flac","aac"}) {
            String sample=Base64.encodeToString(asset("tone."+ext),Base64.NO_WRAP);
            assertTrue(check("mpQA.decode('"+ext+"','"+sample+"')"));
            until("typeof mpQA.codecs."+ext+"==='boolean'");
            assertTrue("Audio preparation or player metadata failed for "+ext,check("mpQA.codecs."+ext));
        }
        until("mpQA.transcribed===0 && mpQA.selected===0");
    }

    private void click(String id) throws Exception {
        until("mpQA.id('"+id+"') && !mpQA.id('"+id+"').disabled");
        assertTrue(check("(mpQA.click('"+id+"'),true)"));
    }

    private void requireMediaRun() {
        assertEquals("Media run needs explicit device opt-in", "true",
            InstrumentationRegistry.getArguments().getString("exerciseMedia"));
    }

    @Test public void cameraPreviewAndCancel() throws Exception {
        requireMediaRun();
        click("media-menu"); click("open-camera");
        until("mpQA.streams.length===1");
        click("camera-switch");
        until("mpQA.streams.length===2");
        click("camera-capture");
        until("mpQA.id('camera-accept') && mpQA.released()");
        click("media-cancel");
        until("!mpQA.id('media-dialog') && mpQA.selected===0 && mpQA.text()");
        click("media-menu"); click("open-camera"); click("camera-capture"); click("camera-accept");
        until("mpQA.selected===1 && mpQA.last==='image/jpeg' && mpQA.released() && mpQA.text()");
    }

    @Test public void localRecordingAndTextOnly() throws Exception {
        requireMediaRun();
        click("media-menu"); click("record-audio");
        until("mpQA.streams.length===1");
        SystemClock.sleep(1500);
        click("stop-local-recording");
        until("mpQA.id('draft-player') && mpQA.transcribed===0 && mpQA.released()");
        click("transcribe-audio");
        click("transcript-only");
        until("mpQA.inserted && mpQA.transcribed===1 && mpQA.selected===0 && mpQA.text()");
    }
}
