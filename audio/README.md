# Recordings

Single recorded notes of real instruments, used by the Scores that need them
(`js/scores/`, played by `js/core/recordings.js`). 257 notes, about 12.7 MB.

**Where they come from.** Two sample libraries by Versilian Studios, both released
under Creative Commons 0 (public domain: free to use, change and redistribute, in
commercial work too, with no credit required):

- VSCO 2 Community Edition: https://github.com/sgossner/VSCO-2-CE
- VCSL (Versilian Community Sample Library): https://github.com/sgossner/VCSL

Credit is given anyway, here and in the app's About box.

**Voices** (Pond, from 0.29) are not CC0. They are recordings of the 20 professional
singers of VocalSet, licensed under Creative Commons Attribution 4.0
(https://creativecommons.org/licenses/by/4.0/: free to use, in a paid app too, with
credit). Credit, as given in the app's About box:

> Wilkins, J., Seetharaman, P., Wahl, A., & Pardo, B. (2018). VocalSet: A Singing Voice
> Dataset. ISMIR 2018. https://doi.org/10.5281/zenodo.1442513

The choir notes come from epic-choir (https://github.com/thepok/epic-choir, same licence:
3 to 10 VocalSet singers summed per note). Changes: notes cut, shortened, made mono,
level-matched and compressed, as below.

**CHiAKi** (Pond's sung voice, from 0.29): a neural singing voice (DiffSinger), rendered
once by `tools/audition/chiaki.sh` with the official OpenUtau-Chiaki build. Her terms
(https://chiaki.ch/character/chiaki) allow songs made with her in games and apps, paid
ones too, with the credit "Vocal: CHiAKi (DiffSinger)", given in the About box. The words
of Pond's sung line are our own.

**What was done to them.** Each note was cut to the length the Scores can need (at most
12 seconds), made mono, and compressed (AAC, 72 kbit/s). `manifest.json` lists every
file with its measured pitch and the gain that brings it to a common loudness.

**How to rebuild them.** `tools/audition/fetch-samples.sh` fetches the original files;
`tools/audio/pack.mjs` works out which notes the Scores can ask for and writes this
folder. If the result differs, raise `PACK` in `pack.mjs` and `AUDIO` in `sw.js` together
so phones fetch the new files.

| Folder | Instrument | Library |
| --- | --- | --- |
| bass | double bass, plucked | VSCO 2 CE |
| cellos, violas, violins | string sections, bowed | VSCO 2 CE |
| cellopizz, violinpizz | string sections, plucked | VSCO 2 CE |
| fiddle | solo violin | VSCO 2 CE |
| harp | concert harp | VSCO 2 CE |
| clarinet, flute, horn | solo winds and French horn | VSCO 2 CE |
| harmontrumpet | trumpet, harmon mute | VSCO 2 CE |
| grand | grand piano (Steinway B) | VCSL |
| sax | tenor saxophone | VCSL |
| folkharp | folk harp | VCSL |
| recorder | alto recorder | VCSL |
| organ, pedal | pipe organ, quiet stops | VCSL |
| chimes | tubular bells | VCSL |
| timpani, glock, framedrum | timpani, glockenspiel, frame drum | VCSL |
| vibraphone | vibraphone, soft mallets | VCSL |
| choirsop, choiralto, choirtenor, choirbass | choir sections singing "oo", softly | VocalSet via epic-choir (CC BY 4.0) |
| choirsopah, choiraltoah, choirtenorah, choirbassah | the same sections on "ah" | VocalSet via epic-choir (CC BY 4.0) |
| chiaki | CHiAKi holding "ah" | CHiAKi (DiffSinger), rendered by tools/audition/chiaki.sh |
| chiakiwin | CHiAKi singing Pond's last line, "bring me home, bring me home" | the same |
