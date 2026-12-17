'use strict';
// Store health check: read-only. Never restarts aapd (an aapd restart breaks AA touch and the iDrive dial
// until the head unit restarts). The boot-time aa-dpi.service applies the change before aapd starts.
// Reports what the running aapd reads. The Store's log shows this output. Node v8.
const fs = require('fs'), cp = require('child_process');
const P = (s) => String(s).split('\n').forEach((l) => console.log('AADPI ' + l.replace(/[^\x20-\x7e]/g, '?').slice(0, 300)));
const sh = (c) => { try { return cp.execSync(c, { timeout: 15000, shell: '/bin/sh' }).toString(); } catch (e) { return ((e.stdout || '') + (e.stderr || '')).toString() + ' [exit ' + e.status + ']'; } };
const rd = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch (e) { return null; } };
const mainDens = (t) => { if (!t) return 'unreadable'; try { const c = JSON.parse(t).SCREENS.MAIN_DISPLAY.CODEC_DEFINITION; return Object.keys(c).filter((k) => /^1/.test(k)).map((k) => k + '=' + c[k].REPORTED_SCREEN_DENSITY).join(' '); } catch (e) { return 'not JSON'; } };
const p = sh('systemctl show -p MainPID --value aapd.service').trim();
P('aa-dpi 0.3.2 check ' + new Date().toISOString() + ', aapd pid ' + p + ' (not restarted; takes effect at the next head unit start)');
P('start: ' + (rd('/run/aa-dpi/prepare.log') || 'did not run yet'));
if (p && p !== '0') {
    P('aapd sees /etc/aapd.conf: ' + mainDens(rd('/proc/' + p + '/root/etc/aapd.conf')));
    P('aapd sees /run/aapd.conf: ' + mainDens(rd('/proc/' + p + '/root/run/aapd.conf')));
    P(sh('grep aapd.conf /proc/' + p + '/mountinfo'));
}
P('host /run/aapd.conf: ' + mainDens(rd('/run/aapd.conf')));
P(sh('systemctl show aapd.service -p ActiveState -p DropInPaths'));
process.exit(0);
