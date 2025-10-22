// Chrome AI and Firebase AI Logic Usage Examples
// This file demonstrates how to use both Chrome AI and Firebase AI Logic capabilities

import aiProvider, { AIProvider } from './ai-provider.js';
import { InferenceMode } from '../config/firebase-config.js';

/**
 * Example: Detect on-device AI capabilities
 */
export async function detectOnDeviceAI() {
  try {
    console.log('\n🔍 Detecting on-device AI capabilities...');
    const capabilities = await AIProvider.detectOnDeviceAI();

    console.log('📊 On-device AI Detection Results:');
    console.log('Available:', capabilities.available);
    console.log('Language Model:', capabilities.languageModel);
    console.log('Summarizer:', capabilities.summarizer);
    console.log('Writer:', capabilities.writer);
    console.log('Rewriter:', capabilities.rewriter);

    if (capabilities.modelInfo) {
      console.log('Model Info:', capabilities.modelInfo);
    }

    return capabilities;
  } catch (error) {
    console.error('❌ On-device AI detection failed:', error);
  }
}

/**
 * Example: Initialize with different inference modes
 */
export async function initializeWithInferenceMode(mode = 'PREFER_ON_DEVICE') {
  try {
    // Create a new AI provider instance with specific inference mode
    const provider = new AIProvider({ inferenceMode: mode });

    const initResult = await provider.initialize();
    console.log(`AI Provider initialized with ${mode} mode:`, initResult);
    return provider;
  } catch (error) {
    console.error(`Failed to initialize with ${mode} mode:`, error);
    throw error;
  }
}

/**
 * Example: Switch between inference modes dynamically
 */
export async function switchInferenceModes() {
  const modes = ['PREFER_ON_DEVICE', 'PREFER_IN_CLOUD', 'ONLY_IN_CLOUD'];

  for (const mode of modes) {
    try {
      console.log(`\n🔄 Switching to ${mode} mode...`);
      aiProvider.setInferenceMode(mode);
      await aiProvider.initialize();

      const capabilities = aiProvider.getCapabilities();
      console.log(`✅ Successfully switched to ${mode}:`, capabilities);

      // Test basic functionality
      const testResponse = await aiProvider.prompt(`Hello from ${mode} mode!`);
      console.log(`📝 Test response (${mode}):`, testResponse.substring(0, 50) + '...');

    } catch (error) {
      console.error(`❌ Failed to switch to ${mode}:`, error.message);
    }
  }
}

/**
 * Example: Streaming responses
 */
export async function demonstrateStreaming() {
  try {
    const capabilities = aiProvider.getCapabilities();

    if (capabilities.features.streaming) {
      console.log('\n📡 Testing streaming responses...');

      const stream = await aiProvider.promptStream(
        "Write a step-by-step guide for learning JavaScript. Stream the response."
      );

      console.log('Streaming response:');
      for await (const chunk of stream) {
        process.stdout.write(chunk.text());
      }
      console.log('\n✅ Streaming completed!');
    } else {
      console.log('❌ Streaming not available in current mode');
    }
  } catch (error) {
    console.error('❌ Streaming test failed:', error);
  }
}

/**
 * Example: Multimodal streaming with images
 */
export async function demonstrateMultimodalStreaming(imageDataUrl) {
  try {
    const capabilities = aiProvider.getCapabilities();

    if (capabilities.features.streaming) {
      console.log('\n🖼️ Testing multimodal streaming...');

      const stream = await aiProvider.promptWithImageStream(
        "Describe this image in detail and explain what you see.",
        imageDataUrl
      );

      console.log('Streaming multimodal response:');
      for await (const chunk of stream) {
        process.stdout.write(chunk.text());
      }
      console.log('\n✅ Multimodal streaming completed!');
    } else {
      console.log('❌ Multimodal streaming not available in current mode');
    }
  } catch (error) {
    console.error('❌ Multimodal streaming test failed:', error);
  }
}

/**
 * Example: Basic text generation
 */
