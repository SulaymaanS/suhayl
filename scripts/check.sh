#!/usr/bin/env bash
# Runs every quality gate, two at a time to spare small computers, and prints only what failed.
set -uo pipefail
dir=$(mktemp -d)
status=0
run_pair() {
  local pids=()
  for task in "$@"; do pnpm -s "$task" >"$dir/$task" 2>&1 & pids+=($!); done
  for task in "$@"; do
    if wait "${pids[0]}"; then echo "ok   $task"; else echo "FAIL $task"; cat "$dir/$task"; status=1; fi
    pids=("${pids[@]:1}")
  done
}
run_pair typecheck lint
run_pair test build
grep -E "^ *(Tests|Test Files) " "$dir/test"
rm -r "$dir"
exit $status
