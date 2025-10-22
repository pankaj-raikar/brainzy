// Firebase configuration
// Replace these placeholder values with your actual Firebase project configuration
// You can find these values in your Firebase project settings
const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || "YOUR_API_KEY_HERE",
  authDomain:
    process.env.FIREBASE_AUTH_DOMAIN || "your-project.firebaseapp.com",
  projectId: process.env.FIREBASE_PROJECT_ID || "your-project-id",
  storageBucket:
    process.env.FIREBASE_STORAGE_BUCKET || "your-project.appspot.com",
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || "123456789",
  appId: process.env.FIREBASE_APP_ID || "1:123456789:web:abcdef",
  measurementId: process.env.FIREBASE_MEASUREMENT_ID || "G-123456789",
};

// For development, you can create a .env file with:
// FIREBASE_API_KEY=your_actual_api_key
// FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
// etc.

import { initializeApp } from "firebase/app";
import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  InferenceMode,
} from "firebase/ai";

let firebaseApp = null;
let aiModel = null;

export async function initFirebase() {
  if (firebaseApp) return aiModel;

  try {
    // Validate Firebase configuration
    if (firebaseConfig.apiKey === "YOUR_API_KEY_HERE" ||
        firebaseConfig.projectId === "your-project-id") {
      console.warn("⚠️ Firebase configuration is using placeholder values. Please update your .env file with real Firebase credentials.");
      console.warn("📝 Get your Firebase config from: https://console.firebase.google.com/project/YOUR_PROJECT/settings/general");
      throw new Error("Invalid Firebase configuration - using placeholder values");
    }

    // Initialize Firebase app
    firebaseApp = initializeApp(firebaseConfig);

    // Initialize Firebase AI Logic with hybrid inference
    const ai = getAI(firebaseApp, {
      backend: new GoogleAIBackend(),
    });

    // Create model with PREFER_ON_DEVICE mode for hybrid inference
    aiModel = getGenerativeModel(ai, {
      mode: InferenceMode.PREFER_ON_DEVICE,
      // Cloud model configuration
      inCloudParams: {
        model: "gemini-2.0-flash-lite",
        temperature: 0.8,
        topK: 10,
      },
      // On-device model configuration
      onDeviceParams: {
        createOptions: {
          temperature: 0.8,
          topK: 8,
        },
      },
    });

    console.log("✅ Firebase AI Logic initialized successfully with hybrid inference");
    return aiModel;
  } catch (error) {
    console.error("❌ Firebase AI Logic initialization failed:", error);
    throw error;
  }
}

export { aiModel, InferenceMode };
