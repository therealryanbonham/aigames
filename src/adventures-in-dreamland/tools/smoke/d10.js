// D10 suite: kid-friendly accessible theme (src/zz-theme.twee).
// Checks: settings exist and apply, every theme sets its colors, text size changes the reading text, calm mode,
// no inline color styles left in passages, movement arrows are hidden from screen readers, lang is set,
// the Text and Colors buttons exist, the theme fonts load from the game's own folder, and the credit is not an outside link.
module.exports = {
  name: 'd10',
  async run(t) {
    const { page } = t;
    const ev = (fn, arg) => page.evaluate(fn, arg);
    const set = o => ev(o => { Object.assign(SugarCube.settings, o); SugarCube.Setting.save(); SugarCube.setup.applyTheme(); }, o);
    t.assert((await ev(() => document.documentElement.lang)) === 'en', 'the page language is English');
    const names = await ev(() => ['theme', 'textSize', 'letters', 'spacing', 'calm'].filter(k => SugarCube.Setting.has(k)));
    t.assert(names.length === 5, 'all five Text and Colors settings exist (' + names.join(', ') + ')');
    for (const [label, code, bg] of [['Storybook Day (light)', 'day', 'rgb(253, 246, 233)'], ['Starry Night (dark)', 'night', 'rgb(16, 33, 58)'], ['Super Clear (high contrast)', 'contrast', 'rgb(0, 0, 0)']]) {
      await set({ theme: label });
      const r = await ev(() => ({ theme: document.documentElement.dataset.theme, bg: getComputedStyle(document.body).backgroundColor }));
      t.assert(r.theme === code && r.bg === bg, label + ' applies (' + r.theme + ', ' + r.bg + ')');
    }
    await set({ theme: 'Match my device' });
    t.assert(['day', 'night', 'contrast'].includes(await ev(() => document.documentElement.dataset.theme)), 'Match my device picks a theme');
    await t.play('Sugarplum Market'); await page.waitForTimeout(150);
    const size = () => ev(() => parseFloat(getComputedStyle(document.querySelector('#passages')).fontSize));
    await set({ textSize: 'Normal' }); const s1 = await size();
    await set({ textSize: 'Extra big' }); const s3 = await size();
    t.assert(s1 >= 20 && s3 > s1, 'text size grows (' + s1 + 'px to ' + s3 + 'px)');
    await set({ textSize: 'Normal', letters: 'Extra Clear', spacing: 'Roomy', calm: true });
    const r2 = await ev(() => ({ font: getComputedStyle(document.body).fontFamily, calm: document.documentElement.classList.contains('calm'), sp: document.documentElement.dataset.spacing }));
    t.assert(/Atkinson/.test(r2.font) && r2.calm && r2.sp === 'roomy', 'letters, spacing and calm mode apply');
    await set({ letters: 'Easy Read', spacing: 'Normal', calm: false });
    t.assert(/Andika/.test(await ev(() => getComputedStyle(document.body).fontFamily)), 'Easy Read uses Andika');
    // passages: no inline colors, arrows hidden, buttons exist
    const inline = await ev(() => SugarCube.Story.lookupWith(p => !p.tags.includes('stylesheet') && !p.tags.includes('script') && /<font[\s>]|style="[^"]*(^|;|\s)color\s*:/i.test(p.text) && p.title !== 'Title Screen').map(p => p.title));
    t.assert(inline.length === 0, 'no inline text colors in passages (' + inline.join(', ') + ')');
    const arrows = await ev(() => Array.from(document.querySelectorAll('#passages .arrow, #passages .arrow-disable')).filter(a => a.getAttribute('aria-hidden') !== 'true').length);
    t.assert(arrows === 0, 'movement arrows are hidden from screen readers');
    t.assert(/Text and Colors/.test(await ev(() => SugarCube.Story.get('StoryMenu').text)), 'the side menu has Text and Colors');
    t.assert(/title-settings/.test(await ev(() => SugarCube.Story.get('Title Screen').text)), 'the Title Screen has a Text and Colors button');
    await ev(() => SugarCube.setup.openTextSettings()); await page.waitForTimeout(200);
    t.assert((await page.locator('#ui-dialog-body #setting-control-theme').count()) === 1, 'Text and Colors opens the settings');
    await t.closeDialog();
    // fonts are local and the credit is plain text
    const faces = await ev(() => Array.from(document.styleSheets).flatMap(sh => { try { return Array.from(sh.cssRules); } catch (e) { return []; } })
      .filter(r => r.type === CSSRule.FONT_FACE_RULE && /Andika|Atkinson/.test(r.style.getPropertyValue('font-family'))).map(r => r.style.getPropertyValue('src')));
    t.assert(faces.length === 6 && faces.every(src => /url\("?fonts\//.test(src) && !/https?:/.test(src)), 'Andika and Atkinson Hyperlegible load from the game folder (' + faces.length + ' faces)');
    const fs = require('fs'), path = require('path');
    t.assert(['Andika-latin', 'Andika-bold-latin', 'Andika-italic-latin', 'AtkinsonHyperlegible-latin', 'AtkinsonHyperlegible-bold-latin', 'AtkinsonHyperlegible-italic-latin']
      .every(n => fs.existsSync(path.join(__dirname, '..', '..', 'fonts', n + '.woff2'))), 'the theme font files are in fonts/');
    await t.play('Title Screen'); await page.waitForTimeout(200);
    t.assert((await page.locator('#title-credits a').count()) === 0, 'the music credit is plain text, not an outside link');
    await t.play('Character Selection'); await page.waitForTimeout(150);
  }
};
