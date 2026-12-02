#!/bin/zsh
# Daily: every published self-talk conversation gets one more exchange (two messages).
# A conversation that started late (a new model) first catches up to the longest one.
# Spend is capped per calendar month inside the runner (TALK_MONTHLY_CAP, default $30).
# Runs from launchd (scripts/launchd/ai.earthpilot.personality-bench.talk.plist). Safe to re-run:
# a conversation already extended today is skipped.
#
# PUBLISH=1 also refreshes the seed, commits it, pushes and deploys, so the live site shows the
# new exchange. Leave it off until the open-ended section itself has been deployed.
set -uo pipefail
cd /Users/anthony/personality-bench
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
LOG=data/daily-talk.log
log() { echo "[talk $(date '+%F %T')] $*" | tee -a $LOG; }

log "start"
python3 scripts/open_probes.py --continue-talks --monthly-cap "${TALK_MONTHLY_CAP:-30}" >> $LOG 2>&1 || log "runner exited with $?"

if [ "${PUBLISH:-0}" = "1" ]; then
  zsh paper/refresh.sh >> $LOG 2>&1 || log "refresh had errors (continuing)"
  git add seed/personality-bench-seed.db.gz
  git commit -q -m "Self-talk: one more exchange ($(date '+%F'))

Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>" >> $LOG 2>&1 && git push -q origin HEAD >> $LOG 2>&1 && log "pushed" || log "nothing to commit, or push failed"
  railway up --detach --ci >> $LOG 2>&1 && log "deploy triggered" || log "railway up failed"
fi
log "done"
