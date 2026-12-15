#!/bin/bash
# Compiles the recipe dump mod: tools/recipedump/recipedump.jar
#   tools/recipedump/build.sh /path/to/forge-1.7.10-10.13.4.1614-1.7.10-universal.jar
# It reaches Minecraft only by reflection, so only Forge's jar is needed to compile it.
set -e
cd "$(dirname "$0")"
FORGE="${1:?usage: build.sh FORGE_UNIVERSAL_JAR}"
rm -rf out && mkdir out
javac --release 8 -nowarn -cp "$FORGE" -d out RecipeDump.java
(cd out && jar cf ../recipedump.jar recipedump)
rm -rf out
echo "built $(pwd)/recipedump.jar"
