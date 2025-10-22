import { AIProvider } from "./ai-provider";
import { aiProvider } from "./ai-provider-instance";

export async function testChromeAIIntegration() {
  console.log(
    "🧪 Starting Chrome AI & Firebase AI Logic Integration Tests...\n"
  );

  try {
    // Test 0: Detect on-device AI capabilities first
    console.log("0️⃣ Detecting On-Device AI Capabilities...");
    const onDeviceCapabilities = await AIProvider.detectOnDeviceAI();
    console.log("📊 On-Device AI Detection:", onDeviceCapabilities);

    // Test 1: Initialize AI Provider with default settings
    console.log("1️⃣ Testing AI Provider Initialization (Default Mode)...");
    const initResult = await aiProvider.initialize();
    console.log("✅ Initialization result:", initResult);

    // Test 2: Check Capabilities
    console.log("\n2️⃣ Checking AI Capabilities...");
    const capabilities = aiProvider.getCapabilities();
    console.log("✅ Capabilities:", JSON.stringify(capabilities, null, 2));

    // Test 3: Test Language Model (if available)
    if (capabilities.features.languageModel) {
      console.log("\n3️⃣ Testing Language Model...");
      try {
        const response = await aiProvider.prompt(
          "Hello! Can you help me study for an exam?"
        );
        console.log(
          "✅ Language model response:",
          response.substring(0, 100) + "..."
        );
      } catch (error) {
        console.log("❌ Language model test failed:", error.message);
      }
    }

    // Test 4: Test Summarizer (if available)
    if (capabilities.features.summarizer) {
      console.log("\n4️⃣ Testing Summarizer...");
      try {
        const testText =
          "Chrome AI provides on-device artificial intelligence capabilities that run directly in the browser without needing to send data to external servers. This ensures privacy and enables AI features to work offline. The built-in AI can handle tasks like text generation, summarization, and content rewriting.";
        const summary = await aiProvider.summarize(testText, {
          length: "short",
        });
        console.log(
          "✅ Summarizer response:",
          summary.substring(0, 100) + "..."
        );
      } catch (error) {
        console.log("❌ Summarizer test failed:", error.message);
      }
    }

    // Test 5: Test Writer (if available)
    if (capabilities.features.writer) {
      console.log("\n5️⃣ Testing Writer...");
      try {
        const content = await aiProvider.writeText(
          "Write a short introduction to machine learning"
        );
        console.log("✅ Writer response:", content.substring(0, 100) + "...");
        // Test 7: Test Streaming (if available)
        if (capabilities.features.streaming) {
          console.log("\n7️⃣ Testing Streaming...");
          try {
            const stream = await aiProvider.promptStream(
              "Write a short poem about technology."
            );
            console.log("✅ Streaming response:");
            let streamedText = "";
            for await (const chunk of stream) {
              streamedText += chunk.text();
            }
            console.log(streamedText);
            console.log("✅ Streaming completed!");
          } catch (error) {
            console.log("❌ Streaming test failed:", error.message);
          }
        }
        console.log("✅ Rewritten:", rewritten);
      } catch (error) {
        console.log("❌ Rewriter test failed:", error.message);
      }
    }

    // Test 7: Test Streaming (if available)
    if (capabilities.features.streaming) {
      console.log("\n7️⃣ Testing Streaming...");
      try {
        const stream = await aiProvider.promptStream(
          "Write a short poem about technology."
        );
        console.log("✅ Streaming response:");
        for await (const chunk of stream) {
          process.stdout.write(chunk.text());
        }
        console.log("\n✅ Streaming completed!");
      } catch (error) {
        console.log("❌ Streaming test failed:", error.message);
      }
    }

    // Test 8: Test Inference Mode Switching
    console.log("\n8️⃣ Testing Inference Mode Switching...");
    const modesToTest = ["PREFER_ON_DEVICE", "PREFER_IN_CLOUD"];

    for (const mode of modesToTest) {
      try {
        console.log(`\n🔄 Testing ${mode} mode...`);
        aiProvider.setInferenceMode(mode);
        await aiProvider.initialize();

        const newCapabilities = aiProvider.getCapabilities();
        console.log(`✅ ${mode} capabilities:`, {
          mode: newCapabilities.mode,
          inferenceMode: newCapabilities.inferenceMode,
          private: newCapabilities.private,
        });

        // Quick test of the new mode
        const testResponse = await aiProvider.prompt(`Testing ${mode} mode`);
        console.log(
          `✅ ${mode} test response:`,
          testResponse.substring(0, 50) + "..."
        );
      } catch (error) {
        console.log(`❌ ${mode} mode test failed:`, error.message);
      }
    }

    // Restore default mode
    aiProvider.setInferenceMode("PREFER_ON_DEVICE");

    // Summary
    console.log("\n📊 Test Summary:");
    console.log("Final Mode:", capabilities.mode);
    console.log("Final Inference Mode:", capabilities.inferenceMode);
    console.log(
      "Privacy Mode:",
      capabilities.private
        ? "✅ On-device (Private)"
        : "⚠️ Cloud (May send data)"
    );
    console.log("Available Features:");
    console.log(
      "  - Language Model:",
      capabilities.features.languageModel ? "✅" : "❌"
    );
    console.log(
      "  - Summarizer:",
      capabilities.features.summarizer ? "✅" : "❌"
    );
    console.log("  - Writer:", capabilities.features.writer ? "✅" : "❌");
    console.log("  - Rewriter:", capabilities.features.rewriter ? "✅" : "❌");
    console.log(
      "  - Multimodal:",
      capabilities.features.multimodal ? "✅" : "❌"
    );
    console.log(
      "  - Streaming:",
      capabilities.features.streaming ? "✅" : "❌"
    );
    console.log(
      "  - Structured Output:",
      capabilities.features.structuredOutput ? "✅" : "❌"
    );
    console.log(
      "  - Hybrid Inference:",
      capabilities.features.hybridInference ? "✅" : "❌"
    );

    return {
      success: true,
      mode: capabilities.mode,
      inferenceMode: capabilities.inferenceMode,
      private: capabilities.private,
      features: capabilities.features,
    };
  } catch (error) {
    console.error("\n❌ Test failed with error:", error);
    return {
      success: false,
      error: error.message,
    };
  }
}

// Auto-run tests in development
if (typeof window !== "undefined" && window.location.hostname === "localhost") {
  console.log("🔧 Running Chrome AI & Firebase AI Logic tests...");
  testChromeAIIntegration();
}
