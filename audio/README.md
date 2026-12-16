# Music

`music/<set>/<track>.mp4`: Slalom's recorded music sets, AAC 160 kbit/s in an MP4 box
(`.mp4` rather than `.m4a`, so every host serves it as audio). Made for Slalom with Suno on
a paid plan, then cut to loop with the tools in `tools/music/`.

- `snowpop/` Snow Pop (bright electro-pop)
- `jetset/` Alpine Jet Set (1960s ski-film jazz-pop; first takes, a new round is coming)

Each set has the same files: `lodge`, the six runs `green blue black double back spring`,
and the Open hill `open`. (The dawn, dusk and night remixes were taken out, 2026-12-15.) Medals have no music of their own
(Jack took the stings and the Summit finale out, 2026-12-15: the track just keeps going).

A track file is its intro and one pass of its loop, plus a quarter second of the loop's
start; the loop points, tempo and a beat are in `js/core/musicsets.js`. The join is
already blended in the file (80 ms equal-power, from the audio just before the loop
start), so the player only jumps from loopEnd back to loopStart.

The single recorded instrument notes (Versilian, CC0) that the code-made Scores played
were removed with those Scores (after 0.13.0).
