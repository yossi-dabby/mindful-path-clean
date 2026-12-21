// The private MP01 response is a fast-start MP4 (index first). Convert its
// container to small MSE fragments in memory, retaining the H.264/AAC samples.
import { createFile } from 'mp4box';

function append(buffer, bytes, signal) {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const finish = (error) => {
      buffer.removeEventListener('updateend', ok);
      buffer.removeEventListener('error', fail);
      buffer.removeEventListener('abort', fail);
      signal.removeEventListener('abort', fail);
      if (error) reject(error);
      else resolve();
    };
    const ok = () => finish();
    const fail = () => finish(signal.reason || Error('APPEND_FAILED'));
    buffer.addEventListener('updateend', ok);
    buffer.addEventListener('abort', fail);
    buffer.addEventListener('error', fail);
    signal.addEventListener('abort', fail);
    try { buffer.appendBuffer(bytes); } catch (error) { finish(error); }
  });
}

async function pump(media, reader, signal, length) {
  const file = createFile(false);
  const expected = new Map();
  const queue = [];
  let duration;
  file.onError = () => { throw Error('INVALID_MP4'); };
  file.onSegment = (id, buffer, data, count) => {
    queue.push([buffer, data]);
    file.releaseUsedSamples(id, count);
    if (count === expected.get(id)) expected.delete(id);
  };
  file.onReady = info => {
    if (info.videoTracks.length !== 1 || info.audioTracks.length !== 1 ||
        !info.isProgressive || !info.timescale || !info.duration) throw Error('UNSUPPORTED_MP4');
    duration = info.duration / info.timescale;
    for (const track of [...info.videoTracks, ...info.audioTracks]) {
      const mime = track.type + '/mp4; codecs="' + track.codec + '"';
      if (!MediaSource.isTypeSupported(mime)) throw Error('UNSUPPORTED_CODEC');
      const buffer = media.addSourceBuffer(mime);
      expected.set(track.id, track.nb_samples);
      // Sequential fragments form one continuous timeline, including B-frames.
      file.setSegmentOptions(track.id, buffer, { nbSamples: 24, rapAlignement: false });
    }
    for (const init of file.initializeSegmentation('per-track')) queue.push([init.user, init.buffer]);
    media.duration = duration;
    file.start();
  };
  let offset = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      signal.throwIfAborted();
      if (done) {
        file.flush();
      } else {
        const chunk = value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength);
        chunk.fileStart = offset;
        offset += chunk.byteLength;
        file.appendBuffer(chunk);
        if (!duration && offset > 2 * 1024 * 1024) throw Error('MISSING_MP4_INDEX');
      }
      // Backpressure keeps the number of live fragments bounded on phones.
      for (const [buffer, bytes] of queue) await append(buffer, bytes, signal);
      queue.length = 0;
      if (done) break;
    }
    if (!duration || expected.size || (length && offset !== length)) throw Error('INCOMPLETE_MP4');
    media.endOfStream();
  } finally {
    file.stop();
    reader.releaseLock();
  }
}

export function progressiveSource(response, signal, onFailure) {
  signal.throwIfAborted();
  const media = new MediaSource();
  const url = URL.createObjectURL(media);
  const reader = response.body.getReader();
  const length = Number(response.headers.get('content-length'));
  let timer;
  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    clearTimeout(timer);
    media.removeEventListener('sourceopen', start);
    signal.removeEventListener('abort', stop);
    reader.cancel().catch(() => {});
    URL.revokeObjectURL(url);
  };
  const fail = () => {
    if (stopped || signal.aborted) return;
    stop();
    onFailure();
  };
  function start() {
    clearTimeout(timer);
    pump(media, reader, signal, length).catch(fail);
  }
  signal.addEventListener('abort', stop, { once: true });
  media.addEventListener('sourceopen', start, { once: true });
  timer = setTimeout(fail, 10000);
  return url;
}
