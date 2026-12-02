# unkernel-local-llm

ブラウザのタブを開くだけで、ローカル LLM と話せるページです。Linux を WebAssembly にした [unkernel](https://github.com/pithings/unkernel) の中で [llama.cpp](https://github.com/ggml-org/llama.cpp) を動かし、計算はブラウザの WebGPU (手元の GPU) で行います。インストールも自前のサーバーもいりません (GitHub Pages)。

**試す: https://tamoco-mocomoco.github.io/unkernel-local-llm/**

- はじめの 1 回だけ、Linux のイメージ (78 MB)・llama.cpp (30 MB)・モデル (491 MB、Hugging Face から) を読み込みます。モデルなどはブラウザのサイトのデータ (IndexedDB) に残るので、2 回目からはすぐ始まります。
- 入力した文は、どこにも送りません。中の Linux はインターネットにつながっていません。
- 動くブラウザ: WebGPU と JSPI のあるもの (Chrome / Edge 137 以降など。unkernel の README では Firefox 153 以降、Safari 27 以降も)。GPU が使えないと、とても遅くなります。

## しくみ

```text
このページ (GitHub Pages)
 └─ unkernel (Linux 7 を WebAssembly にしたもの。jsDelivr から読む)
     └─ Debian 13 (arm64)
         └─ llama.cpp b12674 (Vulkan) ── モデル: Qwen2.5-0.5B-Instruct (Q4_K_M)
              └─ Vulkan → unkernel の kwvk → このページの WebGPU → あなたの GPU
```

- 中の Linux の http は、unkernel の `fetchRoutes` で、このページの `fetch()` が答えます。プロキシ (Wisp) は使いません。
  - `http://site.local/…` → このサイトの `assets/` (llama.cpp と Debian のパッケージ 2 つ)
  - `http://hf.local/…` → `https://huggingface.co/…` (モデル。Hugging Face は CORS に対応している)
- 中で動くのは [setup.sh](setup.sh) です。足りないライブラリ (libvulkan1・libgomp1) を入れ、llama.cpp とモデルを取って SHA-256 を確かめ、`llama-completion -ngl 99 -cnv` で会話を始めます。
- GitHub Pages は COOP/COEP の見出しを付けられないので、カーネルはページのスレッドで、CPU 1 つで動きます (計算の大半は GPU)。

## 手元で試す

```bash
node serve.mjs        # http://localhost:8790/ (Node の標準ライブラリだけ。Range に答える)
```

## 試した結果

2026-12-02、MacBook Pro (M2 Max)・Chrome 158 で、`node serve.mjs` の手元のサーバーから (GitHub Pages と同じく COOP/COEP なし、CPU 1 つ)。

| | 1 回目 | 2 回目 (読み込み直し) |
|---|---|---|
| 準備ができるまで | 約 2 分 (モデル 491 MB の取得が約 1 分半) | 約 15 秒 (取り直しなし) |
| モデルの読み込み (load time) | — | 4.5 秒 |
| 生成の速さ (eval) | — | 23.48 トークン/秒 |
| 読み込みの速さ (prompt eval) | — | 20.35 トークン/秒 |

- 「日本の首都はどこですか？一文で答えてください。」→「東京都です。」
- 「WebAssembly とは何かを、日本語で 3 文で説明してください。」には、もっともらしいけれど正しくない説明が返りました。0.5B の小さなモデルです。
- 公開した GitHub Pages (2026-12-02) でも、同じ順に最後まで動き、「日本の首都は东京です。」と答えました (中国語の字が混ざった)。
- 試したのは Chrome だけです。

## ライセンス

自分のコードは [MIT](LICENSE)。unkernel (カーネルは GPL-2.0)・Debian のイメージ・llama.cpp・Debian のパッケージ・モデルは、それぞれのライセンスです。[THIRD-PARTY.md](THIRD-PARTY.md) にまとめました。
