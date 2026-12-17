#!/bin/bash
# One YuE2 take (local, about 3-4 min on the M4). Run one at a time: two at once make the Mac swap.
#   generate.sh <song folder> <take name> <seed> [extra yue2 request options, key=value ...]
# Reads lyrics.txt + style.txt in the song folder. Writes takes/<take>.wav and, next to it,
# takes/<take>/ with score.abc and semantic.json (the tokens, needed to change words later).
set -e
[ $# -ge 3 ] || { sed -n 2,6p "$0"; exit 1; }
D="$(cd "$1" && pwd)"; T="$2"; SEED="$3"; shift 3
Y="$HOME/.cache/yue2"
[ -x "$Y/bin/audiocpp_cli" ] || { echo "YuE2 is not installed in $Y"; exit 1; }
if pgrep -q audiocpp_cli; then echo "another take is running, wait for it"; exit 1; fi
mkdir -p "$D/takes/$T"
X=(); for o in "$@"; do X+=(--request-option "$o"); done
cd "$Y/bin"
./audiocpp_cli --task gen --family yue2 --model "$Y/model" --backend metal --threads 4 \
  --lyrics "$(cat "$D/lyrics.txt")" --request-option style="$(cat "$D/style.txt")" --request-option cot=full \
  --request-option export_semantic=true "${X[@]}" --seed "$SEED" \
  --out "$D/takes/$T.wav" --out-dir "$D/takes/$T" --log > "$D/takes/$T/log.txt" 2>&1 || { tail -5 "$D/takes/$T/log.txt"; exit 1; }
ls "$D/takes/$T.wav" "$D/takes/$T"
