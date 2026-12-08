import {
  addPackage,
  removePackage,
  splitPackageText,
} from "./package-changes-core.js";

/** "25.12.0-rc1" → "25.12"; SNAPSHOT und Unbekanntes → "". */
export function getOpenwrtBranch(version) {
  const match = String(version || "").match(/^(\d+\.\d+)/);
  return match ? match[1] : "";
}

/** Testing-Konfiguration für den Branch der gewählten Version, sonst null. */
export function findTestingBranch(testingConfig, version) {
  const branch = getOpenwrtBranch(version);
  const branches = testingConfig?.branches || {};
  if (!branch || !Object.hasOwn(branches, branch)) {
    return null;
  }
  return branches[branch] || null;
}

/**
 * Repositories für den ASU-Request. Platzhalter ({openwrt_branch}, {target},
 * {subtarget}) ersetzt Upstream beim Build. apk erwartet die URL des Index.
 */
export function buildTestingRepositories(testingConfig, branchConfig) {
  const baseUrl = String(testingConfig?.base_url || "").replace(/\/+$/, "");
  const feeds = testingConfig?.feeds || {};
  if (!baseUrl || !branchConfig) {
    return {};
  }

  const suffix = branchConfig.format === "apk" ? "/packages.adb" : "";
  return Object.fromEntries(
    Object.entries(feeds).map(([name, dir]) => [
      name,
      `${baseUrl}/${dir}${suffix}`,
    ])
  );
}

/**
 * Liefert die ASU-Felder für config.js: ohne Testing die Ausgangswerte,
 * mit Testing zusätzlich die Testing-Feeds samt Schlüssel im append-Modus.
 */
export function resolveAsuRepositoryConfig(base, testingConfig, version, enabled) {
  const baseState = {
    asu_repositories: base?.asu_repositories,
    asu_repositories_mode: base?.asu_repositories_mode,
    asu_repository_keys: base?.asu_repository_keys,
  };

  const branchConfig = enabled ? findTestingBranch(testingConfig, version) : null;
  if (!branchConfig) {
    return baseState;
  }

  const keys = [...(base?.asu_repository_keys || [])];
  const knownKeys = keys.map((key) => String(key).trim());
  if (branchConfig.key && !knownKeys.includes(String(branchConfig.key).trim())) {
    keys.push(branchConfig.key);
  }

  return {
    asu_repositories: {
      ...(base?.asu_repositories || {}),
      ...buildTestingRepositories(testingConfig, branchConfig),
    },
    asu_repositories_mode: "append",
    asu_repository_keys: keys,
  };
}

export const ASU_REPOSITORY_FIELDS = [
  "asu_repositories",
  "asu_repositories_mode",
  "asu_repository_keys",
];

/**
 * Ersetzt die ASU-Repository-Felder in config durch Getter, die bei jedem
 * Zugriff resolve(base) liefern. base sind die Originalwerte; Getter aus
 * config.js (z. B. abhängig von der gewählten Version) werden dabei jedes
 * Mal neu ausgewertet.
 */
export function wrapAsuRepositoryConfig(config, resolve) {
  const descriptors = Object.fromEntries(
    ASU_REPOSITORY_FIELDS.map((name) => [
      name,
      Object.getOwnPropertyDescriptor(config, name),
    ])
  );

  const readBase = () =>
    Object.fromEntries(
      ASU_REPOSITORY_FIELDS.map((name) => {
        const descriptor = descriptors[name];
        if (!descriptor) {
          return [name, undefined];
        }
        return [
          name,
          descriptor.get ? descriptor.get.call(config) : descriptor.value,
        ];
      })
    );

  for (const name of ASU_REPOSITORY_FIELDS) {
    Object.defineProperty(config, name, {
      get: () => resolve(readBase())[name],
      configurable: true,
      enumerable: true,
    });
  }
}

/**
 * Entfernt alle Testing-Feed-Pakete und ergänzt das passende,
 * wenn Testing aktiv ist und der Branch unterstützt wird.
 */
export function applyTestingPackage(packagesText, testingConfig, version, enabled) {
  let packages = splitPackageText(packagesText);

  for (const branchConfig of Object.values(testingConfig?.branches || {})) {
    if (branchConfig?.package) {
      packages = removePackage(packages, branchConfig.package).packages;
    }
  }

  const branchConfig = enabled ? findTestingBranch(testingConfig, version) : null;
  if (branchConfig?.package) {
    packages = addPackage(packages, branchConfig.package);
  }

  return packages.join(" ");
}

/** True, wenn die Seite mit ?channel=testing geöffnet wurde. */
export function isTestingRequested(search) {
  const params = new URLSearchParams(String(search || ""));
  return params.get("channel") === "testing";
}
