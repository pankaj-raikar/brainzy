// Smart AI Provider - Hybrid on-device and cloud AI
import { initFirebase, InferenceMode } from "../config/firebase-config.js";

class AIProvider {
  constructor(options = {}) {
    this.inferenceMode = options.inferenceMode || "PREFER_ON_DEVICE"; // PREFER_ON_DEVICE, ONLY_ON_DEVICE, PREFER_IN_CLOUD, ONLY_IN_CLOUD
    this.mode = null; // 'builtin', 'firebase', or null
    this.builtinSession = null;
    this.builtinSummarizer = null;
    this.builtinWriter = null;
    this.builtinRewriter = null;
    this.firebaseModel = null;
    this.modelInfo = null; // Store model information from samples pattern
    this.initializationPromise = null;
  }

  async initialize() {
    // Prevent multiple simultaneous initializations
    if (this.initializationPromise) {
      return this.initializationPromise;
    }

    this.initializationPromise = this._doInitialize();
    return this.initializationPromise;
  }

  async _doInitialize() {
    console.log("🔍 Checking AI availability using Chrome samples patterns...");

    // Check if we should use Chrome Built-in AI
    const shouldUseBuiltin = this.inferenceMode === "PREFER_ON_DEVICE" || this.inferenceMode === "ONLY_ON_DEVICE";

    if (shouldUseBuiltin) {
      // Try Chrome Built-in AI first using patterns from samples
      try {
        // Check availability using the pattern from summarization sample
        if (typeof self !== 'undefined' && 'LanguageModel' in self) {
          console.log("✅ LanguageModel API available in self");

          // Get default parameters using pattern from samples
          let defaultParams;
          try {
            defaultParams = await self.LanguageModel.params();
            console.log("✅ Model default parameters:", defaultParams);
          } catch (error) {
            console.log("⚠️ Could not get default parameters:", error.message);
            defaultParams = { defaultTemperature: 0.8, defaultTopK: 3, maxTopK: 8 };
          }

          // Create LanguageModel session using pattern from samples
          const sessionParams = {
            temperature: defaultParams.defaultTemperature || 0.8,
            topK: Math.min(defaultParams.defaultTopK || 3, defaultParams.maxTopK || 8),
            // Specify output language to avoid warnings
            outputLanguage: 'en'
          };

          this.builtinSession = await self.LanguageModel.create(sessionParams);
          console.log("✅ LanguageModel session created successfully");

          // Initialize Summarizer if available (using pattern from summarization sample)
          if (typeof Summarizer !== 'undefined') {
            const summarizerAvailability = await Summarizer.availability();
            console.log("📋 Summarizer availability:", summarizerAvailability);

            if (summarizerAvailability === 'available') {
              // Only initialize immediately if readily available
              const summarizerOptions = {
                sharedContext: 'this is educational content',
                type: 'key-points',
                format: 'markdown',
                length: 'medium'
              };

              this.builtinSummarizer = await Summarizer.create(summarizerOptions);
              console.log("✅ Summarizer created successfully");
            } else if (summarizerAvailability === 'downloadable') {
              console.log("📥 Summarizer available for download - will initialize on first use");
            }
          }

          // Initialize Writer if available (using pattern from samples)
          if (typeof Writer !== 'undefined') {
            const writerAvailability = await Writer.availability();
            console.log("✍️ Writer availability:", writerAvailability);

            if (writerAvailability === 'available') {
              const writerOptions = {
                tone: 'formal',
                format: 'markdown',
                length: 'medium'
              };

              this.builtinWriter = await Writer.create(writerOptions);
              console.log("✅ Writer created successfully");
            } else if (writerAvailability === 'downloadable') {
              console.log("📥 Writer available for download - will initialize on first use");
            }
          }

          // Initialize Rewriter if available
          if (typeof Rewriter !== 'undefined') {
            const rewriterAvailability = await Rewriter.availability();
            console.log("🔄 Rewriter availability:", rewriterAvailability);

            if (rewriterAvailability === 'available') {
              const rewriterOptions = {
                tone: 'formal',
                length: 'same'
              };

              this.builtinRewriter = await Rewriter.create(rewriterOptions);
              console.log("✅ Rewriter created successfully");
            } else if (rewriterAvailability === 'downloadable') {
              console.log("📥 Rewriter available for download - will initialize on first use");
            }
          }

          this.mode = "builtin";
          console.log("✅ Using Chrome Built-in AI (on-device) - Gemini Nano");
          return {
            mode: "builtin",
            available: true,
            private: true,
            inferenceMode: this.inferenceMode,
            features: {
              languageModel: true,
              summarizer: !!this.builtinSummarizer,
              writer: !!this.builtinWriter,
              rewriter: !!this.builtinRewriter,
              multimodal: true
            },
            modelInfo: {
              defaultTemperature: defaultParams.defaultTemperature,
              defaultTopK: defaultParams.defaultTopK,
              maxTopK: defaultParams.maxTopK
            }
          };

        } else {
          console.log("⚠️ LanguageModel API not available in self");
        }

        // Fallback to checking the ai object (current implementation)
        if (typeof ai !== "undefined" && ai.languageModel) {
          console.log("🔄 Falling back to ai.languageModel API");

          const capabilities = await ai.languageModel.capabilities();

          if (capabilities?.available === "readily") {
            this.builtinSession = await ai.languageModel.create();

            // Also initialize summarizer if available
            if (ai.summarizer) {
              const summarizerCap = await ai.summarizer.capabilities();
              if (summarizerCap?.available === "readily") {
                this.builtinSummarizer = await ai.summarizer.create();
              }
            }

            // Initialize writer if available
            if (ai.writer) {
              const writerCap = await ai.writer.capabilities();
              if (writerCap?.available === "readily") {
                this.builtinWriter = await ai.writer.create();
              }
            }

            if (ai.rewriter) {
              const rewriterCap = await ai.rewriter.capabilities();
              if (rewriterCap?.available === "readily") {
                this.builtinRewriter = await ai.rewriter.create();
              }
            }

            this.mode = "builtin";
            return {
              mode: "builtin",
              available: true,
              private: true,
              inferenceMode: this.inferenceMode,
              features: {
                languageModel: true,
                summarizer: !!this.builtinSummarizer,
                writer: !!this.builtinWriter,
                rewriter: !!this.builtinRewriter,
                multimodal: true
              }
            };
          }
        }

      } catch (error) {
        console.log("⚠️ Built-in AI not available:", error.message);
        if (this.inferenceMode === "ONLY_ON_DEVICE") {
          throw error;
        }
      }
    }

    // Firebase AI Logic fallback
    try {
      this.firebaseModel = await initFirebase();
      if (this.firebaseModel) {
        this.mode = "firebase";
        console.log("✅ Using Firebase AI Logic (hybrid inference)");
        return {
          mode: "firebase",
          available: true,
          private: false,
          inferenceMode: this.inferenceMode,
          features: {
            languageModel: true,
            summarizer: true,
            writer: true,
            rewriter: true,
            multimodal: true,
            streaming: true,
            structuredOutput: true,
            hybridInference: true
          }
        };
      }
    } catch (error) {
      console.error("❌ Firebase AI Logic initialization failed:", error);
    }

    this.mode = null;
    return { mode: null, available: false, inferenceMode: this.inferenceMode };
  }

