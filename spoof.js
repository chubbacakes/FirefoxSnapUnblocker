// Runs on Snapchat pages before any of Snapchat's own code (document_start).
// Changes what the page's JavaScript sees when it asks "which browser is this?".
//
// It uses Firefox's built-in tools for this (wrappedJSObject, exportFunction,
// cloneInto), which edit the page's real objects directly. Unlike injecting a
// <script> tag, this can't be blocked by the site's security policy.

(function () {
  "use strict";
  const P = SWU_PROFILE;
  const win = window.wrappedJSObject;
  if (!win || !win.Navigator) return;

  const navProto = win.Navigator.prototype;

  function defineGetter(target, key, value) {
    try {
      Object.defineProperty(target, key, {
        get: exportFunction(function () { return value; }, win),
        configurable: true,
        enumerable: true
      });
    } catch (e) { /* leave this one property alone */ }
  }

  // 1. The basic browser identity values.
  defineGetter(navProto, "userAgent", P.userAgent);
  defineGetter(navProto, "appVersion", P.appVersion);
  defineGetter(navProto, "platform", P.navPlatform);
  defineGetter(navProto, "vendor", "Google Inc.");
  defineGetter(navProto, "productSub", "20030107");

  // 2. Remove values that only Firefox has, so feature checks don't spot it.
  for (const key of ["oscpu", "buildID"]) {
    try { delete navProto[key]; } catch (e) { /* not removable */ }
  }
  try { if ("InstallTrigger" in win) delete win.InstallTrigger; } catch (e) { /* ignore */ }

  // 3. navigator.userAgentData: the newer way Chrome reports itself.
  //    Firefox doesn't have it at all, which is an easy giveaway.
  try {
    const lowEntropy = () => cloneInto(
      { brands: P.brands, mobile: false, platform: P.chPlatform }, win);

    const uaData = lowEntropy();
    uaData.getHighEntropyValues = exportFunction(function (hints) {
      if (!Array.isArray(hints)) {
        return win.Promise.reject(new win.TypeError("Failed to execute 'getHighEntropyValues'"));
      }
      const r = { brands: P.brands, mobile: false, platform: P.chPlatform };
      if (hints.includes("architecture")) r.architecture = P.architecture;
      if (hints.includes("bitness")) r.bitness = "64";
      if (hints.includes("model")) r.model = "";
      if (hints.includes("platformVersion")) r.platformVersion = P.platformVersion;
      if (hints.includes("uaFullVersion")) r.uaFullVersion = P.fullVersion;
      if (hints.includes("fullVersionList")) r.fullVersionList = P.fullVersionList;
      if (hints.includes("wow64")) r.wow64 = false;
      if (hints.includes("formFactors")) r.formFactors = ["Desktop"];
      return win.Promise.resolve(cloneInto(r, win));
    }, win);
    uaData.toJSON = exportFunction(function () { return lowEntropy(); }, win);

    defineGetter(navProto, "userAgentData", uaData);
  } catch (e) { /* ignore */ }

  // 4. window.chrome: every real Chrome page has this object. Some sites check
  //    for it instead of (or as well as) the user agent.
  try {
    if (!win.chrome) {
      const chromeObj = cloneInto({
        app: {
          isInstalled: false,
          InstallState: { DISABLED: "disabled", INSTALLED: "installed", NOT_INSTALLED: "not_installed" },
          RunningState: { CANNOT_RUN: "cannot_run", READY_TO_RUN: "ready_to_run", RUNNING: "running" }
        }
      }, win);
      chromeObj.loadTimes = exportFunction(function () { return cloneInto({}, win); }, win);
      chromeObj.csi = exportFunction(function () { return cloneInto({}, win); }, win);
      Object.defineProperty(win, "chrome", {
        value: chromeObj, writable: true, configurable: true, enumerable: true
      });
    }
  } catch (e) { /* ignore */ }
})();
