// GeminiTube Background Service Worker
// Manages Gemini web interface automation in background

let geminiTabId = null;
let currentAnalysisCallback = null;
let analysisTimeout = null;

// Handle messages from side panel and content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'analyzeVideo') {
    handleVideoAnalysis(request.videoUrl, request.prompt)
      .then(result => sendResponse({ success: true, result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Keep channel open for async response
  }

  if (request.action === 'geminiResponse') {
    // Response from Gemini content script
    handleGeminiResponse(request.response, request.error);
    sendResponse({ success: true });
    return false;
  }

  if (request.action === 'getVideoInfo') {
    // Forward to active tab
    forwardToActiveTab(request, sendResponse);
    return true;
  }
});

/**
 * Handle video analysis request
 */
async function handleVideoAnalysis(videoUrl, prompt) {
  return new Promise(async (resolve, reject) => {
    // Store callback for when we get the response
    currentAnalysisCallback = { resolve, reject };

    // Set timeout (3 minutes)
    analysisTimeout = setTimeout(() => {
      if (currentAnalysisCallback) {
        currentAnalysisCallback.reject(new Error('分析超時，請稍後再試'));
        currentAnalysisCallback = null;
      }
    }, 180000);

    try {
      // Create or reuse Gemini tab
      await setupGeminiTab();

      // Wait a bit for tab to be ready
      await wait(2000);

      // Send prompt to Gemini
      await sendPromptToGemini(videoUrl, prompt);

    } catch (error) {
      clearTimeout(analysisTimeout);
      currentAnalysisCallback = null;
      reject(error);
    }
  });
}

/**
 * Setup Gemini tab (hidden in background)
 */
async function setupGeminiTab() {
  try {
    // Check if existing tab is still valid
    if (geminiTabId) {
      try {
        const tab = await chrome.tabs.get(geminiTabId);
        if (tab && tab.url && tab.url.includes('gemini.google.com')) {
          // Tab exists, reload it for clean state
          await chrome.tabs.reload(geminiTabId);
          await waitForTabLoad(geminiTabId);
          return;
        }
      } catch (e) {
        // Tab doesn't exist anymore
        geminiTabId = null;
      }
    }

    // Create new Gemini tab (in background)
    const tab = await chrome.tabs.create({
      url: 'https://gemini.google.com/app',
      active: false // Don't switch to this tab
    });

    geminiTabId = tab.id;

    // Wait for tab to load
    await waitForTabLoad(geminiTabId);

  } catch (error) {
    console.error('Failed to setup Gemini tab:', error);
    throw new Error('無法打開 Gemini 頁面');
  }
}

/**
 * Send prompt to Gemini tab
 */
async function sendPromptToGemini(videoUrl, prompt) {
  if (!geminiTabId) {
    throw new Error('Gemini tab not ready');
  }

  try {
    // Construct full prompt with video URL
    const fullPrompt = `${videoUrl}\n\n${prompt}`;

    // Send to Gemini content script
    await chrome.tabs.sendMessage(geminiTabId, {
      action: 'fillAndSubmit',
      prompt: fullPrompt
    });

  } catch (error) {
    console.error('Failed to send prompt:', error);
    throw new Error('無法向 Gemini 發送請求');
  }
}

/**
 * Handle response from Gemini
 */
function handleGeminiResponse(response, error) {
  // Clear timeout
  if (analysisTimeout) {
    clearTimeout(analysisTimeout);
    analysisTimeout = null;
  }

  // Call callback
  if (currentAnalysisCallback) {
    if (error) {
      currentAnalysisCallback.reject(new Error(error));
    } else {
      currentAnalysisCallback.resolve(response);
    }
    currentAnalysisCallback = null;
  }
}

/**
 * Wait for tab to finish loading
 */
function waitForTabLoad(tabId) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error('Tab load timeout'));
    }, 30000);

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

/**
 * Forward message to active tab
 */
async function forwardToActiveTab(message, sendResponse) {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab) {
      chrome.tabs.sendMessage(tab.id, message, sendResponse);
    } else {
      sendResponse({ error: 'No active tab' });
    }
  } catch (error) {
    sendResponse({ error: error.message });
  }
}

/**
 * Utility: wait
 */
function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Handle extension installation
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('GeminiTube installed! Uses Gemini web interface.');
  }

  if (details.reason === 'update') {
    console.log('GeminiTube updated to version 2.0');
  }
});

// Clean up when tab is closed
chrome.tabs.onRemoved.addListener((tabId) => {
  if (tabId === geminiTabId) {
    geminiTabId = null;
  }
});

// Handle action button click (open side panel)
chrome.action.onClicked.addListener((tab) => {
  chrome.sidePanel.open({ windowId: tab.windowId });
});
