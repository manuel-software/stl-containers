#!/usr/bin/env bash
# Checks the containers against the standard library and the red-black tree
# against its own rules, all built with AddressSanitizer and UBSan.
#
#   tests/run.sh               everything
#   CXX=g++ tests/run.sh       another compiler (default clang++)
#   tests/run.sh --update      re-record tests/trace/*.out (read the diff!)
#
# 1. containers_ft and containers_stl run the same tests (src/*.cpp) on
#    ft:: and std:: containers; their output must be identical.
# 2. ft must be at most 20 times slower than std over 10 cycles.
# 3. tests/tree_trace replays every tests/*.ops file (insert/erase) and
#    prints the tree after each operation: every line must say "ok" (the
#    red-black rules hold) and match tests/trace/<name>.out, which the
#    browser tree (web/src/tree.ts) is also checked against.
set -u
cd "$(dirname "$0")/.."
CXX=${CXX:-clang++}
update=0; [ "${1:-}" = "--update" ] && update=1
SAN="-Wall -Wextra -Werror -std=c++98 -g -fsanitize=address,undefined -fno-sanitize-recover=all -fno-omit-frame-pointer"
export ASAN_OPTIONS=detect_leaks=1:halt_on_error=1 UBSAN_OPTIONS=print_stacktrace=1:halt_on_error=1
pass=0 fail=0
ok() { pass=$((pass + 1)); echo "ok    $*"; }
ko() { fail=$((fail + 1)); printf '\033[31mFAIL  %s\033[0m\n' "$*"; }
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT

make -s fclean >/dev/null
if make -s CXX="$CXX" CXXFLAGS="$SAN" >"$tmp/build" 2>&1; then ok "build ($CXX, sanitizers)"; else ko "build"; cat "$tmp/build"; exit 1; fi

for t in vector stack map set; do
	./containers_ft 1 $t >"$tmp/ft" 2>"$tmp/ft.err"; s1=$?
	./containers_stl 1 $t >"$tmp/std" 2>"$tmp/std.err"; s2=$?
	if [ $s1 = 0 ] && [ $s2 = 0 ] && [ ! -s "$tmp/ft.err" ] && diff -q <(sed '$d' "$tmp/ft") <(sed '$d' "$tmp/std") >/dev/null; then
		ok "$t: ft output = std output ($(grep -c . "$tmp/ft") lines)"
	else
		ko "$t: ft differs from std (exit $s1/$s2)"; diff <(sed '$d' "$tmp/ft") <(sed '$d' "$tmp/std") | head -20; head -20 "$tmp/ft.err"; head -30 "$tmp/std.err"
	fi
done

# speed: total ms is the last field of "... total: 16.61 ms, avg: ..."
./containers_ft 10 >"$tmp/ft" 2>/dev/null; ./containers_stl 10 >"$tmp/std" 2>/dev/null
ms() { tail -1 "$1" | sed -E 's/.*total: ([0-9.]+) ms.*/\1/'; }
ratio=$(awk -v a="$(ms "$tmp/ft")" -v b="$(ms "$tmp/std")" 'BEGIN { printf "%.2f", (b > 0 ? a / b : 0) }')
if awk -v r="$ratio" 'BEGIN { exit !(r <= 20) }'; then ok "speed: ft takes ${ratio}x the time of std (limit 20x)"; else ko "speed: ft takes ${ratio}x the time of std (limit 20x)"; fi

if ! $CXX $SAN -Iinc tests/tree_trace.cpp -o "$tmp/tree_trace" 2>"$tmp/tt.build"; then ko "tree_trace build"; cat "$tmp/tt.build"
else
	mkdir -p tests/trace
	for ops in tests/*.ops; do
		name=$(basename "$ops" .ops)
		"$tmp/tree_trace" <"$ops" >"$tmp/out" 2>"$tmp/err"; s=$?
		bad=$(grep -vc '| ok |' "$tmp/out")
		if [ $s != 0 ] || [ -s "$tmp/err" ]; then ko "tree $name: crashed (exit $s)"; head -15 "$tmp/err"; continue; fi
		if [ "$bad" != 0 ]; then ko "tree $name: $bad operations break a red-black rule"; grep -v '| ok |' "$tmp/out" | head -3; continue; fi
		[ $update = 1 ] && cp "$tmp/out" "tests/trace/$name.out"
		if cmp -s "$tmp/out" "tests/trace/$name.out"; then ok "tree $name: $(wc -l <"$tmp/out") operations keep every rule"; else ko "tree $name: differs from tests/trace/$name.out"; diff "tests/trace/$name.out" "$tmp/out" | head -6; fi
	done
fi
make -s fclean >/dev/null
echo "$pass passed, $fail failed"
[ $fail = 0 ]
