// A full-size placement guide for a solar system tattoo down the arm: the Sun on the
// shoulder, the planets down to the wrist, on logarithmic scales for both their sizes
// and their distances (as the planetarium's planets page does), printed across A4 pages.
//
// Usage: node make-guide.mjs   (writes guide.html; print it at 100%, "actual size")
// Change the measurements below and run it again.

import { writeFileSync } from "node:fs";

// ---- Your arm (cm) ----
const SHOULDER_TO_ELBOW = 32;
const ELBOW_TO_WRIST = 25;
// ---- The design ----
const SUN_CENTRE = 3.5; // cm below the top of the shoulder
const SUN_ACROSS = 7; // the Sun's disc; its rays reach a little further
const RUN_FROM = 8; // where the distance scale starts (just below the Sun's rays)
const RUN_TO = SHOULDER_TO_ELBOW + ELBOW_TO_WRIST - 1; // and ends, a little above the wrist
const JUPITER_ACROSS = 5; // sets the size of everything else
const LEAST_ACROSS = 2; // nothing smaller, so its bold outline doesn't blur shut

const ARM = SHOULDER_TO_ELBOW + ELBOW_TO_WRIST;
const ELBOW = SHOULDER_TO_ELBOW;

// Radius (km), distance from the Sun (AU), and how far to the side of the arm's middle
// it sits (cm, + is towards the front): they zigzag, so neighbours can overlap in height.
const PLANETS = [
  ["Mercury", 2439.7, 0.387, -1.6],
  ["Venus", 6051.8, 0.723, 1.7],
  ["Earth", 6371, 1, -1.7],
  ["Mars", 3389.5, 1.524, 1.5],
  ["Jupiter", 69911, 5.203, -1.1],
  ["Saturn", 58232, 9.537, 0.9],
  ["Uranus", 25362, 19.19, -1.2],
  ["Neptune", 24622, 30.07, 1.2],
  ["Pluto", 1188.3, 39.48, -1.6],
];

// Sizes: log(radius / 100 km), scaled so Jupiter is JUPITER_ACROSS.
const sizeOf = (km) => Math.max(LEAST_ACROSS, (JUPITER_ACROSS * Math.log(km / 100)) / Math.log(69911 / 100));
// Distances: logarithmic, fitted so the asteroid belt (2.2 to 3.3 AU, middle about 2.7)
// lands on the elbow, and Pluto just above the wrist.
const FAR_AU = 45;
const frac = (ELBOW - RUN_FROM) / (RUN_TO - RUN_FROM);
// (ln(2.7/a0) = frac · ln(FAR/a0)  →  a0 = (2.7 / FAR^frac)^(1 / (1 − frac)))
const NEAR_AU = (2.7 / FAR_AU ** frac) ** (1 / (1 - frac));
const at = (au) => RUN_FROM + ((RUN_TO - RUN_FROM) * Math.log(au / NEAR_AU)) / Math.log(FAR_AU / NEAR_AU);

const planets = PLANETS.map(([name, km, au, side]) => ({ name, au, side, y: at(au), d: sizeOf(km) }));
const belt = [at(2.2), at(3.3)];

// Check for neighbours that touch.
for (let i = 1; i < planets.length; i++) {
  const [a, b] = [planets[i - 1], planets[i]];
  const gap = Math.hypot(b.y - a.y, b.side - a.side) - (a.d + b.d) / 2;
  if (gap < 0.3) console.warn(`${a.name} and ${b.name} are only ${gap.toFixed(1)} cm apart`);
}

// ---- Drawing (in mm; x = 0 is the arm's middle line, y = 0 the top of the shoulder) ----
const mm = (cm) => +(cm * 10).toFixed(2);
const W = 190; // the drawing's width on the page
const X0 = -95; // its left edge, from the middle line

let art = "";
const add = (s) => (art += s + "\n");

