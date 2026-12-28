/* ---------- ui helpers ---------- */
export function h(tag, props) {
  var e = document.createElement(tag),
    p = props || {};
  for (var k in p) {
    var v = p[k];
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), v);
    else if (k === "fid") e.dataset.fid = v;
    else if (k in e && k.indexOf("-") < 0) e[k] = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (var i = 2; i < arguments.length; i++) {
    var c = arguments[i];
    if (Array.isArray(c)) {
      c.forEach(function (z) {
        if (z != null && z !== false)
          e.append(z.nodeType ? z : document.createTextNode(z));
      });
    } else if (c != null && c !== false)
      e.append(c.nodeType ? c : document.createTextNode(c));
  }
  return e;
}
export var ICONS = {
  target:
    '<circle cx="8" cy="8" r="6.5"/><circle cx="8" cy="8" r="3.5"/><circle cx="8" cy="8" r=".6"/>',
  car: '<path d="M2 7l2-4h8l2 4v5H2zM2 7h12M4 12v1.5m8-1.5v1.5M4 9.5h1m6 0h1"/>',
  beach:
    '<path d="M1.5 6a6.7 6.7 0 0112.8 3zM5 6.8Q7-2 10 8M8 7.5L6.5 14M2 14h12"/>',
  shield:
    '<path d="M8 1l5.5 2v4q0 5-5.5 8Q2.5 12 2.5 7V3zM5.5 8l1.7 1.7L11 6"/>',
  study: '<path d="M1 6l7-4 7 4-7 4zM4 8v4q4 3 8 0V8m3-2v5"/>',
  ring: '<circle cx="8" cy="10" r="4.6"/><path d="M8 5.4L5 3l1.5-1.5h3L11 3z"/>',
  laptop: '<path d="M3 11V3h10v8M1 11h14l-1 2H2z"/>',
  gift: '<path d="M2 5h12v3H2zM3 8v6h10V8M8 5v9M8 5C1 5 4-2 8 5c4-7 7 0 0 0"/>',
  plane:
    '<path d="M7 6V3q1-4 2 0v3l5.5 4v1L9 9.5V13l2 1.5H5L7 13V9.5L1.5 11v-1z"/>',
  child:
    '<circle cx="8" cy="8.5" r="6"/><path d="M8 2.5Q11 5 8 5M6 8h.1M10 8h.1M6 11q2 2 4 0"/>',
  tools:
    '<path d="M9 7a4 4 0 014-5l-2 2 1 2 2.5-2A4 4 0 0110 9l-5 5a2 2 0 01-3-3z"/>',
  home: '<path d="M2.5 7.2L8 2.6l5.5 4.6v5.8a.8.8 0 0 1-.8.8H3.3a.8.8 0 0 1-.8-.8z"/><path d="M6.3 13.8V9.8h3.4v4"/>',
  board:
    '<rect x="3" y="3" width="10" height="11" rx="1.8"/><path d="M6 3V1.9h4V3M5.8 8.7l1.6 1.6 2.9-3.2"/>',
  user: '<circle cx="8" cy="5.4" r="2.7"/><path d="M2.8 13.8c.6-2.8 2.7-4.3 5.2-4.3s4.6 1.5 5.2 4.3"/>',
  more: '<circle cx="3.5" cy="8" r=".9"/><circle cx="8" cy="8" r=".9"/><circle cx="12.5" cy="8" r=".9"/>',
  close: '<path d="M4 4l8 8M12 4l-8 8"/>',
  todo: '<circle cx="8" cy="8" r="6.2"/>',
  doing:
    '<circle cx="8" cy="8" r="6.2"/><path d="M8 1.8a6.2 6.2 0 0 1 0 12.4z" fill="currentColor" stroke="none"/>',
  done: '<circle cx="8" cy="8" r="6.2"/><path d="M5.2 8.2l2 2 3.6-4"/>',
  bell: '<path d="M4 11V7.5a4 4 0 0 1 8 0V11l1.2 1.5H2.8z"/><path d="M6.6 14h2.8"/>',
  belloff:
    '<path d="M5.2 4.7A4 4 0 0 0 4 7.5V11l-1.2 1.5h9.7M7 3.6a4 4 0 0 1 5 3.9v2.3"/><path d="M6.6 14h2.8M2.5 2.5l11 11"/>',
  plus: '<path d="M8 3v10M3 8h10"/>',
  sliders:
    '<path d="M2 4.5h5M11 4.5h3M2 11.5h2M8 11.5h6"/><circle cx="9" cy="4.5" r="1.6"/><circle cx="6" cy="11.5" r="1.6"/>',
  mic: '<rect x="6" y="1.5" width="4" height="8" rx="2"/><path d="M3.5 7.5a4 4 0 0 0 9 0M8 11.5v3"/>',
  go: '<path d="M4.5 11.5l7-7M5.5 4.5h6v6"/>',
  prev: '<path d="M10 3L5 8l5 5"/>',
  next: '<path d="M6 3l5 5-5 5"/>',
  doc: '<path d="M4 1.8h5.5L12.5 5v9.2H4z"/><path d="M6 8h4.5M6 10.5h4.5"/>',
  cal: '<rect x="2.2" y="3" width="11.6" height="10.8" rx="1.6"/><path d="M2.2 6.4h11.6M8 8.4v3.6M6.2 10.2h3.6"/>',
  trash: '<path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.7h5.8l.6-8.7"/>',
  wallet:
    '<rect x="2" y="4" width="12" height="9" rx="1.8"/><path d="M2 6.5h12M10.5 9.5h1.6"/>',
  bookmark: '<path d="M4 2h8v12l-4-3-4 3z"/>',
  speaker:
    '<path d="M2.5 6.5h2.4L8 3.8v8.4L4.9 9.5H2.5z"/><path d="M10.5 6a3 3 0 0 1 0 4M12.2 4.3a5.4 5.4 0 0 1 0 7.4"/>',
  speakerOff:
    '<path d="M2.5 6.5h2.4L8 3.8v8.4L4.9 9.5H2.5z"/><path d="M10.5 6.5l3.5 3.5M14 6.5l-3.5 3.5"/>',
  team: '<circle cx="6" cy="5.5" r="2.3"/><path d="M1.8 13c.4-2.4 2.2-3.7 4.2-3.7s3.8 1.3 4.2 3.7"/><circle cx="11.5" cy="6.2" r="1.8"/><path d="M11 9.6c1.9 0 3.2 1.1 3.5 3"/>',
  edit: '<path d="M3 13l.6-2.8L10.8 3l2.2 2.2-7.2 7.2z"/>',
  copy: '<rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 5.5V3.5a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2"/>',
  check: '<path d="M3.5 8.5l3 3 6-7"/>',
  camera:
    '<path d="M2 5.5h2.2l1-1.5h5.6l1 1.5H14v7H2z"/><circle cx="8" cy="8.7" r="2.2"/>',
  spark:
    '<path d="M8 2v3M8 11v3M2 8h3M11 8h3M4 4l1.5 1.5M10.5 10.5L12 12M12 4l-1.5 1.5M5.5 10.5L4 12"/>',
  repeat:
    '<path d="M3 7.5V6.8a2.3 2.3 0 0 1 2.3-2.3H13M11 2.5l2 2-2 2M13 8.5v.7a2.3 2.3 0 0 1-2.3 2.3H3M5 13.5l-2-2 2-2"/>',
  clip: '<path d="M12.5 7.5l-4.6 4.6a2.6 2.6 0 0 1-3.7-3.7l5-5a1.8 1.8 0 0 1 2.6 2.6l-5 5a.9.9 0 0 1-1.3-1.3l4.4-4.4"/>',
  flag: '<path d="M3.5 14V2.5"/><path d="M3.5 3h8.5l-2 3 2 3H3.5"/>',
  pin: '<path d="M6 2h4l-.6 4.2L12 8.5H4l2.6-2.3z"/><path d="M8 8.5V14"/>',
};
export function icon(n) {
  var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 16 16");
  s.setAttribute("class", "i");
  s.setAttribute("fill", "none");
  s.setAttribute("stroke", "currentColor");
  s.setAttribute("stroke-width", "1.5");
  s.setAttribute("stroke-linecap", "round");
  s.setAttribute("stroke-linejoin", "round");
  s.setAttribute("aria-hidden", "true");
  s.innerHTML = ICONS[n];
  return s;
}
export function langSeg(cur, onpick, label) {
  return h(
    "div",
    { class: "seg", role: "group", "aria-label": label },
    ["ru", "en"].map(function (L) {
      return h(
        "button",
        {
          "aria-pressed": String(cur === L),
          onclick: function () {
            onpick(L);
          },
        },
        L.toUpperCase(),
      );
    }),
  );
}
