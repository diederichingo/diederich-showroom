#!/bin/bash
# usage: tools/livecheck.sh 0.7.0 v070   -> waits for Pages, runs regress live on desktop + phone
V=$1; T=$2; L=https://diederichingo.github.io/diederich-showroom/
for i in $(seq 1 60); do curl -s "${L}version.json?_=$RANDOM" | grep -q "\"$V\"" && break; sleep 10; done
echo "live version: $(curl -s "${L}version.json?_=$RANDOM")"
BASE=$L TAG=${T}live SHOTS=screens/$T BASELINE=tools/baseline/regress-v070-desktop.json timeout 1200 node tools/regress.mjs > /tmp/live_${T}_d.log 2>&1; echo "desktop exit $?"
BASE=$L PHONE=1 TAG=${T}live SHOTS=screens/$T BASELINE=tools/baseline/regress-v070-phone.json timeout 1200 node tools/regress.mjs > /tmp/live_${T}_p.log 2>&1; echo "phone exit $?"
grep -h -E "passed|FAIL|WARN|journey |draw calls \{" /tmp/live_${T}_d.log /tmp/live_${T}_p.log
rm -f tools/baseline/*live*
