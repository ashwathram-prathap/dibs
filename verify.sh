#!/bin/zsh
# Cheap verification: runs checks locally, writes a short summary.
# Usage: zsh verify.sh            (typecheck + unit/API tests)
#        zsh verify.sh full [playwright-config]   (also browser matrix; default playwright.config.ts)
#        zsh verify.sh unit <spec...>              (only named failing unit/API specs)
# Read only .tmp/verify/SUMMARY.txt. Open a log only for a failing step.
cd "${0:A:h}" || exit 1
out=.tmp/verify; mkdir -p $out; rm -f $out/*.log $out/*.json
summary=$out/SUMMARY.txt; : > $summary
fail=0
step() { # name, command...
  local name=$1; shift
  if "$@" > $out/$name.log 2>&1; then echo "PASS $name" >> $summary
  else echo "FAIL $name (log: $out/$name.log)" >> $summary; fail=1; fi
}
if [ "$1" = "unit" ]; then
  if [ "$VERIFY_TYPECHECK" = "1" ]; then step typecheck npm run -s check; fi
  shift
  step unit npx vitest run "$@" --reporter=json --outputFile=$out/unit.json
elif [ "$1" != "e2e" ]; then
  step typecheck npm run -s check
  step unit npx vitest run --reporter=json --outputFile=$out/unit.json
fi
if [ -f $out/unit.json ]; then
  python3 - "$out/unit.json" >> $summary <<'PY'
import json,sys
d=json.load(open(sys.argv[1]))
print(f"  unit: {d.get('numPassedTests',0)} passed, {d.get('numFailedTests',0)} failed")
for f in d.get('testResults',[]):
  for a in f.get('assertionResults',[]):
    if a.get('status')=='failed': print("  x", a.get('fullName','')[:160])
PY
fi
if [ "$1" = "full" ] || [ "$1" = "e2e" ]; then
  cfg=${2:-playwright.config.ts}
  shift 2
  PLAYWRIGHT_JSON_OUTPUT_NAME=$out/e2e.json step e2e npx playwright test -c $cfg "$@" --reporter=json
  if [ -f $out/e2e.json ]; then
    python3 - "$out/e2e.json" >> $summary <<'PY'
import json,sys
d=json.load(open(sys.argv[1])); s=d.get('stats',{})
print(f"  e2e: {s.get('expected',0)} passed, {s.get('unexpected',0)} failed, {s.get('flaky',0)} flaky")
def walk(x):
  for su in x.get('suites',[]): yield from walk(su)
  for sp in x.get('specs',[]):
    for t in sp.get('tests',[]):
      if t.get('status')=='unexpected': yield f"{sp.get('title','')} [{t.get('projectName','')}]"
for i,n in enumerate(walk(d)):
  if i<15: print("  x", n[:160])
PY
  fi
fi
echo "$([ $fail = 0 ] && echo ALL PASS || echo SOME FAILED) $(date '+%a %H:%M')" >> $summary
cat $summary; exit $fail