// The arm's middle line, landmarks, ruler.
add(`<line x1="0" y1="0" x2="0" y2="${mm(ARM)}" class="mid"/>`);
for (let cm = 0; cm <= ARM; cm++) {
  const long = cm % 5 === 0;
  add(`<line x1="${X0}" y1="${mm(cm)}" x2="${X0 + (long ? 9 : 5)}" y2="${mm(cm)}" class="tick"/>`);
  if (long) add(`<text x="${X0 + 11}" y="${mm(cm) + 1.4}" class="ruler">${cm} cm</text>`);
  if (cm < ARM) add(`<line x1="${X0}" y1="${mm(cm + 0.5)}" x2="${X0 + 3}" y2="${mm(cm + 0.5)}" class="tick"/>`);
}
add(`<line x1="${X0}" y1="0" x2="${X0}" y2="${mm(ARM)}" class="tick"/>`);
const landmark = (cm, label) => {
  add(`<line x1="${X0 + 26}" y1="${mm(cm)}" x2="${-X0}" y2="${mm(cm)}" class="landmark"/>`);
  add(`<text x="${-X0}" y="${mm(cm) - 1.5}" class="landmark-label" text-anchor="end">${label}</text>`);
};
landmark(0, "top of the shoulder");
landmark(ELBOW, `elbow (${ELBOW} cm)`);
landmark(ARM, `wrist (${ARM} cm)`);

// The Sun: its disc and flame-shaped rays.
{
  const r = mm(SUN_ACROSS / 2);
  const cy = mm(SUN_CENTRE);
  const rays = 14;
  let d = "";
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * 2 * Math.PI;
    const a1 = a - Math.PI / rays / 1.4;
    const a2 = a + Math.PI / rays / 1.4;
    const R = r + 9 + (i % 2) * 4;
    const p = (ang, rad) => `${(Math.cos(ang) * rad).toFixed(1)} ${(cy + Math.sin(ang) * rad).toFixed(1)}`;
    d += `M ${p(a1, r + 2)} Q ${p(a, R + 3)} ${p(a2, r + 2)} `;
  }
  add(`<path d="${d}" class="rays"/>`);
  add(`<circle cx="0" cy="${cy}" r="${r}" class="body"/>`);
  add(`<line x1="-4" y1="${cy}" x2="4" y2="${cy}" class="cross"/><line x1="0" y1="${cy - 4}" x2="0" y2="${cy + 4}" class="cross"/>`);
  add(`<text x="${r + 18}" y="${cy - 2}" class="name">Sun</text>`);
  add(`<text x="${r + 18}" y="${cy + 4.2}" class="note">${SUN_ACROSS} cm across, rays beyond</text>`);
  add(`<text x="${r + 18}" y="${cy + 7.8}" class="note">(could be bigger, or rising</text>`);
  add(`<text x="${r + 18}" y="${cy + 11.4}" class="note">over the shoulder)</text>`);
}

// The asteroid belt across the elbow.
{
  const [y1, y2] = belt.map(mm);
  add(`<rect x="-38" y="${y1}" width="76" height="${y2 - y1}" rx="6" class="belt"/>`);
  // A scatter of little rocks (where to put them is up to the artist).
  let seed = 7;
  const rand = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 16; i++) {
    const x = -32 + rand() * 64;
    const y = y1 + 3 + rand() * (y2 - y1 - 6);
    const s = 1.2 + rand() * 2.2;
    let d = "";
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * 2 * Math.PI;
      const rr = s * (0.75 + 0.5 * rand());
      d += `${k ? "L" : "M"} ${(x + Math.cos(a) * rr).toFixed(1)} ${(y + Math.sin(a) * rr).toFixed(1)} `;
    }
    add(`<path d="${d}Z" class="rock"/>`);
  }
  add(`<text x="40" y="${y1 + 3}" class="name">Asteroid belt</text>`);
  add(`<text x="40" y="${y1 + 7.2}" class="note">${belt[0].toFixed(1)} to ${belt[1].toFixed(1)} cm</text>`);
  add(`<text x="40" y="${y2 - 4.4}" class="note">small scattered rocks suit</text>`);
  add(`<text x="40" y="${y2 - 0.8}" class="note">the elbow’s stretchy skin</text>`);
}

