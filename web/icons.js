const paths={
  images:'<rect x="6" y="3" width="15" height="15" rx="2"/><path d="m6 14 4-4 4 4 2-2 5 5M3 7v12q0 2 2 2h12"/><circle cx="16" cy="7" r="1"/>',
  up:'<path d="M12 16V3m-5 5 5-5 5 5M4 14v5q0 2 2 2h12q2 0 2-2v-5"/>',
  compass:'<circle cx="12" cy="12" r="9.5"/><path d="m16.5 7.5-2.8 6.2-6.2 2.8 2.8-6.2z"/>',
  box:'<path d="m12 2 9 5v10l-9 5-9-5V7zm-9 5 9 5 9-5m-9 5v10m-5-10v3l2 1m7-14"/>',
  x:'<path d="m6 6 12 12M18 6 6 18"/>',
  pin:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="2.7"/>',
  walk:'<circle cx="14" cy="3.7" r="1.8"/><path d="m5 12 2-4 5-1 3 5 4 1m-7-6-2 7 4 3 1 5m-5-8-2 5-4 2"/>',
  imagePlus:'<path d="M11 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-7m-17 5 5-5 4 4 2-2 6 6M18 2v8m-4-4h8"/><circle cx="8" cy="8" r="1"/>',
  cloud:'<path d="M6 18a5 5 0 0 1-.4-10 7 7 0 0 1 13 1A4.6 4.6 0 0 1 18 18Zm3-5 2 2 4-4"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  download:'<path d="M12 3v13m-5-5 5 5 5-5M4 16v3q0 2 2 2h12q2 0 2-2v-3"/>',
  add:'<path d="M12 4v16M4 12h16"/>',
  check:'<path d="m4 12 5 5 11-11"/>',
  camera:'<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>'
};
export const glyph=key=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+paths[key]+'</svg>';
for(const node of document.querySelectorAll('i[data-icon]'))node.innerHTML=glyph(node.dataset.icon);
