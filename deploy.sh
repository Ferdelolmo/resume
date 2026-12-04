#!/usr/bin/env bash
set -euo pipefail

COMMIT_MSG="${1:-Update site}"

echo "Building project..."
npm run build

echo "Staging changes..."
git add -A

if git diff --cached --quiet; then
  echo "No changes to commit."
else
  echo "Committing: $COMMIT_MSG"
  git commit -m "$COMMIT_MSG"
fi

echo "Pulling latest remote changes..."
git pull --rebase

echo "Pushing to remote..."
git push
