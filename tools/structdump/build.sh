#!/bin/bash
# Compiles the structure dump mod: tools/structdump/structdump.jar
#   tools/structdump/build.sh /path/to/forge-1.7.10-10.13.4.1614-1.7.10-universal.jar
# It reaches Minecraft only by reflection, so only Forge's jar is needed to compile it.
set -e
cd "$(dirname "$0")"
FORGE="${1:?usage: build.sh FORGE_UNIVERSAL_JAR}"
rm -rf out && mkdir out
javac --release 8 -nowarn -cp "$FORGE" -d out StructDump.java
(cd out && jar cf ../structdump.jar structdump)
rm -rf out
echo "built $(pwd)/structdump.jar"
