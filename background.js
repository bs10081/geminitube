// GeminiTube Background Service Worker
// Handles opening Gemini web interface with YouTube video analysis

// Handle messages from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'openGemini') {
    openGeminiWithVideo(request.videoUrl, request.prompt, request.autoSubmit)
      .then(result => sendResponse({ success: true, ...result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Keep channel open for async response
  }
});

/**
 * Open Gemini web interface and fill in the video URL and prompt
 * @param {string} videoUrl - YouTube video URL
 * @param {string} prompt - Analysis prompt
 * @param {boolean} autoSubmit - Whether to auto-submit the prompt
 */
async function openGeminiWithVideo(videoUrl, prompt, autoSubmit = false) {
  try {
    // Check if there's already a Gemini tab open
    const tabs = await chrome.tabs.query({ url: 'https://gemini.google.com/*' });

    let geminiTab;

    if (tabs.length > 0) {
      // Reuse existing Gemini tab
      geminiTab = tabs[0];

      // Focus the existing tab
      await chrome.tabs.update(geminiTab.id, { active: true });
      await chrome.windows.update(geminiTab.windowId, { focused: true });

      // Reload the tab to ensure clean state
      await chrome.tabs.reload(geminiTab.id);

    } else {
      // Create a new Gemini tab
      geminiTab = await chrome.tabs.create({
        url: 'https://gemini.google.com/app',
        active: true
      });
    }

    // Wait for the tab to load
    await waitForTabLoad(geminiTab.id);

    // Send message to the Gemini tab to fill in the content
    await new Promise((resolve) => setTimeout(resolve, 2000)); // Extra wait for page initialization

    await chrome.tabs.sendMessage(geminiTab.id, {
      action: 'fillGemini',
      videoUrl: videoUrl,
      prompt: prompt,
      autoSubmit: autoSubmit
    });

    return {
      tabId: geminiTab.id,
      message: 'Gemini tab opened successfully'
    };

  } catch (error) {
    console.error('Error opening Gemini:', error);
    throw new Error('Failed to open Gemini tab: ' + error.message);
  }
}

/**
 * Wait for a tab to finish loading
 * @param {number} tabId - Tab ID to wait for
 */
function waitForTabLoad(tabId) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error('Tab load timeout'));
    }, 30000); // 30 second timeout

    function checkStatus() {
      chrome.tabs.get(tabId, (tab) => {
        if (chrome.runtime.lastError) {
          clearTimeout(timeout);
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }

        if (tab.status === 'complete') {
          clearTimeout(timeout);
          resolve();
        } else {
          setTimeout(checkStatus, 100);
        }
      });
    }

    checkStatus();
  });
}

// Extension installation
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    // Show welcome message
    console.log('GeminiTube installed! No API key needed - uses Gemini web interface.');
  }

  if (details.reason === 'update') {
    console.log('GeminiTube updated to use Gemini web interface.');
  }
});

// Handle tab updates to detect when Gemini page is ready
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  // Log when Gemini pages finish loading for debugging
  if (changeInfo.status === 'complete' && tab.url && tab.url.includes('gemini.google.com')) {
    console.log('Gemini page loaded:', tabId);
  }
});
