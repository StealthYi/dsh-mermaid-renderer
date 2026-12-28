import React from 'react'

const paths = {
  diagram: ['M4 3h6v5H4zM14 12h6v5h-6zM4 17h6v5H4z', 'M10 5.5h5V12M7 8v9M5.5 10L7 11.5 8.5 10M17 10.5v1.5'],
  source: ['M8 5L2 12l6 7M16 5l6 7-6 7M14 3l-4 18'],
  copy: ['M8 8h12v13H8z', 'M15 8V3H3v13h5'],
  download: ['M12 3v12m-5-5l5 5 5-5M4 16v5h16v-5'],
  zoomIn: ['M10.5 3.5a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l5 5M7.5 10.5h6M10.5 7.5v6'],
  zoomOut: ['M10.5 3.5a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l5 5M7.5 10.5h6'],
  fit: ['M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5M8 8h8v8H8z'],
  check: ['M4 12l5 5L20 6'],
  retry: ['M20 7v5h-5M4 17v-5h5M5.2 8a8 8 0 0 1 13.4-2L20 8M4 16l1.4 2a8 8 0 0 0 13.8-2'],
  error: ['M12 3L2.5 20h19zM12 9v5M12 17v.5'],
  expand: ['M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6'],
  close: ['M5 5l14 14M19 5L5 19'],
}

export function Icon({ name }) {
  return React.createElement('svg', {
    viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7,
    strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: false,
  }, ...(paths[name] ?? paths.diagram).map((d, index) => React.createElement('path', { d, key: index })))
}
