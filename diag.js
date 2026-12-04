// Run by the popup inside the current Snapchat tab. Reports what Snapchat's
// own code sees, so you can tell which part (if any) isn't working.
// The value of the last expression is sent back to the popup.
(function () {
  const w = window.wrappedJSObject;
  const n = w.navigator;
  let brands = [];
  try { brands = Array.from(n.userAgentData.brands, (b) => b.brand); } catch (e) { /* none */ }
  const text = document.body ? document.body.innerText : "";
  return {
    userAgent: String(n.userAgent),
    looksLikeChrome: /Chrome\/\d+/.test(n.userAgent) && !/Firefox|Gecko\/\d/.test(n.userAgent),
    hasUserAgentData: brands.includes("Google Chrome"),
    hasWindowChrome: typeof w.chrome === "object" && w.chrome !== null,
    vendorIsGoogle: n.vendor === "Google Inc.",
    showsUnsupported: /browser (is )?not supported|isn.t supported|unsupported browser/i.test(text)
  };
})();
