import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  applyTestingPackage,
  buildTestingRepositories,
  findTestingBranch,
  getOpenwrtBranch,
  isTestingRequested,
  resolveAsuRepositoryConfig,
  wrapAsuRepositoryConfig,
} from "../../overlay/www/js/testing-feeds-core.js";

const testing = {
  base_url: "https://feeds.example/testing/{openwrt_branch}/{target}/{subtarget}/",
  feeds: {
    weimarnetz_testing: "weimarnetz_packages",
    freifunk_testing: "freifunk_packages",
  },
  branches: {
    "24.10": { format: "opkg", package: "feed-opkg-testing", key: "USIGNKEY" },
    "25.12": { format: "apk", package: "feed-apk-testing", key: "PEMKEY" },
  },
};

describe("getOpenwrtBranch", () => {
  it("kürzt Releases und RCs auf den Branch", () => {
    assert.equal(getOpenwrtBranch("24.10.4"), "24.10");
    assert.equal(getOpenwrtBranch("25.12.0-rc1"), "25.12");
  });

  it("liefert leer für SNAPSHOT", () => {
    assert.equal(getOpenwrtBranch("SNAPSHOT"), "");
    assert.equal(getOpenwrtBranch(undefined), "");
  });
});

describe("findTestingBranch", () => {
  it("findet konfigurierte Branches", () => {
    assert.equal(findTestingBranch(testing, "25.12.1").format, "apk");
  });

  it("gibt null für nicht konfigurierte Versionen", () => {
    assert.equal(findTestingBranch(testing, "23.05.5"), null);
    assert.equal(findTestingBranch(testing, "SNAPSHOT"), null);
    assert.equal(findTestingBranch(null, "25.12.1"), null);
  });

  it("ignoriert geerbte Objekteigenschaften", () => {
    assert.equal(findTestingBranch(testing, "constructor"), null);
  });
});

describe("buildTestingRepositories", () => {
  it("baut opkg-URLs ohne Index-Datei", () => {
    assert.deepEqual(buildTestingRepositories(testing, testing.branches["24.10"]), {
      weimarnetz_testing:
        "https://feeds.example/testing/{openwrt_branch}/{target}/{subtarget}/weimarnetz_packages",
      freifunk_testing:
        "https://feeds.example/testing/{openwrt_branch}/{target}/{subtarget}/freifunk_packages",
    });
  });

  it("hängt bei apk packages.adb an", () => {
    const repos = buildTestingRepositories(testing, testing.branches["25.12"]);
    assert.equal(
      repos.weimarnetz_testing,
      "https://feeds.example/testing/{openwrt_branch}/{target}/{subtarget}/weimarnetz_packages/packages.adb"
    );
  });

  it("liefert ohne Branch keine Repositories", () => {
    assert.deepEqual(buildTestingRepositories(testing, null), {});
  });
});

describe("resolveAsuRepositoryConfig", () => {
  const base = {
    asu_repositories: { other: "https://other.example/feed" },
    asu_repositories_mode: "replace",
    asu_repository_keys: ["OTHERKEY"],
  };

  it("lässt die Ausgangswerte ohne Haken unverändert", () => {
    assert.deepEqual(resolveAsuRepositoryConfig(base, testing, "25.12.0", false), base);
  });

  it("lässt die Ausgangswerte für nicht unterstützte Versionen unverändert", () => {
    assert.deepEqual(resolveAsuRepositoryConfig(base, testing, "23.05.5", true), base);
  });

  it("ergänzt Testing-Feeds und Schlüssel im append-Modus", () => {
    const result = resolveAsuRepositoryConfig(base, testing, "25.12.0", true);
    assert.equal(result.asu_repositories_mode, "append");
    assert.deepEqual(Object.keys(result.asu_repositories).sort(), [
      "freifunk_testing",
      "other",
      "weimarnetz_testing",
    ]);
    assert.deepEqual(result.asu_repository_keys, ["OTHERKEY", "PEMKEY"]);
  });

  it("verändert die Ausgangswerte nicht", () => {
    resolveAsuRepositoryConfig(base, testing, "25.12.0", true);
    assert.deepEqual(base.asu_repository_keys, ["OTHERKEY"]);
    assert.deepEqual(Object.keys(base.asu_repositories), ["other"]);
  });

  it("ergänzt einen Schlüssel nicht doppelt, auch bei abweichendem Whitespace", () => {
    const result = resolveAsuRepositoryConfig(
      { asu_repository_keys: ["PEMKEY"] },
      { ...testing, branches: { "25.12": { format: "apk", key: "PEMKEY\n" } } },
      "25.12.0",
      true
    );
    assert.deepEqual(result.asu_repository_keys, ["PEMKEY"]);
  });

  it("kommt ohne Ausgangswerte aus", () => {
    const result = resolveAsuRepositoryConfig({}, testing, "24.10.4", true);
    assert.deepEqual(result.asu_repository_keys, ["USIGNKEY"]);
    assert.equal(Object.keys(result.asu_repositories).length, 2);
  });
});

