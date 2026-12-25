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

## Bus assignments

- Scene 6 introduces one bus with infinitely many occupied seats. Scenes 10–11 split rooms into blocks of k + 1 for k buses (choose 2–5). Seat s on bus b gets (s − 1)(k + 1) + b. Existing guest n gets n(k + 1).
- Scenes 10, 13 and 16 animate sample groups. Play, pause, scrub or change speed using the controls. The diagonal sequence shows the first five groups (15 passengers).
- Scenes 12–15 use a countably infinite fleet, with countably many seats on each bus. Keep even rooms for existing guests. For positive bus b and seat s, let d = b + s − 2. Exactly d(d + 1)/2 passengers precede this diagonal. The queue number is q = d(d + 1)/2 + b. The assigned odd room is 2q − 1. Each finite diagonal has a distinct contiguous range of queue numbers. The ticket accepts 1 to 999999 in each field.
- Scene 16 starts a separate arrangement using positive powers of distinct primes. Uniqueness of prime factorization ensures no collisions, though many rooms remain empty.
- Scenes 18–19 illustrate Cantor’s diagonal argument for all infinite binary strings. Flipping the nth digit of the nth listed string gives an omitted string, for every conceivable list.

Background reading: [Hilbert Hotel, Wolfram MathWorld](https://mathworld.wolfram.com/HilbertHotel.html).
