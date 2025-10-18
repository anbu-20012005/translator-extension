const RENDER_PROXY_URL = 'https://translator-proxy-cpk1.onrender.com/translate';
const MAX_RETRIES = 3; 
const RETRY_DELAY_MS = 3000; 

// TEST LOG: Check browser console after page refresh to confirm this line appears.
console.log("Universal Translator Content Script Loaded!"); 

let outputBox = null;
let currentThemeColor = '#007bff'; 
let hideTimeout = null;

// --- DOM Manipulation Functions ---

function showOutputBox(x, y, text, color, isLoading = false) {
    if (outputBox) outputBox.remove();
    if (hideTimeout) clearTimeout(hideTimeout);

    outputBox = document.createElement('div');
    outputBox.id = 'universal-translator-output-box';
    outputBox.style.backgroundColor = color;
    
    if (isLoading) {
        outputBox.innerHTML = `<span class="translator-loading-spinner"></span> ${text}`;
    } else {
        outputBox.textContent = text;
    }

    document.body.appendChild(outputBox);

    const boxWidth = outputBox.offsetWidth;
    const boxHeight = outputBox.offsetHeight;
    let boxLeft = x - boxWidth / 2;
    let boxTop = y - boxHeight - 10;
    
    const margin = 10;
    if (boxLeft < margin) boxLeft = margin;
    if (boxLeft + boxWidth > window.innerWidth - margin) {
        boxLeft = window.innerWidth - boxWidth - margin;
    }

    outputBox.style.left = `${boxLeft + window.scrollX}px`;
    outputBox.style.top = `${boxTop + window.scrollY}px`;

    if (!isLoading) {
        hideTimeout = setTimeout(hideOutputBox, 4000);
    }
}

function hideOutputBox() {
    if (outputBox) {
        outputBox.remove();
        outputBox = null;
    }
    if (hideTimeout) {
        clearTimeout(hideTimeout);
        hideTimeout = null;
    }
}

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));


// --- Main Translation Logic (With Retry and Language Fix) ---

async function translateAndDisplay(text, x, y) {
    // 1. Load settings 
    const settings = await chrome.storage.sync.get(['targetLang', 'themeColor']);
    const targetLang = settings.targetLang || 'English'; 
    const themeColor = settings.themeColor || '#007bff';
    
    // CRITICAL FIX: The Gradio model requires a specific source language, not 'auto'.
    // We assume English is the source unless the user wants to translate TO English, 
    // in which case we assume Tamil as the source to prevent src=tgt errors.
    const src_lang = (targetLang === 'English') ? 'Tamil' : 'English'; 

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
        try {
            // Display current status
            const statusText = (attempt === 1) 
                ? `Translating to ${targetLang}...` 
                : `Proxy sleeping/retrying (${attempt}/${MAX_RETRIES})...`;
            showOutputBox(x, y, statusText, themeColor, true); 

            // 2. API Call
            const response = await fetch(RENDER_PROXY_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text, src_lang, tgt_lang: targetLang }) 
            });

            // 3. Handle HTTP Errors (Non-200)
            if (!response.ok) {
                let errorText = `HTTP Error ${response.status}.`;
                
                // Retry on common proxy sleep errors (503 Service Unavailable, 500 Internal Error)
                if (attempt < MAX_RETRIES && (response.status === 503 || response.status === 500)) {
                    await sleep(RETRY_DELAY_MS);
                    continue; 
                }

                // If final attempt failed, or it's a non-retriable error (e.g., 404)
                try {
                    const errorData = await response.json();
                    if (errorData && errorData.error) {
                        errorText = `Server Error: ${errorData.error}`;
                    }
                } catch (e) {}
                throw new Error(errorText);
            }

            // 4. Handle Successful (200) Response
            const data = await response.json();
            let translatedResult = "Translation Failed: Unknown response format.";
            
            // Check the 'translated' key from your server.js
            if (data && data.translated) {
                translatedResult = data.translated;
            } else if (Array.isArray(data.data) && data.data.length > 0) {
                translatedResult = data.data[0];
            }

            showOutputBox(x, y, translatedResult, themeColor, false);
            return; // Success, exit function

        } catch (err) {
            console.error("Attempt failed:", err.message);

            if (attempt === MAX_RETRIES) {
                showOutputBox(x, y, `FINAL ERROR: ${err.message}`, themeColor, false);
                return;
            }
            await sleep(RETRY_DELAY_MS);
        }
    }
}

// --- Event Listener ---

document.addEventListener('mouseup', (event) => {
    const selection = window.getSelection();
    const selectedText = selection.toString().trim();

    if (selectedText.length > 0) {
        const range = selection.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        
        const x = rect.left + rect.width / 2;
        const y = rect.top;

        translateAndDisplay(selectedText, x, y);

    } else if (outputBox && !outputBox.contains(event.target)) {
        hideOutputBox();
    }
});