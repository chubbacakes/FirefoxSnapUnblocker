// Network side: makes every request to Snapchat's sites say it comes from
// Chrome, and sends the extra "client hint" headers Chrome sends and Firefox
// doesn't. Only these sites are touched; every other site sees normal Firefox.

const SNAP_URLS = ["*://*.snapchat.com/*", "*://*.sc-cdn.net/*", "*://*.sc-static.net/*"];
const SNAP_PAGE_RE = /^https?:\/\/([^/]*\.)?snapchat\.com(\/|$)/i;
const SNAP_HOSTNAMES = ["snapchat.com", "www.snapchat.com", "web.snapchat.com", "accounts.snapchat.com"];

browser.webRequest.onBeforeSendHeaders.addListener(
  (details) => {
    const P = SWU_PROFILE;
    const headers = details.requestHeaders.filter((h) => {
      const name = h.name.toLowerCase();
      return name !== "user-agent" && !name.startsWith("sec-ch-ua");
    });
    headers.push({ name: "User-Agent", value: P.userAgent });
    for (const [name, value] of Object.entries(P.headers)) {
      headers.push({ name, value });
    }
    return { requestHeaders: headers };
  },
  { urls: SNAP_URLS },
  ["blocking", "requestHeaders"]
);

// Clears Snapchat's saved offline copy of its site (its "service worker"),
// which can keep showing an old "browser not supported" page even after the
// extension is working. This does NOT log you out: cookies are left alone.
async function clearStaleSnapchatCopy() {
  try {
    await browser.browsingData.remove(
      { hostnames: SNAP_HOSTNAMES },
      { serviceWorkers: true }
    );
  } catch (e) {
    console.warn("[SWU] could not clear service worker", e);
  }
}

async function fixAndReload(tabId) {
  await clearStaleSnapchatCopy();
  await browser.tabs.reload(tabId, { bypassCache: true });
}

// Self-healing: if a Snapchat tab finishes loading and still shows the
// "not supported" message, clear the stale copy and hard-reload once.
const healedTabs = new Set();
const UNSUPPORTED_CHECK =
  "!!(document.body && /browser (is )?not supported|isn.t supported|unsupported browser/i" +
  ".test(document.body.innerText))";

browser.webNavigation.onCompleted.addListener(async (details) => {
  if (details.frameId !== 0 || !SNAP_PAGE_RE.test(details.url)) return;
  if (healedTabs.has(details.tabId)) return;

  // Give the page a moment to draw, since Snapchat renders with JavaScript.
  await new Promise((r) => setTimeout(r, 2500));
  try {
    const [unsupported] = await browser.tabs.executeScript(details.tabId, {
      frameId: 0,
      code: UNSUPPORTED_CHECK
    });
    if (unsupported) {
      healedTabs.add(details.tabId);
      await fixAndReload(details.tabId);
    }
  } catch (e) { /* tab closed or navigated away */ }
});

browser.tabs.onRemoved.addListener((tabId) => healedTabs.delete(tabId));

// Requests from the popup.
browser.runtime.onMessage.addListener((msg) => {
  if (msg && msg.type === "fix" && typeof msg.tabId === "number") {
    healedTabs.delete(msg.tabId);
    return fixAndReload(msg.tabId).then(() => ({ ok: true }));
  }
  if (msg && msg.type === "profile") {
    return Promise.resolve({ major: SWU_PROFILE.major, platform: SWU_PROFILE.chPlatform });
  }
  return undefined;
});
