#!/usr/bin/env bash
# Local-development orchestration script.
# Wraps the pnpm invocations that show up most often in the README Quickstart
# so the operator types one command instead of five.
#
# Environment variables (optional):
#   ANTHROPIC_API_KEY (or MODEL_API_KEY)
#     Enables the model-driven paths: golden/hallucination evals, the "Redraft
#     finding" button in the reviewer app, and the `redraft` subcommand. Set in
#     your shell (export ANTHROPIC_API_KEY=sk-…) *or* drop a `.env` file at the
#     repo root with the same KEY=VALUE shape. Shell exports win over `.env`
#     values; missing-key paths exit cleanly without a stack trace.
#
# Usage:
#   ./scripts/local.sh                     # equivalent to `dev`
#   ./scripts/local.sh setup               # install deps + build the OSDK fixture
#   ./scripts/local.sh dev                 # start the reviewer app on :5173 (default)
#   ./scripts/local.sh example             # run the terminal walkthrough end-to-end
#   ./scripts/local.sh gates               # what CI runs: typecheck + lint + tests + smoke + injection eval
#   ./scripts/local.sh data                # regenerate synthetic CSVs + rebuild fixture
#   ./scripts/local.sh build               # production vite build of the reviewer app
#   ./scripts/local.sh redraft CASE-001    # call the model for one case (needs API key)
#   ./scripts/local.sh eval-full           # full eval suite: golden + hallucination (needs API key)
#   ./scripts/local.sh capture             # record media/demo.{webm,mp4,gif} via Playwright
#   ./scripts/local.sh help                # show this help

set -euo pipefail

# Anchor every command to the repo root so the script works from any cwd.
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

# Colours only when stdout is a TTY — keeps CI logs clean.
if [[ -t 1 ]]; then
  C_RESET=$'\033[0m'
  C_BOLD=$'\033[1m'
  C_DIM=$'\033[2m'
  C_BLUE=$'\033[34m'
  C_GREEN=$'\033[32m'
  C_RED=$'\033[31m'
  C_YELLOW=$'\033[33m'
else
  C_RESET=''; C_BOLD=''; C_DIM=''; C_BLUE=''; C_GREEN=''; C_RED=''; C_YELLOW=''
fi

step() { printf "%s» %s%s\n" "$C_BLUE" "$1" "$C_RESET"; }
ok()   { printf "%s✓ %s%s\n" "$C_GREEN" "$1" "$C_RESET"; }
warn() { printf "%s! %s%s\n" "$C_YELLOW" "$1" "$C_RESET"; }
info() { printf "%s%s%s\n" "$C_DIM" "$1" "$C_RESET"; }
die()  { printf "%sx %s%s\n" "$C_RED" "$1" "$C_RESET" >&2; exit 1; }

require_cmd() {
  command -v "$1" >/dev/null 2>&1 || die "Required command not found: $1"
}

check_prereqs() {
  require_cmd node
  require_cmd pnpm
  # Soft-warn on Node major version — repo targets 22 per .nvmrc.
  local node_major
  node_major="$(node -p 'process.versions.node.split(".")[0]')"
  if [[ "$node_major" -lt 22 ]]; then
    warn "Node ${node_major} detected; this repo targets Node 22 (.nvmrc). Continuing anyway."
  fi
}

