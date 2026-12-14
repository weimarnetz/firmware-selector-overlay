import { describe, it } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import vm from "node:vm";
import { readFileSync } from "node:fs";
import {
  resolveAsuRepositoryConfig,
  wrapAsuRepositoryConfig,
} from "../../overlay/www/js/testing-feeds-core.js";
import {
  applyPackageSetDelta,
  findPackageSet,
} from "../../overlay/www/js/package-sets-core.js";

const wwwDir = path.resolve(
  path.dirname(new URL(import.meta.url).pathname),
  "../../overlay/www"
);

/* Lädt config.js und custom-config.js wie der Browser als klassische Skripte. */
function loadConfigs(version) {
  const versions = { value: version };
  const context = { document: { querySelector: () => versions } };
  vm.createContext(context);
  for (const file of ["config.js", "custom-config.js"]) {
    vm.runInContext(readFileSync(path.join(wwwDir, file), "utf8"), context, {
      filename: file,
    });
  }
  const { config, customConfig } = vm.runInContext(
    "({ config, customConfig })",
    context
  );
  return { config, customConfig, versions };
}

describe("config.js", () => {
  it("zeigt auf den Weimarnetz-ASU", () => {
    const { config } = loadConfigs("25.12.0");
    assert.equal(config.asu_url, "https://asu.weimarnetz.de");
    assert.equal(config.asu_repositories_mode, "append");
  });

  it("enthält die Standardversion in der Versionsliste", () => {
    const { config } = loadConfigs("25.12.0");
    assert.ok(config.versions.includes(config.default_version));
  });

  it("hängt packages.adb nur für apk-Versionen an", () => {
    const { config, versions } = loadConfigs("24.10.4");
    for (const url of Object.values(config.asu_repositories)) {
      assert.ok(!url.endsWith("/packages.adb"), url);
    }
    versions.value = "25.12.0";
    for (const url of Object.values(config.asu_repositories)) {
      assert.ok(url.endsWith("/packages.adb"), url);
    }
  });

  it("tauscht im OWE-Paketsatz wpad-mesh-mbedtls gegen wpad-mbedtls", () => {
    const { config, customConfig } = loadConfigs("25.12.0");
    const set = findPackageSet(customConfig.package_sets, "owe");
    assert.ok(set);
    const before = ["base-files", ...config.asu_extra_packages];
    const after = applyPackageSetDelta(before, set).split(" ");
    assert.ok(before.includes("wpad-mesh-mbedtls"));
    assert.ok(!after.includes("wpad-mesh-mbedtls"));
    assert.ok(after.includes("wpad-mbedtls"));
    /* Genau ein wpad, keine anderen Pakete verändert. */
    assert.deepEqual(
      after.filter((p) => /^wpad/.test(p)),
      ["wpad-mbedtls"]
    );
    assert.equal(after.length, before.length);
  });

  it("verträgt sich mit dem Testing-Overlay", () => {
    const { config, customConfig, versions } = loadConfigs("25.12.0");
    let enabled = false;
    wrapAsuRepositoryConfig(config, (base) =>
      resolveAsuRepositoryConfig(
        base,
        customConfig.testing_feeds,
        versions.value,
        enabled
      )
    );

    assert.deepEqual(Object.keys(config.asu_repositories), [
      "weimarnetz",
      "freifunk",
    ]);

    enabled = true;
    const repos = config.asu_repositories;
    assert.deepEqual(Object.keys(repos), [
      "weimarnetz",
      "freifunk",
      "weimarnetz_testing",
      "freifunk_testing",
    ]);
    assert.ok(repos.weimarnetz_testing.includes("/testing/"));
    assert.ok(repos.weimarnetz_testing.endsWith("/packages.adb"));
    /* Beide Schlüssel stehen schon in config.js, keine Duplikate. */
    assert.equal(config.asu_repository_keys.length, 2);
  });
});