  async summarize(text, options = {}) {
    if (!this.mode) {
      await this.initialize();
    }

    switch (this.mode) {
      case "builtin":
        // Lazy initialization for downloadable models
        if (!this.builtinSummarizer) {
          if (typeof Summarizer !== 'undefined') {
            const availability = await Summarizer.availability();
            if (availability === 'available' || availability === 'downloadable') {
              const summarizerOptions = {
                sharedContext: 'this is educational content',
                type: 'key-points',
                format: 'markdown',
                length: 'medium'
              };

              this.builtinSummarizer = await Summarizer.create(summarizerOptions);

              if (availability === 'downloadable') {
                this.builtinSummarizer.addEventListener('downloadprogress', (e) => {
                  console.log(`📥 Summarizer downloaded ${Math.round(e.loaded * 100)}%`);
                });
                await this.builtinSummarizer.ready;
              }

              console.log("✅ Summarizer initialized on-demand");
            }
          }
        }

        if (!this.builtinSummarizer) {
          throw new Error("Summarizer not available");
        }

        return await this.builtinSummarizer.summarize(text, options);

      case "firebase":
        if (!this.firebaseModel) {
          throw new Error("Firebase AI Logic model not available");
        }

        let summaryPrompt = `Summarize this text`;
        if (options.length) {
          summaryPrompt += ` in ${options.length} length`;
        }
        if (options.format) {
          summaryPrompt += ` in ${options.format} format`;
        }
        if (options.context) {
          summaryPrompt += ` in the context of: ${options.context}`;
        }
        summaryPrompt += `:\n\n${text}`;

        const result = await this.firebaseModel.generateContent(summaryPrompt);
        return result.response.text();

      default:
        throw new Error("No AI provider available. Please check your setup.");
    }
  }

