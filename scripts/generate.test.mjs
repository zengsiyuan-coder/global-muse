import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const require = createRequire(import.meta.url);
const settings = {
  regionId: "asia", gender: "female", style: "natural", scene: "studio", shot: "headshot",
  creativity: 50, intensity: 50, optionalPrompt: "a blue shirt",
};

test("local library persists settings, serves new images safely and never loads Feishu", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "global-muse-test-"));
  const modules = new Map();
  let calls = 0;
  const fakeGenerator = {
    generateSingleImage: async params => {
      calls++;
      if (calls === 3) throw new Error("Image service unavailable");
      const filename = `test-${calls}.png`;
      await writeFile(path.join(directory, "public/icons", filename), "image data");
      await modules.get("src/lib/images.ts").saveImageParams(`icons/${filename}`, params, "expanded prompt");
      return { filename, sizeKB: 10 };
    },
  };
  const load = async filename => {
    if (modules.has(filename)) return modules.get(filename);
    const source = await readFile(new URL(`../${filename}`, import.meta.url), "utf8");
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true },
    });
    const exports = {};
    vm.runInNewContext(outputText, {
      exports, TextEncoder, ReadableStream, Response, Request, URL, Error, Buffer, console, AbortController, AbortSignal,
      process: { cwd: () => directory },
      require(id) {
        if (id === "@/lib/generate") return fakeGenerator;
        if (id === "@/lib/seedance") return {};
        assert.ok(!id.includes("feishu"), "Feishu must remain disconnected");
        if (id.startsWith("@/")) {
          const dependency = modules.get(`src/${id.slice(2)}.ts`);
          assert.ok(dependency, `Load dependency first: ${id}`);
          return dependency;
        }
        return require(id);
      },
    });
    modules.set(filename, exports);
    return exports;
  };

  try {
    await mkdir(path.join(directory, "public/icons/series"), { recursive: true });
    await writeFile(path.join(directory, "public/icons/series/旧图.png"), "legacy image");
    await writeFile(path.join(directory, "outside.png"), "private content");
    await symlink(path.join(directory, "outside.png"), path.join(directory, "public/icons/leak.png"));
    for (const name of ["regionFeatures", "styles", "scenes", "shots"]) await load(`src/data/${name}.ts`);
    const images = await load("src/lib/images.ts");
    const generate = await load("src/app/api/generate/route.ts");
    const library = await load("src/app/api/images/route.ts");
    const files = await load("src/app/api/images/[...file]/route.ts");
    const request = body => new Request("http://localhost/api/generate", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const body = { ...settings, mode: "image", regions: ["asia"], count: 7 };

    for (const invalid of [{ ...body, regions: ["../outside"] }, { ...body, count: 100 }, { ...body, creativity: -1 }]) {
      assert.equal((await generate.POST(request(invalid))).status, 400);
    }
    assert.equal(calls, 0, "Invalid requests must not reach a paid API");
    const response = await generate.POST(request(body));
    const entries = (await response.text()).trim().split("\n").map(JSON.parse);
    assert.equal(calls, 7);
    assert.equal(entries.filter(e => e.type === "media").length, 6);
    assert.ok(entries.some(e => e.type === "media" && e.url === "/api/images/icons/test-7.png" && e.params.optionalPrompt === settings.optionalPrompt));
    assert.ok(entries.some(e => e.type === "error" && e.msg.includes("Image service unavailable")));
    assert.equal(entries.at(-1).success, 6);
    assert.equal(entries.at(-1).failed, 1);

    const saved = await (await library.GET()).json();
    assert.equal(saved.length, 7, "Include nested legacy files and exclude external symlinks");
    const restored = saved.find(image => image.filename === "icons/test-7.png");
    assert.deepEqual(restored.params, { ...settings, batchIndex: 6 });
    assert.ok(saved.some(image => image.filename === "icons/series/旧图.png" && !image.params));
    const download = await files.GET(new Request("http://localhost/api/images/icons/test-7.png?download=1"), { params: Promise.resolve({ file: ["icons", "test-7.png"] }) });
    assert.equal(download.status, 200);
    assert.match(download.headers.get("Content-Disposition"), /^attachment;/);
    assert.equal(await download.text(), "image data");
    for (const file of [["..", "outside.png"], ["icons", "leak.png"], ["..", ".env"]]) {
      assert.equal((await files.GET(new Request("http://localhost/api/images/test"), { params: Promise.resolve({ file }) })).status, 404);
    }
    assert.equal(images.isGenerateParams({ ...settings, regionId: "__proto__" }), false);
    await writeFile(path.join(directory, ".image-store/icons%2Ftest-7.png.json"), "broken JSON");
    assert.equal((await images.listImages()).find(image => image.filename === "icons/test-7.png").params, undefined);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("headroom survives prompt expansion and is saved with the final image prompt", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "global-muse-headroom-"));
  const expanded = "A natural portrait in a beige studio, wearing a blue shirt.";
  let systemPrompt;
  let imageRequest;
  let savedPrompt;
  let blockedStage;
  let started;
  const waitForAbort = signal => new Promise((resolve, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
    started();
  });
  class FakeOpenAI {
    chat = { completions: { create: async (request, options) => {
      if (blockedStage === "chat") return waitForAbort(options.signal);
      systemPrompt = request.messages[0].content;
      return { choices: [{ message: { content: expanded } }] };
    } } };
    images = { generate: async (request, options) => {
      if (blockedStage === "image") return waitForAbort(options.signal);
      imageRequest = request;
      return { data: [{ b64_json: Buffer.from("test image").toString("base64") }] };
    } };
  }
  const modules = {
    openai: FakeOpenAI,
    "@/data/countries": { REGIONS: [] },
    "@/data/regionFeatures": { REGION_LABELS: { asia: "Asia" }, REGION_FACES: { asia: { female: "Asian woman" } } },
    "@/lib/images": { saveImageParams: async (_filename, _params, prompt) => { savedPrompt = prompt; } },
  };
  const source = await readFile(new URL("../src/lib/generate.ts", import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true },
  });
  const exports = {};
  try {
    vm.runInNewContext(outputText, {
      exports, Buffer, Error, process: { cwd: () => directory, env: {} },
      require(id) { return Object.hasOwn(modules, id) ? modules[id] : require(id); },
    });
    const result = await exports.generateSingleImage({ ...settings, shot: "closeup" });
    assert.match(systemPrompt, /top 30%/);
    assert.doesNotMatch(systemPrompt, /face fills the frame|Never repeat the same composition consecutively/);
    assert.equal(imageRequest.model, "gpt-image-2");
    assert.match(imageRequest.prompt, /top 30%/);
    assert.match(imageRequest.prompt, /highest point of the subject's hair/);
    assert.match(imageRequest.prompt, /y=250 pixels/);
    assert.ok(imageRequest.prompt.endsWith(expanded), "Retain the expanded scene and styling");
    assert.equal(savedPrompt, imageRequest.prompt, "Save the full prompt actually sent to the image model");
    assert.equal(await readFile(result.filePath, "utf8"), "test image");
    for (const stage of ["chat", "image"]) {
      blockedStage = stage;
      const controller = new AbortController();
      const entered = new Promise(resolve => { started = resolve; });
      const pending = exports.generateSingleImage(settings, undefined, controller.signal);
      await entered;
      controller.abort();
      await assert.rejects(pending, err => err.name === "AbortError");
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("request abort and stream cancellation stop the backend and queued images", { timeout: 2000 }, async () => {
  const source = await readFile(new URL("../src/app/api/generate/route.ts", import.meta.url), "utf8");
  for (const mode of ["request", "stream", "after-first", "before-start"]) {
    let calls = 0;
    let aborted = false;
    let enter;
    const entered = new Promise(resolve => { enter = resolve; });
    const exports = {};
    vm.runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, {
      exports, TextEncoder, ReadableStream, Response, AbortController, AbortSignal,
      require(id) {
        if (id === "@/lib/generate") return { generateSingleImage: async (_params, _log, signal) => {
          calls++;
          if (mode === "after-first" && calls === 1) return { filename: "saved.png", sizeKB: 1 };
          return new Promise((_resolve, reject) => {
            signal.addEventListener("abort", () => { aborted = true; reject(signal.reason); }, { once: true });
            enter();
          });
        } };
        if (id === "@/lib/images") return { isGenerateParams: () => true, imageUrl: filename => filename };
        if (id === "@/data/regionFeatures") return { REGION_LABELS: { asia: "Asia" } };
        if (id === "@/lib/seedance") return {};
        return require(id);
      },
    });
    const controller = new AbortController();
    if (mode === "before-start") controller.abort();
    const request = new Request("http://localhost/api/generate", { method: "POST", signal: controller.signal,
      body: JSON.stringify({ ...settings, mode: "image", regions: ["asia", "africa"], count: 3 }) });
    const response = await exports.POST(request);
    if (mode === "before-start") {
      await response.text();
      assert.equal(calls, 0);
      continue;
    }
    await entered;
    if (mode === "request") {
      controller.abort();
      const entries = (await response.text()).trim().split("\n").filter(Boolean).map(JSON.parse);
      assert(!entries.some(entry => entry.type === "error" || entry.type === "done"));
    } else {
      const reader = response.body.getReader();
      if (mode === "after-first") {
        let saved = false;
        while (!saved) {
          const { value, done } = await reader.read();
          assert(!done);
          const entries = new TextDecoder().decode(value).trim().split("\n").map(JSON.parse);
          saved = entries.some(entry => entry.type === "media" && entry.filename === "icons/saved.png");
        }
      }
      await reader.cancel();
    }
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(aborted, true, mode);
    assert.equal(calls, mode === "after-first" ? 2 : 1, "No remaining images or regions should run");
  }
});
