# Slalom's icon for the App Store build

The design is "Carve": two ski tracks carving an S, edge to edge, on racing red (Jack's pick,
2026-12-18). `node tools/icon/make.mjs` redraws every file here and in `assets/icons/`.

The home screen web app can only give iOS one picture (`assets/icons/apple-touch-icon.png`), so
iOS makes its own dark, tinted and clear looks from it. The App Store build should hand Xcode a
layered icon made in Icon Composer instead, so each look is ours:

1. New Icon Composer file. Canvas 1024.
2. Background: linear gradient, top `#d23a30` to bottom `#b0281f`. Dark: `#2a1614` to `#140b0a`.
3. One foreground layer: `tracks.svg` (white tracks, transparent everywhere else). Fill white in
   Default, `#e0483a` in Dark; Mono/Tinted uses it as is. Leave Liquid Glass on for the layer,
   default specular; no shadow of our own.
4. Check against `default-1024.png`, `dark-1024.png` and `tinted-1024.png` (tinted shown with an
   amber tint; iOS picks the tint).
5. Export the `.icon` file into the Xcode project.

The tracks run off the top and bottom on purpose; the curve stays inside the middle 80% across.