  async prompt(text) {
    if (!this.mode) await this.initialize();

    switch (this.mode) {
      case "builtin":
        if (!this.builtinSession) throw new Error("Language model not available");
        return await this.builtinSession.prompt(text);

      case "firebase":
        if (!this.firebaseModel) throw new Error("Firebase AI Logic model not available");
        const result = await this.firebaseModel.generateContent(text);
        return result.response.text();

      default:
        throw new Error("No AI provider available. Please check your setup.");
    }
  }

  async promptWithImage(text, imageDataUrl) {
    if (!this.mode) await this.initialize();

    switch (this.mode) {
      case "builtin":
        if (!this.builtinSession) throw new Error("Language model not available");

        try {
          const response = await fetch(imageDataUrl);
          const blob = await response.blob();
          const imageBitmap = await createImageBitmap(blob);

          const multimodalPrompt = [{
            role: 'user',
            content: [
              { type: 'text', value: text },
              { type: 'image', value: imageBitmap }
            ]
          }];

          return await this.builtinSession.prompt(multimodalPrompt);
        } catch (error) {
          throw new Error(`Multimodal prompt failed: ${error.message}`);
        }

      case "firebase":
        if (!this.firebaseModel) throw new Error("Firebase AI Logic model not available");
        const base64Data = imageDataUrl.split(",")[1];
        const mimeType = imageDataUrl.split(";")[0].split(":")[1];

        const imagePart = {
          inlineData: {
            data: base64Data,
            mimeType: mimeType || "image/jpeg",
          },
        };

        const result = await this.firebaseModel.generateContent([text, imagePart]);
        return result.response.text();

      default:
        throw new Error("No AI provider available. Please check your setup.");
    }
  }

  async writeText(prompt, options = {}) {
    if (!this.mode) await this.initialize();

    switch (this.mode) {
      case "builtin":
        // Lazy initialization for downloadable models
        if (!this.builtinWriter) {
          if (typeof Writer !== 'undefined') {
            const availability = await Writer.availability();
            if (availability === 'available' || availability === 'downloadable') {
              this.builtinWriter = await Writer.create({
                tone: 'formal',
                format: 'markdown',
                length: 'medium'
              });

              if (availability === 'downloadable') {
                this.builtinWriter.addEventListener('downloadprogress', (e) => {
                  console.log(`📥 Writer downloaded ${Math.round(e.loaded * 100)}%`);
                });
                await this.builtinWriter.ready;
              }

              console.log("✅ Writer initialized on-demand");
            }
          }
        }

        if (!this.builtinWriter) throw new Error("Writer not available");
        return await this.builtinWriter.write(prompt, options);

      case "firebase":
        if (!this.firebaseModel) throw new Error("Firebase AI Logic model not available");
        let writePrompt = prompt;
        if (options.length) writePrompt += ` Please make the content ${options.length}.`;
        if (options.format) writePrompt += ` Format the response in ${options.format}.`;
        if (options.tone) writePrompt += ` Use a ${options.tone} tone.`;

        const result = await this.firebaseModel.generateContent(writePrompt);
        return result.response.text();

      default:
        throw new Error("No AI provider available. Please check your setup.");
    }
  }

