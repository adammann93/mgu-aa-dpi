'use strict';
// Store health check: restarts aapd once so its drop-in takes effect, waits up to 40 s, then reports what aapd reads.
// The Store's log shows this output. Node v8.
const fs = require('fs'), cp = require('child_process');
const P = (s) => String(s).split('\n').forEach((l) => console.log('AADPI ' + l.replace(/[^\x20-\x7e]/g, '?').slice(0, 300)));
const sh = (c) => { try { return cp.execSync(c, { timeout: 15000, shell: '/bin/sh' }).toString(); } catch (e) { return ((e.stdout || '') + (e.stderr || '')).toString() + ' [exit ' + e.status + ']'; } };
const pidOf = () => sh('systemctl show -p MainPID --value aapd.service').trim();
const rd = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch (e) { return null; } };
const mainDens = (t) => { if (!t) return 'unreadable'; try { const c = JSON.parse(t).SCREENS.MAIN_DISPLAY.CODEC_DEFINITION; return Object.keys(c).filter((k) => /^1/.test(k)).map((k) => k + '=' + c[k].REPORTED_SCREEN_DENSITY).join(' '); } catch (e) { return 'not JSON'; } };
const before = pidOf();
sh('systemctl daemon-reload');
sh('systemctl restart --no-block aapd.service');
const end = Date.now() + 40000;
(function wait() {
    const pid = pidOf();
    const started = pid && pid !== '0' && pid !== before && fs.existsSync('/run/aa-dpi/prepare.log');
    if (!started && Date.now() < end) return setTimeout(wait, 1000);
    setTimeout(() => {
        const p = pidOf();
        P('aa-dpi 0.3.0 check ' + new Date().toISOString() + ', aapd pid ' + before + ' -> ' + p);
        P('prepare: ' + (rd('/run/aa-dpi/prepare.log') || 'did not run'));
        P('aapd sees /etc/aapd.conf: ' + mainDens(rd('/proc/' + p + '/root/etc/aapd.conf')));
        P('aapd sees /run/aapd.conf (waze-on-cluster copy, what it really reads when present): ' + mainDens(rd('/proc/' + p + '/root/run/aapd.conf')));
        P('host /run/aapd.conf: ' + mainDens(rd('/run/aapd.conf')));
        P(sh('systemctl show aapd.service -p ActiveState -p DropInPaths'));
        P(sh('grep aapd.conf /proc/' + p + '/mountinfo'));
        process.exit(0);
    }, 3000);
})();
