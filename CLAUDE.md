# GeminiTube - Development Documentation

## Project Overview

GeminiTube is a Chrome extension that automates the Gemini web interface to provide AI-powered YouTube video analysis with visual content understanding. Unlike traditional approaches that rely on transcripts or API calls, GeminiTube leverages Gemini's native ability to watch and understand YouTube videos directly.

## Architecture

### Core Concept

The extension works by automating the Gemini web interface in hidden background tabs:

1. User selects an analysis type in the Side Panel
2. Background worker creates/reuses a hidden Gemini tab
3. Content script (gemini-injector.js) fills in the YouTube URL and prompt
4. Gemini analyzes the video (including visual content)
5. Injector extracts the response text
6. Response is displayed in the Side Panel

### Component Diagram

```
┌─────────────────┐
│  YouTube Page   │
│   (content.js)  │ ← Monitors current video
└────────┬────────┘
         │ Video info
         ↓
┌─────────────────┐
│   Side Panel    │
│ (sidepanel.*)   │ ← User interface
└────────┬────────┘
         │ Analysis request
         ↓
┌─────────────────┐
│ Background      │
│ Worker          │ ← Coordinates everything
│ (background.js) │
└────────┬────────┘
         │ Creates/manages
         ↓
┌─────────────────┐
│  Gemini Tab     │
│ (hidden)        │ ← Background processing
│ gemini-         │
│ injector.js     │
└─────────────────┘
```

## File Structure

```
geminitube/
├── manifest.json           # Extension configuration (Manifest V3)
│
├── content.js             # Runs on YouTube pages
│   └── Monitors video changes
│   └── Provides video info to Side Panel
│
├── sidepanel.html         # Side Panel UI structure
├── sidepanel.css          # Side Panel styling (minimalist design)
├── sidepanel.js           # Side Panel logic
│   ├── Handles user interactions
│   ├── Communicates with background worker
│   └── Displays analysis results
│
├── background.js          # Service Worker
│   ├── Manages hidden Gemini tabs
│   ├── Coordinates analysis requests
│   └── Routes messages between components
│
├── gemini-injector.js     # Runs on Gemini pages
│   ├── Finds and fills input boxes
│   ├── Submits prompts
│   └── Extracts response text
│
└── icons/                 # Extension icons (16, 48, 128px)
```

## Key Implementation Details

### 1. Side Panel API (Chrome 114+)

The extension uses Chrome's Side Panel API for a clean, integrated UI:

```json
"side_panel": {
  "default_path": "sidepanel.html"
}
```

Benefits:
- Native Chrome UI integration
- Doesn't interfere with page content
- Persistent across navigations
- Proper window management

### 2. Hidden Background Tabs

Instead of opening visible Gemini tabs, we create them in the background:

```javascript
const tab = await chrome.tabs.create({
  url: 'https://gemini.google.com/app',
  active: false  // Key: don't switch to this tab
});
```

This allows:
- Seamless user experience
- Background processing
- Reusing tabs for multiple analyses

### 3. Gemini Web Automation

The most complex part is automating Gemini's web interface:

```javascript
// Find input box (multiple selectors for reliability)
async function findInputBox() {
  const selectors = [
    'rich-textarea[placeholder*="Enter"]',
    'div[contenteditable="true"][role="textbox"]',
    // ... more selectors
  ];
  // Try each selector until one works
}

// Fill and submit
async function fillAndSubmitPrompt(prompt) {
  const inputBox = await findInputBox();
  await fillInput(inputBox, prompt);
  await submitPrompt();
  await waitForResponse();
}

// Extract response (multiple strategies)
function extractResponse() {
  // Try multiple methods to find the response
  // Method 1: Specific selectors
  // Method 2: Message bubbles
  // Method 3: Markdown content
}
```

Challenges:
- Gemini's DOM structure may change
- Need to wait for dynamic content
- Must distinguish user prompt from AI response
- Handle loading states and errors

### 4. Message Passing

Chrome extensions use message passing for communication:

```javascript
// Side Panel → Background Worker
chrome.runtime.sendMessage({
  action: 'analyzeVideo',
  videoUrl: url,
  prompt: prompt
}, (response) => {
  // Handle response
});

// Background Worker → Gemini Injector
chrome.tabs.sendMessage(tabId, {
  action: 'fillAndSubmit',
  prompt: fullPrompt
});

// Gemini Injector → Background Worker
chrome.runtime.sendMessage({
  action: 'geminiResponse',
  response: extractedText
});
```

### 5. Promise-Based Async Flow

The extension uses Promises to handle asynchronous operations:

```javascript
async function handleVideoAnalysis(videoUrl, prompt) {
  return new Promise(async (resolve, reject) => {
    // Store callback for later
    currentAnalysisCallback = { resolve, reject };

    // Set timeout
    analysisTimeout = setTimeout(() => {
      reject(new Error('Timeout'));
    }, 180000);

    try {
      await setupGeminiTab();
      await sendPromptToGemini(videoUrl, prompt);
    } catch (error) {
      reject(error);
    }
  });
}
```

## Design Decisions