  async rewriteText(text, options = {}) {
    if (!this.mode) await this.initialize();

    switch (this.mode) {
      case "builtin":
        // Lazy initialization for downloadable models
        if (!this.builtinRewriter) {
          if (typeof Rewriter !== 'undefined') {
            const availability = await Rewriter.availability();
            if (availability === 'available' || availability === 'downloadable') {
              this.builtinRewriter = await Rewriter.create({
                tone: 'formal',
                length: 'same'
              });

              if (availability === 'downloadable') {
                this.builtinRewriter.addEventListener('downloadprogress', (e) => {
                  console.log(`📥 Rewriter downloaded ${Math.round(e.loaded * 100)}%`);
                });
                await this.builtinRewriter.ready;
              }

              console.log("✅ Rewriter initialized on-demand");
            }
          }
        }

        if (!this.builtinRewriter) throw new Error("Rewriter not available");
        return await this.builtinRewriter.rewrite(text, options);

      case "firebase":
        if (!this.firebaseModel) throw new Error("Firebase AI Logic model not available");
        let rewritePrompt = `Rewrite this text`;
        if (options.tone) rewritePrompt += ` in a ${options.tone} tone`;
        if (options.length) rewritePrompt += ` to be ${options.length}`;
        if (options.style) rewritePrompt += ` in ${options.style} style`;
        rewritePrompt += `:\n\n${text}`;

        const result = await this.firebaseModel.generateContent(rewritePrompt);
        return result.response.text();

      default:
        throw new Error("No AI provider available. Please check your setup.");
    }
  }

  async promptStream(text) {
    if (!this.mode) await this.initialize();

    if (this.mode === "firebase" && this.firebaseModel) {
      const stream = await this.firebaseModel.generateContentStream(text);
      return stream;
    } else if (this.mode === "builtin" && this.builtinSession) {
      return await this.prompt(text);
    }

    throw new Error("No AI provider available for streaming.");
  }

  async promptWithImageStream(text, imageDataUrl) {
    if (!this.mode) await this.initialize();

    if (this.mode === "firebase" && this.firebaseModel) {
      const base64Data = imageDataUrl.split(",")[1];
      const mimeType = imageDataUrl.split(";")[0].split(":")[1];

      const imagePart = {
        inlineData: {
          data: base64Data,
          mimeType: mimeType || "image/jpeg",
        },
      };

      const stream = await this.firebaseModel.generateContentStream([text, imagePart]);
      return stream;
    } else if (this.mode === "builtin" && this.builtinSession) {
      return await this.promptWithImage(text, imageDataUrl);
    }

    throw new Error("No AI provider available for multimodal streaming.");
  }

