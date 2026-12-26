#!/bin/sh
# Prepare a read-only HTTP Git mirror of the current branch. Never copy .git/config or reflogs.
set -eu
target=public/git
test ! -e "$target" || { echo 'Use a fresh checkout for the release mirror.'; exit 1; }
mkdir -p "$target/objects/pack" "$target/objects/info" "$target/info" "$target/refs/heads"
commit=$(git rev-parse HEAD)
printf 'ref: refs/heads/main\n' > "$target/HEAD"
printf '%s\n' "$commit" > "$target/refs/heads/main"
printf '%s\trefs/heads/main\n' "$commit" > "$target/info/refs"
pack=$(echo "$commit" | git pack-objects --revs "$target/objects/pack/pack")
printf 'P pack-%s.pack\n\n' "$pack" > "$target/objects/info/packs"
