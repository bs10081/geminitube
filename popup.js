// GeminiTube Popup

document.getElementById('openOptions').addEventListener('click', () => {
  chrome.runtime.openOptionsPage();
});

document.getElementById('openGuide').addEventListener('click', () => {
  chrome.tabs.create({
    url: 'https://github.com/bs10081/geminitube#readme'
  });
});

// Check if on YouTube and show appropriate message
chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  const currentTab = tabs[0];
  if (currentTab && currentTab.url && currentTab.url.includes('youtube.com/watch')) {
    document.querySelector('.info').textContent =
      'You are on a YouTube video! Click the ▶ button on the page to analyze this video.';
  }
});