  // Detect on-device AI availability using patterns from samples
  static async detectOnDeviceAI() {
    const capabilities = {
      available: false,
      languageModel: false,
      summarizer: false,
      writer: false,
      rewriter: false,
      modelInfo: null
    };

    try {
      if (typeof self !== 'undefined' && 'LanguageModel' in self) {
        capabilities.languageModel = true;

        try {
          capabilities.modelInfo = await self.LanguageModel.params();
        } catch (error) {
          console.log("⚠️ Could not get LanguageModel params:", error.message);
        }

        if (typeof Summarizer !== 'undefined') {
          const summarizerAvailability = await Summarizer.availability();
          capabilities.summarizer = summarizerAvailability === 'available' || summarizerAvailability === 'downloadable';
        }

        if (typeof Writer !== 'undefined') {
          const writerAvailability = await Writer.availability();
          capabilities.writer = writerAvailability === 'available' || writerAvailability === 'downloadable';
        }

        if (typeof Rewriter !== 'undefined') {
          const rewriterAvailability = await Rewriter.availability();
          capabilities.rewriter = rewriterAvailability === 'available' || rewriterAvailability === 'downloadable';
        }

        capabilities.available = capabilities.languageModel || capabilities.summarizer || capabilities.writer || capabilities.rewriter;
      }

      if (typeof ai !== 'undefined' && ai.languageModel) {
        const languageModelCap = await ai.languageModel.capabilities();
        if (languageModelCap?.available === 'readily') {
          capabilities.languageModel = true;
          capabilities.available = true;
        }
      }

    } catch (error) {
      console.log("⚠️ Error detecting on-device AI:", error.message);
    }

    return capabilities;
  }

  getCapabilities() {
    return {
      mode: this.mode,
      inferenceMode: this.inferenceMode,
      private: this.isPrivate(),
      online: this.isOnline(),
      features: {
        languageModel: this.mode === "builtin" ? !!this.builtinSession : !!this.firebaseModel,
        summarizer: this.mode === "builtin" ? !!this.builtinSummarizer : !!this.firebaseModel,
        writer: this.mode === "builtin" ? !!this.builtinWriter : !!this.firebaseModel,
        rewriter: this.mode === "builtin" ? !!this.builtinRewriter : !!this.firebaseModel,
        multimodal: true,
        streaming: this.mode === "firebase" ? !!this.firebaseModel : false,
        structuredOutput: this.mode === "firebase" ? !!this.firebaseModel : false,
        hybridInference: this.mode === "firebase" ? true : false
      },
      modelInfo: this.mode === "builtin" ? this.modelInfo : null
    };
  }

  getMode() {
    return {
      provider: this.mode,
      inferenceMode: this.inferenceMode
    };
  }

  getInferenceMode() {
    return this.inferenceMode;
  }

  setInferenceMode(mode) {
    const validModes = ["PREFER_ON_DEVICE", "ONLY_ON_DEVICE", "PREFER_IN_CLOUD", "ONLY_IN_CLOUD"];
    if (!validModes.includes(mode)) {
      throw new Error(`Invalid inference mode: ${mode}. Valid modes are: ${validModes.join(", ")}`);
    }

    this.initializationPromise = null;
    this.inferenceMode = mode;
    this.mode = null;
    this.firebaseModel = null;
    this.builtinSession = null;
    this.builtinSummarizer = null;
    this.builtinWriter = null;
    this.builtinRewriter = null;
    this.modelInfo = null;
  }

  destroy() {
    if (this.builtinSession && this.builtinSession.destroy) {
      this.builtinSession.destroy();
      this.builtinSession = null;
    }

    if (this.builtinSummarizer && this.builtinSummarizer.destroy) {
      this.builtinSummarizer.destroy();
      this.builtinSummarizer = null;
    }

    if (this.builtinWriter && this.builtinWriter.destroy) {
      this.builtinWriter.destroy();
      this.builtinWriter = null;
    }

    if (this.builtinRewriter && this.builtinRewriter.destroy) {
      this.builtinRewriter.destroy();
      this.builtinRewriter = null;
    }

    this.mode = null;
    this.initializationPromise = null;
  }

  reset() {
    this.destroy();
  }

  isPrivate() {
    return this.mode === "builtin";
  }

  isOnline() {
    return this.mode === "firebase";
  }
}

// Singleton instance
const aiProvider = new AIProvider();
export default aiProvider;
