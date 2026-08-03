import assert from "assert";
import sinon from "sinon";
import { PluginCreateOptions } from "reg-suit-interface";
import { RegLogger } from "reg-suit-util";
import { GitLabNotifierPlugin, GitLabPluginOption } from "./gitlab-notifier-plugin";

function createInitOptions(
  options: Partial<GitLabPluginOption>,
  logger: RegLogger,
): PluginCreateOptions<GitLabPluginOption> {
  return {
    coreConfig: { workingDir: ".reg", actualDir: "__screenshots__", thresholdRate: 0 },
    workingDirs: { base: ".reg", actualDir: ".reg/actual", expectedDir: ".reg/expected", diffDir: ".reg/diff" },
    logger,
    noEmit: false,
    options: {
      privateToken: "TOKEN",
      projectId: "1234",
      gitlabUrl: "https://gitlab.example.com",
      ...options,
    },
  } as PluginCreateOptions<GitLabPluginOption>;
}

afterEach(() => {
  sinon.restore();
});

test("warns when autoResolve is explicitly requested outside discussion mode", () => {
  const logger = new RegLogger();
  const warnSpy = sinon.spy(logger, "warn");
  new GitLabNotifierPlugin().init(createInitOptions({ commentTo: "note", autoResolve: true }, logger));

  assert.equal(warnSpy.called, true);
  assert.equal(String(warnSpy.firstCall.args[0]).includes("autoResolve"), true);
});

test("does not warn about commentTo when autoResolve is left at its default", () => {
  const logger = new RegLogger();
  const warnSpy = sinon.spy(logger, "warn");
  new GitLabNotifierPlugin().init(createInitOptions({ commentTo: "note" }, logger));

  assert.equal(warnSpy.called, false);
});

test("does not warn when autoResolve is enabled in discussion mode", () => {
  const logger = new RegLogger();
  const warnSpy = sinon.spy(logger, "warn");
  new GitLabNotifierPlugin().init(createInitOptions({ commentTo: "discussion", autoResolve: true }, logger));

  assert.equal(warnSpy.called, false);
});

test("logs the fork source banner with the autoResolve state", () => {
  const logger = new RegLogger();
  const infoSpy = sinon.spy(logger, "info");
  new GitLabNotifierPlugin().init(createInitOptions({ commentTo: "discussion", autoResolve: true }, logger));

  const banner = infoSpy.getCalls().map(c => String(c.args[0])).find(m => m.includes("running from fork:"));
  assert.ok(banner, "expected a log line containing 'running from fork:'");
  assert.equal(banner.includes("github.com/d-rk/reg-suit"), true);
  assert.equal(banner.includes("autoResolve: enabled"), true);
});
