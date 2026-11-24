#!/bin/bash
# Blocks destructive git commands, force pushes and pushes to main.
# Other pushes pass to the "ask" permission rule in .claude/settings.json.
COMMAND=$(jq -r '.tool_input.command // empty')

block() {
  echo "BLOCKED: '$COMMAND' ($1). The user has prevented this; ask them to run it if it is really needed." >&2
  exit 2
}

for pattern in "reset --hard" "clean -[a-zA-Z]*f" "branch -D" "checkout \.( |$)" "restore \.( |$)"; do
  echo "$COMMAND" | grep -qE "git .*$pattern" && block "destructive: $pattern"
done

if echo "$COMMAND" | grep -qE 'git( +-C +[^ ]+)? +push'; then
  echo "$COMMAND" | grep -qE -- '(--force|--force-with-lease|(^| )-f( |$)|(^| )\+)' && block "force push"
  echo "$COMMAND" | grep -qE '(^|[ :])main( |$)' && block "push to main; changes reach main only through a PR"
  branch=$(git -C "${CLAUDE_PROJECT_DIR:-.}" branch --show-current 2>/dev/null)
  [ "$branch" = "main" ] && block "push while on main"
fi
exit 0
