import { readFile } from 'node:fs/promises';

export type VideoMetadata = {
  width: number;
  height: number;
  durationSeconds?: number;
  frameRate?: number;
};

function readUInt64(buffer: Buffer, offset: number): number {
  const value = buffer.readBigUInt64BE(offset);
  return Number(
    value <= BigInt(Number.MAX_SAFE_INTEGER)
      ? value
      : BigInt(Number.MAX_SAFE_INTEGER),
  );
}

function parseMp4(buffer: Buffer): VideoMetadata {
  if (buffer.length < 12 || buffer.toString('ascii', 4, 8) !== 'ftyp') {
    throw new Error('Unsupported video container. Please upload an MP4 file.');
  }
  let width: number | undefined;
  let height: number | undefined;
  let durationSeconds: number | undefined;
  let frameRate: number | undefined;

  function walk(start: number, end: number, trackIsVideo = false) {
    let offset = start;
    while (offset + 8 <= end) {
      let size = buffer.readUInt32BE(offset);
      const type = buffer.toString('ascii', offset + 4, offset + 8);
      let header = 8;
      if (size === 1 && offset + 16 <= end) {
        size = readUInt64(buffer, offset + 8);
        header = 16;
      } else if (size === 0) {
        size = end - offset;
      }
      if (size < header || offset + size > end) break;
      const payload = offset + header;
      const payloadEnd = offset + size;

      if (type === 'hdlr' && payload + 12 <= payloadEnd) {
        trackIsVideo =
          buffer.toString('ascii', payload + 8, payload + 12) === 'vide';
      }
      if (type === 'tkhd' && trackIsVideo) {
        const version = buffer[payload];
        const dimensionsOffset = version === 1 ? payload + 92 : payload + 80;
        if (dimensionsOffset + 8 <= payloadEnd) {
          width = Math.round(buffer.readUInt32BE(dimensionsOffset) / 65536);
          height = Math.round(
            buffer.readUInt32BE(dimensionsOffset + 4) / 65536,
          );
        }
      }
      if (type === 'mdhd' && trackIsVideo) {
        const version = buffer[payload];
        const timescaleOffset = version === 1 ? payload + 20 : payload + 12;
        const durationOffset = version === 1 ? payload + 24 : payload + 16;
        if (durationOffset + 4 <= payloadEnd) {
          const timescale = buffer.readUInt32BE(timescaleOffset);
          const duration =
            version === 1
              ? readUInt64(buffer, durationOffset)
              : buffer.readUInt32BE(durationOffset);
          if (timescale > 0) durationSeconds = duration / timescale;
        }
      }
      if (type === 'stts' && trackIsVideo && payload + 16 <= payloadEnd) {
        const entryCount = buffer.readUInt32BE(payload + 4);
        if (entryCount > 0) {
          const sampleCount = buffer.readUInt32BE(payload + 8);
          const sampleDelta = buffer.readUInt32BE(payload + 12);
          if (durationSeconds && sampleDelta > 0)
            frameRate = sampleCount / durationSeconds;
        }
      }
      if (['moov', 'trak', 'mdia', 'minf', 'stbl'].includes(type))
        walk(payload, payloadEnd, trackIsVideo);
      offset += size;
    }
  }

  walk(0, buffer.length);
  if (!width || !height)
    throw new Error(
      'Unable to read video dimensions. Please upload a valid MP4 video.',
    );
  return { width, height, durationSeconds, frameRate };
}

export async function readVideoMetadata(
  filePath: string,
): Promise<VideoMetadata> {
  return parseMp4(await readFile(filePath));
}