export async function generateText() {
  try {
    const response = await aiProvider.prompt("Explain quantum computing in simple terms");
    console.log("Generated text:", response);
    return response;
  } catch (error) {
    console.error("Text generation failed:", error);
  }
}

/**
 * Example: Summarize content
 */
export async function summarizeContent(text) {
  try {
    const summary = await aiProvider.summarize(text, {
      context: "This is a research article about AI",
      length: "short" // or "medium", "long"
    });
    console.log("Summary:", summary);
    return summary;
  } catch (error) {
    console.error("Summarization failed:", error);
  }
}

/**
 * Example: Generate new content with Writer API
 */
export async function writeContent(prompt) {
  try {
    const content = await aiProvider.writeText(prompt, {
      length: "medium",
      format: "markdown",
      tone: "professional"
    });
    console.log("Generated content:", content);
    return content;
  } catch (error) {
    console.error("Content writing failed:", error);
  }
}

/**
 * Example: Rewrite existing content
 */
export async function rewriteContent(text, options = {}) {
  try {
    const rewritten = await aiProvider.rewriteText(text, {
      tone: options.tone || "formal",
      length: options.length || "same"
    });
    console.log("Rewritten content:", rewritten);
    return rewritten;
  } catch (error) {
    console.error("Content rewriting failed:", error);
  }
}

/**
 * Example: Analyze image with AI
 */
export async function analyzeImage(imageDataUrl, question) {
  try {
    const analysis = await aiProvider.promptWithImage(question, imageDataUrl);
    console.log("Image analysis:", analysis);
    return analysis;
  } catch (error) {
    console.error("Image analysis failed:", error);
  }
}

/**
 * Example: Check AI capabilities
 */
export function checkAICapabilities() {
  const capabilities = aiProvider.getCapabilities();
  console.log("AI Capabilities:", capabilities);

  return {
    hasLanguageModel: capabilities.features.languageModel,
    hasSummarizer: capabilities.features.summarizer,
    hasWriter: capabilities.features.writer,
    hasRewriter: capabilities.features.rewriter,
    hasMultimodal: capabilities.features.multimodal,
    isPrivate: capabilities.private,
    isOnline: capabilities.online,
    mode: capabilities.mode
  };
}

/**
 * Example: Initialize and check status
 */
export async function initializeAndCheck() {
  try {
    const initResult = await aiProvider.initialize();
    console.log("AI Initialization:", initResult);

    const capabilities = checkAICapabilities();
    return { initResult, capabilities };
  } catch (error) {
    console.error("Initialization failed:", error);
  }
}

/**
 * Example: Study helper - Generate quiz questions
 */
export async function generateQuizQuestions(topic, difficulty = "medium") {
  try {
    const prompt = `Generate 5 multiple-choice questions about ${topic}. Difficulty: ${difficulty}.
    Format each question as:
    Q: [Question]
    A: [Correct answer]
    B: [Wrong answer]
    C: [Wrong answer]
    D: [Wrong answer]
    Correct: [Letter of correct answer]

    Separate questions with ---`;

    const questions = await aiProvider.prompt(prompt);
    return questions;
  } catch (error) {
    console.error("Quiz generation failed:", error);
  }
}

/**
 * Example: Study helper - Explain concepts
 */
export async function explainConcept(concept, context = "") {
  try {
    const prompt = `Explain ${concept} in simple terms${context ? ` in the context of ${context}` : ''}.
    Use examples and analogies where helpful. Keep it concise but comprehensive.`;

    const explanation = await aiProvider.prompt(prompt);
    return explanation;
  } catch (error) {
    console.error("Explanation failed:", error);
  }
}

/**
 * Example: Study helper - Summarize study material
 */
export async function summarizeStudyMaterial(content, subject) {
  try {
    const summary = await aiProvider.summarize(content, {
      context: `${subject} study material`,
      length: "medium",
      format: "bullet points"
    });
    return summary;
  } catch (error) {
    console.error("Study summarization failed:", error);
  }
}
