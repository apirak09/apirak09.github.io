# Infinite Hotel

An independent, Thai-language Three.js presentation about Hilbert’s hotel.

Open [the presentation](https://apirak09.github.io/infinite-hotel/3d/). Arrow keys or swipes navigate. R replays a scene and F toggles full screen in supported browsers. Append a fragment such as `#7` for a particular scene. The room inspector accepts 1 through 999999.

The renderer displays a finite window of the positive integers. For one new visitor, room n maps to n + 1. For the infinite queue, room n maps to 2n and queue position n maps to 2n − 1. Animations represent simultaneous assignments. The key is that every guest has a unique, finite destination. Reduced-motion preferences show completed assignments. A canvas diagram replaces the 3D model when WebGL 2 is unavailable.

## Local development

Serve the directory with `python -m http.server`. All runtime assets are included. To rebuild the bundled module after editing `src/hotel.js`, run these commands in this directory.

```sh
npm install --no-save three@0.179.1 esbuild@0.28.2
npx esbuild src/hotel.js --bundle --format=esm --minify --legal-comments=none --outfile=hotel.js
```

See [licenses](LICENSES.txt) for Three.js, Instrument Serif and Noto Sans Thai. The models and textures are generated at runtime.
