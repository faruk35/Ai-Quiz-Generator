/**
 * QuizPulse - App Logic & API Controller
 */

document.addEventListener('DOMContentLoaded', () => {
  
  // ==========================================================================
  // App State
  // ==========================================================================
  const state = {
    apiKey: localStorage.getItem('gemini_quiz_api_key') || '',
    quizData: null,
    config: {
      topic: '',
      count: 10,
      difficulty: 'Medium',
      type: 'multiple'
    },
    currentIndex: 0,
    userAnswers: [], // stores index of answers selected by user
    score: 0,
    secondsElapsed: 0,
    timerInterval: null,
    isAnswered: false,
    resolvedModel: localStorage.getItem('gemini_quiz_resolved_model') || 'models/gemini-2.5-flash'
  };

  // ==========================================================================
  // DOM Elements
  // ==========================================================================
  const elements = {
    // Orbs
    orbs: [document.querySelector('.orb-1'), document.querySelector('.orb-2'), document.querySelector('.orb-3')],
    
    // Header
    apiStatusBadge: document.getElementById('api-status-badge'),
    badgeText: document.querySelector('#api-status-badge .badge-text'),
    
    // Screens
    screens: {
      api: document.getElementById('api-screen'),
      config: document.getElementById('config-screen'),
      loading: document.getElementById('loading-screen'),
      play: document.getElementById('play-screen'),
      results: document.getElementById('results-screen')
    },
    
    // API Screen
    apiForm: document.getElementById('api-form'),
    apiKeyInput: document.getElementById('api-key-input'),
    toggleVisibilityBtn: document.getElementById('toggle-key-visibility'),
    eyeIcon: document.getElementById('eye-icon'),
    apiErrorMsg: document.getElementById('api-error-msg'),
    apiSubmitBtn: document.getElementById('api-submit-btn'),
    apiSpinner: document.getElementById('api-spinner'),
    
    // Config Screen
    configForm: document.getElementById('quiz-config-form'),
    quizTopic: document.getElementById('quiz-topic'),
    quizCount: document.getElementById('quiz-count'),
    quizCountVal: document.getElementById('quiz-count-value'),
    suggestionPills: document.querySelectorAll('.suggestion-pill'),
    disconnectKeyBtn: document.getElementById('disconnect-key-btn'),
    
    // Loading Screen
    loadingTitle: document.getElementById('loading-title'),
    loadingSubtitle: document.getElementById('loading-subtitle'),
    stepConnect: document.getElementById('step-connect'),
    stepGenerate: document.getElementById('step-generate'),
    stepParse: document.getElementById('step-parse'),
    
    // Play Screen
    playQuizTitle: document.getElementById('play-quiz-title'),
    playDifficultyBadge: document.getElementById('play-difficulty-badge'),
    quizTimer: document.getElementById('quiz-timer'),
    currentQuestionNum: document.getElementById('current-question-num'),
    totalQuestionsNum: document.getElementById('total-questions-num'),
    currentLiveScore: document.getElementById('current-live-score'),
    progressFill: document.getElementById('quiz-progress-fill'),
    questionText: document.getElementById('question-text'),
    choicesContainer: document.getElementById('choices-container'),
    explanationPanel: document.getElementById('explanation-panel'),
    explanationText: document.getElementById('explanation-text'),
    quitBtn: document.getElementById('quit-quiz-btn'),
    nextBtn: document.getElementById('next-question-btn'),
    
    // Results Screen
    resultsQuizTitle: document.getElementById('results-quiz-title'),
    scoreProgressCircle: document.getElementById('score-progress-circle'),
    scorePercentVal: document.getElementById('score-percent-val'),
    scoreFractionVal: document.getElementById('score-fraction-val'),
    feedbackTitle: document.getElementById('result-feedback-title'),
    feedbackMsg: document.getElementById('result-feedback-msg'),
    statTime: document.getElementById('stat-time-val'),
    statAccuracy: document.getElementById('stat-accuracy-val'),
    reviewList: document.getElementById('review-list'),
    retryBtn: document.getElementById('retry-quiz-btn'),
    newQuizBtn: document.getElementById('new-quiz-btn')
  };

  // ==========================================================================
  // Navigation & Screen Management
  // ==========================================================================
  function showScreen(screenKey) {
    Object.keys(elements.screens).forEach(key => {
      elements.screens[key].classList.remove('active');
    });
    
    // Add active class to transition in
    setTimeout(() => {
      elements.screens[screenKey].classList.add('active');
    }, 50);

    // Dynamic backgrounds shifting per screen
    shiftBackgroundOrbs(screenKey);
  }

  function shiftBackgroundOrbs(screenKey) {
    const coords = {
      api: [
        { top: '-10%', left: '-10%', color: 'hsla(263, 90%, 55%, 0.3)' },
        { bottom: '-10%', right: '-10%', color: 'hsla(190, 90%, 50%, 0.2)' },
        { top: '40%', left: '50%', color: 'hsla(320, 90%, 50%, 0.15)' }
      ],
      config: [
        { top: '-20%', left: '40%', color: 'hsla(263, 90%, 55%, 0.2)' },
        { bottom: '10%', right: '60%', color: 'hsla(190, 90%, 50%, 0.35)' },
        { top: '80%', left: '80%', color: 'hsla(320, 90%, 50%, 0.2)' }
      ],
      loading: [
        { top: '30%', left: '30%', color: 'hsla(263, 90%, 55%, 0.4)' },
        { bottom: '30%', right: '30%', color: 'hsla(190, 90%, 50%, 0.4)' },
        { top: '50%', left: '50%', color: 'hsla(320, 90%, 50%, 0.3)' }
      ],
      play: [
        { top: '-15%', left: '10%', color: 'hsla(263, 90%, 55%, 0.25)' },
        { bottom: '-15%', right: '10%', color: 'hsla(190, 90%, 50%, 0.25)' },
        { top: '30%', left: '80%', color: 'hsla(142, 71%, 45%, 0.1)' }
      ],
      results: [
        { top: '10%', left: '10%', color: 'hsla(142, 71%, 45%, 0.3)' },
        { bottom: '10%', right: '10%', color: 'hsla(263, 90%, 55%, 0.3)' },
        { top: '50%', left: '50%', color: 'hsla(320, 90%, 50%, 0.2)' }
      ]
    };

    const currentCoords = coords[screenKey] || coords.api;
    elements.orbs.forEach((orb, i) => {
      if (orb && currentCoords[i]) {
        orb.style.top = currentCoords[i].top || '';
        orb.style.bottom = currentCoords[i].bottom || '';
        orb.style.left = currentCoords[i].left || '';
        orb.style.right = currentCoords[i].right || '';
        orb.style.background = `radial-gradient(circle, ${currentCoords[i].color} 0%, transparent 70%)`;
      }
    });
  }

  // Check state and initialize badge status
  function checkInitialState() {
    if (state.apiKey) {
      elements.apiStatusBadge.className = 'api-badge status-connected';
      elements.badgeText.textContent = 'API Connected';
      showScreen('config');
    } else {
      elements.apiStatusBadge.className = 'api-badge status-disconnected';
      elements.badgeText.textContent = 'API Disconnected';
      showScreen('api');
    }
  }

  // ==========================================================================
  // API Core Functions (Gemini Direct Calls)
  // ==========================================================================
  function cleanJSONString(str) {
    let cleaned = str.trim();
    if (cleaned.startsWith('```json')) {
      cleaned = cleaned.slice(7);
    } else if (cleaned.startsWith('```')) {
      cleaned = cleaned.slice(3);
    }
    if (cleaned.endsWith('```')) {
      cleaned = cleaned.slice(0, -3);
    }
    return cleaned.trim();
  }

  function findBestModel(modelsList) {
    const supportedModels = modelsList.filter(m => 
      m.supportedGenerationMethods && 
      m.supportedGenerationMethods.includes('generateContent') &&
      m.name.startsWith('models/gemini')
    );
    
    if (supportedModels.length === 0) {
      throw new Error("No Gemini models supporting content generation found on this project.");
    }
    
    const preferences = [
      'gemini-2.5-flash',
      'gemini-1.5-flash',
      'gemini-1.5-pro',
      'gemini-1.0-pro',
      'gemini-pro'
    ];
    
    for (const pref of preferences) {
      const found = supportedModels.find(m => m.name.includes(pref));
      if (found) return found.name;
    }
    
    return supportedModels[0].name;
  }

  async function verifyApiKey(key) {
    // Dynamically list the models available to this project.
    // This serves as the key verification and resolves which Gemini model is active on their account.
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${key}`;
    const response = await fetch(url);
    
    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error?.message || `HTTP error ${response.status}`);
    }
    
    const data = await response.json();
    if (!data.models || data.models.length === 0) {
      throw new Error("No models found associated with this key/project.");
    }
    
    const bestModel = findBestModel(data.models);
    state.resolvedModel = bestModel;
    localStorage.setItem('gemini_quiz_resolved_model', bestModel);
    
    console.log("Dynamically resolved model:", bestModel);
    return true;
  }

  async function callGeminiForQuiz(apiKey, config, modelName = state.resolvedModel) {
    const modelPath = modelName.startsWith('models/') ? modelName : `models/${modelName}`;
    const url = `https://generativelanguage.googleapis.com/v1beta/${modelPath}:generateContent?key=${apiKey}`;
    
    const promptText = `Generate a comprehensive quiz on the topic: "${config.topic}".
Difficulty: ${config.difficulty}.
Number of questions: ${config.count}.
Question Type: ${config.type === 'boolean' ? 'True/False questions (options list must be exactly ["True", "False"])' : 'Multiple Choice questions (options list must have exactly 4 choices)'}.

Return the quiz in strict JSON following this format:
{
  "title": "A short engaging title for the quiz",
  "description": "A brief overview describing what this quiz covers",
  "questions": [
    {
      "question": "The question text itself",
      "options": ["Option 1", "Option 2", "Option 3", "Option 4"],
      "correctAnswerIndex": 0,
      "explanation": "Detailed explanation of why the correct option is indeed correct."
    }
  ]
}

Make sure that the question index is correct, answers are factual, and explanation is clear.`;

    const requestBody = {
      contents: [
        {
          role: 'user',
          parts: [{ text: promptText }]
        }
      ],
      systemInstruction: {
        parts: [{ text: "You are a professional quiz maker. Generate creative, engaging, and accurate questions. You must respond ONLY with valid JSON structure matching the requested schema." }]
      },
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            title: { type: "STRING" },
            description: { type: "STRING" },
            questions: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  question: { type: "STRING" },
                  options: {
                    type: "ARRAY",
                    items: { type: "STRING" }
                  },
                  correctAnswerIndex: { type: "INTEGER" },
                  explanation: { type: "STRING" }
                },
                required: ["question", "options", "correctAnswerIndex", "explanation"]
              }
            }
          },
          required: ["title", "description", "questions"]
        }
      }
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      // If the primary model fails, fallback to a known model if we used 2.5-flash
      if (modelName.includes("gemini-2.5-flash") && (response.status === 404 || response.status === 400)) {
        console.warn("gemini-2.5-flash failed or unavailable, falling back to gemini-1.5-flash...");
        return callGeminiForQuiz(apiKey, config, "models/gemini-1.5-flash");
      }
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error?.message || `HTTP error ${response.status}`);
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error("Received empty response from the quiz generator.");
    
    return JSON.parse(cleanJSONString(text));
  }

  // ==========================================================================
  // Quiz Gameplay Loops & Engine
  // ==========================================================================
  
  function startQuizTimer() {
    state.secondsElapsed = 0;
    elements.quizTimer.textContent = '00:00';
    
    if (state.timerInterval) clearInterval(state.timerInterval);
    
    state.timerInterval = setInterval(() => {
      state.secondsElapsed++;
      const mins = Math.floor(state.secondsElapsed / 60).toString().padStart(2, '0');
      const secs = (state.secondsElapsed % 60).toString().padStart(2, '0');
      elements.quizTimer.textContent = `${mins}:${secs}`;
    }, 1000);
  }

  function stopQuizTimer() {
    if (state.timerInterval) {
      clearInterval(state.timerInterval);
      state.timerInterval = null;
    }
  }

  function initializeQuizPlay() {
    state.currentIndex = 0;
    state.score = 0;
    state.userAnswers = [];
    state.isAnswered = false;
    
    elements.totalQuestionsNum.textContent = state.quizData.questions.length;
    elements.playQuizTitle.textContent = state.quizData.title;
    elements.playDifficultyBadge.textContent = state.config.difficulty;
    elements.playDifficultyBadge.className = `badge diff-${state.config.difficulty.toLowerCase()}`;
    elements.currentLiveScore.textContent = '0';
    
    showScreen('play');
    startQuizTimer();
    renderQuestion(0);
  }

  function renderQuestion(index) {
    state.isAnswered = false;
    elements.nextBtn.disabled = true;
    elements.explanationPanel.classList.add('hidden');
    
    // Update progress numbers
    elements.currentQuestionNum.textContent = index + 1;
    
    // Update progress bar fill
    const percent = ((index + 1) / state.quizData.questions.length) * 100;
    elements.progressFill.style.width = `${percent}%`;
    
    const questionObj = state.quizData.questions[index];
    elements.questionText.textContent = questionObj.question;
    
    // Clear choices container
    elements.choicesContainer.innerHTML = '';
    
    // Render option cards
    questionObj.options.forEach((option, idx) => {
      const card = document.createElement('div');
      card.className = 'choice-card';
      card.dataset.index = idx;
      
      const indicator = document.createElement('div');
      indicator.className = 'choice-indicator';
      indicator.textContent = String.fromCharCode(65 + idx); // A, B, C, D...
      
      const text = document.createElement('span');
      text.className = 'choice-text';
      text.textContent = option;
      
      card.appendChild(indicator);
      card.appendChild(text);
      
      card.addEventListener('click', () => handleOptionSelected(idx, card));
      elements.choicesContainer.appendChild(card);
    });
  }

  function handleOptionSelected(selectedIndex, selectedCard) {
    if (state.isAnswered) return;
    
    state.isAnswered = true;
    state.userAnswers.push(selectedIndex);
    
    const questionObj = state.quizData.questions[state.currentIndex];
    const correctIdx = questionObj.correctAnswerIndex;
    
    // Find all choices cards
    const choiceCards = elements.choicesContainer.querySelectorAll('.choice-card');
    
    // Disable hover states
    choiceCards.forEach(card => card.classList.add('disabled'));
    
    // Assess answer
    if (selectedIndex === correctIdx) {
      selectedCard.classList.add('correct');
      state.score++;
      elements.currentLiveScore.textContent = state.score;
    } else {
      selectedCard.classList.add('incorrect');
      // Highlight the correct one
      choiceCards[correctIdx].classList.add('correct');
    }
    
    // Render explanation panel
    elements.explanationText.textContent = questionObj.explanation;
    elements.explanationPanel.classList.remove('hidden');
    
    // Enable Next button
    elements.nextBtn.disabled = false;
    
    // If it's the last question, change next button text
    if (state.currentIndex === state.quizData.questions.length - 1) {
      elements.nextBtn.querySelector('span').textContent = 'Finish Quiz';
    } else {
      elements.nextBtn.querySelector('span').textContent = 'Next Question';
    }
  }

  function handleNextQuestion() {
    if (state.currentIndex < state.quizData.questions.length - 1) {
      state.currentIndex++;
      renderQuestion(state.currentIndex);
    } else {
      // Completed! Show results
      stopQuizTimer();
      showResults();
    }
  }

  // ==========================================================================
  // Quiz Results & Review Render
  // ==========================================================================
  function showResults() {
    const totalQuestions = state.quizData.questions.length;
    const rawScore = state.score;
    const scorePercent = Math.round((rawScore / totalQuestions) * 100);
    
    // Set text elements
    elements.resultsQuizTitle.textContent = state.quizData.title;
    elements.scorePercentVal.textContent = `${scorePercent}%`;
    elements.scoreFractionVal.textContent = `${rawScore} / ${totalQuestions}`;
    
    // Format timer stats
    const mins = Math.floor(state.secondsElapsed / 60).toString().padStart(2, '0');
    const secs = (state.secondsElapsed % 60).toString().padStart(2, '0');
    elements.statTime.textContent = `${mins}:${secs}`;
    elements.statAccuracy.textContent = `${scorePercent}%`;
    
    // Animate radial progress circle
    animateScoreCircle(scorePercent);
    
    // Provide customized performance messages
    if (scorePercent === 100) {
      elements.feedbackTitle.textContent = 'Exceptional Mastery! ✨';
      elements.feedbackMsg.textContent = 'You answered every single question correctly. Perfect score!';
    } else if (scorePercent >= 80) {
      elements.feedbackTitle.textContent = 'Outstanding Job! 🌟';
      elements.feedbackMsg.textContent = 'You have a fantastic grasp over this topic. Keep up the amazing work!';
    } else if (scorePercent >= 50) {
      elements.feedbackTitle.textContent = 'Great Effort! 👍';
      elements.feedbackMsg.textContent = 'A solid attempt. Take a look at the explanations to refine your understanding.';
    } else {
      elements.feedbackTitle.textContent = 'Room to Grow! 📚';
      elements.feedbackMsg.textContent = 'No worries! Reviewing the questions and explanations will help solidify your knowledge.';
    }
    
    // Populate review panels
    populateReviewList();
    
    // Show results
    showScreen('results');
  }

  function animateScoreCircle(percent) {
    const circle = elements.scoreProgressCircle;
    const radius = circle.r.baseVal.value;
    const circumference = 2 * Math.PI * radius; // 251.2
    
    // Reset starting state
    circle.style.strokeDasharray = circumference;
    circle.style.strokeDashoffset = circumference;
    
    // Trigger layout reflow to ensure transition operates smoothly
    circle.getBoundingClientRect();
    
    // Animate to final percentage
    const offset = circumference - (percent / 100) * circumference;
    circle.style.strokeDashoffset = offset;
  }

  function populateReviewList() {
    elements.reviewList.innerHTML = '';
    
    state.quizData.questions.forEach((q, idx) => {
      const userAnsIdx = state.userAnswers[idx];
      const correctAnsIdx = q.correctAnswerIndex;
      const isCorrect = userAnsIdx === correctAnsIdx;
      
      const item = document.createElement('div');
      item.className = 'review-item';
      
      // Header with icon badge and question text
      const header = document.createElement('div');
      header.className = 'review-header';
      
      const badge = document.createElement('div');
      badge.className = `review-badge ${isCorrect ? 'review-badge-correct' : 'review-badge-incorrect'}`;
      badge.innerHTML = isCorrect 
        ? `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>`
        : `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
      
      const questionTitle = document.createElement('h4');
      questionTitle.textContent = `${idx + 1}. ${q.question}`;
      
      header.appendChild(badge);
      header.appendChild(questionTitle);
      item.appendChild(header);
      
      // Answers breakdown
      const answersDiv = document.createElement('div');
      answersDiv.className = 'review-answers';
      
      const userAnsP = document.createElement('p');
      userAnsP.className = `answer-status your-ans ${isCorrect ? 'correct' : 'incorrect'}`;
      userAnsP.innerHTML = `Your Answer: <span>${q.options[userAnsIdx] || 'None'}</span>`;
      answersDiv.appendChild(userAnsP);
      
      if (!isCorrect) {
        const correctAnsP = document.createElement('p');
        correctAnsP.className = 'answer-status correct-ans';
        correctAnsP.innerHTML = `Correct Answer: <span>${q.options[correctAnsIdx]}</span>`;
        answersDiv.appendChild(correctAnsP);
      }
      
      item.appendChild(answersDiv);
      
      // Explanation panel
      const explanationDiv = document.createElement('div');
      explanationDiv.className = 'review-explanation';
      explanationDiv.textContent = q.explanation;
      item.appendChild(explanationDiv);
      
      elements.reviewList.appendChild(item);
    });
  }

  // ==========================================================================
  // Form Submission & Verification Event Handlers
  // ==========================================================================
  
  // Connect API Form
  elements.apiForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const key = elements.apiKeyInput.value.trim();
    if (!key) return;
    
    // Setup UI connecting loading state
    elements.apiSpinner.classList.remove('hidden');
    elements.apiSubmitBtn.disabled = true;
    elements.apiErrorMsg.classList.add('hidden');
    
    try {
      const isValid = await verifyApiKey(key);
      if (isValid) {
        state.apiKey = key;
        localStorage.setItem('gemini_quiz_api_key', key);
        
        // Update badge
        elements.apiStatusBadge.className = 'api-badge status-connected';
        elements.badgeText.textContent = 'API Connected';
        
        // Switch Screen
        showScreen('config');
        
        // Reset form
        elements.apiKeyInput.value = '';
      } else {
        throw new Error('Key validation failed');
      }
    } catch (err) {
      console.error(err);
      elements.apiErrorMsg.classList.remove('hidden');
      // Set unique error message if present
      const spanMsg = elements.apiErrorMsg.querySelector('span');
      if (err.message) {
        spanMsg.textContent = `Error: ${err.message}`;
      } else {
        spanMsg.textContent = 'Invalid API Key. Please verify and try again.';
      }
    } finally {
      elements.apiSpinner.classList.add('hidden');
      elements.apiSubmitBtn.disabled = false;
    }
  });

  // Toggle API Key password masking
  elements.toggleVisibilityBtn.addEventListener('click', () => {
    const isPassword = elements.apiKeyInput.type === 'password';
    elements.apiKeyInput.type = isPassword ? 'text' : 'password';
    
    // Modify Eye Icon SVG
    if (isPassword) {
      elements.eyeIcon.innerHTML = `
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
        <line x1="1" y1="1" x2="23" y2="23"/>
      `;
    } else {
      elements.eyeIcon.innerHTML = `
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
        <circle cx="12" cy="12" r="3"/>
      `;
    }
  });

  // Range Slider text value synchronization
  elements.quizCount.addEventListener('input', (e) => {
    elements.quizCountVal.textContent = `${e.target.value} Questions`;
  });

  // Topic suggestion pills
  elements.suggestionPills.forEach(pill => {
    pill.addEventListener('click', () => {
      elements.quizTopic.value = pill.textContent;
    });
  });

  // Disconnect Key Link
  elements.disconnectKeyBtn.addEventListener('click', () => {
    state.apiKey = '';
    localStorage.removeItem('gemini_quiz_api_key');
    checkInitialState();
  });

  // Submit Configuration Form (Quiz Generation Request)
  elements.configForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const topic = elements.quizTopic.value.trim();
    const count = parseInt(elements.quizCount.value);
    const difficulty = elements.configForm.querySelector('input[name="difficulty"]:checked').value;
    const type = elements.configForm.querySelector('input[name="question-type"]:checked').value;
    
    if (!topic) return;
    
    state.config = { topic, count, difficulty, type };
    
    // Load Screen
    showScreen('loading');
    updateLoadingStep('connect');
    
    try {
      // Step 1: Connecting
      await new Promise(r => setTimeout(r, 600)); // micro delay for transitions
      
      // Step 2: Formulating
      updateLoadingStep('generate');
      
      const quizJson = await callGeminiForQuiz(state.apiKey, state.config, state.resolvedModel);
      
      // Step 3: Parsing
      updateLoadingStep('parse');
      await new Promise(r => setTimeout(r, 600));
      
      if (!quizJson || !quizJson.questions || quizJson.questions.length === 0) {
        throw new Error('Generated quiz has an invalid structure.');
      }
      
      state.quizData = quizJson;
      
      // Initialize Play screen
      initializeQuizPlay();
      
    } catch (err) {
      console.error(err);
      alert(`Quiz Generation Failed: ${err.message || err}. Returning to setup.`);
      showScreen('config');
    }
  });

  function updateLoadingStep(step) {
    // Reset all
    elements.stepConnect.className = 'step-item';
    elements.stepGenerate.className = 'step-item';
    elements.stepParse.className = 'step-item';
    
    if (step === 'connect') {
      elements.loadingTitle.textContent = 'Connecting to Gemini...';
      elements.loadingSubtitle.textContent = 'Handshaking and authenticating secure connection.';
      elements.stepConnect.className = 'step-item active';
    } else if (step === 'generate') {
      elements.loadingTitle.textContent = 'Generating Quiz...';
      elements.loadingSubtitle.textContent = `Drafting ${state.config.count} ${state.config.difficulty} questions on "${state.config.topic}".`;
      elements.stepConnect.className = 'step-item completed';
      elements.stepGenerate.className = 'step-item active';
    } else if (step === 'parse') {
      elements.loadingTitle.textContent = 'Structuring Quiz...';
      elements.loadingSubtitle.textContent = 'Evaluating options, ordering questions, and polishing explanations.';
      elements.stepConnect.className = 'step-item completed';
      elements.stepGenerate.className = 'step-item completed';
      elements.stepParse.className = 'step-item active';
    }
  }

  // Quiz Navigation Buttons
  elements.quitBtn.addEventListener('click', () => {
    if (confirm('Are you sure you want to quit the current quiz? progress will be lost.')) {
      stopQuizTimer();
      showScreen('config');
    }
  });

  elements.nextBtn.addEventListener('click', () => {
    handleNextQuestion();
  });

  elements.retryBtn.addEventListener('click', () => {
    // Replay same quiz
    initializeQuizPlay();
  });

  elements.newQuizBtn.addEventListener('click', () => {
    showScreen('config');
  });

});
