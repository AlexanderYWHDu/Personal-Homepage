// The colours of the paper covers, for a thing that has no real cover yet: by room and wall, in the order things hang.
// The pages under ashore/ use them too, so nothing here may need three.
export interface Colours { paper: string; tint: string; ink: string; /** rules the paper in squares of that colour */ grid?: string }

export const PAPERS: Record<string, Colours[]> = {
  'record-shop:west': [
    { paper: '#c9b896', tint: '#b0704c', ink: '#2b2320' },
    { paper: '#8fb0b8', tint: '#dfe6dc', ink: '#17272d' },
    { paper: '#39424a', tint: '#6f8f8a', ink: '#e4ddc6' },
  ],
  'bookshop:west': [
    { paper: '#b7a884', tint: '#8f8468', ink: '#231f1d' },
    { paper: '#6d7a4c', tint: '#46543a', ink: '#f1e9cd' },
    { paper: '#8e3b30', tint: '#5f2a2b', ink: '#f3e4c4' },
    { paper: '#b9c0bb', tint: '#d6d4c4', ink: '#1d2c3d' },
  ],
  'screening-room:west': [
    { paper: '#a56e1f', tint: '#83481f', ink: '#fbf0d2' },
    { paper: '#4c6470', tint: '#33454f', ink: '#ece6d2' },
    { paper: '#3c706c', tint: '#56805f', ink: '#f2f1da' },
    { paper: '#a93c30', tint: '#6e2a2c', ink: '#f4e6c8' },
    { paper: '#6b6350', tint: '#54604f', ink: '#f6ecd2' },
  ],
  'workshop:west': [
    { paper: '#2f5d8a', tint: '#264d75', ink: '#eef4f4', grid: '#5f8ab0' },
    { paper: '#e6e4d6', tint: '#d6d9cf', ink: '#25323a', grid: '#a9c0c6' },
    { paper: '#bd9461', tint: '#a97f4f', ink: '#2b1d12' },
  ],
  'arcade:novels': [
    { paper: '#a9c4cc', tint: '#d7e2df', ink: '#16303c' },
    { paper: '#7fa06a', tint: '#a9bf80', ink: '#16281a' },
    { paper: '#5c6b86', tint: '#7f8ea5', ink: '#f0eadb' },
  ],
  'arcade:games': [
    { paper: '#b8623a', tint: '#d79554', ink: '#23130f' },
    { paper: '#23272d', tint: '#454c55', ink: '#f1efe6' },
    { paper: '#d86a96', tint: '#f0a0b8', ink: '#2c1024' },
  ],
  'contemplation:west': [{ paper: '#ece4cc', tint: '#ddd2b2', ink: '#1f2a24' }],
  'anime-room:west': [
    { paper: '#a56e1f', tint: '#83481f', ink: '#fbf0d2' },
    { paper: '#4c6470', tint: '#33454f', ink: '#ece6d2' },
    { paper: '#3c706c', tint: '#56805f', ink: '#f2f1da' },
  ],
};
