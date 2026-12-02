# ほかの人のもの (Third-party)

このリポジトリの自分のコード (index.html・app.js・setup.sh・serve.mjs) は [MIT](LICENSE) です。次のものは、それぞれのライセンスのままです。

| もの | 置き場所 | ライセンス | 出どころ |
|---|---|---|---|
| unkernel 0.3.0-261130-3ef745b (SDK・カーネル) | jsDelivr から読む (このリポジトリには入れていない) | SDK は MIT、カーネル (unkernel.wasm) は GPL-2.0 ほか。パッケージは `MIT AND GPL-2.0-only` | https://github.com/pithings/unkernel (ソース)、https://www.npmjs.com/package/unkernel |
| Debian 13 のイメージ `assets/debian.erofs` (unkernel のリリースのもの) | このリポジトリ | 中の Debian のパッケージは、それぞれのライセンス (GPL-2.0 などを含む) | https://github.com/pithings/unkernel/releases/tag/v0.3.0-261130-3ef745b (SHA-256 `3287d779…7450`、`distros.json` と同じ)。ソースは Debian (https://sources.debian.org/) |
| llama.cpp b12674 `assets/llama-b12674-bin-ubuntu-vulkan-arm64.tar.gz` | このリポジトリ | MIT (Copyright (c) 2023-2026 The ggml authors) | https://github.com/ggml-org/llama.cpp/releases/tag/b12674 (SHA-256 `b909ff92…b9f8`) |
| libvulkan1 1.4.309.0-1 (`assets/debs/`) | このリポジトリ | Apache-2.0 (Vulkan-Loader) | Debian trixie main arm64 (SHA-256 は Debian の Packages と同じ) |
| libgomp1 14.2.0-19 (`assets/debs/`) | このリポジトリ | GPL-3.0 with GCC Runtime Library Exception | Debian trixie main arm64 (同上) |
| Qwen2.5-0.5B-Instruct-GGUF (q4_k_m) | Hugging Face から、見る人のブラウザが取る (このリポジトリには入れていない) | Apache-2.0 | https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF |
| xterm.js 5.5.0・addon-fit 0.10.0 | jsDelivr から読む | MIT | https://github.com/xtermjs/xterm.js |

GPL のもの (unkernel のカーネル、Debian のイメージの中身、libgomp1) は、上のリンク先でソースが公開されています。
