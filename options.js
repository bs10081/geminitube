// GeminiTube Options Page

document.addEventListener('DOMContentLoaded', loadOptions);
document.getElementById('optionsForm').addEventListener('submit', saveOptions);
document.getElementById('testBtn').addEventListener('click', testConnection);

// Load saved options
async function loadOptions() {
  try {
    const { geminiApiKey } = await chrome.storage.sync.get('geminiApiKey');
    if (geminiApiKey) {
      document.getElementById('apiKey').value = geminiApiKey;
    }
  } catch (error) {
    console.error('Failed to load options:', error);
  }
}

// Save options
async function saveOptions(e) {
  e.preventDefault();

  const apiKey = document.getElementById('apiKey').value.trim();

  if (!apiKey) {
    showStatus('Please enter an API key', 'error');
    return;
  }

  try {
    await chrome.storage.sync.set({ geminiApiKey: apiKey });
    showStatus('Settings saved successfully!', 'success');
  } catch (error) {
    console.error('Failed to save options:', error);
    showStatus('Failed to save settings', 'error');
  }
}

// Test API connection
async function testConnection() {
  const apiKey = document.getElementById('apiKey').value.trim();

  if (!apiKey) {
    showStatus('Please enter an API key first', 'error');
    return;
  }

  const testBtn = document.getElementById('testBtn');
  testBtn.disabled = true;
  testBtn.textContent = 'Testing...';

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: 'Hello'
            }]
          }]
        })
      }
    );

    if (response.ok) {
      showStatus('Connection successful! API key is valid.', 'success');
    } else {
      const error = await response.json();
      showStatus(`Connection failed: ${error.error?.message || 'Invalid API key'}`, 'error');
    }
  } catch (error) {
    console.error('Test connection error:', error);
    showStatus('Connection failed: Network error', 'error');
  } finally {
    testBtn.disabled = false;
    testBtn.textContent = 'Test Connection';
  }
}

// Show status message
function showStatus(message, type) {
  const statusDiv = document.getElementById('status');
  statusDiv.textContent = message;
  statusDiv.className = `status ${type}`;
  statusDiv.style.display = 'block';

  // Hide after 5 seconds
  setTimeout(() => {
    statusDiv.style.display = 'none';
  }, 5000);
}
