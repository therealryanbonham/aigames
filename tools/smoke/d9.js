// D9 suite: map pins never overlap, the cabin boy is Nib (not Pip), and the whale picture is local.
const fs = require('fs');
const path = require('path');
module.exports = {
  name: 'd9',
  async run(t) {
    const { page } = t;
    const ev = (fn, arg) => page.evaluate(fn, arg);
    const root = path.join(__dirname, '..', '..');

    // ----- map pins: no overlaps and every pin inside the canvas, at three screen sizes
    const original = page.viewportSize();
    for (const [w, h] of [[1280, 800], [820, 1000], [420, 800]]) {
      await page.setViewportSize({ width: w, height: h });
      await t.set({ mode: 'brave' });
      await ev(() => { SugarCube.setup.openMap(); });
      await page.waitForTimeout(250);
      const r = await ev(() => {
        const canvas = document.querySelector('#ui-dialog-body .map-canvas');
        if (!canvas) { return { error: 'no canvas' }; }
        const c = canvas.getBoundingClientRect();
        const nodes = Array.from(canvas.querySelectorAll('.map-node')).map(n => { const b = n.getBoundingClientRect(); return { label: n.textContent, l: b.left, r: b.right, t: b.top, b: b.bottom }; });
        let overlaps = 0, outside = 0, example = '';
        nodes.forEach((a, i) => {
          if (a.l < c.left - 1 || a.r > c.right + 1 || a.t < c.top - 1 || a.b > c.bottom + 1) { outside++; }
          for (let j = i + 1; j < nodes.length; j++) {
            const b = nodes[j];
            if (a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b) { overlaps++; if (!example) { example = a.label + ' / ' + b.label; } }
          }
        });
        return { count: nodes.length, overlaps, outside, example, height: Math.round(c.height), places: SugarCube.setup.mapPlaces.length };
      });
      t.assert(!r.error, 'the map opens at ' + w + 'px wide');
      t.assert(r.count === r.places, 'every place has a pin at ' + w + 'px (' + r.count + ' of ' + r.places + ')');
      t.assert(r.overlaps === 0, 'no map pins overlap at ' + w + 'px (' + r.overlaps + ' overlaps ' + r.example + ', canvas ' + r.height + 'px tall)');
      t.assert(r.outside === 0, 'every map pin is inside the map at ' + w + 'px (' + r.outside + ' outside)');
      await t.closeDialog(); await page.waitForTimeout(100);
    }
    // the pins keep their places once a place is found (layout is measured with full labels)
    await page.setViewportSize({ width: 1280, height: 800 });
    // same place, same state: once with every pin hidden as "?" and once with every pin found
    const grab = seen => ev(flag => {
      const keep = SugarCube.setup.placeSeen;
      SugarCube.setup.placeSeen = () => flag; SugarCube.setup.openMap(); SugarCube.setup.placeSeen = keep;
      const c = document.querySelector('#ui-dialog-body .map-canvas');
      return { w: c.clientWidth, h: c.clientHeight, pins: Array.from(c.querySelectorAll('.map-node')).map(n => [parseFloat(n.style.left), parseFloat(n.style.top)]) };
    }, seen);
    const hidden = await grab(false);
    await t.closeDialog(); await page.waitForTimeout(150);
    const found = await grab(true);
    const moved = hidden.pins.filter((p, i) => !found.pins[i] || Math.abs(p[0] - found.pins[i][0]) > 2 || Math.abs(p[1] - found.pins[i][1]) > 2).length;
    t.assert(hidden.pins.length === found.pins.length && moved === 0, 'the pins stay put when places are found (' + moved + ' moved; canvas ' + hidden.w + 'x' + hidden.h + ' then ' + found.w + 'x' + found.h + ')');
    await t.closeDialog(); await page.waitForTimeout(100);
    await page.setViewportSize(original || { width: 1280, height: 800 });

    // ----- Nib and Pip
    const sea = await ev(() => ['Pirate Cove', 'Pirate Cove - Palm Beach', 'Dialog - Tide Rescue', 'Dialog - Captain Crumpet', 'Dialog - Cabin Boy Visit 2'].map(n => { const p = SugarCube.Story.get(n); return p ? p.text : ''; }).join('\n'));
    t.assert(/\bNib\b/.test(sea) && !/\bPip\b/.test(sea), 'the cabin boy is Nib and the sea passages do not say Pip');
    const hatchling = await ev(() => SugarCube.Story.get('Dialog - Talk to Pip') ? 1 : 0);
    t.assert(hatchling === 1, 'Pip the hatchling is still in Emberhollow');
    const all = await ev(() => { const out = []; SugarCube.Story.lookupWith(() => true).forEach(p => { if (/\bLittle Pip\b/.test(p.text)) { out.push(p.title); } }); return out; });
    t.assert(all.length === 0, 'no passage says Little Pip (' + all.join(', ') + ')');
    await t.set({ nibRescued: 1 });
    t.assert((await t.vars()).nibRescued === 1, 'the rescue flag is $nibRescued');

    // ----- whale picture is a local file
    const whale = await ev(() => SugarCube.Story.get('Dialog - Whale Approaches').text);
    t.assert(!/drive\.google|<iframe/i.test(whale), 'the whale scene has no iframe and no Google link');
    const m = whale.match(/<img src="(media\/[^"]+)"/);
    t.assert(!!m, 'the whale scene shows a local picture');
    t.assert(!!m && fs.existsSync(path.join(root, m[1])), 'the whale picture file exists in media/ (' + (m ? m[1] : 'none') + ')');
    t.assert(/alt="[^"]{10,}"/.test(whale), 'the whale picture has alt text');
  }
};
