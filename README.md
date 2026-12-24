# CYMATICS

[Open CYMATICS Studio](https://tubaaykan.github.io/cymatics/) · [Deployment status](https://github.com/tubaaykan/cymatics/actions/workflows/pages.yml)

The studio is deployed automatically from `dist/` on pushes to `main` once GitHub Pages is enabled. In repository Settings → Pages → Build and deployment, select **GitHub Actions** for Source. The public link becomes available after a successful deployment.


Interactive sound visualization studio with live audio analysis, pigment rendering and 3D relief.

## Run locally

Requires Node.js 22 or newer. No dependency installation is needed.

```sh
npm start
```

Open http://localhost:8000. Microphone access requires localhost or HTTPS. Set `PORT` to change the port. Run `npm test` for the offline verification suite.

For static hosting, publish the contents of `dist/` as the site root.

Serve `dist/` over HTTP. The default opens the Mozart recording. A link ending in `?f=528` opens Pure tones at 528 Hz without autoplay.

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
