# Cutting a music set to loop

The Python scripts that turned Jack's Suno WAVs into `audio/music/<set>/*.mp4` and the
numbers in `js/core/musicsets.js`. They were written fast, for one job: read them before
reusing. Needs `pip install librosa soundfile numpy` and `ffmpeg` (and `rubberband` only
for tempo tests).

1. `meas.py <wav dir>` key (Krumhansl) and tempo of each WAV.
2. `tempo.py <wav>` a finer tempo from onset autocorrelation at a 4-bar lag.
3. `loops.py <wav dir> <out dir> [names]` finds bar-aligned loop points, writes each track as
   intro + one pass of the loop + 0.25 s of the loop start, with an 80 ms equal-power blend
   before loopEnd made from the audio just before loopStart (so the player jumps cleanly
   from loopEnd to loopStart). Writes `loops.json`. Env: `FIXSET` (JSON {name: [start, end]})
   to use given points, `REFINE`, and the `FINE` tempo table to force whole bars.
4. `seam2.py calib|search <wav> <minlen> <maxlen>` the better seam check: log-mel spectra
   over 3 s either side of the start and of the end, compared frame by frame (L1). Joins
   Jack heard as clean scored 3.6 to 5.2; joins he heard bump scored 5.5 to 7.9 (but one
   clean join scored 7.55). It still cannot vouch for a loop: Jack's ear decides.
5. `beatat.py` a beat time inside each loop (for the count-in on the music's beat).
6. `enc.py <src> <out> <set> <finale.wav|->` AAC 160k into `.mp4` (and medal stings cut from
   a finale, which the game no longer uses: pass `-`).

The `snowpop-*.json` files are the measured points as cut on 2026-12-15 (Double black,
Backcountry, Spring and Night re-cut after Jack's first listen).

Lessons: beat-synchronous chroma/MFCC similarity missed arrangement jumps that Jack heard
at once; a Suno take keeps the key of any audio it covers; never splice reference audio.