// The planets.
for (const p of planets) {
  const cx = mm(p.side);
  const cy = mm(p.y);
  const r = mm(p.d / 2);
  if (p.name === "Saturn") {
    // Its rings, tilted so they wrap a little round the arm without reaching Jupiter or
    // Uranus (a little narrower than true, 2.1 times its radius rather than 2.3).
    add(
      `<ellipse cx="${cx}" cy="${cy}" rx="${(r * 2.1).toFixed(1)}" ry="${(r * 0.7).toFixed(1)}" transform="rotate(-30 ${cx} ${cy})" class="rings"/>`
    );
  }
  add(`<circle cx="${cx}" cy="${cy}" r="${r}" class="body"/>`);
  add(
    `<line x1="${cx - 3}" y1="${cy}" x2="${cx + 3}" y2="${cy}" class="cross"/><line x1="${cx}" y1="${cy - 3}" x2="${cx}" y2="${cy + 3}" class="cross"/>`
  );
  // Its label on the outside, away from the middle line.
  const out = p.side < 0 ? -1 : 1;
  const tx = cx + out * (r + (p.name === "Saturn" ? 16 : 5));
  const anchor = out < 0 ? "end" : "start";
  add(`<text x="${tx}" y="${cy - 1}" class="name" text-anchor="${anchor}">${p.name}</text>`);
  add(`<text x="${tx}" y="${cy + 4.2}" class="note" text-anchor="${anchor}">${p.d.toFixed(1)} cm across</text>`);
  add(`<text x="${tx}" y="${cy + 7.8}" class="note" text-anchor="${anchor}">centre at ${p.y.toFixed(1)} cm</text>`);
}

// Ideas for the gaps (dashed: placeholders for the artist's own drawings).
const ideas = [
  ["comet, or a solar flare", 11, 1.8],
  ["Moon + astronaut", 19.2, -2.2],
  ["rocket leaving Earth", 24.1, 2.1],
  ["satellite", 27.8, -1.9],
  ["comet + meteors", 47.4, 2.2],
  ["little probe (Voyager 2 went this way)", 55.6, 1.9],
];
for (const [label, y, side] of ideas) {
  const cx = mm(side);
  const cy = mm(y);
  add(`<rect x="${cx - 10}" y="${cy - 6}" width="20" height="12" rx="3" class="idea"/>`);
  add(
    `<text x="${cx + (side < 0 ? -12 : 12)}" y="${cy + 1.3}" class="idea-label" text-anchor="${side < 0 ? "end" : "start"}">${label}</text>`
  );
}

// ---- Pages: A4, 260 mm of arm on each, overlapping by 10 mm ----
const PAGE = 256;
const STEP = 246;
const pages = [];
for (let top = -8; top < mm(ARM) + 5; top += STEP) pages.push(top);

