(function () {
  if (window.location.search.charAt(1) === '/') {
    var decoded = window.location.search
      .slice(1)
      .split('&')
      .map(function (part) {
        return part.replace(/~and~/g, '&');
      })
      .join('?');
    window.history.replaceState(null, '', window.location.pathname.slice(0, -1) + decoded + window.location.hash);
  }
})();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('/sw.js').catch(function () {});
  });
}