### Why Gemini Web Instead of API?

1. **Native YouTube Support**
   - Gemini web can directly watch YouTube videos
   - Understands visual content without transcripts
   - Better quality analysis

2. **Subscription Benefits**
   - Uses existing Google AI Pro subscription
   - No separate API costs
   - Access to latest models

3. **No API Key Management**
   - Users just need to sign into Gemini
   - No configuration needed
   - Better user experience

### Why Side Panel?

1. **Non-Intrusive**
   - Doesn't overlay video content
   - Native Chrome UI
   - Proper window management

2. **Persistent**
   - Stays open across navigations
   - Maintains state
   - Easy to access

3. **Modern**
   - Latest Chrome API
   - Better than popup or sidebar injection
   - Future-proof

### Why Hidden Tabs?

1. **Better UX**
   - User doesn't see Gemini tab switching
   - Seamless background processing
   - Less disruptive

2. **Tab Reuse**
   - Can reuse same tab for multiple analyses
   - Faster subsequent requests
   - Less resource usage

## Common Issues & Solutions

### Issue: Can't Find Input Box

**Cause**: Gemini's DOM structure changed

**Solution**:
1. Update selectors in `findInputBox()`
2. Add new selectors to try
3. Increase wait time for dynamic content

```javascript
const selectors = [
  'rich-textarea[placeholder*="Enter"]',
  // Add new selector here
  'textarea.new-input-class',
];
```

### Issue: Can't Extract Response

**Cause**: Gemini's response structure changed

**Solution**:
1. Inspect Gemini's page structure
2. Update `extractResponse()` function
3. Add new extraction methods

```javascript
function extractResponse() {
  // Method 1: Try new selector
  const newElements = document.querySelectorAll('.new-response-class');

  // Method 2: Fallback to existing methods
  // ...
}
```

### Issue: Timeout Errors

**Cause**: Gemini is slow or video is long

**Solution**:
1. Increase timeout in `background.js`
2. Add retry logic
3. Show progress to user

```javascript
analysisTimeout = setTimeout(() => {
  reject(new Error('分析超時，請稍後再試'));
}, 300000); // Increase from 180s to 300s
```

## Testing

### Manual Testing Checklist

1. **Basic Flow**
   - [ ] Extension loads without errors
   - [ ] Side Panel opens when clicking extension icon
   - [ ] Video info is detected on YouTube pages
   - [ ] Analysis request creates Gemini tab
   - [ ] Prompt is filled and submitted
   - [ ] Response is extracted and displayed

2. **Error Handling**
   - [ ] Works when not signed into Gemini → should show error
   - [ ] Works with long videos
   - [ ] Handles network errors
   - [ ] Handles Gemini being unavailable

3. **Edge Cases**
   - [ ] Multiple analyses in a row
   - [ ] Switching videos mid-analysis
   - [ ] Closing side panel during analysis
   - [ ] Reloading YouTube page

### Debugging

1. **Check console logs**:
   - Side Panel: Right-click → Inspect
   - Background Worker: chrome://extensions/ → Service Worker → Inspect
   - Content Scripts: Inspect page → Console → Filter by extension ID
   - Gemini Page: Find hidden tab → Inspect

2. **Common log messages**:
   - `[GeminiTube] Content script loaded` - content.js loaded
   - `[GeminiTube] Injector loaded` - gemini-injector.js loaded
   - `[GeminiTube] Found input box` - Successfully found Gemini input
   - `[GeminiTube] Response extracted` - Successfully got response

3. **Enable verbose logging**:
   ```javascript
   // In any file, add more console.log statements
   console.log('[GeminiTube DEBUG]', variableName);
   ```

## Future Improvements

### Short Term
1. Better error messages
2. Progress indicator during analysis
3. Cancel analysis button
4. Retry failed analyses

### Medium Term
1. Analysis history/caching
2. Multiple video analysis (playlists)
3. Export results to different formats
4. Custom prompt templates

### Long Term
1. Support for other video platforms
2. Offline analysis (if possible)
3. Integration with note-taking apps
4. Collaborative features (share analyses)

## Contributing Guidelines

1. **Code Style**
   - Use modern JavaScript (async/await, arrow functions)
   - Add comments for complex logic
   - Use descriptive variable names
   - Follow existing formatting

2. **Testing**
   - Test on different videos (long, short, no captions)
   - Test error cases
   - Check console for errors
   - Verify in multiple Chrome versions

3. **Pull Requests**
   - Describe what changed and why
   - Include testing steps
   - Update README if needed
   - Keep changes focused

## Resources

- [Chrome Extension Docs](https://developer.chrome.com/docs/extensions/)
- [Side Panel API](https://developer.chrome.com/docs/extensions/reference/sidePanel/)
- [Content Scripts](https://developer.chrome.com/docs/extensions/mv3/content_scripts/)
- [Message Passing](https://developer.chrome.com/docs/extensions/mv3/messaging/)
- [Service Workers](https://developer.chrome.com/docs/extensions/mv3/service_workers/)

## License

MIT License - see LICENSE file

## Contact

For questions or issues, please open an issue on GitHub.