# Auto-load `.env` from the repo root. Only sets a variable if it is not
# already exported in the shell — so `export ANTHROPIC_API_KEY=...` in your
# session always wins over the `.env` file. Quoted values are unquoted; lines
# starting with `#` and blank lines are skipped. `.env` is gitignored.
load_dotenv() {
  local env_file="$REPO_ROOT/.env"
  [[ -f "$env_file" ]] || return 0
  local line key value
  while IFS='' read -r line || [[ -n "$line" ]]; do
    # Skip blank lines and comments.
    [[ -z "$line" || "$line" =~ ^[[:space:]]*# ]] && continue
    if [[ "$line" =~ ^[[:space:]]*([A-Za-z_][A-Za-z0-9_]*)[[:space:]]*=[[:space:]]*(.*)$ ]]; then
      key="${BASH_REMATCH[1]}"
      value="${BASH_REMATCH[2]}"
      # Strip optional surrounding double or single quotes.
      if [[ "$value" =~ ^\"(.*)\"$ ]] || [[ "$value" =~ ^\'(.*)\'$ ]]; then
        value="${BASH_REMATCH[1]}"
      fi
      # Only export if not already set in the environment.
      if [[ -z "${!key:-}" ]]; then
        export "$key=$value"
      fi
    fi
  done < "$env_file"
}

# Normalise MODEL_API_KEY → ANTHROPIC_API_KEY so the downstream tooling
# (`logic/run-flow.ts`, the Vite redraft proxy, the eval runner) only has to
# inspect one variable.
normalise_api_key() {
  if [[ -z "${ANTHROPIC_API_KEY:-}" && -n "${MODEL_API_KEY:-}" ]]; then
    export ANTHROPIC_API_KEY="$MODEL_API_KEY"
  fi
}

has_api_key() {
  [[ -n "${ANTHROPIC_API_KEY:-}" ]]
}

print_ai_status() {
  if has_api_key; then
    ok "Model API key detected — AI-driven paths enabled (logic/run-flow.ts → Anthropic Messages API)."
  else
    warn "No ANTHROPIC_API_KEY set. The app still runs; the 'Redraft finding' button stays disabled and the golden/hallucination evals exit 1 cleanly. See .env.example to enable."
  fi
}

usage() {
  sed -n '2,25p' "$0" | sed 's/^# \{0,1\}//'
}

cmd_setup() {
  check_prereqs
  step "pnpm install"
  pnpm install
  step "Building the OSDK fixture from sample-data/ CSVs"
  pnpm --filter @yoca/app fixture:generate
  ok "Setup complete."
}

cmd_dev() {
  cmd_setup
  print_ai_status
  step "Starting the reviewer app on http://localhost:5173/"
  info "Ctrl-C to stop the dev server."
  pnpm --filter @yoca/app dev
}

cmd_example() {
  check_prereqs
  step "Running examples/01-high-value-approval.ts"
  pnpm example:high-value-approval
}

cmd_gates() {
  check_prereqs
  step "Typecheck (all workspaces)"
  pnpm -r typecheck
  step "Lint (all workspaces)"
  pnpm -r lint
  step "Unit tests (functions / logic / app / evals)"
  pnpm -r --if-present test
  step "Eval smoke + injection set (deterministic, no API key)"
  pnpm --filter @yoca/evals eval:smoke
  pnpm --filter @yoca/evals eval:injection
  ok "All deterministic gates passed."
}

cmd_data() {
  check_prereqs
  step "Regenerating synthetic CSVs (seeded; output is byte-stable)"
  pnpm sample-data:generate
  step "Rebuilding the OSDK fixture"
  pnpm --filter @yoca/app fixture:generate
  ok "sample-data and fixture refreshed."
}

cmd_build() {
  check_prereqs
  step "Production vite build of the reviewer app"
  pnpm --filter @yoca/app build
  ok "Build artefacts at app/dist/"
}

cmd_redraft() {
  check_prereqs
  local case_id="${1:-}"
  if [[ -z "$case_id" ]]; then
    die "Missing case id. Usage: ./scripts/local.sh redraft CASE-001"
  fi
  if ! has_api_key; then
    die "ANTHROPIC_API_KEY is not set. Add it to .env or \`export\` it before running."
  fi
  step "Calling logic/draft_finding for $case_id"
  pnpm --filter @yoca/app redraft "$case_id"
}

cmd_eval_full() {
  check_prereqs
  if ! has_api_key; then
    die "ANTHROPIC_API_KEY is not set. The full eval needs one; run \`local.sh gates\` for the deterministic subset."
  fi
  step "Running golden eval (16 cases through logic/draft_finding)"
  pnpm --filter @yoca/evals eval:golden
  step "Running hallucination eval (6 must-fail cases)"
  pnpm --filter @yoca/evals eval:hallucination
  ok "Full eval suite complete."
}

cmd_capture() {
  check_prereqs
  step "Recording media/demo.{webm,mp4,gif} via Playwright"
  info "If Chromium is missing, run: pnpm --filter @yoca/app exec playwright install chromium"
  pnpm --filter @yoca/app demo:record
}

main() {
  load_dotenv
  normalise_api_key
  local cmd="${1:-dev}"
  # Shift past the subcommand so cmd_* can receive remaining args.
  if [[ $# -gt 0 ]]; then shift; fi
  case "$cmd" in
    setup)          cmd_setup ;;
    dev|app)        cmd_dev ;;
    example)        cmd_example ;;
    gates|ci)       cmd_gates ;;
    data)           cmd_data ;;
    build)          cmd_build ;;
    redraft)        cmd_redraft "$@" ;;
    eval-full)      cmd_eval_full ;;
    capture)        cmd_capture ;;
    help|-h|--help) usage ;;
    *)
      printf "Unknown subcommand: %s\n\n" "$cmd" >&2
      usage
      exit 2
      ;;
  esac
}

main "$@"
