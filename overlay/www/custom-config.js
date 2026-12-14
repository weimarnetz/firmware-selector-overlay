/* exported customConfig */

var customConfig = {
  keep_asu_open: true,
  /** Katalog-Downloads (Sysupgrade, Kernel, …) ausblenden; ASU-Build-Links bleiben sichtbar. */
  hide_catalog_firmware_downloads: true,
  hide_static_footer_links: true,
  show_uci_defaults_editor: false,
  community_placeholder: "Keine Community",
  /* id = Profilname ohne Präfix profile_ (entspricht option name in /etc/config/freifunk) */
  communities: [
    { id: "Camburg", label: "Camburg" },
    { id: "Gransee", label: "Gransee" },
    { id: "Meusebach_indoor", label: "Meusebach (indoor)" },
    { id: "Meusebach_outdoor", label: "Meusebach (outdoor)" },
    { id: "Saalebogen_indoor", label: "Saalebogen (indoor)" },
    { id: "Saalebogen_outdoor", label: "Saalebogen (outdoor)" },
    { id: "Saalfeld", label: "Saalfeld" },
    { id: "Weimar", label: "Weimar" },
    { id: "Weimar_indoor", label: "Weimar (indoor)" },
  ],
  community_command_template:
    '[ -n "$(uci -q get freifunk.community.name 2>/dev/null)" ] && exit 0\n' +
    "uci -m import freifunk < /dev/null\n" +
    "uci -q show freifunk.community >/dev/null 2>&1 || uci set freifunk.community=public\n" +
    "uci set freifunk.community.name='${community}'\n" +
    "uci commit freifunk",
  /* Erste Dropdown-Option: stellt die ursprünglichen Gerätepakete wieder her. */
  package_set_placeholder: "Standard (Gerätevorgabe)",
  /* Vordefinierte Paketprofile als Delta auf die Gerätevorgabe.
     add: Pakete ergänzen; remove: Pakete entfernen (gerätespezifische Treiber bleiben erhalten).
     Weitere Profile (z. B. "standard", "expert") nach gleichem Schema ergänzen. */
  package_sets: [
    {
      id: "minimal",
      label: "Minimal",
      /* remove: Abzug von der Gerätevorgabe (bei euch bereits volles Weimarnetz-Profil).
         add: nur was in der Vorgabe fehlt. Gerätespezifische Treiber nicht anfassen. */
      remove: [
        "kmod-ppp",
        "ppp",
        "ppp-mod-pppoe",
        "wpad-mini",
        "wpad-basic-mbedtls",
        "wpad-basic-wolfssl",
        "wpad-basic",
        "firewall",
        "firewall4",
        "luci-mod-admin-full",
        "luci-mod-freifunk",
        "freifunk-common-olsr",
        "luci-app-olsr",
        "luci-app-olsr-services",
        "luci-theme-freifunk-generic",
        "luci-i18n-base-de",
        "luci-i18n-olsr-de",
        "luci-i18n-freifunk-de",
        "luci-app-weimarnetz",
        "tcpdump-mini",
        "iperf",
      ],
      add: [
        "weimarnetz-olsrinfo",
        "weimarnetz-basic-website",
      ],
    },
    {
      id: "owe",
      label: "Standard + OWE",
      /* OWE (Opportunistic Wireless Encryption) braucht das volle wpad;
         wpad-mesh-mbedtls kann kein OWE. wpad-mbedtls enthält Mesh/SAE weiterhin,
         beide Varianten schließen sich gegenseitig aus. */
      remove: ["wpad-mesh-mbedtls"],
      add: ["wpad-mbedtls"],
    },
    // { id: "standard", label: "Standard", add: [...], remove: [...] },
    // { id: "expert", label: "Expert", add: [...], remove: [...] },
  ],
  /* Haken „Testing-Pakete“ (nur für die unter branches genannten Versionen).
     Platzhalter in base_url ersetzt Upstream beim ASU-Request.
     feeds: Name im Request → Verzeichnis unter base_url.
     format: apk hängt /packages.adb an. key: öffentlicher Feed-Schlüssel
     (apk: PEM, opkg: usign-Schlüssel ohne Kommentarzeile). */
  testing_feeds: {
    base_url:
      "https://buildbot.weimarnetz.de/builds/brauhaus/packages/testing/{openwrt_branch}/{target}/{subtarget}",
    feeds: {
      weimarnetz_testing: "weimarnetz_packages",
      freifunk_testing: "freifunk_packages",
    },
    branches: {
      "24.10": {
        format: "opkg",
        package: "weimarnetz-feed-opkg-testing",
        key: "RWRIR91gqalV7vnWiH8RjngeXUohKt0VMGPVHNYPVPX3Ala/k6tdjuWC",
      },
      "25.12": {
        format: "apk",
        package: "weimarnetz-feed-apk-testing",
        key:
          "-----BEGIN PUBLIC KEY-----\n" +
          "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEzZWFJBl7JU/XlRXaU4duMoqnu/L1\n" +
          "aPZGMO349gtL2Wt3eo8fC2qcbnXV2FdcPXaySeY4RmbrlG1ehDonJfW7Jg==\n" +
          "-----END PUBLIC KEY-----",
      },
    },
  },
};
