#!/bin/bash
# unkernel (ブラウザの中の Linux) で llama.cpp を動かし、ローカル LLM と話す。
# ページ (app.js) がこのファイルを /mnt/app/setup.sh として渡し、ログインシェルで動かす。
# ネットは使わない: http://site.local/ と http://hf.local/ は、ページの fetch() が答える (unkernel の fetchRoutes)。
#   site.local → このページと同じサイトの assets/ (llama.cpp と Debian のパッケージ)
#   hf.local   → https://huggingface.co (モデル。CORS に対応している)
# 取ったものは、ブラウザに保存されるデータのディスクに残るので、2 回目からは取り直さない。
set -e
VER=b12674
TARBALL=llama-$VER-bin-ubuntu-vulkan-arm64.tar.gz
TARBALL_SHA=b909ff920a08a751c79d3d09a335be2b939bc8f73d3bd2841d9fa21dc136b9f8
MODEL_REPO=${MODEL_REPO:-Qwen/Qwen2.5-0.5B-Instruct-GGUF}
MODEL_FILE=${MODEL_FILE:-qwen2.5-0.5b-instruct-q4_k_m.gguf}
MODEL_SHA=${MODEL_SHA:-74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db}
DIR=$HOME/.local/share/llama.cpp/$VER
M=$HOME/models/$MODEL_FILE
LOG=$HOME/llama.log
D='\033[90m' B='\033[1m' R='\033[31m' G='\033[32m' N='\033[0m'
say() { printf "$D%s$N\n" "$*"; }
step() { printf "$B%s$N\n" "$*"; }
die() { printf "$R%s$N\n" "$*" >&2; exit 1; }

# 1. Vulkan の土台 (Debian 13 に入っていない 2 つ)。ICD (kwvk) は unkernel のベースに入っている
if ! dpkg -s libvulkan1 libgomp1 >/dev/null 2>&1; then
	step "1/3 Vulkan と OpenMP のライブラリを入れます (Debian 13 の公式パッケージ、250 KB)"
	mkdir -p /tmp/debs
	for d in libvulkan1_1.4.309.0-1_arm64.deb libgomp1_14.2.0-19_arm64.deb; do
		curl -fsS -o /tmp/debs/$d http://site.local/debs/$d
	done
	( cd /tmp/debs && sha256sum -c --quiet ) <<'EOF'
f5f576d8b9e5703702a9f3254c8c5d130bef17da9db4aecd46ba86cec7a08930  libvulkan1_1.4.309.0-1_arm64.deb
43e84cb7971d8a4d8870cab6204e998ea4f23ee1339bb0ff556dd881bac82d25  libgomp1_14.2.0-19_arm64.deb
EOF
	sudo dpkg -i /tmp/debs/*.deb >/dev/null
	rm -rf /tmp/debs
fi

# 2. llama.cpp の公式のビルド (Ubuntu・arm64・Vulkan、MIT)
if [ ! -x "$DIR/llama-completion" ]; then
	step "2/3 llama.cpp $VER を入れます (30 MB)"
	rm -rf "$DIR.part" && mkdir -p "$DIR.part"
	curl -fL# -o "$DIR.part/l.tgz" "http://site.local/$TARBALL"
	echo "$TARBALL_SHA  $DIR.part/l.tgz" | sha256sum -c --quiet || { rm -rf "$DIR.part"; die "llama.cpp の SHA-256 がちがいます"; }
	tar xzf "$DIR.part/l.tgz" -C "$DIR.part" --strip-components=1
	rm "$DIR.part/l.tgz" && mv "$DIR.part" "$DIR"
fi

# 3. モデル (Hugging Face から)
if [ ! -s "$M" ]; then
	step "3/3 モデル $MODEL_FILE を Hugging Face から取ります (はじめの 1 回だけ)"
	mkdir -p "$(dirname "$M")"
	curl -fL# -o "$M.part" "http://hf.local/$MODEL_REPO/resolve/main/$MODEL_FILE"
	if [ -n "$MODEL_SHA" ]; then
		say "SHA-256 を確かめています…"
		echo "$MODEL_SHA  $M.part" | sha256sum -c --quiet || { rm -f "$M.part"; die "モデルの SHA-256 がちがいます"; }
	fi
	mv "$M.part" "$M"
fi
sync

dev=$(vulkaninfo --summary 2>/dev/null | sed -n 's/^[[:space:]]*deviceName[[:space:]]*=[[:space:]]*//p' | head -n 1) || true
printf "$G%s$N\n" "準備ができました。メッセージを打って Enter で話せます (Ctrl-C で止まり、速さが出ます)。"
say "モデル: $MODEL_FILE / llama.cpp $VER${dev:+ / GPU: $dev}"
set +e
SHOW='kwvk|ggml_vulkan: [0-9]+ = |error|failed|abort|lost|load time|prompt eval time|eval time'
"$DIR/llama-completion" -m "$M" -ngl 99 -fit off -c 2048 -n 256 --temp 0.7 -cnv \
	--log-colors off --no-log-prefix --no-log-timestamps "$@" \
	2> >(trap '' INT; tee "$LOG" | grep --line-buffered -aE "$SHOW" >&2)
st=$?
wait $! 2>/dev/null
printf "\n$D%s$N\n" "もう一度話すときは: bash /mnt/app/setup.sh (ログは ~/llama.log)"
exit 0
