'use strict';
// SPDX-License-Identifier: MIT
// aa-dpi prepare: runs as root right before each start of aapd (its drop-in). Writes aapd's copies of its config,
// with REPORTED_SCREEN_DENSITY of SCREENS/MAIN_DISPLAY scaled, to /run/aa-dpi; the drop-in bind-mounts them for aapd:
//   etc-aapd.conf over /etc/aapd.conf (from /etc/aapd.conf)
//   run-aapd.conf over /run/aapd.conf (from waze-on-cluster's copy, only while it exists; the cluster part is kept)
// Anything not understood: no copy, aapd starts stock. Node v8 on the unit.
const fs = require('fs');
const SCALE = 0.8;
const DIR = '/run/aa-dpi';
const PAIRS = [['/etc/aapd.conf', DIR + '/etc-aapd.conf'], ['/run/aapd.conf', DIR + '/run-aapd.conf']];

// Replace the numbers in place (the rest of the text stays byte for byte), only under SCREENS/MAIN_DISPLAY.
function scaled(text) {
    const conf = JSON.parse(text);
    const main = conf && conf.SCREENS && conf.SCREENS.MAIN_DISPLAY;
    if (!main || !main.CODEC_DEFINITION) throw new Error('no SCREENS/MAIN_DISPLAY/CODEC_DEFINITION');
    // MAIN_DISPLAY's span in the text: from its key to the matching brace
    const k = text.indexOf('"MAIN_DISPLAY"');
    if (k < 0 || text.indexOf('"MAIN_DISPLAY"', k + 1) >= 0) throw new Error('MAIN_DISPLAY not once');
    const open = text.indexOf('{', k);
    let depth = 0, end = -1, inStr = false;
    for (let i = open; i < text.length; i++) {
        const c = text[i];
        if (inStr) { if (c === '\\') i++; else if (c === '"') inStr = false; continue; }
        if (c === '"') inStr = true; else if (c === '{') depth++; else if (c === '}') { if (--depth === 0) { end = i; break; } }
    }
    if (end < 0) throw new Error('MAIN_DISPLAY not closed');
    const changes = [];
    const body = text.slice(open, end + 1).replace(/("REPORTED_SCREEN_DENSITY"\s*:\s*)(\d+)/g, (m, a, v) => {
        const n = Math.max(80, Math.round(parseInt(v, 10) * SCALE));
        changes.push(v + '->' + n);
        return a + n;
    });
    if (!changes.length) throw new Error('no REPORTED_SCREEN_DENSITY in MAIN_DISPLAY');
    const out = text.slice(0, open) + body + text.slice(end + 1);
    JSON.parse(out);
    return { out: out, changes: changes };
}

function prepare() {
    try { fs.mkdirSync(DIR); } catch (e) { if (e.code !== 'EEXIST') throw e; }
    fs.chmodSync(DIR, 0o755);
    const log = [];
    for (const p of PAIRS) {
        const src = p[0], dst = p[1];
        let text = null;
        try { text = fs.readFileSync(src, 'utf8'); } catch (e) { text = null; }
        if (text === null) { try { fs.unlinkSync(dst); } catch (e) { /* none */ } log.push(src + ': absent, no copy'); continue; }
        try {
            const r = scaled(text);
            fs.writeFileSync(dst + '.tmp', r.out, { mode: 0o644 });
            fs.renameSync(dst + '.tmp', dst);
            log.push(src + ': ' + r.changes.join(' '));
        } catch (e) {
            try { fs.unlinkSync(dst); } catch (e2) { /* none */ }
            log.push(src + ': not copied, stock (' + e.message + ')');
        }
    }
    fs.writeFileSync(DIR + '/prepare.log', new Date().toISOString() + ' scale ' + SCALE + '\n' + log.join('\n') + '\n');
}

if (process.argv[2] === 'prepare') prepare();
module.exports = { scaled: scaled };
