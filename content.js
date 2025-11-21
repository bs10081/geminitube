// GeminiTube Content Script - Runs on YouTube pages
// Monitors current video and provides video info to side panel

(function() {
  'use strict';

  let currentVideoId = null;

  // Monitor for video changes
  function monitorVideo() {
    const checkVideo = () => {
      const videoId = getVideoId();

      if (videoId && videoId !== currentVideoId) {
        currentVideoId = videoId;
        notifyVideoChange();
      }
    };

    // Check immediately
    checkVideo();

    // Check periodically
    setInterval(checkVideo, 2000);

    // Watch for URL changes (YouTube is an SPA)
    let lastUrl = location.href;
    new MutationObserver(() => {
      const url = location.href;
      if (url !== lastUrl) {
        lastUrl = url;
        checkVideo();
      }
    }).observe(document, { subtree: true, childList: true });
  }

  // Get current video ID from URL
  function getVideoId() {
    const params = new URLSearchParams(window.location.search);
    return params.get('v');
  }

  // Get current video title
  function getVideoTitle() {
    const titleElement = document.querySelector('h1.ytd-video-primary-info-renderer, h1.style-scope.ytd-watch-metadata yt-formatted-string');
    return titleElement ? titleElement.textContent.trim() : 'Unknown Video';
  }

  // Get current video URL
  function getVideoUrl() {
    return window.location.href;
  }

  // Notify side panel about video change
  function notifyVideoChange() {
    chrome.runtime.sendMessage({
      action: 'videoChanged',
      videoUrl: getVideoUrl(),
      videoTitle: getVideoTitle(),
      videoId: currentVideoId
    }, () => {
      // Ignore errors if side panel is not open
      if (chrome.runtime.lastError) {
        // Silent ignore
      }
    });
  }

  // Listen for requests from side panel
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'getVideoInfo') {
      const videoId = getVideoId();
      if (videoId) {
        sendResponse({
          videoUrl: getVideoUrl(),
          videoTitle: getVideoTitle(),
          videoId: videoId
        });
      } else {
        sendResponse({ error: 'No video playing' });
      }
    }
    return false;
  });

  // Start monitoring when on a video page
  if (window.location.pathname === '/watch') {
    monitorVideo();
  }

  console.log('[GeminiTube] Content script loaded on YouTube');
})();
