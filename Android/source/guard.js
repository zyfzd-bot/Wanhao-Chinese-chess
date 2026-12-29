(function () {
  function fail(msg) {
    try {
      document.documentElement.innerHTML =
        '<div style="font:16px/1.7 sans-serif;color:#f5e9d0;background:#1b1210;padding:48px 28px;min-height:100vh">' +
        '<div style="font-size:20px;margin-bottom:18px">婉皓象棋无法在这台设备上运行</div>' +
        '<div style="color:#c9b899">' + msg + '</div>' +
        '<div style="color:#c9b899;margin-top:22px">请更新「Android System WebView」或「Chrome」后重试。</div>' +
        '</div>';
    } catch (e) {}
  }

  if (typeof Map === 'undefined' || typeof Promise === 'undefined' ||
      typeof Symbol === 'undefined' || typeof Object.assign === 'undefined' ||
      typeof Array.from === 'undefined' || typeof String.prototype.startsWith === 'undefined') {
    fail('当前 WebView 内核过旧（低于 Android 6）。');
    return;
  }

  try {
    new Function('const a = (b) => b + 1; let c = `x`; return a(1)');
  } catch (e) {
    fail('当前 WebView 内核不支持 ES6 语法（低于 Android 5）。');
    return;
  }
})();