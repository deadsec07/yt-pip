// MV3 service worker: toolbar icon click -> inject PiP toggle into active tab
chrome.action.onClicked.addListener(async (tab) => {
  try {
    if (!tab?.id) return;

    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      world: "MAIN", // run in page context to avoid weird DOM API issues
      func: () => {
        // Find largest visible <video>
        const pickVideo = () => {
          const vids = Array.from(document.querySelectorAll('video')).filter(v => {
            const r = v.getBoundingClientRect();
            return r.width > 100 && r.height > 80 && r.bottom > 0 && r.right > 0;
          });
          vids.sort((a, b) => (b.clientWidth * b.clientHeight) - (a.clientWidth * a.clientHeight));
          return vids[0] || null;
        };

        (async () => {
          const v = pickVideo();
          if (!v) { console.warn('yt-pip: no video found'); return; }

          // Some sites set this attribute; remove to allow PiP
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
          } catch (err) {
            // If user activation is required and Chrome blocks it, show a tiny tip
            console.warn('yt-pip injected error:', err);
            if (!document.querySelector('.ytpip-tip')) {
              const tip = document.createElement('div');
              tip.className = 'ytpip-tip';
              tip.textContent = 'Click the PiP button on the video (yt-pip)';
              Object.assign(tip.style, {
                position: 'fixed',
                top: '16px',
                right: '16px',
                padding: '8px 10px',
                borderRadius: '10px',
                background: 'rgba(0,0,0,0.75)',
                color: '#fff',
                font: '13px/1.2 system-ui, Arial',
                zIndex: 2147483647
              });
              document.body.appendChild(tip);
              setTimeout(() => tip.remove(), 2500);
            }
          }
        })();
      }
    });
  } catch (e) {
    // View via chrome://extensions → Inspect service worker
    console.error('yt-pip SW error:', e);
  }
});
