#!/bin/sh
set -eu
REPO="$(cd "$(dirname "$0")/.." && pwd)"
cd "$REPO"
set -a
# shellcheck disable=SC1091
. "$REPO/model-router/env.local"
set +a
exec "$HOME/.proto/bin/proto" run respan-gateway -- serve --config "$REPO/model-router/gateway.toml"
