/* exported config */

var config = {
  // Show help text for images
  show_help: true,

  // Versions list (optional if provided by .versions.json)
  versions: ["23.05.4", "24.10.5", "24.10.6", "24.10.7", "24.10.8", "25.12.2", "25.12.3", "25.12.4", "25.12.5", "25.12.6"],

  // Pre-selected version (optional if provided by .versions.json)
  default_version: "25.12.6",

  // Image download URL (e.g. "https://downloads.openwrt.org")
  // image_url: "../misc",
  image_url: "https://downloads.openwrt.org",

  // Insert snapshot versions (optional)
  //show_snapshots: true,

  // Info link URL (optional)
  info_url: "https://openwrt.org/start?do=search&id=toh&q={title} @toh",

  // Attended Sysupgrade Server support (optional)
  asu_url: "https://asu.weimarnetz.de",
  asu_extra_packages: ["luci-app-attendedsysupgrade", "-kmod-ppp", "-ppp", "-ppp-mod-pppoe", "-wpad-mini", "wpad-mesh-mbedtls", "-wpad-basic-mbedtls", "-wpad-basic-wolfssl", "-firewall", "-firewall4", "-wpad-basic", "kmod-ipt-nat", "kmod-ipt-conntrack", "iptables-mod-ipopt", "dnsmasq", "rpcd-mod-iwinfo", "rpcd", "iw", "tc ", "uhttpd", "uhttpd-mod-ubus", "luci-mod-admin-full", "luci-mod-freifunk", "freifunk-common-olsr", "luci-app-olsr", "luci-app-olsr-services", "luci-theme-freifunk-generic", "libiwinfo-lua", "luci-i18n-base-de", "luci-i18n-olsr-de", "luci-i18n-freifunk-de", "olsrd", "olsrd-mod-arprefresh", "olsrd-mod-jsoninfo", "olsrd-mod-txtinfo", "olsrd-mod-nameservice", "olsrd-mod-watchdog", "olsrd-mod-dyn-gw", "weimarnetz-fastd-config", "fastd", "kmod-l2tp-eth ", "resolveip", "weimarnetz-ffwizard", "luci-app-weimarnetz", "weimarnetz-owm-exporter", "weimarnetz-button-config", "tcpdump-mini", "iperf", "kmod-sched-cake", "prometheus-node-exporter-ucode", "prometheus-node-exporter-ucode-wifi", "prometheus-node-exporter-ucode-openwrt", "prometheus-node-exporter-ucode-dnsmasq", "prometheus-node-exporter-ucode-netstat", "weimarnetz-metrics-exporter", "weimarnetz-banner", "weimarnetz-feed-opkg"],
  // Additional repositories for the ASU build (optional)
  // For versions using apk (>= 25.12 / SNAPSHOT), append /packages.adb via a getter:
  get asu_repositories() {
    const ver = document.querySelector("#versions")?.value || "";
    const m = ver.match(/^(\d+)\.(\d+)/);
    const apk = ver === "SNAPSHOT" ||
      (m && (parseInt(m[1]) > 25 || (parseInt(m[1]) === 25 && parseInt(m[2]) >= 12)));
    const suffix = apk ? "/packages.adb" : "";
    return {
    "weimarnetz": "https://buildbot.weimarnetz.de/builds/brauhaus/packages/stable/{openwrt_branch}/{target}/{subtarget}/weimarnetz_packages" + suffix,
    "freifunk": "https://buildbot.weimarnetz.de/builds/brauhaus/packages/stable/{openwrt_branch}/{target}/{subtarget}/freifunk_packages" + suffix
    };
  },
  asu_repositories_mode: "append",
  asu_repository_keys: [
    "RWRIR91gqalV7vnWiH8RjngeXUohKt0VMGPVHNYPVPX3Ala/k6tdjuWC",
    "-----BEGIN PUBLIC KEY-----\nMFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEzZWFJBl7JU/XlRXaU4duMoqnu/L1\naPZGMO349gtL2Wt3eo8fC2qcbnXV2FdcPXaySeY4RmbrlG1ehDonJfW7Jg==\n-----END PUBLIC KEY-----"
  ],
};
