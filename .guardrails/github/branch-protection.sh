#!/bin/sh
set -eu
dir=$(cd "$(dirname "$0")" && pwd)
repo=$(gh repo view --json nameWithOwner --jq .nameWithOwner)
existing=$(gh api "repos/$repo/rulesets" --jq '.[] | select(.name == "guardrails-base") | .id')
if [ -n "$existing" ]; then
  gh api --method PUT "repos/$repo/rulesets/$existing" --input "$dir/ruleset.json"
else
  gh api --method POST "repos/$repo/rulesets" --input "$dir/ruleset.json"
fi
gh api --method PATCH "repos/$repo" -f allow_auto_merge=true -f delete_branch_on_merge=true -f allow_squash_merge=true > /dev/null
