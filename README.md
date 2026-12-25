# CYMATICS

## [Open CYMATICS ↗](https://cymatics.memorablecoast1.chatgpt.site/)

Start with the Mozart sample or choose an audio file. No account, installation or coding required. Audio stays on your device.

What would it look like to frame the way someone says *I love you*?

CYMATICS turns a recording into a work of art in your browser. Try a voice note, a few bars of music or the sound of leaves outside your window. Watch the patterns change as the sound plays, or choose **Whole clip** to see a single print unfold from the first moments at the center to the last at the edges.

[![The same 30 seconds of Mozart’s Rondo alla Turca in gold, watercolor and colored ink](dist/assets/studio.jpg)](https://cymatics.memorablecoast1.chatgpt.site/)

## One recording, three Greek goddesses

The three editions above share the same 30 seconds of Mozart and the same underlying vibration pattern.

- **NYX** draws on the night sky. Gold catches the light on a dark surface.
- **GAIA** takes her name from the Earth. Watercolor settles into the texture of paper.
- **IRIS**, goddess of the rainbow and a messenger, carries the sound in layers of colored ink.

Open **Gift preview** to turn your print into a framed piece, a record sleeve or a card. You can add a note or your own link as a QR code. Your recording stays on your device.

## Run locally (optional)

Requires Node.js 22 or newer. No dependency installation is needed.

```sh
git clone https://github.com/tubaaykan/cymatics.git
cd cymatics
npm start
```

Open [localhost:8000](http://localhost:8000/). The studio opens with Mozart. Try [a pure tone at 528 Hz](http://localhost:8000/?f=528) or import your own audio file. Set `PORT` to change the port. Run `npm test` for the four offline test suites.

For static hosting, serve `dist/` over HTTP. The [GitHub Pages workflow](https://github.com/tubaaykan/cymatics/actions/workflows/pages.yml) publishes this directory on pushes to `main` when the repository’s Pages source is set to **GitHub Actions**.

## Motion and gift preview

On desktops, hover a mode or appearance swatch to render a temporary sample from the current sound. Choose Gift preview to capture the displayed artwork and waveform. In the regular 2D studio you can also click the artwork. Dragging still rotates a relief. The interface respects reduced motion.

Choose a frame, record sleeve or card and edit the printed title. The QR stores a readable note or an HTTPS link of up to 480 UTF-8 bytes. Anyone with the print can read the code. No recording is uploaded. Preview QR displays the encoded content before saving. Save downloads a PNG of the printable design without the staging props. The original studio Export still produces the artwork alone.

The QR encoder in `dist/vendor/qr.js` is adapted from Kazuhiko Arase's QRCode via qrcode-terminal with UTF-8 ECI support. See `dist/vendor/qr-LICENSE.txt`.

## Materials and paper

Gold, silver and copper keep their native colors. Each editable material keeps its own custom palette while the tab is open. The row below Wheel or Grid includes pure black and white. Surface color is stored independently for each surface and mode. Reset beside the paper swatches restores just the active surface.

Eight local texture maps in `dist/assets/media` contribute grain, specular response, pigment concentration, or opal inclusions to the audio-derived field. Changing the sound still changes the contours. The neon tube uses an interpolated field gradient to give the luminous center a consistent width. No photo filter is applied to the studio canvas.

Live capture still exports the unframed PNG and shows a temporary instant print. Save photo downloads a separate white-bordered print with the mode and playback time. The print worker uses the same rendering pipeline as the preview, with a main-thread fallback on older browsers.

## CymaVis source
The studio uses the actual signed square-plate modes and frequency functions from the MIT-licensed [cymavis-mcp 0.9.0](https://cymavis.com/mcp). See `dist/cymavis.js` and `dist/CymaVis-LICENSE.txt`. All three renderers use the same (m, n, sign) for every frequency. The 20 shortcuts combine the [frequency guide](https://cymavis.com/frequency), [Solfeggio guide](https://cymavis.com/learn/solfeggio-frequencies) and [Chladni controls](https://cymavis.com/chladni). The upstream copyright and license are retained with the source.

MCP runs at verification time. The browser has the original frequency functions locally, so it never needs to send a recording to a server. Manual frequencies are whole numbers from 20 to 5,000 Hz. The local audio player renders a short sine wave at the selected frequency. Analysis never substitutes an FFT bin for an explicitly selected frequency.

## Recordings and rendering
The original file plays locally and is decoded at 12 kHz for analysis. A worker runs a 4,096-sample Hann-windowed FFT 15 times per second. It interpolates peaks from 20 to 5,000 Hz. Live tracks the strongest peak. The recording length is limited by the device's decoder and memory. The bundled Mozart sample lasts 30 seconds.

Whole clip accumulates measured peak power per plate mode in 14 overlapping time bins. Each signed mode receives a global weight and a time-dependent weight. The former retains the character of the whole performance and the latter changes from the opening at the center to the ending near the edges. Low-energy leakage is suppressed. This artistic combination is defined in `dist/composition.js`. All three renderers sample the same combined field. A pure reference tone keeps its exact original mode. Silent recordings have no selected mode.

The three views use different deposition methods for the same audio. Studio art traces metal contours or rasterizes a pigment response. Plate grains simulates particles on the squared field and paints material-specific strokes. The relief renderer projects signed displacements. The live particle snapshot budget stays near 22 MB or less by using fewer tracked positions on long recordings. The final plate still settles 12,500 particles.

## Studio controls
NYX, GAIA and IRIS retain their appearance settings separately for this session. Play starts live view by default. Explicitly select Whole clip to keep the full recording on screen while listening. The Effects panel controls effect strength independently of material intensity. Its swatches isolate each finish using the current palette and a shared reference tone. Phones keep transport controls under the artwork. The thumbnail between Sound and Appearance returns to the artwork when editing farther down the page.

In 3D relief the signed field displaces a Three.js plane. Drag or use the arrow keys to turn the surface. Home resets the camera and Escape closes the expanded view. A software depth buffer projects the mesh on devices without WebGL. The stylized height is for visualization. It does not measure a plate's physical displacement.

Export freezes the displayed time, palette, materials and camera. It verifies the PNG signature and dimensions, trying 4096, 2048 and 1024 pixels per side in order when resources are limited. The output excludes the interface. All processing is local.

## Local assets
The studio ships with Manrope and Cormorant Garamond (OFL files in `dist/fonts`), a generated material texture atlas, GSAP 3.15.1 with the license notice in its header and an ES module containing the Three.js 0.187.0 scene, geometry and camera components (MIT, see `dist/vendor/three-LICENSE.txt`). The optional interface transitions respect reduced motion. No package install is needed to serve the site.

## Verification
Run `node scripts/verify-rendering.mjs`, `node scripts/verify-studio.mjs`, `node scripts/verify-recordings.mjs` and `node scripts/verify-materials.mjs` from the repository. For MCP verification, install `cymavis-mcp@0.9.0` in a separate directory and run `node /path/to/this/repository/scripts/verify-cymavis.mjs` from that directory. The test compares every integer frequency and both sides of all 69 transitions against the real stdio server. It also checks the 20 shortcut links and both endpoints using cymatics_link.

## Sample audio
Wolfgang Amadeus Mozart, Rondo alla Turca, K. 331. Romuald Greiss, piano, 2000. The pianist released the recording into the public domain. The stereo excerpt starts 1.047 seconds into the source and runs 30 seconds with a short end taper. Source and permission: https://commons.wikimedia.org/wiki/File:Mozart-Marsz_turecki-(Romuald_Greiss).ogg
