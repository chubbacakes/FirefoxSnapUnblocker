const SNAP_PAGE_RE = /^https?:\/\/([^/]*\.)?snapchat\.com(\/|$)/i;
const $ = (id) => document.getElementById(id);
let snapTab = null;

function setCheck(id, ok) {
  const li = $(id);
  li.classList.remove("ok", "bad");
  li.classList.add(ok ? "ok" : "bad");
}

async function showIdentity() {
  try {
    const p = await browser.runtime.sendMessage({ type: "profile" });
    $("identity").textContent = `Appears as Chrome ${p.major} on ${p.platform}`;
  } catch (e) { /* keep default text */ }
}

async function runDiagnostics(tab) {
  $("checks").hidden = false;
  try {
    const [r] = await browser.tabs.executeScript(tab.id, { file: "/diag.js", frameId: 0 });
    setCheck("c-ua", r.looksLikeChrome);
    setCheck("c-uad", r.hasUserAgentData);
    setCheck("c-chrome", r.hasWindowChrome);
    setCheck("c-block", !r.showsUnsupported);
    if (r.showsUnsupported) {
      $("c-block").querySelector(".label").textContent = "Snapchat shows “not supported”";
    }

    const spoofOk = r.looksLikeChrome && r.hasUserAgentData && r.hasWindowChrome;
    if (!spoofOk) {
      $("advice").textContent =
        "The disguise didn’t load on this page. Click Fix and reload. If that doesn’t help, reload the extension in about:debugging.";
    } else if (r.showsUnsupported) {
      $("advice").textContent =
        "The disguise is working, but Snapchat still blocks the page. Click Fix and reload to clear Snapchat’s saved copy.";
    } else {
      $("advice").textContent = "Everything looks right.";
    }
  } catch (e) {
    $("advice").textContent = "Couldn’t check this tab. Wait for Snapchat to finish loading, then reopen this panel.";
  }
}

async function init() {
  showIdentity();
  const [active] = await browser.tabs.query({ active: true, currentWindow: true });
  if (active && active.url && SNAP_PAGE_RE.test(active.url)) {
    snapTab = active;
    $("action").textContent = "Fix and reload";
    runDiagnostics(active);
  } else {
    $("not-snap").hidden = false;
  }
}

$("action").addEventListener("click", async () => {
  if (snapTab) {
    $("action").disabled = true;
    $("action").textContent = "Reloading…";
    await browser.runtime.sendMessage({ type: "fix", tabId: snapTab.id });
    window.close();
  } else {
    await browser.tabs.create({ url: "https://web.snapchat.com/" });
    window.close();
  }
});

init();