const svgPage = (top, i) => {
  const join = (y) =>
    `<line x1="${X0}" y1="${y}" x2="${-X0}" y2="${y}" class="join"/><text x="${-X0}" y="${y + 4}" class="join-label" text-anchor="end">✂ line up with this line on page ${y > top + PAGE / 2 ? i + 2 : i}</text>`;
  const joins = [];
  if (i > 0) joins.push(join(top + 5));
  if (i < pages.length - 1) joins.push(join(top + PAGE - 5));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${PAGE}mm" viewBox="${X0} ${top} ${W} ${PAGE}">${art}${joins.join("")}</svg>`;
};

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Solar system tattoo: full-size placement guide</title>
<style>
  @page { size: A4 portrait; margin: 0; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; color: #111; background: #fff; }
  .page { width: 210mm; height: 297mm; padding: 8mm 10mm 0; page-break-after: always; break-after: page; overflow: hidden; }
  .page:last-child { page-break-after: auto; break-after: auto; }
  header { display: flex; justify-content: space-between; align-items: flex-end; gap: 6mm; height: 25mm; padding-bottom: 2mm; }
  h1 { font-size: 12pt; margin: 0; white-space: nowrap; }
  header p { margin: 1mm 0 0; font-size: 7.5pt; color: #555; max-width: 82mm; }
  .check { flex: none; }
  .check { text-align: right; font-size: 7.5pt; color: #555; }
  .check svg { display: block; margin-top: 1mm; }
  svg text { font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
  .mid { stroke: #999; stroke-width: 0.25; stroke-dasharray: 2 2; }
  .tick { stroke: #333; stroke-width: 0.25; }
  .ruler { font-size: 2.8px; fill: #333; }
  .landmark { stroke: #c0392b; stroke-width: 0.35; stroke-dasharray: 4 2; }
  .landmark-label { font-size: 3px; fill: #c0392b; font-weight: 600; }
  .body { fill: none; stroke: #000; stroke-width: 0.9; }
  .rings { fill: none; stroke: #000; stroke-width: 0.6; stroke-dasharray: 2.5 1.5; }
  .rays { fill: none; stroke: #000; stroke-width: 0.6; stroke-dasharray: 2 1.2; }
  .cross { stroke: #000; stroke-width: 0.25; }
  .name { font-size: 4px; font-weight: 700; fill: #000; }
  .note { font-size: 2.7px; fill: #444; }
  .belt { fill: none; stroke: #777; stroke-width: 0.3; stroke-dasharray: 1.5 1.5; }
  .rock { fill: none; stroke: #000; stroke-width: 0.45; stroke-linejoin: round; }
  .idea { fill: none; stroke: #2a6fdb; stroke-width: 0.35; stroke-dasharray: 1.5 1.2; }
  .idea-label { font-size: 2.7px; fill: #2a6fdb; font-style: italic; }
  .join { stroke: #000; stroke-width: 0.3; stroke-dasharray: 0.8 0.8; }
  .join-label { font-size: 2.6px; fill: #000; }
  @media screen { body { background: #ddd; } .page { background: #fff; margin: 10mm auto; box-shadow: 0 1mm 4mm rgba(0,0,0,.25); } }
</style>
</head>
<body>
${pages
  .map(
    (top, i) => `<section class="page">
  <header>
    <div>
      <h1>Solar system tattoo · page ${i + 1} of ${pages.length}</h1>
      <p>Full size, for an arm ${SHOULDER_TO_ELBOW} cm shoulder to elbow and ${ELBOW_TO_WRIST} cm elbow to wrist. Sizes and distances on logarithmic scales. Print at 100% (“actual size”).</p>
    </div>
    <div class="check">Check: this bar should measure exactly 10 cm
      <svg width="100mm" height="4mm" viewBox="0 0 100 4"><rect x="0" y="0.5" width="100" height="3" fill="none" stroke="#000" stroke-width="0.3"/>${Array.from({ length: 11 }, (_, k) => `<line x1="${k * 10}" y1="0.5" x2="${k * 10}" y2="3.5" stroke="#000" stroke-width="0.3"/>`).join("")}</svg>
    </div>
  </header>
  ${svgPage(top, i)}
</section>`
  )
  .join("\n")}
</body>
</html>
`;

writeFileSync(new URL("./guide.html", import.meta.url), html);
console.log(`Wrote guide.html: ${pages.length} pages`);
console.log(`Distance scale from ${NEAR_AU.toFixed(3)} AU to ${FAR_AU} AU`);
for (const p of planets) console.log(`${p.name.padEnd(8)} centre at ${p.y.toFixed(1).padStart(4)} cm, ${p.d.toFixed(1)} cm across`);
console.log(`Asteroid belt ${belt[0].toFixed(1)} to ${belt[1].toFixed(1)} cm (elbow at ${ELBOW} cm)`);
