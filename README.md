# AA DPI (BMW MGU, iDrive 7)

Android Auto drawn smaller on the main display: the car tells the phone 80% of its usual screen density.

Install: add this repository as a source in the MGU Store (GitHub, branch `main`), install **AA DPI** and restart the head unit.
It never restarts aapd while running (that breaks AA touch and the dial until a head unit restart). Uninstall it and restart the head unit to go back.

How: aapd (the car's Android Auto receiver) takes the density from `REPORTED_SCREEN_DENSITY` in `/etc/aapd.conf`
(`SCREENS/MAIN_DISPLAY/CODEC_DEFINITION`). With waze-on-cluster installed, aapd reads waze-on-cluster's copy
`/run/aapd.conf` instead. `aa-dpi.service` (before aapd at boot) writes copies of both with only the main display's
density scaled to `/run/aa-dpi`, and a runtime drop-in for aapd.service that bind-mounts them for aapd only, listing
only binds whose files exist (systemd 237 fails the start on a missing bind target). `aa-dpi-refresh.path` remakes the
copies when waze-on-cluster writes a new `/run/aapd.conf`. The car's files and waze-on-cluster's copy are not changed.
