#!/bin/sh
# Builds the three consoles in src/tv/cores from the sources in cores/source. You only need this to change them.
# It wants Emscripten (https://emscripten.org, made with 7.0.5) on the path, and about two minutes: sh cores/build.sh
#   gameboy: Gambatte    https://github.com/libretro/gambatte-libretro  5ab5012179b54dd2f8c142f324d3e714c98cecac
#   super:   Supafaust   https://github.com/libretro/supafaust          642d1d1b6684aa7e306a02a89885f3f5456a5157 and super.patch
#   station: PCSX ReARMed https://github.com/libretro/pcsx_rearmed       e18c57469424764a191275868fa292da5899cb42
# All three are GPL-2.0, and so are the files here that are built into them. No console maker's own files are in any of them:
# the PlayStation core brings its own stand-in for the system file.
# LINK=1 leaves the cores as they are, when only tv.c changed; WORK is then the folder of the last time.
set -e
here=$(cd "$(dirname "$0")" && pwd); out=${OUT:-$here/../src/tv/cores}; work=${WORK:-$(mktemp -d)}; mkdir -p "$out" "$work"; cd "$work"
for n in gameboy super station; do [ -d $n ] || { mkdir $n; tar xJf "$here/source/$n.tar.xz" -C $n; [ $n != super ] || (cd super && patch -s -p1 < "$here/super.patch"); }; done
jobs=${JOBS:-4}
if [ -z "$LINK" ]; then
(cd gameboy && emmake make -f Makefile.libretro platform=emscripten -j$jobs >/dev/null)
(cd super && emmake make platform=emscripten -j$jobs CXX="em++ -fwasm-exceptions -msimd128" CC="emcc -msimd128" >/dev/null)
(cd station && emmake make -f Makefile.libretro platform=emscripten -j$jobs >/dev/null)
fi

link() { # link <name> <the core> and whatever else goes in
  n=$1; core=$2; shift 2; cp $n/$core $n.a; emcc -O3 -msimd128 -Istation/deps/libretro-common/include -c "$here/tv.c" -o $n.o
  em++ -O3 $n.o -Wl,--whole-archive $n.a -Wl,--no-whole-archive "$@" -o "$out/$n.mjs" -msimd128 -sUSE_ZLIB=1 -sMODULARIZE -sEXPORT_ES6 -sENVIRONMENT=${WHERE:-worker} -sALLOW_MEMORY_GROWTH -sINITIAL_MEMORY=33554432 -sSTACK_SIZE=1048576 -sFORCE_FILESYSTEM -lworkerfs.js -sEXPORTED_RUNTIME_METHODS=FS,WORKERFS,ccall,HEAPU8,HEAP16
}
lib=gameboy/libgambatte/libretro-common; extra=; for f in file/file_path file/file_path_io streams/file_stream string/stdstring compat/compat_strl compat/compat_posix_string compat/compat_strcasestr compat/fopen_utf8 encodings/encoding_utf vfs/vfs_implementation time/rtime; do o=$(basename $f).o; emcc -O2 -I$lib/include -D__LIBRETRO__ -c $lib/$f.c -o $o; extra="$extra $o"; done
link gameboy gambatte_libretro_emscripten.bc $extra
emcc -O3 -c "$here/lone.c" -o lone.o; link super mednafen_supafaust_libretro_emscripten.bc lone.o -fwasm-exceptions
link station pcsx_rearmed_libretro_emscripten.bc
ls -l "$out"
