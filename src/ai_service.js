const path = require('path');
const fs = require('fs');

const packagedEnv = process.resourcesPath ? path.join(process.resourcesPath, '.env') : null;
const envPath = (packagedEnv && fs.existsSync(packagedEnv))
    ? packagedEnv
    : path.join(__dirname, '..', '.env');
require('dotenv').config({ path: envPath });

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";

// Two Groq API keys for rotation — if Key 1 hits rate limit, Key 2 kicks in
const API_KEYS = [
    process.env.GROQ_API_KEY_1,
    process.env.GROQ_API_KEY_2,
].filter(Boolean);

if (API_KEYS.length === 0) {
    console.warn("[AI Service] No GROQ API keys found. Set GROQ_API_KEY_1 and GROQ_API_KEY_2 in .env");
} else {
    console.log(`[AI Service] Loaded ${API_KEYS.length} Groq API key(s).`);
}

// Text model — best general-purpose model on Groq
const TEXT_MODEL = "openai/gpt-oss-120b";

// Vision model — supports image input
const VISION_MODEL = "meta-llama/llama-4-scout-17b-16e-instruct";

const SYSTEM_PROMPT = "You are a helpful study assistant. Your goal is to answer questions based on the provided note context AND the conversation history. If the context is empty, rely on previous messages or your general knowledge.";

/**
 * Convert internal history format [{role, parts:[{text}]}]
 * to OpenAI format [{role, content}]
 */
function convertHistory(history) {
    return (history || []).map(entry => ({
        role: entry.role === "model" ? "assistant" : entry.role,
        content: entry.parts?.[0]?.text || ""
    }));
}

/**
 * Try calling Groq with a specific API key
 */
async function callGroqWithKey(apiKey, messages, hasImage) {
    const model = hasImage ? VISION_MODEL : TEXT_MODEL;

    const response = await fetch(GROQ_API_URL, {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${apiKey}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            model,
            messages,
            temperature: 0.7,
            max_tokens: 2048
        })
    });

    if (!response.ok) {
        const err = await response.text();
        const error = new Error(`Groq API error [${response.status}]: ${err}`);
        error.status = response.status;
        throw error;
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content || "";
}

/**
 * Call Groq with automatic key rotation on rate limit (429)
 * Tries Key 1 first, falls back to Key 2 if rate limited
 */
async function callGroq(messages, hasImage = false) {
    let lastError;

    for (let i = 0; i < API_KEYS.length; i++) {
        try {
            console.log(`[AI Service] Trying key ${i + 1}/${API_KEYS.length}...`);
            const result = await callGroqWithKey(API_KEYS[i], messages, hasImage);
            return result;
        } catch (err) {
            lastError = err;
            // Only rotate on rate limit (429) or server errors (5xx)
            if (err.status === 429 || (err.status >= 500 && err.status < 600)) {
                console.warn(`[AI Service] Key ${i + 1} hit limit (${err.status}), trying next key...`);
                continue;
            }
            // For other errors (401, 404, etc.) don't bother rotating
            throw err;
        }
    }

    throw new Error(`All Groq API keys exhausted. Last error: ${lastError?.message}`);
}

/**
 * Handle AI requests
 * @param {string} message - User message
 * @param {Array} history - Chat history (internal format)
 * @param {string} mode - 'single' | 'chat'
 * @param {string} image - Base64 image data (optional, no data: prefix)
 * @returns {Promise<string>}
 */
async function askAI(message, history, mode = 'chat', image = null) {
    try {
        console.log(`[AI Service] Groq | Mode=${mode} MsgLen=${message?.length} Image=${!!image}`);

        const systemMsg = { role: "system", content: SYSTEM_PROMPT };

        if (image) {
            // Vision request — build multimodal message
            const userMsg = {
                role: "user",
                content: [
                    { type: "text", text: message },
                    {
                        type: "image_url",
                        image_url: {
                            url: `data:image/png;base64,${image}`
                        }
                    }
                ]
            };
            const messages = [systemMsg, ...convertHistory(history), userMsg];
            return await callGroq(messages, true);
        } else {
            // Text-only request
            const userMsg = { role: "user", content: message };
            const messages = [systemMsg, ...convertHistory(history), userMsg];
            return await callGroq(messages, false);
        }

    } catch (error) {
        console.error("[AI Service] Error:", error);
        throw new Error(error.message);
    }
}

module.exports = { askAI };
