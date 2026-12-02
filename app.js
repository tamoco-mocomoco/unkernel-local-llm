// unkernel-local-llm: ブラウザのタブの中の Linux (unkernel) で llama.cpp を動かし、ローカル LLM と話す。
// 中の Linux にネットはつながない。中からの http://site.local/ と http://hf.local/ だけを、
// このページの fetch() が答える (unkernel の fetchRoutes)。プロキシ (Wisp) は使わない。
import { checkSupport, createKernel, fetchRoutes } from "https://cdn.jsdelivr.net/npm/unkernel@0.3.0-261130-3ef745b/dist/web.mjs";

const $ = (id) => document.getElementById(id);
const status = (s, cls = "") => { $("status").textContent = s; $("status").className = cls; };
const here = (p) => new URL(p, location.href).href;

const term = new Terminal({ fontFamily: "Menlo, Consolas, monospace", fontSize: 14, convertEol: false, cursorBlink: true,
  theme: { background: "#1f2430", foreground: "#e8e6e3" } });
const fit = new FitAddon.FitAddon();
term.loadAddon(fit);
term.open($("term"));
fit.fit();
term.writeln("\x1b[90m「はじめる」を押すと、このタブの中で Linux が起動します。\x1b[0m");

async function checks() {
  const support = await checkSupport();
  const notes = [];
  if (!support.ok) notes.push(...support.problems);
  if (!("gpu" in navigator)) notes.push("WebGPU がありません。GPU なしでは、とても遅くなります (1 秒に 0.1 トークンほど)。");
  else if (!(await navigator.gpu.requestAdapter())) notes.push("WebGPU のアダプタが取れません。GPU なしでは、とても遅くなります。");
  return { ok: support.ok, notes };
}

async function start() {
  $("start").disabled = true;
  const { ok, notes } = await checks();
  notes.forEach((n) => term.writeln(`\x1b[33m${n}\x1b[0m`));
  if (!ok) { status("このブラウザでは動きません", "bad"); $("start").disabled = false; return; }

  // 1 つのタブだけがデータのディスクを使う (2 つ開くと壊れるため)
  const run = async (lock) => {
    if (!lock) { status("ほかのタブで動いています。そちらを閉じてから開き直してください", "bad"); return; }
    status("Linux を起動しています…");
    const setup = await (await fetch(here("setup.sh"))).text();
    const vm = await createKernel({
      distro: here("assets/debian.erofs"),
      memoryMiB: 2048,
      vk: true,                                     // 中の Vulkan → このページの WebGPU
      disks: [{ kind: "data", template: "bundled", size: 3 * 1024 ** 3, name: "unkernel-local-llm" }],   // IndexedDB に残る
      net: fetchRoutes(undefined, { "site.local": here("assets/"), "hf.local": "https://huggingface.co" }),
      mounts: { "/mnt/app": { "setup.sh": setup } },
      onProgress: (p) => status(`起動中: ${p.stage}`),
    });
    status("動いています", "ok");
    const sh = await vm.spawn(undefined, [], { cols: term.cols, rows: term.rows });
    sh.output.pipeTo(new WritableStream({ write: (b) => term.write(b) }));
    term.onData((d) => sh.write(d));
    term.onResize(({ cols, rows }) => sh.resize?.(cols, rows));
    addEventListener("resize", () => fit.fit());
    await sh.write("bash /mnt/app/setup.sh\n");
    term.focus();
    const end = await sh.ended;
    await vm.sync?.();
    status(`終わりました (${JSON.stringify(end)})。読み込み直すと、また始められます`);
    await new Promise(() => {});                      // ロックは、タブを閉じるまで持っておく
  };
  navigator.locks.request("unkernel-local-llm-disk", { ifAvailable: true }, run).catch((e) => {
    console.error(e); status(`止まりました: ${e.message || e}`, "bad"); term.writeln(`\x1b[31m${e.stack || e}\x1b[0m`);
  });
}

$("start").addEventListener("click", start);
