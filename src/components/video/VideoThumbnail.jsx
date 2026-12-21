import React, { useState } from 'react';

const cover = '/art/botanical/garden-path-v2.webp';

// Keep the image and the link's accessible name when a remote cover is missing.
export default function VideoThumbnail({ video, fit = 'object-cover' }) {
  const [failed, setFailed] = useState(null);
  const url = video.thumbnailUrl?.trim();
  const original = url && url !== failed && url !== cover;
  return (
    <img
      src={original ? url : cover}
      alt={video.title}
      onError={original ? () => setFailed(url) : undefined}
      className={`w-full h-full ${original ? fit : 'object-cover'} transition-transform duration-300 group-hover:scale-105`}
    />
  );
}
