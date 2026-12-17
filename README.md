# AA DPI (BMW MGU, iDrive 7)

Android Auto drawn smaller on the main display: the car tells the phone 80% of its usual screen density.

Install: add this repository as a source in the MGU Store (GitHub, branch `main`), install **AA DPI**. Android Auto
reconnects once. Uninstall it and restart the head unit to go back.

How: aapd (the car's Android Auto receiver) takes the density from `REPORTED_SCREEN_DENSITY` in `/etc/aapd.conf`
(`SCREENS/MAIN_DISPLAY/CODEC_DEFINITION`). With waze-on-cluster installed, aapd reads waze-on-cluster's copy
`/run/aapd.conf` instead. A drop-in for aapd.service runs `aa-dpi.js prepare` as root before each start: it writes
copies of both with only the main display's density scaled, to `/run/aa-dpi`, and they are bind-mounted for aapd
only. The car's files and waze-on-cluster's copy are not changed.
