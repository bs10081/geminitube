// GeminiTube Background Service Worker

// Handle messages from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getTranscript') {
    fetchTranscript(request.videoId)
      .then(transcript => sendResponse({ transcript }))
      .catch(error => sendResponse({ error: error.message }));
    return true; // Keep channel open for async response
  }

  if (request.action === 'callGemini') {
    callGeminiAPI(request.model, request.prompt)
      .then(result => sendResponse({ result }))
      .catch(error => sendResponse({ error: error.message }));
    return true; // Keep channel open for async response
  }
});

// Fetch YouTube transcript
async function fetchTranscript(videoId) {
  try {
    // Try to get transcript from YouTube's timedtext API
    const response = await fetch(
      `https://www.youtube.com/api/timedtext?v=${videoId}&lang=zh-TW&fmt=json3`
    );

    if (!response.ok) {
      // Try English if Traditional Chinese not available
      const enResponse = await fetch(
        `https://www.youtube.com/api/timedtext?v=${videoId}&lang=en&fmt=json3`
      );

      if (!enResponse.ok) {
        throw new Error('Transcript not available for this video');
      }

      const data = await enResponse.json();
      return formatTranscript(data);
    }

    const data = await response.json();
    return formatTranscript(data);

  } catch (error) {
    console.error('Transcript fetch error:', error);
    throw new Error('Could not fetch transcript');
  }
}

function formatTranscript(data) {
  if (!data.events) return '';

  let transcript = '';
  let lastTime = 0;

  for (const event of data.events) {
    if (event.segs) {
      const timeInSeconds = event.tStartMs / 1000;
      const minutes = Math.floor(timeInSeconds / 60);
      const seconds = Math.floor(timeInSeconds % 60);
      const timestamp = `[${minutes}:${seconds.toString().padStart(2, '0')}]`;

      // Add timestamp every 30 seconds or at significant gaps
      if (timeInSeconds - lastTime > 30) {
        transcript += `\n${timestamp} `;
        lastTime = timeInSeconds;
      }

      // Add text segments
      for (const seg of event.segs) {
        if (seg.utf8) {
          transcript += seg.utf8;
        }
      }
      transcript += ' ';
    }
  }

  return transcript.trim();
}

// Call Gemini API
async function callGeminiAPI(model, prompt) {
  try {
    // Get API key from storage
    const { geminiApiKey } = await chrome.storage.sync.get('geminiApiKey');

    if (!geminiApiKey) {
      throw new Error('Please set your Gemini API key in the extension options');
    }

    // Prepare API endpoint
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiApiKey}`;

    // Call Gemini API
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: prompt
          }]
        }],
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 8192,
        }
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error?.message || 'Gemini API error');
    }

    const data = await response.json();

    // Extract text from response
    if (data.candidates && data.candidates[0]?.content?.parts?.[0]?.text) {
      return data.candidates[0].content.parts[0].text;
    }

    throw new Error('Invalid response from Gemini API');

  } catch (error) {
    console.error('Gemini API error:', error);
    throw error;
  }
}

// Extension installation
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    // Open options page on first install
    chrome.runtime.openOptionsPage();
  }
});
