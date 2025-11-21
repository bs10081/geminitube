// GeminiTube Side Panel Script

class GeminiTubeSidePanel {
  constructor() {
    this.currentModel = 'gemini-1.5-flash';
    this.currentVideoUrl = null;
    this.currentVideoTitle = null;
    this.isProcessing = false;
    this.lastResult = '';

    this.init();
  }

  init() {
    this.setupEventListeners();
    this.listenForVideoChanges();
  }

  setupEventListeners() {
    // Model selection buttons
    const modelBtns = document.querySelectorAll('.model-btn');
    modelBtns.forEach(btn => {
      btn.addEventListener('click', () => this.selectModel(btn));
    });

    // Action buttons
    const actionBtns = document.querySelectorAll('.action-btn');
    actionBtns.forEach(btn => {
      btn.addEventListener('click', () => this.executeAction(btn.dataset.action));
    });

    // Copy button
    const copyBtn = document.getElementById('copyBtn');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => this.copyResult());
    }
  }

  selectModel(btn) {
    // Remove active class from all buttons
    document.querySelectorAll('.model-btn').forEach(b => {
      b.classList.remove('active');
    });

    // Add active class to clicked button
    btn.classList.add('active');

    // Update current model
    this.currentModel = btn.dataset.model;
  }

  async listenForVideoChanges() {
    // Listen for messages from content script about current video
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      if (request.action === 'videoChanged') {
        this.currentVideoUrl = request.videoUrl;
        this.currentVideoTitle = request.videoTitle;
        this.updateVideoInfo();
      }
    });

    // Get current video on load
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.url && tab.url.includes('youtube.com/watch')) {
      // Request video info from content script
      chrome.tabs.sendMessage(tab.id, { action: 'getVideoInfo' }, (response) => {
        if (response && response.videoUrl) {
          this.currentVideoUrl = response.videoUrl;
          this.currentVideoTitle = response.videoTitle;
          this.updateVideoInfo();
        }
      });
    }
  }

  updateVideoInfo() {
    // Update UI to show current video (optional)
    // Could add a video info section to the UI
  }

  async executeAction(action) {
    if (this.isProcessing) return;

    // Check if we have a video URL
    if (!this.currentVideoUrl) {
      this.showError('請先開啟一個 YouTube 影片', '在 YouTube 影片頁面使用此功能');
      return;
    }

    // Generate prompt
    const prompt = await this.generatePrompt(action);
    if (!prompt) return; // User cancelled

    // Show loading state
    this.showLoading('正在分析影片...');
    this.isProcessing = true;

    // Disable action buttons
    this.setActionButtonsState(true);

    try {
      // Call Gemini API via background script
      const result = await this.callGeminiAPI(this.currentVideoUrl, prompt);

      // Show result
      this.showResult(result);
      this.lastResult = result;

    } catch (error) {
      console.error('Analysis error:', error);
      this.showError('分析失敗', error.message);
    } finally {
      this.isProcessing = false;
      this.setActionButtonsState(false);
    }
  }

  async generatePrompt(action) {
    const prompts = {
      summarize: `請詳細分析這部 YouTube 影片並提供完整的總結。

請包含以下內容：
1. **影片概覽**：影片的核心主題和主要內容
2. **重點整理**：按照影片流程組織的主要觀點（至少 3-5 個重點）
3. **關鍵洞察**：影片中最重要的見解或結論
4. **視覺元素**：如果影片中有重要的圖表、示範或視覺內容，請描述它們

請使用繁體中文回答，並使用 Markdown 格式。`,

      extract: `請從這部 YouTube 影片中提取 5-8 個關鍵要點。

對於每個要點：
- 清楚簡潔地總結（1-2 句話）
- 如果可能，標註出現的大約時間點
- 用 **粗體** 標示重要術語

請使用繁體中文回答，並使用 Markdown 格式。`,

      moments: `請找出這部 YouTube 影片中最有趣的 5-10 個時刻。

尋找以下類型的時刻：
- 解釋重要概念的地方
- 分享關鍵見解的地方
- 給出精彩範例的地方
- 出現關鍵轉折的地方
- 有趣的視覺展示或演示

對於每個時刻，請提供：
- 大約時間點（如果能判斷）
- 簡短描述（1 句話）
- 為什麼這個時刻很重要或有趣

請使用繁體中文回答，並使用 Markdown 格式。`,

      visual: `請專注於這部 YouTube 影片的視覺內容進行深入分析。

請描述和分析：
1. **畫面風格**：影片的整體視覺風格、色調、製作品質
2. **重要視覺元素**：圖表、圖形、文字、示範、產品展示、動畫等
3. **視覺資訊**：從畫面中可以看到但可能沒有口述的重要資訊
4. **場景變化**：主要場景或視覺段落的轉換和結構
5. **視覺亮點**：特別值得注意或令人印象深刻的視覺時刻
6. **人物和動作**：如果有人物出現，描述他們的動作和互動

這種分析特別適合沒有字幕、教學影片、產品展示或視覺內容豐富的影片。

請使用繁體中文回答，並使用 Markdown 格式。`,
    };

    if (action === 'custom') {
      const customPrompt = prompt('請輸入您的自訂提示詞：');
      if (!customPrompt) return null;
      return customPrompt;
    }

    return prompts[action] || prompts.summarize;
  }

  async callGeminiAPI(videoUrl, prompt) {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage(
        {
          action: 'analyzeVideo',
          videoUrl: videoUrl,
          prompt: prompt,
          model: this.currentModel
        },
        (response) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
            return;
          }

          if (response.success) {
            resolve(response.result);
          } else {
            reject(new Error(response.error || 'Unknown error'));
          }
        }
      );
    });
  }

  showLoading(message) {
    const resultContent = document.getElementById('resultContent');
    resultContent.innerHTML = `
      <div class="loading-state">
        <div class="spinner"></div>
        <div class="loading-text">${message}</div>
      </div>
    `;

    // Hide copy button
    document.getElementById('copyBtn').style.display = 'none';
  }

  showResult(result) {
    const resultContent = document.getElementById('resultContent');

    // Convert markdown to HTML (basic conversion)
    const formattedResult = this.formatMarkdown(result);

    resultContent.innerHTML = `
      <div class="result-text">${formattedResult}</div>
    `;

    // Show copy button
    document.getElementById('copyBtn').style.display = 'flex';

    // Scroll to top
    resultContent.scrollTop = 0;
  }

  showError(title, message) {
    const resultContent = document.getElementById('resultContent');
    resultContent.innerHTML = `
      <div class="error-state">
        <div class="error-icon">⚠️</div>
        <div class="error-text">${title}</div>
        <div class="error-detail">${message}</div>
      </div>
    `;

    // Hide copy button
    document.getElementById('copyBtn').style.display = 'none';
  }

  showEmptyState(title, message) {
    const resultContent = document.getElementById('resultContent');
    resultContent.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🎬</div>
        <div class="empty-text">${title}</div>
        <div class="empty-hint">${message}</div>
      </div>
    `;

    // Hide copy button
    document.getElementById('copyBtn').style.display = 'none';
  }

  setActionButtonsState(disabled) {
    const actionBtns = document.querySelectorAll('.action-btn');
    actionBtns.forEach(btn => {
      btn.disabled = disabled;
    });
  }

  formatMarkdown(text) {
    // Basic markdown to HTML conversion
    let html = text
      // Headers
      .replace(/^### (.*$)/gim, '<h3>$1</h3>')
      .replace(/^## (.*$)/gim, '<h2>$1</h2>')
      .replace(/^# (.*$)/gim, '<h1>$1</h1>')
      // Bold
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      // Lists
      .replace(/^\- (.*$)/gim, '<li>$1</li>')
      .replace(/^\* (.*$)/gim, '<li>$1</li>')
      // Line breaks
      .replace(/\n\n/g, '</p><p>')
      .replace(/\n/g, '<br>');

    // Wrap list items in ul
    html = html.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');

    // Wrap in paragraphs
    if (!html.startsWith('<h') && !html.startsWith('<ul')) {
      html = '<p>' + html + '</p>';
    }

    return html;
  }

  async copyResult() {
    try {
      await navigator.clipboard.writeText(this.lastResult);

      // Show feedback
      const copyBtn = document.getElementById('copyBtn');
      const originalHTML = copyBtn.innerHTML;
      copyBtn.innerHTML = '<span class="copy-icon">✓</span>';

      setTimeout(() => {
        copyBtn.innerHTML = originalHTML;
      }, 2000);

    } catch (error) {
      console.error('Copy failed:', error);
    }
  }
}

// Initialize
const geminiTube = new GeminiTubeSidePanel();
