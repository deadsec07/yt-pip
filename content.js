// yt-pip in-player button (works even if toolbar click is blocked by user-activation)
(() => {
  if (window.__YTPIP_INSTALLED__) return;
  window.__YTPIP_INSTALLED__ = true;

  const S = { btn:null, video:null, container:null, lastUrl:location.href };

  const pickVideo = () => {
    const vids = Array.from(document.querySelectorAll('video')).filter(v => {
      const r = v.getBoundingClientRect();
      return r.width > 100 && r.height > 80 && r.bottom > 0 && r.right > 0;
    });
    vids.sort((a,b)=> (b.clientWidth*b.clientHeight)-(a.clientWidth*a.clientHeight));
    return vids[0] || null;
  };

  const syncBtn = () => {
    if (!S.btn) return;
    S.btn.classList.toggle('pip-on', document.pictureInPictureElement === S.video);
  };

  const mkBtn = () => {
    if (S.btn) return;
    const b = document.createElement('div');
    b.className = 'ytpip-btn';
    b.title = 'Toggle Picture-in-Picture (yt-pip)';
    b.addEventListener('click', async (e) => {
      e.stopPropagation();
      const v = S.video || pickVideo(); if (!v) return;
      v.removeAttribute('disablePictureInPicture');
      try {
        if (document.pictureInPictureElement === v) {
          await document.exitPictureInPicture();
        } else if (document.pictureInPictureElement && document.pictureInPictureElement !== v) {
          await document.exitPictureInPicture();
          await v.requestPictureInPicture();
        } else {
          await v.requestPictureInPicture();
        }
      } catch(e2){ console.warn('yt-pip toggle error:', e2); }
      syncBtn();
    });
    document.addEventListener('enterpictureinpicture', syncBtn);
    document.addEventListener('leavepictureinpicture', syncBtn);
    S.btn = b;
  };

  const positionOnVideo = () => {
    if (!S.btn || !S.btn.classList.contains('ytpip-fixed')) return;
    const v = S.video || pickVideo(); if (!v) return;
    const r = v.getBoundingClientRect();
    S.btn.style.top = Math.max(12, r.top+12)+'px';
    S.btn.style.left = Math.max(12, r.right-12-36)+'px';
  };

  const detach = () => {
    if (S.btn?.parentNode) S.btn.parentNode.removeChild(S.btn);
    S.container = null;
  };

  const attach = () => {
    const v = pickVideo();
    if (!v) { detach(); return; }
    S.video = v; mkBtn();

    let container = v.closest('#movie_player') || v.closest('ytd-player') || v.parentElement || document.body;
    if (S.container !== container) {
      detach(); S.container = container; container.appendChild(S.btn);
      if (container === document.body) {
        S.btn.classList.add('ytpip-fixed'); positionOnVideo();
      } else {
        S.btn.classList.remove('ytpip-fixed');
        if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
        S.btn.style.top = '12px'; S.btn.style.right = '12px'; S.btn.style.left = '';
      }
    }
    S.btn.style.zIndex = '999999';
    syncBtn();
  };

  const obs = new MutationObserver(() => {
    if (S.lastUrl !== location.href) {
      S.lastUrl = location.href; detach(); setTimeout(attach, 300); return;
    }
    attach(); positionOnVideo();
  });
  obs.observe(document.documentElement, { childList:true, subtree:true });

  window.addEventListener('resize', positionOnVideo, { passive:true });
  window.addEventListener('scroll', positionOnVideo, { passive:true });

  const start = () => setTimeout(attach, 300);
  if (document.readyState === 'complete' || document.readyState === 'interactive') start();
  else window.addEventListener('DOMContentLoaded', start, { once:true });
})();
