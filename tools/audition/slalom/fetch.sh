#!/bin/bash
# Fetches the new recordings the Slalom drafts use (element 23, round 1, 2026-12-13), from the
# same two CC0 libraries as tools/audition/fetch-samples.sh, into $SAMPLES/<bank>/. The drafts'
# other instruments are the app's own banks, already in audio/. Then add them to audio/ for the
# auditions (not committed until a draft is picked):
#   SAMPLES=/tmp/arcade-samples tools/audition/slalom/fetch.sh
#   SAMPLES=/tmp/arcade-samples SECS=8 node tools/audio/addbanks.mjs xylo sleigh trumpet tubglock tuba ropesnare oboe kalimba trombone
set -e
SAMPLES=${SAMPLES:-/tmp/arcade-samples}
mkdir -p "$SAMPLES/src" && cd "$SAMPLES/src"
for repo in VSCO-2-CE VCSL; do
  [ -d $repo ] || git clone -q --filter=blob:none --no-checkout --depth 1 https://github.com/sgossner/$repo.git $repo
  git -C $repo config gc.auto 0
done
take() { local out="$SAMPLES/$2/$3.wav"; [ -f "$out" ] && return 0; mkdir -p "$SAMPLES/$2"; git -C "$1" checkout -q HEAD -- "$4" && cp "$1/$4" "$out" || echo "missing: $4"; }
takematch() { git -C "$1" ls-tree -r --name-only HEAD -- "$3" | grep -E "$4" | while read -r path; do
  note=$(basename "$path" | sed -E 's/^([A-G]#?[0-9])_.*/\1/; s/.*_([A-G]#?[0-9])[_.].*/\1/'); take "$1" "$2" "$note" "$path"; done; }
I="Idiophones/Struck Idiophones"
# A Crisp: xylophone (medium mallets, soft stroke) and sleigh bells (a shake, a hit)
takematch VCSL xylo "$I/Xylophone/Medium Mallets" "_pp_01_far"
take VCSL sleigh drum1 "$I/Sleigh Bells/sleighbell1_shake1.wav"; take VCSL sleigh drum2 "$I/Sleigh Bells/Sleighbells_Hit_rr1_Mid.wav"
# B Race Day: trumpet (open, held), tubular glockenspiel (quiet), tuba (short), rope-tension snare
takematch VSCO-2-CE trumpet "Brass/Trumpet/sus" "_v1_rr1"
takematch VCSL tubglock "$I/Tubular Glockenspiel" "_quiet1"
takematch VSCO-2-CE tuba "Brass/Tuba/stac" "_v2_rr1_"
take VCSL ropesnare drum1 "Membranophones/Struck Membranophones/Snare Drum, Rope Tension/Hi/RopeSnare_hi_sn_Main_vl2_rr1.wav"
take VCSL ropesnare drum2 "Membranophones/Struck Membranophones/Snare Drum, Rope Tension/Hi/RopeSnare_hi_sn_Main_vl3_rr1.wav"
# C Alpenglow: oboe (held), kalimba, trombones (held)
takematch VSCO-2-CE oboe "Woodwinds/Oboe/Sus" "_v1_Main"
takematch VCSL kalimba "Idiophones/Plucked Idiophones/Kalimba, Kenya" "_vl3_rr2"
takematch VSCO-2-CE trombone "Brass/Tenor Trombone/sus" "_v1_"
du -sh "$SAMPLES"/*/ | grep -v /src
