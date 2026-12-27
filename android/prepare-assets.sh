#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
npm pack pdfjs-dist@4.10.38 --pack-destination "$tmp" --silent
tar -xzf "$tmp/pdfjs-dist-4.10.38.tgz" -C "$tmp" package/build/pdf.min.mjs package/build/pdf.worker.min.mjs package/LICENSE
mkdir -p vendor
cp "$tmp/package/build/"pdf*.min.mjs vendor/
cp "$tmp/package/LICENSE" vendor/LICENSE.pdfjs
