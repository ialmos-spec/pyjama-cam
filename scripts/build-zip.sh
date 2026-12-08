#!/bin/sh
# Builds dist/PyjamaCam.zip, the file people download and install.
# manifest.json sits at the root of the zip: Firefox installs it as is, Chrome after unzipping.
set -e
cd "$(dirname "$0")/.."
rm -rf dist && mkdir dist
(cd extension && zip -qr -X ../dist/PyjamaCam.zip . -x "personal/*" -x "*.DS_Store")
echo "dist/PyjamaCam.zip ready ($(du -h dist/PyjamaCam.zip | cut -f1))"
