const { GoogleGenerativeAI } = require("@google/generative-ai");

// Using the key found in main.js
const genAI = new GoogleGenerativeAI("AIzaSyDamLwc7CSsekM0Ao1sBnYPm-KrWod87tc");

async function listModels() {
    try {
        const models = await genAI.getGenerativeModel({ model: "gemini-1.5-flash" }).apiKey; // fast hacking to get client? No, getGenerativeModel returns model.
        // Actually the SDK exposes listModels on the client or via a different way?
        // Looking at SDK docs (mental check): genAI.getGenerativeModel is for inference.
        // Usually there is no direct client.listModels() in the high level SDK easily exposed without looking at docs?
        // Wait, the error message said "Call ListModels to see the list".

        // Let's try to use a fetch implementation to be sure, avoiding SDK quirks if I don't know the method.
        // The endpoint is https://generativelanguage.googleapis.com/v1beta/models?key=KEY

        const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models?key=AIzaSyDamLwc7CSsekM0Ao1sBnYPm-KrWod87tc");
        const data = await response.json();

        if (data.models) {
            console.log("AVAILABLE MODELS:");
            data.models.forEach(m => {
                if (m.supportedGenerationMethods.includes("generateContent")) {
                    console.log(`- ${m.name}`);
                }
            });
        } else {
            console.log("No models found or error:", data);
        }
    } catch (err) {
        console.error("Error listing models:", err);
    }
}

listModels();
