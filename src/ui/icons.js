// Custom icon set. One grid (20×20), one stroke weight (1.5), round joins.
// Every icon is drawn here; none are taken from an icon library.

const svg = (body, size = 20) =>
  `<svg class="ico" width="${size}" height="${size}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const icons = {
  play: () => svg('<path d="M6.5 4.6v10.8a.6.6 0 0 0 .9.5l8.4-5.4a.6.6 0 0 0 0-1L7.4 4.1a.6.6 0 0 0-.9.5Z" fill="currentColor" stroke="none"/>'),
  pause: () => svg('<path d="M7 4.5v11M13 4.5v11"/>'),
  export: () => svg('<path d="M10 3.5v9M6.5 7 10 3.5 13.5 7M4 12.5v2.5a1.5 1.5 0 0 0 1.5 1.5h9a1.5 1.5 0 0 0 1.5-1.5v-2.5"/>'),
  card: () => svg('<rect x="2.75" y="5" width="14.5" height="10" rx="1.6"/><path d="M2.75 8.25h14.5M5.5 12.25h3"/>'),
  lock: () => svg('<rect x="4.5" y="9" width="11" height="8" rx="1.5"/><path d="M7 9V6.75a3 3 0 0 1 6 0V9"/>'),
  speaker: () => svg('<path d="M3.5 8v4h3l4 3.25V4.75L6.5 8h-3Z"/><path d="M13.5 7.5a3.5 3.5 0 0 1 0 5M15.5 5.5a6.4 6.4 0 0 1 0 9"/>'),
  mute: () => svg('<path d="M3.5 8v4h3l4 3.25V4.75L6.5 8h-3Z"/><path d="m13.5 8 4 4m0-4-4 4"/>'),
  back: () => svg('<path d="M12 4.5 6.5 10l5.5 5.5"/>'),
  receipt: () => svg('<path d="M5 3h10v14l-2-1.25L11 17l-2-1.25L7 17l-2-1.25V3Z"/><path d="M7.5 7h5M7.5 10h5"/>'),
  retry: () => svg('<path d="M15.5 10a5.5 5.5 0 1 1-1.6-3.9"/><path d="M14.5 3.5v3h-3"/>'),
  arrowFrom: () => svg('<path d="M3.5 10h12M11.5 6l4 4-4 4"/>'),
  spinCw: () => svg('<path d="M15.6 8.2A6 6 0 1 0 16 11"/><path d="M16.25 4.5v3.75H12.5"/>'),
  chevron: () => svg('<path d="m7.5 5 5 5-5 5"/>'),
  battery: () => '<svg width="25" height="12" viewBox="0 0 25 12" aria-hidden="true"><rect x=".75" y=".75" width="20.5" height="10.5" rx="3" fill="none" stroke="currentColor" stroke-opacity=".45" stroke-width="1"/><rect x="2.5" y="2.5" width="15" height="7" rx="1.6" fill="currentColor"/><path d="M23 4.25v3.5a1.6 1.6 0 0 0 0-3.5Z" fill="currentColor" fill-opacity=".45"/></svg>',
  signal: () => '<svg width="17" height="11" viewBox="0 0 17 11" aria-hidden="true" fill="currentColor"><rect x="0" y="7" width="3" height="4" rx=".8"/><rect x="4.6" y="5" width="3" height="6" rx=".8"/><rect x="9.2" y="2.6" width="3" height="8.4" rx=".8"/><rect x="13.8" y="0" width="3" height="11" rx=".8"/></svg>',
};

// The drawn success mark: circle + check as separate paths so they can be
// animated with stroke-dashoffset on the timeline.
export function checkMark(size = 64) {
  return `<svg class="mark" width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <circle class="mark-ring" cx="32" cy="32" r="29" stroke="currentColor" stroke-width="2.5" pathLength="1"/>
    <path class="mark-tick" d="M20.5 33.5 28.5 41l15-17" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/>
  </svg>`;
}

// Fictional Aurel brand mark: an open ring with a notch. Not based on any real network mark.
export function aurelMark(size = 22) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18.4 7.2A8 8 0 1 0 20 12"/><path d="M12 8.5v7"/></svg>`;
}
