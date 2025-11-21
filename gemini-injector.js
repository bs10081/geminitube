// GeminiTube - Gemini Page Automation
// Automatically fills prompts and extracts responses from Gemini web interface

(function() {
  'use strict';

  console.log('[GeminiTube] Injector loaded on Gemini page');

  let isWaitingForResponse = false;
  let responseObserver = null;

  // Listen for messages from background script
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'fillAndSubmit') {
      fillAndSubmitPrompt(request.prompt);
      sendResponse({ success: true });
    }
    return true;
  });

  /**
   * Fill the Gemini input and submit, then wait for response
   */
  async function fillAndSubmitPrompt(prompt) {
    try {
      console.log('[GeminiTube] Filling prompt...');

      // Wait for Gemini to be ready
      await waitForGeminiReady();

      // Find and fill the input box
      const inputBox = await findInputBox();
      if (!inputBox) {
        sendError('無法找到 Gemini 輸入框');
        return;
      }

      // Fill the input
      await fillInput(inputBox, prompt);

      // Wait a bit for UI to update
      await wait(500);

      // Submit the prompt
      const submitted = await submitPrompt();
      if (!submitted) {
        sendError('無法提交請求');
        return;
      }

      console.log('[GeminiTube] Prompt submitted, waiting for response...');

      // Start watching for response
      await waitForResponse();

    } catch (error) {
      console.error('[GeminiTube] Error:', error);
      sendError(error.message);
    }
  }

  /**
   * Wait for Gemini interface to be ready
   */
  function waitForGeminiReady() {
    return new Promise((resolve) => {
      if (document.readyState === 'complete') {
        setTimeout(resolve, 2000); // Wait for dynamic content
        return;
      }

      window.addEventListener('load', () => {
        setTimeout(resolve, 2000);
      });
    });
  }

  /**
   * Find the Gemini input box
   */
  async function findInputBox() {
    // Try multiple times with different selectors
    for (let attempt = 0; attempt < 30; attempt++) {
      const selectors = [
        'rich-textarea[placeholder*="Enter"]',
        'rich-textarea[placeholder*="輸入"]',
        'rich-textarea',
        'div[contenteditable="true"][role="textbox"]',
        'div[contenteditable="true"]',
        '[role="textbox"]',
        'textarea',
        '.ql-editor'
      ];

      for (const selector of selectors) {
        const elements = document.querySelectorAll(selector);
        for (const element of elements) {
          if (isVisible(element) && !element.disabled) {
            console.log('[GeminiTube] Found input box:', selector);
            return element;
          }
        }
      }

      await wait(500);
    }

    return null;
  }

  /**
   * Check if element is visible
   */
  function isVisible(element) {
    if (!element) return false;
    const style = window.getComputedStyle(element);
    return style.display !== 'none' &&
           style.visibility !== 'hidden' &&
           style.opacity !== '0' &&
           element.offsetWidth > 0 &&
           element.offsetHeight > 0;
  }

  /**
   * Fill the input box
   */
  async function fillInput(inputBox, text) {
    // Focus the input
    inputBox.focus();
    inputBox.click();
    await wait(300);

    // Clear existing content
    if (inputBox.tagName === 'TEXTAREA' || inputBox.tagName === 'INPUT') {
      inputBox.value = '';
    } else if (inputBox.contentEditable === 'true') {
      inputBox.textContent = '';
      inputBox.innerHTML = '';
    }

    await wait(200);

    // Set the text
    if (inputBox.tagName === 'TEXTAREA' || inputBox.tagName === 'INPUT') {
      inputBox.value = text;
      inputBox.dispatchEvent(new Event('input', { bubbles: true }));
      inputBox.dispatchEvent(new Event('change', { bubbles: true }));
    } else if (inputBox.contentEditable === 'true') {
      // For contentEditable, use paste event for better compatibility
      inputBox.textContent = text;
      inputBox.dispatchEvent(new Event('input', { bubbles: true }));
    }

    // Trigger keyboard events
    inputBox.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'a' }));
    inputBox.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, key: 'a' }));

    await wait(300);
  }

  /**
   * Submit the prompt
   */
  async function submitPrompt() {
    // Try to find and click the send button
    const buttonSelectors = [
      'button[aria-label*="Send"]',
      'button[aria-label*="送出"]',
      'button[aria-label*="傳送"]',
      'button[type="submit"]',
      'button.send-button',
      '[data-test-id="send-button"]',
      'button[mattooltip*="Send"]'
    ];

    for (const selector of buttonSelectors) {
      const buttons = document.querySelectorAll(selector);
      for (const button of buttons) {
        if (isVisible(button) && !button.disabled) {
          console.log('[GeminiTube] Clicking send button:', selector);
          button.click();
          return true;
        }
      }
    }

    // Fallback: try to press Enter
    const inputBox = await findInputBox();
    if (inputBox) {
      inputBox.dispatchEvent(new KeyboardEvent('keydown', {
        bubbles: true,
        key: 'Enter',
        code: 'Enter',
        keyCode: 13
      }));
      return true;
    }

    return false;
  }

  /**
   * Wait for and extract Gemini's response
   */
  async function waitForResponse() {
    return new Promise((resolve) => {
      let checkCount = 0;
      const maxChecks = 360; // 3 minutes max (360 * 500ms)

      const checkInterval = setInterval(async () => {
        checkCount++;

        // Timeout after max checks
        if (checkCount > maxChecks) {
          clearInterval(checkInterval);
          sendError('等待回應超時');
          resolve();
          return;
        }

        // Try to find response
        const response = extractResponse();

        if (response && response.trim().length > 50) { // Ensure we have substantial content
          clearInterval(checkInterval);
          console.log('[GeminiTube] Response extracted, length:', response.length);
          sendResponse(response);
          resolve();
        }

      }, 500); // Check every 500ms
    });
  }

  /**
   * Extract Gemini's response from the page
   */
  function extractResponse() {
    // Gemini shows responses in message containers
    // We need to find the latest AI response

    const selectors = [
      // Try various selectors for Gemini's response containers
      '[data-test-id="model-response"]',
      '.model-response-text',
      '.message-content',
      '[class*="response"]',
      '[class*="message"][class*="model"]',
      '.markdown-content',
      // Fallback: look for any recent message containers
      '[role="presentation"]',
      'message-content'
    ];

    // Also try to find by structure
    const allText = [];

    // Method 1: Find specific response containers
    for (const selector of selectors) {
      const elements = document.querySelectorAll(selector);
      if (elements.length > 0) {
        // Get the last one (most recent)
        const lastElement = elements[elements.length - 1];
        const text = lastElement.innerText || lastElement.textContent;
        if (text && text.trim().length > 50) {
          return text.trim();
        }
      }
    }

    // Method 2: Find message bubbles/containers
    const messageBubbles = document.querySelectorAll('[class*="message"], [class*="response"], [class*="bubble"]');
    for (let i = messageBubbles.length - 1; i >= 0; i--) {
      const bubble = messageBubbles[i];
      // Skip user messages (usually on right or have user indicators)
      if (bubble.textContent && bubble.textContent.trim().length > 100) {
        const text = bubble.innerText || bubble.textContent;
        // Check if this looks like a response (not the user's prompt)
        if (!text.includes('https://www.youtube.com')) {
          return text.trim();
        }
      }
    }

    // Method 3: Find markdown or formatted content
    const markdownElements = document.querySelectorAll('[class*="markdown"], pre, code');
    if (markdownElements.length > 0) {
      let combined = '';
      markdownElements.forEach(el => {
        combined += (el.innerText || el.textContent) + '\n';
      });
      if (combined.trim().length > 50) {
        return combined.trim();
      }
    }

    return null;
  }

  /**
   * Send response back to background script
   */
  function sendResponse(response) {
    chrome.runtime.sendMessage({
      action: 'geminiResponse',
      response: response
    });
  }

  /**
   * Send error back to background script
   */
  function sendError(errorMessage) {
    chrome.runtime.sendMessage({
      action: 'geminiResponse',
      error: errorMessage
    });
  }

  /**
   * Utility: wait
   */
  function wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

})();
