#!/bin/bash
# Push HEAD to the game's branch (kta-245.pages.dev) and to claude/visual-quality-perf: only as a fast forward,
# and only if no commit holds a withdrawn station plan. Run check.sh first, and commit.
set -e
cd "$(dirname "$0")/../.."; A=claude/korea-gta-implementation-plan-cu0rom B=claude/visual-quality-perf
[ -z "$(git status --porcelain)" ] || { echo "commit first"; git status --short | head; exit 1; }
git fetch -q origin $A $B; b=$(git rev-parse origin/$A)
git merge-base --is-ancestor "$b" HEAD && git merge-base --is-ancestor origin/$B HEAD || { echo "not a fast forward: merge origin/$A (and origin/$B) first"; exit 1; }
for c in $(git rev-list "$b"..HEAD); do python3 tools/world/stationplan/withdrawn.py "$c" > /dev/null || { echo "withdrawn plans in $c"; exit 1; }; done
git push origin HEAD:refs/heads/$A HEAD:refs/heads/$B
echo "then: gh api repos/menonng/kta/commits/$(git rev-parse HEAD)/check-runs, and the live page's assets/index-*.js"
