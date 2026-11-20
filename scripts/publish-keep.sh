#!/bin/sh
# CLOSER — publish the permanent page (keep.html, "Keep forever") as a static site, e.g. GitHub Pages.
# It needs no server: the whole state is in each link's #hash (js/keep.js). Nothing about any visitor is uploaded — only these files.
#
#   sh scripts/publish-keep.sh ../closer-pages      # a checkout of the Pages repo (default: ./_keep-site)
#   cd ../closer-pages && git add -A && git commit -m "keep page" && git push
#
# One-time setup on GitHub (shimyawn): create the public repo "closer", Settings → Pages → Deploy from branch main, / (root).
# The links then live at https://shimyawn.github.io/closer/keep.html#k=… (KEEP_BASE in js/keep.js). Another address: change KEEP_BASE.
set -e
cd "$(dirname "$0")/.."
OUT="${1:-_keep-site}"
mkdir -p "$OUT/js" "$OUT/vendor/fonts"
cp keep.html "$OUT/keep.html"
cp gallery.css "$OUT/gallery.css"
for f in keep card avatar figure figure-story quest chemistry gifts reading saju stories elements gallery aura-art poems story words camera-aura camera-face; do cp "js/$f.js" "$OUT/js/$f.js"; done
cp vendor/fonts/fonts.css "$OUT/vendor/fonts/"
for f in vendor/fonts/*.woff2; do case "$f" in *Gaegu*) ;; *) cp "$f" "$OUT/vendor/fonts/";; esac; done
[ -f "$OUT/index.html" ] || printf '<!doctype html><meta charset="utf-8"><title>CLOSER</title><meta name="robots" content="noindex"><p style="font:16px Inter,sans-serif;padding:24px">CLOSER — Shim Yeon, 2026.12.10.–12.18.</p>\n' > "$OUT/index.html"
touch "$OUT/.nojekyll"
echo "keep page written to $OUT"
