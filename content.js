// GeminiTube Content Script - Injects sidebar into YouTube pages

class GeminiTubeSidebar {
  constructor() {
    this.sidebar = null;
    this.toggle = null;
    this.isVisible = false;
    this.isProcessing = false;
    this.init();
  }

  init() {
    // Wait for YouTube to load
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.createUI());
    } else {
      this.createUI();
    }
  }

  createUI() {
    // Create toggle button
    this.createToggleButton();

    // Create sidebar
    this.createSidebar();

    // Setup event listeners
    this.setupEventListeners();
  }

  createToggleButton() {
    this.toggle = document.createElement('div');
    this.toggle.id = 'geminitube-toggle';
    this.toggle.innerHTML = '▶';
    this.toggle.title = 'Open GeminiTube';
    document.body.appendChild(this.toggle);
  }

  createSidebar() {
    this.sidebar = document.createElement('div');
    this.sidebar.id = 'geminitube-sidebar';
    this.sidebar.innerHTML = `
      <div class="gt-header">
        <div class="gt-title">GeminiTube</div>
        <button class="gt-close-btn" aria-label="Close">×</button>
      </div>

      <div class="gt-info-box">
        <div class="gt-info-text">
          此擴充功能會在 Gemini 網頁版中開啟影片分析。Gemini 可以直接觀看 YouTube 影片，即使沒有字幕也能進行視覺分析。
        </div>
      </div>

      <div class="gt-actions">
        <button class="gt-action-btn" data-action="summarize">
          <span class="gt-action-icon">▶</span>
          <span class="gt-action-text">總結這部影片</span>
        </button>
        <button class="gt-action-btn" data-action="extract">
          <span class="gt-action-icon">▶</span>
          <span class="gt-action-text">提取關鍵要點</span>
        </button>
        <button class="gt-action-btn" data-action="moments">
          <span class="gt-action-icon">▶</span>
          <span class="gt-action-text">找出有趣時刻</span>
        </button>
        <button class="gt-action-btn" data-action="visual">
          <span class="gt-action-icon">▶</span>
          <span class="gt-action-text">視覺內容分析</span>
        </button>
        <button class="gt-action-btn" data-action="custom">
          <span class="gt-action-icon">▶</span>
          <span class="gt-action-text">自訂提示詞...</span>
        </button>
      </div>

      <div class="gt-content">
        <div class="gt-empty-state">
          <div class="gt-empty-icon">▶</div>
          <div class="gt-empty-text">選擇上方的動作以在 Gemini 中分析此 YouTube 影片</div>
          <div class="gt-empty-hint">點擊任一按鈕將開啟 Gemini 網頁版</div>
        </div>
      </div>
    `;

    document.body.appendChild(this.sidebar);
  }

  setupEventListeners() {
    // Toggle button
    this.toggle.addEventListener('click', () => this.toggleSidebar());

    // Close button
    const closeBtn = this.sidebar.querySelector('.gt-close-btn');
    closeBtn.addEventListener('click', () => this.toggleSidebar());

    // Action buttons
    const actionBtns = this.sidebar.querySelectorAll('.gt-action-btn');
    actionBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const action = e.currentTarget.dataset.action;
        this.executeAction(action);
      });
    });
  }

  toggleSidebar() {
    this.isVisible = !this.isVisible;

    if (this.isVisible) {
      this.sidebar.classList.add('visible');
      this.toggle.innerHTML = '◀';
      this.toggle.title = 'Close GeminiTube';
    } else {
      this.sidebar.classList.remove('visible');
      this.toggle.innerHTML = '▶';
      this.toggle.title = 'Open GeminiTube';
    }
  }

  async executeAction(action) {
    if (this.isProcessing) return;

    // Get video info
    const videoInfo = this.getVideoInfo();
    if (!videoInfo) {
      this.showMessage('請先開啟一個 YouTube 影片', 'error');
      return;
    }

    // Generate prompt based on action
    const prompt = this.generatePrompt(action, videoInfo);

    if (!prompt) return; // User cancelled custom prompt

    // Show processing state
    this.showMessage('正在開啟 Gemini...', 'loading');
    this.isProcessing = true;

    try {
      // Open Gemini with the video URL and prompt
      const response = await this.openGemini(videoInfo.url, prompt);

      if (response.success) {
        this.showMessage('已在 Gemini 中開啟！請查看新分頁。', 'success');

        // Auto-close sidebar after 3 seconds
        setTimeout(() => {
          if (this.isVisible) {
            this.toggleSidebar();
          }
        }, 3000);
      } else {
        throw new Error(response.error || 'Failed to open Gemini');
      }

    } catch (error) {
      console.error('GeminiTube error:', error);
      this.showMessage('開啟 Gemini 時發生錯誤：' + error.message, 'error');
    } finally {
      this.isProcessing = false;
    }
  }

  getVideoInfo() {
    const url = new URL(window.location.href);
    const videoId = url.searchParams.get('v');

    if (!videoId) return null;

    const titleElement = document.querySelector('h1.ytd-video-primary-info-renderer, h1.style-scope.ytd-watch-metadata yt-formatted-string');
    const title = titleElement ? titleElement.textContent.trim() : 'Unknown';

    return {
      videoId,
      title,
      url: window.location.href
    };
  }

  generatePrompt(action, videoInfo) {
    const prompts = {
      summarize: `請分析這部 YouTube 影片並提供詳細的總結。

請包含以下內容：
1. **影片概覽**：影片的核心主題和主要內容
2. **重點整理**：按照影片流程組織的主要觀點（至少 3-5 個重點）
3. **關鍵洞察**：影片中最重要的見解或結論
4. **視覺元素**：如果影片中有重要的圖表、示範或視覺內容，請描述它們

請使用繁體中文回答。`,

      extract: `請從這部 YouTube 影片中提取 5-8 個關鍵要點。

對於每個要點：
- 清楚簡潔地總結（1-2 句話）
- 如果可能，標註出現的時間點
- 用**粗體**標示重要術語

請使用繁體中文回答。`,

      moments: `請找出這部 YouTube 影片中最有趣的 5-10 個時刻。

尋找以下類型的時刻：
- 解釋重要概念的地方
- 分享關鍵見解的地方
- 給出精彩範例的地方
- 出現關鍵轉折的地方
- 有趣的視覺展示或演示

對於每個時刻，請提供：
- 時間點（如果能判斷）
- 簡短描述（1 句話）
- 為什麼這個時刻很重要或有趣

請使用繁體中文回答。`,

      visual: `請專注於這部 YouTube 影片的視覺內容進行分析。

請描述和分析：
1. **畫面風格**：影片的整體視覺風格和製作品質
2. **重要視覺元素**：圖表、圖形、示範、產品展示等
3. **視覺資訊**：從畫面中可以看到但可能沒有口述的資訊
4. **場景變化**：主要場景或視覺段落的轉換
5. **視覺亮點**：特別值得注意的視覺時刻

這種分析特別適合沒有字幕或視覺內容豐富的影片。

請使用繁體中文回答。`,
    };

    if (action === 'custom') {
      const customPrompt = window.prompt('請輸入您的自訂提示詞：');
      if (!customPrompt) return null;
      return customPrompt;
    }

    return prompts[action] || prompts.summarize;
  }

  async openGemini(videoUrl, prompt) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage(
        {
          action: 'openGemini',
          videoUrl: videoUrl,
          prompt: prompt,
          autoSubmit: false // Don't auto-submit, let user review first
        },
        (response) => {
          resolve(response || { success: false, error: 'No response' });
        }
      );
    });
  }

  showMessage(message, type = 'info') {
    const content = this.sidebar.querySelector('.gt-content');

    const icons = {
      loading: '<div class="gt-spinner"></div>',
      success: '✓',
      error: '✗',
      info: 'ℹ'
    };

    const icon = icons[type] || icons.info;

    content.innerHTML = `
      <div class="gt-message gt-message-${type}">
        <div class="gt-message-icon">${icon}</div>
        <div class="gt-message-text">${message}</div>
      </div>
    `;

    // Disable action buttons while processing
    const actionBtns = this.sidebar.querySelectorAll('.gt-action-btn');
    if (type === 'loading') {
      actionBtns.forEach(btn => btn.classList.add('loading'));
    } else {
      actionBtns.forEach(btn => btn.classList.remove('loading'));
    }
  }
}

// Initialize GeminiTube when on a YouTube video page
if (window.location.hostname === 'www.youtube.com') {
  new GeminiTubeSidebar();
}
