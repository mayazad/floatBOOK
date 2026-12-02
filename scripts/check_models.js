require("dotenv").config();
const { GoogleGenerativeAI } = require("@google/generative-ai");

const API_KEY = process.env.GEMINI_API_KEY;
if (!API_KEY) {
    console.error("Set GEMINI_API_KEY in .env before running this script.");
    process.exit(1);
}

const genAI = new GoogleGenerativeAI(API_KEY);

async function listModels() {
    try {
        const models = await genAI.getGenerativeModel({ model: "gemini-1.5-flash" }).apiKey; // fast hacking to get client? No, getGenerativeModel returns model.
        // Actually the SDK exposes listModels on the client or via a different way?
        // Looking at SDK docs (mental check): genAI.getGenerativeModel is for inference.
        // Usually there is no direct client.listModels() in the high level SDK easily exposed without looking at docs?
        // Wait, the error message said "Call ListModels to see the list".

        // Let's try to use a fetch implementation to be sure, avoiding SDK quirks if I don't know the method.
        // The endpoint is https://generativelanguage.googleapis.com/v1beta/models?key=KEY

        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${API_KEY}`);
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
