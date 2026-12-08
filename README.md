<div align="center">

# PyjamaCam

**Your avatar, live in Google Meet, animated by your voice.**

PyjamaCam adds a virtual camera to Google Meet. Select it instead of your webcam:<br />
your pixel-art avatar appears in a background of your choice, and its mouth moves as you speak.

<img src="docs/demo.gif" alt="A pixel-art avatar speaking in a three-person video call" width="720" />

### [⬇️ Download PyjamaCam](https://github.com/ialmos-spec/pyjama-cam/releases/latest/download/PyjamaCam.zip)

Free · Open source · No webcam · No software to install · Nothing leaves your computer

[Version française](README.fr.md)

</div>

---

## Features

- **Virtual camera in Google Meet.** A “PyjamaCam” camera appears next to your webcam; switch between them at any time.
- **Voice-driven mouth.** Mouth shapes follow your voice (A, O, E…), with subtle breathing and head motion.
- **Guided setup.** A 4-step assistant with a live preview: avatar, background, microphone, Meet.
- **Avatar from a photo.** A ready-made ChatGPT prompt turns a photo of you into a compatible pixel-art avatar.
- **Backgrounds.** Living room, loft, office, your own image, a solid color or a green screen.
- **Private by design.** Everything runs locally in your browser. No account, no server, no tracking.

Works on **Google Chrome, Microsoft Edge, Brave, Arc** and **Firefox** (128+), on macOS, Windows and Linux.

## Installation

Installation takes about 2 minutes and only needs to be done once.

### Chrome, Edge, Brave, Arc

1. **Download** [PyjamaCam.zip](https://github.com/ialmos-spec/pyjama-cam/releases/latest/download/PyjamaCam.zip)
   and **unzip it** (double-click). Move the resulting **PyjamaCam** folder to a permanent location,
   such as your Documents folder.
2. Open the extensions page by pasting this address into the address bar:
   - Chrome and Arc: `chrome://extensions`
   - Edge: `edge://extensions`
   - Brave: `brave://extensions`
3. Turn on **Developer mode** (toggle in the top-right corner).
4. Click **Load unpacked** and select the **PyjamaCam** folder.
5. The PyjamaCam assistant opens automatically.

> Tip: click the puzzle icon 🧩 in the toolbar, then the pin next to PyjamaCam to keep it one click away.

### Firefox

1. Paste `about:debugging#/runtime/this-firefox` into the address bar.
2. Click **Load Temporary Add-on…** and select the **PyjamaCam.zip** file directly (no need to unzip).
3. The PyjamaCam assistant opens automatically.

> Firefox removes temporary add-ons when it quits: repeat these two steps after restarting Firefox.

## Usage

Click the PyjamaCam icon in your browser toolbar. The assistant guides you through four steps:

<img src="docs/assistant.png" alt="The PyjamaCam setup assistant" width="820" />

1. **Avatar.** Drop in a pixel-art image of yourself. No avatar yet? Click **Copy the prompt**, paste it into
   [ChatGPT](https://chatgpt.com) along with a photo of yourself, then drop the generated image into PyjamaCam.
   The mouth is detected automatically.
2. **Background.** Choose the scene shown behind your avatar.
3. **Microphone.** Turn it on and check that the mouth moves when you speak.
4. **Google Meet.** In Meet, open **⋮ → Settings → Video** and select the **“PyjamaCam”** camera.

To switch back to your webcam, select it in the same place.

<img src="docs/decors.png" alt="The three built-in backgrounds: living room, loft and office" width="820" />

## FAQ

<details>
<summary><b>“PyjamaCam” does not appear in Meet's camera list</b></summary>

Reload the Google Meet tab. Tabs opened before the installation do not see the new camera.
</details>

<details>
<summary><b>My real webcam is missing from Meet's camera list</b></summary>

Browsers (Firefox in particular) hide the webcam's name until the site has been allowed to use the camera.
Select **“Computer webcam”** in Meet's camera list: your browser asks for permission once, then your webcam
appears normally.
</details>

<details>
<summary><b>The mouth moves too much, or not enough</b></summary>

Open PyjamaCam, go to step 3 (Microphone) and adjust the sensitivity.
</details>

<details>
<summary><b>My image is shown full frame, with its original background</b></summary>

PyjamaCam removes plain backgrounds automatically. For images with a complex background, create your avatar
with the ChatGPT prompt from step 1: it produces the expected format (front-facing, plain background, clearly
visible closed mouth).
</details>

<details>
<summary><b>My image looks mirrored in Meet</b></summary>

Meet mirrors your own self-view; other participants see you the right way round. If you prefer to see it
unmirrored, enable “Show my image unmirrored in Meet” in step 4 (participants will then see it mirrored).
</details>

<details>
<summary><b>Why is Developer mode required?</b></summary>

PyjamaCam is not published on the Chrome Web Store yet. Developer mode only allows installing an extension from
a local folder. The full source code is available in this repository.
</details>

<details>
<summary><b>How do I update PyjamaCam?</b></summary>

Download the latest ZIP and replace the contents of your PyjamaCam folder. Then open PyjamaCam: on Chromium
browsers it reloads itself automatically. Reload your Google Meet tab afterwards.
</details>

<details>
<summary><b>Does it work with Zoom, Teams or Discord?</b></summary>

Not at the moment. PyjamaCam currently supports Google Meet in the browser.
</details>

## Privacy

PyjamaCam runs entirely in your browser. Your image and settings are stored locally on your computer.
The microphone is only used to measure the volume and timbre of your voice in order to animate the mouth:
nothing is recorded, uploaded or shared, and the extension does not contact any server.
Only install PyjamaCam from this repository's [Releases](https://github.com/ialmos-spec/pyjama-cam/releases) page.
See [SECURITY.md](SECURITY.md) for details and how to report a vulnerability.

## Contributing

Issues and pull requests are welcome. The extension is plain HTML and JavaScript, with no dependencies and no
build step.

<details>
<summary>Project structure</summary>

| Path | Purpose |
| --- | --- |
| `extension/index.html`, `js/app.js` | Setup assistant |
| `extension/js/renderer.js` | Draws the background and the animated avatar |
| `extension/js/avatar.js` | Background removal, mouth detection, mouth shapes |
| `extension/js/audio.js` | Voice volume and timbre → mouth shape |
| `extension/js/scenes/` | Pixel-art backgrounds, drawn in code |
| `extension/js/i18n.js` | English and French interface text |
| `extension/meet/camera.js` | Virtual camera inside Meet (`enumerateDevices` / `getUserMedia`) |
| `extension/meet/bridge.js` | Passes settings from the extension to the Meet page |
| `scripts/build-zip.sh` | Builds `dist/PyjamaCam.zip` |

To preview the assistant without installing the extension, run `python3 -m http.server` inside `extension/`
and open http://localhost:8000 (preview only: the Meet camera requires the extension).

Releases are published automatically: pushing a `vX.Y.Z` tag builds the ZIP and attaches it to a GitHub release.
</details>

## License

[MIT](LICENSE)
