# GeminiTube

A minimalist Chrome extension that uses Google Gemini AI to summarize and analyze YouTube videos.

## Features

- **Multiple Analysis Modes**
  - Summarize entire videos with detailed breakdowns
  - Extract key takeaways with timestamps
  - Find interesting moments in videos
  - Custom prompts for specific analysis

- **Multiple Gemini Models**
  - **Fast** (gemini-1.5-flash) - Quick analysis for most videos
  - **Thinking** (gemini-2.0-flash-thinking-exp) - Advanced reasoning
  - **Pro** (gemini-1.5-pro) - Most capable for complex content

- **Minimalist Design**
  - Clean black and white interface
  - No gradients or AI-heavy aesthetics
  - Smooth animations and transitions
  - Clickable timestamps to jump to video moments

## Installation

### Prerequisites

1. Get a Google Gemini API key from [Google AI Studio](https://aistudio.google.com/app/apikey)

### Install Extension

1. Clone this repository:
   ```bash
   git clone https://github.com/bs10081/geminitube.git
   cd geminitube
   ```

2. Add extension icons (required before loading):
   - Create three PNG files: `icons/icon16.png`, `icons/icon48.png`, `icons/icon128.png`
   - Or use the provided script to generate simple icons:
     ```bash
     npm install -g sharp-cli
     # Create a simple black icon (requires ImageMagick)
     convert -size 128x128 xc:white -fill black -draw "circle 64,64 64,32" icons/icon128.png
     convert icons/icon128.png -resize 48x48 icons/icon48.png
     convert icons/icon128.png -resize 16x16 icons/icon16.png
     ```

3. Load the extension in Chrome:
   - Open Chrome and go to `chrome://extensions/`
   - Enable "Developer mode" (top right)
   - Click "Load unpacked"
   - Select the `geminitube` folder

4. Configure your API key:
   - Click the extension icon in Chrome toolbar
   - Click "Settings"
   - Enter your Gemini API key
   - Click "Save Settings"
   - Test the connection to verify

## Usage

1. **Open a YouTube video** - Navigate to any YouTube video page

2. **Open GeminiTube** - Click the ▶ button in the top-right corner of the page

3. **Select a model** - Choose between Fast, Thinking, or Pro based on your needs

4. **Choose an action**:
   - **Summarize this video** - Get a comprehensive summary with sections and insights
   - **Extract key takeaways** - Get 5-8 main points with timestamps
   - **Find interesting moments** - Discover the most important parts of the video
   - **Custom prompt** - Enter your own question or analysis request

5. **View results** - Read the analysis in the sidebar. Click timestamps to jump to that moment in the video.

## Design Philosophy

GeminiTube follows a minimalist design approach:

- **Black and White** - No gradients, no colors, just pure content focus
- **Typography First** - Clear, readable text with proper hierarchy
- **Functional** - Every element serves a purpose
- **Fast** - Lightweight and responsive

## Technical Details

### Architecture

- **Content Script** (`content.js`) - Injects sidebar into YouTube pages
- **Background Worker** (`background.js`) - Handles API calls and transcript fetching
- **Sidebar UI** (`sidebar.css`) - Minimalist black & white interface

### API Usage

The extension uses:
- YouTube's timedtext API for fetching transcripts
- Google Gemini API for AI analysis
- Chrome Storage API for saving settings

### Prompts

The extension includes three pre-configured prompts optimized for:
1. Comprehensive video summaries (based on TubeNote's system prompt)
2. Key takeaway extraction
3. Interesting moment detection

You can also use custom prompts for specific analysis needs.

## Privacy

- Your API key is stored locally in Chrome's sync storage
- Video transcripts are fetched directly from YouTube
- No data is sent to any third-party servers except Google's Gemini API
- All processing happens in your browser

## Development

### Project Structure

```
geminitube/
├── manifest.json           # Extension configuration
├── content.js             # Content script (sidebar injection)
├── background.js          # Service worker (API calls)
├── sidebar.css            # Sidebar styling
├── options.html           # Settings page
├── options.js             # Settings page logic
├── popup.html             # Extension popup
├── popup.js               # Popup logic
├── icons/                 # Extension icons
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md              # This file
```

### Customization

You can customize the extension by:

1. **Modifying prompts** - Edit the `generatePrompt()` function in `content.js`
2. **Changing models** - Add more model options in the model selector
3. **Styling** - Adjust colors and spacing in `sidebar.css`
4. **Adding actions** - Create new button actions in the sidebar

## Troubleshooting

### "Transcript not available"
- Some videos don't have transcripts enabled
- Try videos with auto-generated or manual captions

### "Please set your Gemini API key"
- Go to extension options and enter your API key
- Make sure you've saved the settings

### "Gemini API error"
- Check your API key is valid
- Verify you have API quota remaining
- Try a different model (Flash is more reliable)

### Sidebar not appearing
- Refresh the YouTube page
- Check that you're on a video page (not homepage)
- Try disabling and re-enabling the extension

## License

MIT License - See [LICENSE](LICENSE) file for details

## Credits

- Inspired by [TubeNote](https://tubenote.app/)
- Powered by [Google Gemini](https://ai.google.dev/)
- System prompt adapted from TubeNote's comprehensive video analysis format

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Links

- [GitHub Repository](https://github.com/bs10081/geminitube)
- [Get Gemini API Key](https://aistudio.google.com/app/apikey)
- [Chrome Extension Documentation](https://developer.chrome.com/docs/extensions/)
