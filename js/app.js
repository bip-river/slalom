// Slalom, the one game in this app: what the shell needs to open it.
export const GAME = {
  id: 'slalom', name: 'Slalom',
  load: () => import('./games/slalom.js'),
};