describe("wrapAsuRepositoryConfig", () => {
  /* Nachbildung der config.js auf dem Server: Getter ohne Setter. */
  function serverConfig() {
    const state = { version: "24.10.4" };
    const config = {
      asu_url: "https://asu.example",
      get asu_repositories() {
        const suffix = state.version.startsWith("25.") ? "/packages.adb" : "";
        return { weimarnetz: `https://stable.example/w${suffix}` };
      },
      asu_repositories_mode: "append",
      asu_repository_keys: ["USIGNKEY", "PEMKEY"],
    };
    return { config, state };
  }

  it("wirft bei Gettern ohne Setter nicht", () => {
    const { config } = serverConfig();
    assert.doesNotThrow(() => wrapAsuRepositoryConfig(config, (base) => base));
  });

  it("liefert ohne Änderung die Originalwerte", () => {
    const { config } = serverConfig();
    wrapAsuRepositoryConfig(config, (base) => base);
    assert.deepEqual(config.asu_repositories, {
      weimarnetz: "https://stable.example/w",
    });
    assert.equal(config.asu_repositories_mode, "append");
    assert.deepEqual(config.asu_repository_keys, ["USIGNKEY", "PEMKEY"]);
    assert.equal(config.asu_url, "https://asu.example");
  });

  it("wertet Original-Getter bei jedem Zugriff neu aus", () => {
    const { config, state } = serverConfig();
    let enabled = false;
    wrapAsuRepositoryConfig(config, (base) =>
      resolveAsuRepositoryConfig(base, testing, state.version, enabled)
    );

    state.version = "25.12.0";
    enabled = true;
    assert.deepEqual(config.asu_repositories, {
      weimarnetz: "https://stable.example/w/packages.adb",
      weimarnetz_testing:
        "https://feeds.example/testing/{openwrt_branch}/{target}/{subtarget}/weimarnetz_packages/packages.adb",
      freifunk_testing:
        "https://feeds.example/testing/{openwrt_branch}/{target}/{subtarget}/freifunk_packages/packages.adb",
    });
    assert.deepEqual(config.asu_repository_keys, ["USIGNKEY", "PEMKEY"]);

    enabled = false;
    assert.deepEqual(Object.keys(config.asu_repositories), ["weimarnetz"]);
  });

  it("kommt mit fehlenden Feldern aus", () => {
    const config = {};
    wrapAsuRepositoryConfig(config, (base) =>
      resolveAsuRepositoryConfig(base, testing, "24.10.4", true)
    );
    assert.equal(config.asu_repositories_mode, "append");
    assert.deepEqual(config.asu_repository_keys, ["USIGNKEY"]);
  });
});

describe("applyTestingPackage", () => {
  it("ergänzt das Paket für den gewählten Branch", () => {
    assert.equal(
      applyTestingPackage("luci olsrd", testing, "25.12.0", true),
      "luci olsrd feed-apk-testing"
    );
  });

  it("tauscht das Paket beim Branchwechsel", () => {
    assert.equal(
      applyTestingPackage("luci feed-apk-testing", testing, "24.10.4", true),
      "luci feed-opkg-testing"
    );
  });

  it("entfernt das Paket ohne Haken", () => {
    assert.equal(
      applyTestingPackage("luci feed-apk-testing", testing, "25.12.0", false),
      "luci"
    );
  });

  it("entfernt das Paket für nicht unterstützte Versionen", () => {
    assert.equal(
      applyTestingPackage("luci feed-opkg-testing", testing, "23.05.5", true),
      "luci"
    );
  });

  it("dupliziert nichts", () => {
    assert.equal(
      applyTestingPackage("feed-apk-testing luci", testing, "25.12.0", true),
      "luci feed-apk-testing"
    );
  });
});

describe("isTestingRequested", () => {
  it("erkennt ?channel=testing", () => {
    assert.equal(isTestingRequested("?channel=testing"), true);
    assert.equal(isTestingRequested("?version=25.12.0&channel=testing"), true);
  });

  it("ignoriert andere Werte", () => {
    assert.equal(isTestingRequested("?channel=stable"), false);
    assert.equal(isTestingRequested(""), false);
    assert.equal(isTestingRequested(undefined), false);
  });
});
