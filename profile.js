// Builds the "Chrome" identity that Snapchat sees. Shared by the background
// script (network headers) and spoof.js (page-side JavaScript values), so the
// two always agree.
//
// The Chrome version is calculated from today's date rather than hard-coded,
// so the extension never claims to be an outdated Chrome that a site might
// refuse. Chrome ships a new major version roughly every 4-5 weeks; dividing
// by 30 days keeps us a version or so behind the newest, which is realistic.

/* exported SWU_PROFILE */
const SWU_PROFILE = (function () {
  const ANCHOR_VERSION = 138;                     // Chrome 138 ...
  const ANCHOR_DATE = Date.UTC(2025, 5, 24);      // ... reached stable on 24 Jun 2025
  const DAYS = Math.floor((Date.now() - ANCHOR_DATE) / 86400000);
  const major = String(Math.max(ANCHOR_VERSION, ANCHOR_VERSION + Math.floor(DAYS / 30)));

  // Match the real operating system so shortcuts and layout behave normally.
  const realPlatform = (navigator.platform || "").toLowerCase();
  let os;
  if (realPlatform.startsWith("mac")) {
    os = {
      uaToken: "Macintosh; Intel Mac OS X 10_15_7",
      navPlatform: "MacIntel",
      chPlatform: "macOS",
      platformVersion: "15.0.0",
      architecture: "arm"
    };
  } else if (realPlatform.includes("linux")) {
    os = {
      uaToken: "X11; Linux x86_64",
      navPlatform: "Linux x86_64",
      chPlatform: "Linux",
      platformVersion: "6.5.0",
      architecture: "x86"
    };
  } else {
    os = {
      uaToken: "Windows NT 10.0; Win64; x64",
      navPlatform: "Win32",
      chPlatform: "Windows",
      platformVersion: "15.0.0",
      architecture: "x86"
    };
  }

  const fullVersion = `${major}.0.0.0`;
  const userAgent =
    `Mozilla/5.0 (${os.uaToken}) AppleWebKit/537.36 (KHTML, like Gecko) ` +
    `Chrome/${fullVersion} Safari/537.36`;

  const brands = [
    { brand: "Google Chrome", version: major },
    { brand: "Chromium", version: major },
    { brand: "Not_A Brand", version: "24" }
  ];
  const fullVersionList = brands.map((b) => ({
    brand: b.brand,
    version: b.version === major ? fullVersion : "24.0.0.0"
  }));

  const toHeader = (list) => list.map((b) => `"${b.brand}";v="${b.version}"`).join(", ");

  return {
    major,
    fullVersion,
    userAgent,
    appVersion: userAgent.replace(/^Mozilla\//, ""),
    navPlatform: os.navPlatform,
    chPlatform: os.chPlatform,
    platformVersion: os.platformVersion,
    architecture: os.architecture,
    brands,
    fullVersionList,
    headers: {
      "Sec-CH-UA": toHeader(brands),
      "Sec-CH-UA-Mobile": "?0",
      "Sec-CH-UA-Platform": `"${os.chPlatform}"`,
      "Sec-CH-UA-Platform-Version": `"${os.platformVersion}"`,
      "Sec-CH-UA-Arch": `"${os.architecture}"`,
      "Sec-CH-UA-Bitness": '"64"',
      "Sec-CH-UA-Model": '""',
      "Sec-CH-UA-Full-Version": `"${fullVersion}"`,
      "Sec-CH-UA-Full-Version-List": toHeader(fullVersionList)
    }
  };
})();
