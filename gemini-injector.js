// GeminiTube - Gemini Page Injector
// Automatically fills YouTube video link and prompt into Gemini web interface

(function() {
  'use strict';

  // Listen for messages from background script
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'fillGemini') {
      fillGeminiPrompt(request.videoUrl, request.prompt, request.autoSubmit);
      sendResponse({ success: true });
    }
    return true;
  });

  /**
   * Fill the Gemini input box with YouTube URL and prompt
   * @param {string} videoUrl - YouTube video URL
   * @param {string} prompt - Analysis prompt
   * @param {boolean} autoSubmit - Whether to auto-submit (default: false)
   */
  async function fillGeminiPrompt(videoUrl, prompt, autoSubmit = false) {
    try {
      // Wait for Gemini page to fully load
      await waitForGeminiReady();

      // Construct the full prompt with YouTube URL
      const fullPrompt = `${videoUrl}\n\n${prompt}`;

      // Find and fill the input box
      const inputBox = await findInputBox();
      if (!inputBox) {
        showNotification('無法找到 Gemini 輸入框，請手動貼上內容');
        copyToClipboard(fullPrompt);
        return;
      }

      // Fill the input
      await fillInput(inputBox, fullPrompt);

      // Show notification
      showNotification('已自動填入 YouTube 連結和分析提示詞！');

      // Auto-submit if requested
      if (autoSubmit) {
        setTimeout(() => {
          submitPrompt();
        }, 1000);
      }

    } catch (error) {
      console.error('GeminiTube injection error:', error);
      showNotification('自動填入失敗，內容已複製到剪貼簿');
      copyToClipboard(`${videoUrl}\n\n${prompt}`);
    }
  }

  /**
   * Wait for Gemini interface to be ready
   */
  function waitForGeminiReady() {
    return new Promise((resolve) => {
      // Check if already loaded
      if (document.readyState === 'complete') {
        setTimeout(resolve, 1000); // Wait a bit more for dynamic content
        return;
      }

      // Wait for load event
      window.addEventListener('load', () => {
        setTimeout(resolve, 1000);
      });
    });
  }

  /**
   * Find the Gemini input box
   * Gemini's UI may change, so we try multiple selectors
   */
  async function findInputBox() {
    // Wait up to 10 seconds for input box to appear
    for (let i = 0; i < 20; i++) {
      // Try various possible selectors for Gemini input
      const selectors = [
        'rich-textarea[placeholder*="Enter"]',
        'rich-textarea',
        'div[contenteditable="true"]',
        'textarea[placeholder*="Enter"]',
        'textarea',
        '[role="textbox"]',
        '.ql-editor',
        '.input-area textarea',
        '.input-area [contenteditable]'
      ];

      for (const selector of selectors) {
        const element = document.querySelector(selector);
        if (element && isVisible(element)) {
          return element;
        }
      }

      // Wait 500ms before trying again
      await new Promise(resolve => setTimeout(resolve, 500));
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
           style.opacity !== '0';
  }

  /**
   * Fill the input box
   */
  async function fillInput(inputBox, text) {
    // Focus the input
    inputBox.focus();
    await new Promise(resolve => setTimeout(resolve, 200));

    // Try different methods depending on input type
    if (inputBox.tagName === 'TEXTAREA' || inputBox.tagName === 'INPUT') {
      // Standard input/textarea
      inputBox.value = text;
      inputBox.dispatchEvent(new Event('input', { bubbles: true }));
      inputBox.dispatchEvent(new Event('change', { bubbles: true }));
    } else if (inputBox.contentEditable === 'true') {
      // ContentEditable div
      inputBox.textContent = text;
      inputBox.dispatchEvent(new Event('input', { bubbles: true }));
      inputBox.dispatchEvent(new Event('change', { bubbles: true }));
    }

    // Trigger additional events that Gemini might be listening to
    inputBox.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true }));
    inputBox.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
  }

  /**
   * Submit the prompt (click the send button)
   */
  function submitPrompt() {
    // Try to find and click the submit button
    const buttonSelectors = [
      'button[aria-label*="Send"]',
      'button[aria-label*="送出"]',
      'button[type="submit"]',
      '.send-button',
      '[data-test-id="send-button"]'
    ];

    for (const selector of buttonSelectors) {
      const button = document.querySelector(selector);
      if (button && isVisible(button) && !button.disabled) {
        button.click();
        return;
      }
    }

    console.warn('Could not find submit button');
  }

  /**
   * Copy text to clipboard as fallback
   */
  function copyToClipboard(text) {
    // Try modern clipboard API first
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(err => {
        console.error('Clipboard write failed:', err);
        fallbackCopy(text);
      });
    } else {
      fallbackCopy(text);
    }
  }

  /**
   * Fallback clipboard copy method
   */
  function fallbackCopy(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();

    try {
      document.execCommand('copy');
    } catch (err) {
      console.error('Fallback copy failed:', err);
    }

    document.body.removeChild(textarea);
  }

  /**
   * Show a notification banner at the top of the page
   */
  function showNotification(message) {
    // Remove existing notification if any
    const existing = document.getElementById('geminitube-notification');
    if (existing) {
      existing.remove();
    }

    // Create notification element
    const notification = document.createElement('div');
    notification.id = 'geminitube-notification';
    notification.textContent = message;
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      background: #000;
      color: #fff;
      padding: 16px 24px;
      border-radius: 8px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      font-size: 14px;
      font-weight: 500;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      z-index: 10000;
      animation: slideDown 0.3s ease-out;
    `;

    // Add animation
    const style = document.createElement('style');
    style.textContent = `
      @keyframes slideDown {
        from {
          opacity: 0;
          transform: translateX(-50%) translateY(-20px);
        }
        to {
          opacity: 1;
          transform: translateX(-50%) translateY(0);
        }
      }
    `;
    document.head.appendChild(style);

    // Add to page
    document.body.appendChild(notification);

    // Auto-remove after 4 seconds
    setTimeout(() => {
      notification.style.animation = 'slideDown 0.3s ease-out reverse';
      setTimeout(() => notification.remove(), 300);
    }, 4000);
  }

  console.log('GeminiTube injector loaded on Gemini page');
})();
