package me.mindfulpath.app;

import android.media.AudioFormat;
import android.media.MediaCodec;
import android.media.MediaDataSource;
import android.media.MediaExtractor;
import android.media.MediaFormat;
import android.os.SystemClock;
import android.util.Base64;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.ByteArrayOutputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.util.concurrent.atomic.AtomicBoolean;

/** Android-only fallback for local speech codecs absent in Web Audio.
 * Takes bounded bytes, never a path, URI or network address. No files on disk. */
@CapacitorPlugin(name = "LocalAudio")
public class LocalAudioPlugin extends Plugin {
    private static final int LIMIT = 10 * 1024 * 1024;
    private final AtomicBoolean busy = new AtomicBoolean();

    @PluginMethod
    public void decode(PluginCall call) {
        String data = call.getString("data");
        if (data == null || data.length() > ((LIMIT + 2) / 3) * 4 || !busy.compareAndSet(false, true)) {
            call.reject("Audio unavailable");
            return;
        }
        new Thread(() -> {
            try {
                byte[] bytes = Base64.decode(data, Base64.NO_WRAP);
                if (bytes.length < 16 || bytes.length > LIMIT) throw new IllegalArgumentException();
                call.resolve(convert(bytes));
            } catch (Exception ignored) {
                call.reject("Cannot decode this audio");
            } finally {
                busy.set(false);
            }
        }, "local-audio").start();
    }

    private JSObject convert(byte[] bytes) throws Exception {
        MediaExtractor extractor = new MediaExtractor();
        MediaCodec decoder = null;
        try {
            extractor.setDataSource(new MediaDataSource() {
                @Override public int readAt(long position, byte[] buffer, int offset, int size) {
                    if (position < 0 || position >= bytes.length) return -1;
                    int n = Math.min(size, bytes.length - (int) position);
                    System.arraycopy(bytes, (int) position, buffer, offset, n);
                    return n;
                }
                @Override public long getSize() { return bytes.length; }
                @Override public void close() { }
            });
            if (extractor.getTrackCount() != 1) throw new IllegalArgumentException();
            extractor.selectTrack(0);
            MediaFormat fmt = extractor.getTrackFormat(0);
            String mime = fmt.getString(MediaFormat.KEY_MIME);
            if (!("audio/3gpp".equals(mime) || "audio/amr-wb".equals(mime) ||
                    "audio/mp4a-latm".equals(mime) || "audio/flac".equals(mime))) throw new IllegalArgumentException();
            decoder = MediaCodec.createDecoderByType(mime);
            decoder.configure(fmt, null, null, 0);
            decoder.start();
            MediaCodec.BufferInfo info = new MediaCodec.BufferInfo();
            ByteArrayOutputStream output = new ByteArrayOutputStream();
            boolean eof = false;
            int channels = fmt.getInteger(MediaFormat.KEY_CHANNEL_COUNT);
            int rate = fmt.getInteger(MediaFormat.KEY_SAMPLE_RATE);
            long deadline = SystemClock.elapsedRealtime() + 30000;
            while (true) {
                if (SystemClock.elapsedRealtime() > deadline) throw new IllegalStateException();
                int slot = eof ? -1 : decoder.dequeueInputBuffer(5000);
                if (slot >= 0) {
                    ByteBuffer buf = decoder.getInputBuffer(slot);
                    int size = extractor.readSampleData(buf, 0);
                    eof = size < 0;
                    decoder.queueInputBuffer(slot, 0, Math.max(0,size), eof ? 0 : extractor.getSampleTime(),
                        eof ? MediaCodec.BUFFER_FLAG_END_OF_STREAM : 0);
                    if (!eof) extractor.advance();
                }
                int out = decoder.dequeueOutputBuffer(info, 5000);
                if (out == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
                    MediaFormat next = decoder.getOutputFormat();
                    channels = next.getInteger(MediaFormat.KEY_CHANNEL_COUNT);
                    rate = next.getInteger(MediaFormat.KEY_SAMPLE_RATE);
                    if (next.containsKey(MediaFormat.KEY_PCM_ENCODING) &&
                            next.getInteger(MediaFormat.KEY_PCM_ENCODING) != AudioFormat.ENCODING_PCM_16BIT) throw new IllegalArgumentException();
                } else if (out >= 0) {
                    if (channels < 1 || channels > 8 || rate < 8000 || rate > 192000) throw new IllegalArgumentException();
                    if (info.size > 0) {
                        ByteBuffer b = decoder.getOutputBuffer(out).order(ByteOrder.LITTLE_ENDIAN);
                        b.position(info.offset);
                        b.limit(info.offset + info.size);
                        while (b.remaining() >= 2 * channels) {
                            int value = 0;
                            for (int c = 0; c < channels; c++) value += b.getShort();
                            if (output.size() > LIMIT - 46) throw new IllegalArgumentException();
                            value /= channels;
                            output.write(value & 255);
                            output.write((value >> 8) & 255);
                        }
                    }
                    decoder.releaseOutputBuffer(out, false);
                    if ((info.flags & MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0) break;
                }
            }
            if (output.size() == 0) throw new IllegalArgumentException();
            JSObject result = new JSObject();
            result.put("rate", rate);
            result.put("pcm", Base64.encodeToString(output.toByteArray(), Base64.NO_WRAP));
            return result;
        } finally {
            if (decoder != null) decoder.release();
            extractor.release();
        }
    }
}
