import React, { useState, useEffect, useRef } from "react";
import aiProvider from "../../utils/ai-provider";
import { storage } from "../../utils/storage-helper";

interface Flashcard {
  front: string;
  back: string;
  id: string;
  nextReview: string;
  interval: number;
  easeFactor: number;
  reviews: number;
}

export default function Popup() {
  // State management
  const [activeTab, setActiveTab] = useState("study");
  const [textInput, setTextInput] = useState("");
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [aiStatus, setAiStatus] = useState({
    mode: null,
    available: false,
    private: false,
  });
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalCards: 0,
    dueCards: 0,
    accuracy: 0,
  });
  const [summaryOutput, setSummaryOutput] = useState<string | null>(null);
  const [flashcardsOutput, setFlashcardsOutput] = useState<string | null>(null);
  const [questionsOutput, setQuestionsOutput] = useState<string | null>(null);
  const [questionType, setQuestionType] = useState("mcq");

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize on mount
  useEffect(() => {
    const init = async () => {
      try {
        const status = await aiProvider.initialize();
        setAiStatus(status as any);
        await loadStats();
        setLoading(false);
        console.log("✅ ExamAce ready!");
        console.log("AI Status:", status);
      } catch (error) {
        console.error("❌ Initialization error:", error);
        setAiStatus({ mode: null, available: false, private: false });
        setLoading(false);
      }
    };
    init();
  }, []);

  // Helper functions
  const loadStats = async () => {
    try {
      const { flashcards = [] } = await storage.get("flashcards");

      const today = new Date().toDateString();
      const dueToday = flashcards.filter(
        (card: Flashcard) => new Date(card.nextReview).toDateString() === today
      ).length;

      // Calculate accuracy (mock for now)
      const accuracy = flashcards.length > 0 ? 85 : 0;

      setStats({ totalCards: flashcards.length, dueCards: dueToday, accuracy });
    } catch (error) {
      console.error("Stats loading error:", error);
    }
  };

  const showLoading = (content: string) => {
    return `<div class="loading">${content}</div>`;
  };

  const showOutput = (content: string) => {
    return `<div class="prose prose-sm max-w-none">${content.replace(
      /\n/g,
      "<br>"
    )}</div>`;
  };

  const showError = (message: string) => {
    return `<div class="error">❌ ${message}</div>`;
  };

  const showSuccess = (message: string) => {
    return `<div class="success">✅ ${message}</div>`;
  };

  // Event handlers
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setUploadedImage(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleCapturePage = async () => {
    try {
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });
      chrome.tabs.sendMessage(tab.id, { action: "getContent" }, (response) => {
        if (response?.content) {
          setTextInput(response.content.substring(0, 5000));
        }
      });
    } catch (error) {
      console.error("Page capture error:", error);
    }
  };

  const handleSummarize = async () => {
    const text = textInput.trim();

    if (!text && !uploadedImage) {
      setSummaryOutput(showError("Please enter text or upload an image first"));
      return;
    }

    setSummaryOutput(showLoading("Analyzing content with AI..."));

    try {
      let result;

      if (text && uploadedImage) {
        // Multimodal: text + image
        result = await aiProvider.promptWithImage(
          `Analyze this content and create a comprehensive summary:\n\n${text}`,
          uploadedImage
        );
      } else if (uploadedImage) {
        // Image only
        result = await aiProvider.promptWithImage(
          "Analyze this image and extract all educational content. Explain what is shown and key concepts.",
          uploadedImage
        );
      } else {
        // Text only
        result = await aiProvider.summarize(text);
      }

      setSummaryOutput(showOutput(result));
      await storage.saveToHistory("summary", result);
    } catch (error: any) {
      setSummaryOutput(showError(`Error: ${error.message}`));
    }
  };

  const handleExplain = async () => {
    const text = textInput.trim();

    if (!text) {
      setSummaryOutput(showError("Please enter content to explain"));
      return;
    }

    setSummaryOutput(showLoading("Creating simple explanation..."));

    try {
      const result =
        await aiProvider.prompt(`Explain this concept in the simplest way possible, as if to a beginner:

${text}

Use:
- Simple language (no jargon)
- Real-world analogies
- Clear examples
- Step-by-step breakdown`);

      setSummaryOutput(showOutput(result));
      await storage.saveToHistory("explanation", result);
    } catch (error: any) {
      setSummaryOutput(showError(`Error: ${error.message}`));
    }
  };

  const parseFlashcards = (text: string): Flashcard[] => {
    const cards: Flashcard[] = [];
    const lines = text.split("\n");
    let currentQ = "";

    for (let line of lines) {
      line = line.trim();
      if (line.startsWith("Q:")) {
        currentQ = line.substring(2).trim();
      } else if (line.startsWith("A:") && currentQ) {
        cards.push({
          front: currentQ,
          back: line.substring(2).trim(),
          id: Date.now() + Math.random() + "",
          nextReview: new Date().toISOString(),
          interval: 1,
          easeFactor: 2.5,
          reviews: 0,
        });
        currentQ = "";
      }
    }

    return cards;
  };

  const displayFlashcards = (cards: Flashcard[]) => {
    let html = `
      <div class="success mb-4">
        ✅ Created ${cards.length} flashcards with spaced repetition!
      </div>
      <div class="text-sm text-gray-600 mb-3">
        💡 Tip: Click cards to flip and reveal answers
      </div>
    `;

    cards.forEach((card, index) => {
      html += `
        <div class="flashcard" onclick="this.classList.toggle('flipped')">
          <div class="front">
            <span class="text-primary font-bold">${index + 1}.</span> ${
        card.front
      }
          </div>
          <div class="back">
            <div class="text-sm text-gray-500 mb-1">Answer:</div>
            ${card.back}
          </div>
        </div>
      `;
    });

    return html;
  };

  const handleGenerateFlashcards = async () => {
    const text = textInput.trim();

    if (!text) {
      setFlashcardsOutput(
        showError("Please enter content in the Study tab first")
      );
      return;
    }

    setFlashcardsOutput(showLoading("Creating smart flashcards..."));

    try {
      const result =
        await aiProvider.prompt(`Create 8 high-quality flashcards from this content.

Format each as:
Q: [Clear, specific question]
A: [Concise, accurate answer]

Difficulty distribution:
- 3 basic recall questions (Remember level)
- 3 understanding questions (Understand level)
- 2 application questions (Apply level)

Content: ${text}`);

      const cards = parseFlashcards(result);

      if (cards.length === 0) {
        setFlashcardsOutput(
          showError("Failed to parse flashcards. Please try again.")
        );
        return;
      }

      await storage.saveFlashcards(cards);
      setFlashcardsOutput(displayFlashcards(cards));
      loadStats();
    } catch (error: any) {
      setFlashcardsOutput(showError(`Error: ${error.message}`));
    }
  };

  const handleReviewFlashcards = async () => {
    try {
      const allCards = await storage.getFlashcards();
      const dueCards = allCards.filter(
        (card: Flashcard) =>
          new Date(card.nextReview).toDateString() === new Date().toDateString()
      );

      if (dueCards.length === 0) {
        setFlashcardsOutput(
          showSuccess("🎉 No cards due today! Great job staying on track!")
        );
        return;
      }

      setFlashcardsOutput(displayFlashcards(dueCards));
    } catch (error: any) {
      setFlashcardsOutput(showError(`Error: ${error.message}`));
    }
  };

  const handleGenerateQuestions = async () => {
    const text = textInput.trim();

    if (!text) {
      setQuestionsOutput(
        showError("Please enter content in the Study tab first")
      );
      return;
    }

    setQuestionsOutput(showLoading("Generating practice questions..."));

    try {
      let prompt = "";

      switch (questionType) {
        case "mcq":
          prompt = `Create 5 multiple-choice questions from this content.

Format each as:
Q: [Clear question]
A) [Option 1]
B) [Option 2]
C) [Option 3]
D) [Option 4]
Correct: [Letter]
Explanation: [Why this answer is correct]

Content: ${text}`;
          break;

        case "fillblank":
          prompt = `Create 5 fill-in-the-blank questions.

Format:
Q: [Sentence with _____ for blank]
A: [Correct answer]

Content: ${text}`;
          break;

        case "truefalse":
          prompt = `Create 5 True/False questions.

Format:
Q: [Statement]
A: [True/False]
Explanation: [Why]

Content: ${text}`;
          break;

        case "short":
          prompt = `Create 5 short answer questions (2-3 sentences).

Format:
Q: [Question]
A: [Model answer]

Content: ${text}`;
          break;

        case "blooms":
          prompt = `Create 3 Higher-Order Thinking questions using Bloom's Taxonomy:

1. ANALYZE: Question requiring comparison/contrast
2. EVALUATE: Question requiring critical judgment
3. CREATE: Question requiring synthesis of ideas

For each, provide:
- The question
- A model answer

Content: ${text}`;
          break;
      }

      const result = await aiProvider.prompt(prompt);
      setQuestionsOutput(showOutput(result));
      await storage.saveToHistory("questions", result);
    } catch (error: any) {
      setQuestionsOutput(showError(`Error: ${error.message}`));
    }
  };

  const handleStartExam = async () => {
    const text = textInput.trim();

    if (!text) {
      setQuestionsOutput(
        showError("Please enter content in the Study tab first")
      );
      return;
    }

    setQuestionsOutput(showLoading("Setting up mock exam..."));

    try {
      const result =
        await aiProvider.prompt(`Create a 30-minute mock exam from this content.

Structure:
- 10 Multiple Choice Questions (2 min each, 20 min total)
- 5 Short Answer Questions (2 min each, 10 min total)

Difficulty:
- 40% Easy (basic recall)
- 40% Medium (understanding)
- 20% Hard (application/analysis)

Include:
1. Clear instructions
2. Time allocation per section
3. Point distribution
4. Answer key at the end

Content: ${text}`);

      const examHtml = `
        <div class="bg-yellow-100 border-2 border-yellow-400 rounded-lg p-4 mb-4">
          <div class="font-bold text-gray-800 mb-2">⏱️ Mock Exam Mode</div>
          <div class="text-sm text-gray-700">
            • Set a 30-minute timer<br>
            • Attempt all questions without AI help<br>
            • Check answers at the end
          </div>
        </div>
        <div class="prose prose-sm max-w-none">
          ${result.replace(/\n/g, "<br>")}
        </div>
      `;

      setQuestionsOutput(examHtml);
    } catch (error: any) {
      setQuestionsOutput(showError(`Error: ${error.message}`));
    }
  };

  const handleExport = async () => {
    try {
      const data = await storage.get(null);
      const json = JSON.stringify(data, null, 2);
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      a.download = `examace-data-${Date.now()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      alert("✅ Data exported successfully!");
    } catch (error) {
      alert("❌ Export failed: " + error.message);
    }
  };

  const handleClear = async () => {
    if (!confirm("⚠️ Clear ALL data? This cannot be undone!")) {
      return;
    }

    try {
      await storage.clear();
      await loadStats();
      alert("✅ All data cleared!");
    } catch (error) {
      alert("❌ Clear failed: " + error.message);
    }
  };

  return (
    <div className="w-[480px] min-h-[600px] bg-gradient-to-br from-primary to-secondary p-5">
      <div className="bg-white rounded-xl shadow-2xl p-6">
        {/* Header */}
        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold text-primary mb-2">🧠 ExamAce</h1>
          <div
            className={`inline-block px-4 py-2 rounded-full text-sm font-semibold ${
              !aiStatus.available
                ? "bg-red-100 text-red-800"
                : aiStatus.mode === "builtin"
                ? "bg-green-100 text-green-800"
                : "bg-blue-100 text-blue-800"
            }`}
          >
            {!aiStatus.available ? (
              <span>❌ AI Unavailable</span>
            ) : aiStatus.mode === "builtin" ? (
              <span>✨ On-Device AI • 100% Private</span>
            ) : (
              <span>☁️ Cloud AI • Online Mode</span>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b-2 border-gray-200">
          <button
            className={`tab-btn ${activeTab === "study" ? "active" : ""}`}
            onClick={() => setActiveTab("study")}
          >
            <span className="text-lg">📚</span>
            <span>Study</span>
          </button>
          <button
            className={`tab-btn ${activeTab === "flashcards" ? "active" : ""}`}
            onClick={() => setActiveTab("flashcards")}
          >
            <span className="text-lg">🎴</span>
            <span>Cards</span>
          </button>
          <button
            className={`tab-btn ${activeTab === "practice" ? "active" : ""}`}
            onClick={() => setActiveTab("practice")}
          >
            <span className="text-lg">✍️</span>
            <span>Practice</span>
          </button>
          <button
            className={`tab-btn ${activeTab === "stats" ? "active" : ""}`}
            onClick={() => setActiveTab("stats")}
          >
            <span className="text-lg">📊</span>
            <span>Stats</span>
          </button>
        </div>

        {/* Study Tab */}
        <div
          className={`tab-content ${
            activeTab === "study" ? "active" : "hidden"
          }`}
        >
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                📝 Input Content
              </label>
              <textarea
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                className="w-full h-32 p-3 border-2 border-gray-300 rounded-lg focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none resize-none transition-all"
                placeholder="Paste your study material here...&#10;&#10;• Lecture notes&#10;• Textbook excerpts&#10;• Practice problems&#10;• Any content you want to learn"
              ></textarea>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                📷 Upload Image (Optional)
              </label>
              <div className="relative">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
                <label
                  onClick={() => fileInputRef.current?.click()}
                  className={`upload-area block w-full ${
                    uploadedImage ? "has-file" : ""
                  }`}
                >
                  {uploadedImage ? (
                    <div className="text-center">
                      <div className="text-3xl mb-2">✅</div>
                      <div className="font-semibold text-gray-700">
                        Image uploaded
                      </div>
                      <div className="text-sm text-gray-500">
                        Click to change
                      </div>
                    </div>
                  ) : (
                    <div className="text-center">
                      <div className="text-3xl mb-2">📸</div>
                      <div className="font-semibold text-gray-700">
                        Click to upload
                      </div>
                      <div className="text-sm text-gray-500">
                        Diagrams, screenshots, notes
                      </div>
                    </div>
                  )}
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2">
              <button onClick={handleSummarize} className="btn-primary">
                <span className="text-lg">✨</span>
                <span>Summarize with AI</span>
              </button>
              <button onClick={handleExplain} className="btn-secondary">
                <span className="text-lg">💡</span>
                <span>Explain Simply</span>
              </button>
              <button onClick={handleCapturePage} className="btn-secondary">
                <span className="text-lg">🌐</span>
                <span>Capture Current Page</span>
              </button>
            </div>

            {summaryOutput && (
              <div
                className="output"
                dangerouslySetInnerHTML={{ __html: summaryOutput }}
              />
            )}
          </div>
        </div>

        {/* Flashcards Tab */}
        <div
          className={`tab-content ${
            activeTab === "flashcards" ? "active" : "hidden"
          }`}
        >
          <div className="space-y-4">
            <div className="bg-gradient-to-r from-purple-100 to-pink-100 p-4 rounded-lg">
              <div className="font-semibold text-gray-800 mb-1">
                🎯 Smart Flashcards
              </div>
              <div className="text-sm text-gray-600">
                AI generates cards with spaced repetition scheduling
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2">
              <button
                onClick={handleGenerateFlashcards}
                className="btn-primary"
              >
                <span className="text-lg">🎲</span>
                <span>Generate Flashcards</span>
              </button>
              <button
                onClick={handleReviewFlashcards}
                className="btn-secondary"
              >
                <span className="text-lg">📅</span>
                <span>Review Due Cards</span>
              </button>
            </div>

            {flashcardsOutput && (
              <div
                className="output"
                dangerouslySetInnerHTML={{ __html: flashcardsOutput }}
              />
            )}
          </div>
        </div>

        {/* Practice Tab */}
        <div
          className={`tab-content ${
            activeTab === "practice" ? "active" : "hidden"
          }`}
        >
          <div className="space-y-4">
            <div className="bg-gradient-to-r from-blue-100 to-cyan-100 p-4 rounded-lg">
              <div className="font-semibold text-gray-800 mb-1">
                ✍️ Practice Questions
              </div>
              <div className="text-sm text-gray-600">
                Multiple question types based on Bloom's Taxonomy
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Question Type
              </label>
              <select
                value={questionType}
                onChange={(e) => setQuestionType(e.target.value)}
                className="w-full p-3 border-2 border-gray-300 rounded-lg focus:border-primary outline-none"
              >
                <option value="mcq">Multiple Choice (MCQ)</option>
                <option value="fillblank">Fill in the Blanks</option>
                <option value="truefalse">True/False</option>
                <option value="short">Short Answer</option>
                <option value="blooms">Higher Order (Bloom's)</option>
              </select>
            </div>

            <div className="grid grid-cols-1 gap-2">
              <button onClick={handleGenerateQuestions} className="btn-primary">
                <span className="text-lg">🎲</span>
                <span>Generate Questions</span>
              </button>
              <button onClick={handleStartExam} className="btn-secondary">
                <span className="text-lg">⏱️</span>
                <span>Start Mock Exam</span>
              </button>
            </div>

            {questionsOutput && (
              <div
                className="output"
                dangerouslySetInnerHTML={{ __html: questionsOutput }}
              />
            )}
          </div>
        </div>

        {/* Stats Tab */}
        <div
          className={`tab-content ${
            activeTab === "stats" ? "active" : "hidden"
          }`}
        >
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="stat-card">
                <div className="text-3xl font-bold">{stats.totalCards}</div>
                <div className="text-xs opacity-90">Total Cards</div>
              </div>
              <div className="stat-card">
                <div className="text-3xl font-bold">{stats.dueCards}</div>
                <div className="text-xs opacity-90">Due Today</div>
              </div>
              <div className="stat-card">
                <div className="text-3xl font-bold">{stats.accuracy}%</div>
                <div className="text-xs opacity-90">Accuracy</div>
              </div>
            </div>

            <div className="bg-gradient-to-r from-green-100 to-emerald-100 p-4 rounded-lg">
              <div className="font-semibold text-gray-800 mb-2">
                📈 Progress
              </div>
              <div className="text-sm text-gray-600">
                Keep studying daily to maintain your streak!
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2">
              <button onClick={handleExport} className="btn-secondary">
                <span className="text-lg">📤</span>
                <span>Export All Data</span>
              </button>
              <button onClick={handleClear} className="btn-danger">
                <span className="text-lg">🗑️</span>
                <span>Clear All Data</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
