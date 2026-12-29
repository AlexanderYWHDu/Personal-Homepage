/** How long an mp3 plays, in seconds: walks from frame to frame and adds them up. */
export function mp3Seconds(b: Uint8Array): number {
  const RATES = [44100, 48000, 32000], V1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], V2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
  let at = b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33 ? 10 + ((b[6]! << 21) | (b[7]! << 14) | (b[8]! << 7) | b[9]!) : 0, seconds = 0;
  while (at + 4 <= b.length) {
    const version = (b[at + 1]! >> 3) & 3, layer = (b[at + 1]! >> 1) & 3, kbps = b[at + 2]! >> 4, rate = (b[at + 2]! >> 2) & 3;
    if (b[at] !== 0xff || (b[at + 1]! & 0xe0) !== 0xe0 || version === 1 || layer !== 1 || !kbps || kbps === 15 || rate === 3) { at++; continue; }   // not the start of a frame
    const one = version === 3, hz = RATES[rate]! / (one ? 1 : version === 2 ? 2 : 4), samples = one ? 1152 : 576;
    at += Math.floor(samples / 8 * (one ? V1 : V2)[kbps]! * 1000 / hz) + ((b[at + 2]! >> 1) & 1); seconds += samples / hz;
  }
  return seconds;
}
