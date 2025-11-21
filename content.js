// GeminiTube Content Script - Injects sidebar into YouTube pages

class GeminiTubeSidebar {
  constructor() {
    this.sidebar = null;
    this.toggle = null;
    this.isVisible = false;
    this.currentModel = 'gemini-1.5-flash';
    this.isLoading = false;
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

      <div class="gt-model-selector">
        <div class="gt-model-label">Model</div>
        <div class="gt-model-options">
          <button class="gt-model-btn active" data-model="gemini-1.5-flash">Fast</button>
          <button class="gt-model-btn" data-model="gemini-2.0-flash-thinking-exp">Thinking</button>
          <button class="gt-model-btn" data-model="gemini-1.5-pro">Pro</button>
        </div>
      </div>

      <div class="gt-actions">
        <button class="gt-action-btn" data-action="summarize">
          <span class="gt-action-icon">▶</span>
          <span class="gt-action-text">Summarize this video</span>
        </button>
        <button class="gt-action-btn" data-action="extract">
          <span class="gt-action-icon">▶</span>
          <span class="gt-action-text">Extract key takeaways</span>
        </button>
        <button class="gt-action-btn" data-action="moments">
          <span class="gt-action-icon">▶</span>
          <span class="gt-action-text">Find interesting moments</span>
        </button>
        <button class="gt-action-btn" data-action="custom">
          <span class="gt-action-icon">▶</span>
          <span class="gt-action-text">Custom prompt...</span>
        </button>
      </div>

      <div class="gt-content">
        <div class="gt-empty-state">
          <div class="gt-empty-icon">▶</div>
          <div class="gt-empty-text">Select an action above to analyze this YouTube video with Gemini AI</div>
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

    // Model selection
    const modelBtns = this.sidebar.querySelectorAll('.gt-model-btn');
    modelBtns.forEach(btn => {
      btn.addEventListener('click', (e) => this.selectModel(e.target));
    });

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

  selectModel(btn) {
    // Remove active class from all buttons
    const modelBtns = this.sidebar.querySelectorAll('.gt-model-btn');
    modelBtns.forEach(b => b.classList.remove('active'));

    // Add active class to clicked button
    btn.classList.add('active');

    // Update current model
    this.currentModel = btn.dataset.model;
  }

  async executeAction(action) {
    if (this.isLoading) return;

    // Get video info
    const videoInfo = this.getVideoInfo();
    if (!videoInfo) {
      this.showError('Please open a YouTube video first');
      return;
    }

    // Get transcript
    this.showLoading('Fetching transcript...');

    try {
      const transcript = await this.getTranscript(videoInfo.videoId);

      if (!transcript) {
        this.showError('Could not fetch transcript for this video');
        return;
      }

      // Generate prompt based on action
      const prompt = this.generatePrompt(action, videoInfo, transcript);

      if (!prompt) return; // User cancelled custom prompt

      // Call Gemini API
      this.showLoading('Generating response...');
      const response = await this.callGemini(prompt);

      // Display result
      this.showResult(response);

    } catch (error) {
      console.error('GeminiTube error:', error);
      this.showError(error.message || 'An error occurred');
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

  async getTranscript(videoId) {
    // Send message to background script to fetch transcript
    return new Promise((resolve) => {
      chrome.runtime.sendMessage(
        { action: 'getTranscript', videoId },
        (response) => {
          if (response.error) {
            resolve(null);
          } else {
            resolve(response.transcript);
          }
        }
      );
    });
  }

  generatePrompt(action, videoInfo, transcript) {
    const baseContext = `Video title: ${videoInfo.title}\nVideo link: ${videoInfo.url}\n\nTranscript:\n${transcript}\n\n`;

    const prompts = {
      summarize: `Transform YouTube video content into a readable document using ONLY information from the video transcript.

Video link: ${videoInfo.url}

## CRITICAL RULES:
1. Output ONLY the transformed content - no meta-commentary
2. Never include phrases like "請注意", "本文件是", "根據您提供的"
3. Never show word counts like "(本節共 XXX 字)"
4. Never explain what you're doing or why
5. Start directly with the content sections

## STRUCTURE REQUIREMENTS:

### 1. 總覽 (Overview)
- Single paragraph summary of the video's core message
- Include key timestamps in [[MM:SS]] format
- State the speaker's main conclusions

### 2. 依主題組織內容 (Content by Topics)
Organize into logical sections based on video flow:
- Each major topic gets its own numbered section (2.1, 2.2, etc.)
- Minimum 500 words per section through detailed expansion
- Include all mentioned examples, numbers, quotes
- Add timestamps [[MM:SS]] for key points
- Use bullet points for lists and processes

### 3. 核心洞察 (Key Insights)
Extract frameworks/methodologies SHOWN in the video:
- Number each insight (3.1, 3.2, etc.)
- Minimum 500 words per insight
- Only articulate what the speaker demonstrated
- Connect insights to specific video examples with timestamps

## EXPANSION METHODS:
To reach word requirements WITHOUT adding external content:
- Quote speaker's exact words more extensively
- Describe visual elements shown in detail
- Include all examples mentioned, even briefly
- Elaborate on speaker's explanations fully
- Detail the progression of arguments
- Include audience reactions if mentioned
- Describe the context of each statement

## FORMATTING:
- Use Traditional Chinese (繁體中文/臺灣用語)
- Bold key terms with **asterisks**
- Use [[MM:SS]] for timestamps
- Indent bullet points properly
- Separate sections clearly

## FORBIDDEN PATTERNS:
Never write:
- "根據影片內容..."
- "講者提到..." (unless quoting)
- "值得注意的是..."
- "這很重要因為..."
- "(本節共 X 字)"
- Any form of meta-description

## HANDLING UNCLEAR CONTENT:
- Mark genuinely unclear parts as [影片中未明確說明]
- Keep speaker's uncertainty if they express it
- Don't clarify what the speaker left ambiguous

Transcript:
${transcript}`,

      extract: `Analyze this YouTube video and extract key takeaways.

Video: ${videoInfo.title}

Extract 5-8 key takeaways from the video. For each takeaway:
- Write a clear, concise summary (1-2 sentences)
- Include the timestamp [[MM:SS]] where this point was discussed
- Highlight important terms with **bold**

Format in Traditional Chinese (繁體中文).

Transcript:
${transcript}`,

      moments: `Identify the most interesting moments in this YouTube video.

Video: ${videoInfo.title}

Find 5-10 interesting moments where:
- Important concepts are explained
- Key insights are shared
- Compelling examples are given
- Critical turning points occur

For each moment, provide:
- Timestamp [[MM:SS]]
- Brief description (1 sentence)
- Why it's interesting

Format in Traditional Chinese (繁體中文).

Transcript:
${transcript}`,
    };

    if (action === 'custom') {
      const customPrompt = prompt('Enter your custom prompt for Gemini:');
      if (!customPrompt) return null;
      return baseContext + customPrompt;
    }

    return prompts[action] || prompts.summarize;
  }

  async callGemini(prompt) {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage(
        {
          action: 'callGemini',
          model: this.currentModel,
          prompt: prompt
        },
        (response) => {
          if (response.error) {
            reject(new Error(response.error));
          } else {
            resolve(response.result);
          }
        }
      );
    });
  }

  showLoading(message) {
    this.isLoading = true;
    const content = this.sidebar.querySelector('.gt-content');
    content.innerHTML = `
      <div class="gt-loading">
        <div class="gt-spinner"></div>
      </div>
    `;

    // Disable action buttons
    const actionBtns = this.sidebar.querySelectorAll('.gt-action-btn');
    actionBtns.forEach(btn => btn.classList.add('loading'));
  }

  showResult(result) {
    this.isLoading = false;
    const content = this.sidebar.querySelector('.gt-content');

    // Format the result with markdown-like styling
    const formattedResult = this.formatResult(result);

    content.innerHTML = `<div class="gt-result">${formattedResult}</div>`;

    // Enable action buttons
    const actionBtns = this.sidebar.querySelectorAll('.gt-action-btn');
    actionBtns.forEach(btn => btn.classList.remove('loading'));

    // Add click handlers for timestamps
    this.addTimestampHandlers();
  }

  showError(message) {
    this.isLoading = false;
    const content = this.sidebar.querySelector('.gt-content');
    content.innerHTML = `
      <div class="gt-error">${message}</div>
      <div class="gt-empty-state">
        <div class="gt-empty-icon">×</div>
        <div class="gt-empty-text">Please try again or select a different action</div>
      </div>
    `;

    // Enable action buttons
    const actionBtns = this.sidebar.querySelectorAll('.gt-action-btn');
    actionBtns.forEach(btn => btn.classList.remove('loading'));
  }

  formatResult(text) {
    // Convert markdown-like syntax to HTML
    let formatted = text
      // Headers
      .replace(/^### (.*$)/gim, '<h3>$1</h3>')
      .replace(/^## (.*$)/gim, '<h2>$1</h2>')
      // Bold
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      // Timestamps with links
      .replace(/\[\[(\d{1,2}:\d{2})\]\]/g, '<span class="gt-timestamp" data-time="$1">[$1]</span>')
      // Line breaks
      .replace(/\n/g, '<br>');

    return formatted;
  }

  addTimestampHandlers() {
    const timestamps = this.sidebar.querySelectorAll('.gt-timestamp');
    timestamps.forEach(ts => {
      ts.addEventListener('click', () => {
        const time = ts.dataset.time;
        this.jumpToTime(time);
      });
    });
  }

  jumpToTime(timeString) {
    // Convert MM:SS to seconds
    const parts = timeString.split(':');
    const seconds = parseInt(parts[0]) * 60 + parseInt(parts[1]);

    // Find YouTube video player and jump to time
    const video = document.querySelector('video');
    if (video) {
      video.currentTime = seconds;
      video.play();
    }
  }
}

// Initialize GeminiTube when on a YouTube video page
if (window.location.hostname === 'www.youtube.com') {
  new GeminiTubeSidebar();
}
