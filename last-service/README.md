# Last Service

[Play in your browser](https://apirak09.github.io/last-service/)

A short, original 3D survival horror game. At 23:59, a maintenance worker named Mara hears herself on the PA at Salt Bay terminus. Her radio is switched off.

Follow the route through the platform, ticket hall, pump gallery, mail train and breakwater. The camera moves between first person and over the shoulder. Cutscenes use the same real-time sets and animated characters. Dialogue appears as English captions. Music, rain, footsteps, radio interference and the Caller's sounds are synthesized in the browser.

## Controls

| Action | Keyboard and mouse | Touch |
| --- | --- | --- |
| Walk | W A S D | Left joystick |
| Look | Click the scene to capture the mouse, drag, or use the arrow keys | Drag outside the joystick |
| Sprint | Hold Shift | Tap the runner to toggle |
| Inspect or use | E | Tap the prompt |
| Pulse the inspection lamp | F | Tap the lightning bolt |
| Journal | Tab or J | Book icon |
| Pause | P or Escape | Pause icon |
| Skip a cutscene | Space | Skip |

Amber diamonds indicate objectives. Look for white diamonds near optional items. The lamp consumes a cell when a Caller is in range. Its pulse buys a short window to move past in any direction. First aid restores one health segment. Find the five brass cats to unlock an extra scene.

The game pauses during inspections, reading, and puzzles. It saves at the start of each location in this browser's local storage. Continue or retry restores that checkpoint. Starting another game replaces the current checkpoint.

Includes chase sequences, sudden sounds and simulated flashes. Settings offer reduced motion and flashes, volume, brightness, look speed and rendering resolution. On phones, landscape gives the widest view.

## Run locally

The entire game is in this directory. It runs in a modern browser. WebGL 2 gives the best quality. Browsers without WebGL 2 automatically render the same 3D geometry in software at a reduced resolution. No build step or third-party service is needed. From the repository root, run

```sh
python3 -m http.server 8000
```

Open [the local game](http://localhost:8000/last-service/). Loading the HTML directly from the filesystem may prevent the module imports.

## Project layout

- `game.js` handles input, checkpoints, encounters, interaction and the camera.
- `station.js` builds the six sets, props, lights and collision bounds.
- `cast.js` builds the articulated characters and their motion.
- `engine.js` handles geometry batching, lighting, fog, weather and planar reflections.
- `software.js` provides a CPU rasterizer with depth testing, near-plane clipping and perspective-correct station signs.
- `scenes.js` contains the shot lists and dialogue.
- `puzzles.js` contains the gate, power routing, valve and signal puzzles.
- `sound.js` handles the Web Audio score and effects.

The bundled [Three.js](https://threejs.org/) renderer uses a subset of version 0.179.1, distributed under the [MIT license](THREE-LICENSE.txt). [Bebas Neue](https://fonts.google.com/specimen/Bebas+Neue) is distributed under the [SIL Open Font License](BEBAS-LICENSE.txt).

