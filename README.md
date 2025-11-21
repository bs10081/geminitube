# GeminiTube

A Chrome extension that uses Gemini web interface to analyze and summarize YouTube videos with AI-powered insights, including visual analysis.

## Key Features

- **Uses Gemini Web Interface** - Integrates with your existing Gemini account (including Google AI Pro subscriptions)
- **Visual Analysis Support** - Can analyze videos without captions by understanding visual content
- **Multiple Analysis Modes**
  - Comprehensive video summaries
  - Key takeaway extraction
  - Interesting moment detection
  - Visual content analysis
  - Custom prompts
- **Clean Side Panel UI** - Modern, minimalist interface that doesn't interfere with YouTube
- **Background Processing** - Analysis happens automatically in the background

## How It Works

GeminiTube automates the Gemini web interface to provide seamless YouTube video analysis:

1. You click an analysis button in the side panel
2. The extension opens Gemini in the background
3. It automatically submits the YouTube URL with your chosen prompt
4. Gemini analyzes the video (including visual content)
5. The response is extracted and displayed in the side panel

This approach allows you to use:
- Your existing Gemini account and subscription benefits
- Gemini's native YouTube understanding (including visual analysis)
- Videos without captions or transcripts

## Installation

### Prerequisites

1. **Chrome browser** (version 114 or later for Side Panel API support)
2. **Google account** signed into Gemini at [gemini.google.com](https://gemini.google.com)

### Install Extension

1. Clone this repository:
   ```bash
   git clone https://github.com/bs10081/geminitube.git
   cd geminitube
   ```

2. Add extension icons (required before loading):
   - Create three PNG files: `icons/icon16.png`, `icons/icon48.png`, `icons/icon128.png`
   - Or use ImageMagick to generate simple icons:
     ```bash
     convert -size 128x128 xc:white -fill black -draw "circle 64,64 64,32" icons/icon128.png
     convert icons/icon128.png -resize 48x48 icons/icon48.png
     convert icons/icon128.png -resize 16x16 icons/icon16.png
     ```

3. Load the extension in Chrome:
   - Open Chrome and go to `chrome://extensions/`
   - Enable "Developer mode" (top right toggle)
   - Click "Load unpacked"
   - Select the `geminitube` folder

4. Make sure you're signed into Gemini:
   - Visit [gemini.google.com](https://gemini.google.com)
   - Sign in with your Google account
   - Keep the tab open or close it (the extension will create a background tab when needed)

## Usage

1. **Navigate to a YouTube video**
   - Go to any YouTube video page (e.g., `youtube.com/watch?v=...`)

2. **Open the Side Panel**
   - Click the GeminiTube extension icon in Chrome's toolbar
   - Or use the keyboard shortcut (if configured)
   - The side panel will open on the right side of your browser

3. **Select Analysis Type**
   - Choose one of the pre-configured analysis modes:
     - 📝 **總結影片** (Summarize) - Comprehensive summary with key points
     - 💡 **關鍵要點** (Key Takeaways) - Extract main insights with timestamps
     - ⭐ **精彩時刻** (Highlights) - Find the most interesting moments
     - 👁️ **視覺分析** (Visual Analysis) - Analyze visual content and on-screen elements
     - ✏️ **自訂提示詞** (Custom) - Enter your own analysis request

4. **Choose Model** (Optional)
   - **Flash** - Fast analysis, good for most videos
   - **Pro** - More capable, better for complex content
   - **Thinking** - Advanced reasoning for detailed analysis

5. **View Results**
   - The extension opens Gemini in the background
   - Analysis typically takes 30-90 seconds
   - Results appear in the side panel
   - Click the 📋 button to copy the full analysis

## Design Philosophy

GeminiTube follows a clean, functional design approach:

- **Integration over Reinvention** - Uses the powerful Gemini web interface instead of limited API access
- **Visual Analysis** - Leverages Gemini's native YouTube understanding for videos without captions
- **Minimalist UI** - Simple black and white design that stays out of your way
- **Background Processing** - Analysis happens invisibly without disrupting your browsing
- **No API Key Required** - Uses your existing Gemini account

## Technical Architecture

### Components

- **Content Script (content.js)** - Monitors YouTube pages and tracks current video
- **Side Panel (sidepanel.html/js/css)** - Clean UI for selecting analysis type and viewing results
- **Background Worker (background.js)** - Manages hidden Gemini tabs and coordinates analysis
- **Gemini Injector (gemini-injector.js)** - Automates Gemini web interface (fills prompts, extracts responses)

### How Analysis Works

1. User clicks analysis button in side panel
2. Side panel sends request to background worker with video URL and prompt
3. Background worker creates/reuses hidden Gemini tab
4. Gemini injector fills prompt and submits to Gemini
5. Gemini analyzes the YouTube video (including visual content)
6. Injector extracts response text from Gemini's interface
7. Response is sent back through background worker to side panel
8. Side panel displays formatted results

### Why Gemini Web Instead of API?

The Gemini web interface provides several advantages:

- **Native YouTube Support** - Gemini can directly watch and analyze YouTube videos
- **Visual Analysis** - Can analyze video content without relying on captions/transcripts
- **Subscription Benefits** - Uses your Google AI Pro subscription if you have one
- **Better Quality** - Web interface often has access to latest models and features
- **No API Costs** - No usage fees or rate limits beyond your subscription

## Privacy & Security

- **Local Processing** - Extension runs entirely in your browser
- **Your Gemini Account** - Uses your own Gemini login and subscription
- **No Data Collection** - Extension doesn't collect or transmit any personal data
- **No Third-Party Servers** - All communication is between your browser and Google's servers
- **Background Tabs** - Gemini runs in hidden tabs that don't interfere with browsing

## Troubleshooting

### "Analysis timeout" error
- Gemini might be slow or unavailable
- Try refreshing the Gemini tab manually at gemini.google.com
- Check your internet connection
- Try again with a shorter video

### "Cannot find input box" error
- Sign into Gemini at gemini.google.com
- The Gemini interface may have changed - extension may need updating
- Try manually visiting gemini.google.com to verify it loads correctly

### No video detected
- Make sure you're on a YouTube video page (`youtube.com/watch?v=...`)
- Try refreshing the YouTube page
- Check that the video URL is in the correct format

### Extension button doesn't open side panel
- Make sure you're using Chrome 114 or later
- Try reloading the extension at `chrome://extensions/`
- Check that Side Panel API is supported in your Chrome version

### Analysis takes too long
- Long videos take longer to analyze
- Gemini may be experiencing high traffic
- Try using the "Flash" model for faster analysis
- Consider using a shorter prompt

## Development

### Project Structure

```
geminitube/
├── manifest.json           # Extension configuration
├── content.js             # YouTube page monitoring
├── background.js          # Background worker and tab management
├── gemini-injector.js     # Gemini web automation
├── sidepanel.html         # Side panel UI
├── sidepanel.js           # Side panel logic
├── sidepanel.css          # Side panel styling
├── icons/                 # Extension icons
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md              # This file
```

### Key Technologies

- **Chrome Extension Manifest V3** - Latest extension platform
- **Side Panel API** - Modern Chrome UI integration
- **Content Scripts** - Page monitoring and Gemini automation
- **Service Workers** - Background task coordination

### Customization

You can customize the extension by:

1. **Modifying prompts** - Edit the `generatePrompt()` function in `sidepanel.js`
2. **Adding analysis types** - Add new buttons in `sidepanel.html` and corresponding prompts
3. **Styling** - Adjust colors and layout in `sidepanel.css`
4. **Gemini selectors** - Update selectors in `gemini-injector.js` if Gemini's UI changes

### Known Limitations

- Gemini's web interface may change, requiring extension updates
- Analysis speed depends on Gemini's response time
- Requires active Gemini session (must be signed in)
- Chrome 114+ required for Side Panel API

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

### Areas for Improvement

- Better error handling for Gemini interface changes
- Support for more languages
- Timestamp linking back to video
- Analysis history/caching
- Batch analysis for playlists

## License

MIT License - See [LICENSE](LICENSE) file for details

## Credits

- Powered by [Google Gemini](https://gemini.google.com/)
- Inspired by the need for visual analysis of videos without transcripts
- Built with Chrome's modern Extension APIs

## Links

- [GitHub Repository](https://github.com/bs10081/geminitube)
- [Gemini](https://gemini.google.com/)
- [Chrome Extension Documentation](https://developer.chrome.com/docs/extensions/)
- [Side Panel API Documentation](https://developer.chrome.com/docs/extensions/reference/sidePanel/)
