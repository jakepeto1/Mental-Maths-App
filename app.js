// Question generation is kept separate from the screen so each topic is easy to review.
(() => {
  const topics = ["addition", "subtraction", "multiplication", "division", "percentages"];
  const difficulties = ["easy", "medium", "hard"];
  const multiplicationTableNumbers = Array.from({ length: 12 }, (_, index) => index + 1);
  const maximumMultiplier = 20;
  const multiplicationSettingsKey = "mental-maths-multiplication-settings";
  const selectablePercentages = Array.from({ length: 20 }, (_, index) => (index + 1) * 5);
  const percentageSettingsKey = "mental-maths-percentage-settings";
  const maximumPercentageBase = 10000;

  function randomInteger(minimum, maximum) {
    return Math.floor(Math.random() * (maximum - minimum + 1)) + minimum;
  }

  function getMaximum(difficulty) {
    return { easy: 100, medium: 1000, hard: 100000 }[difficulty];
  }

  function formatQuestion(topic, text, answer, answerText) {
    return {
      topic,
      text,
      answer,
      answerText
    };
  }

  function normalizeMultiplicationSettings(settings) {
    if (!settings || !Array.isArray(settings.tables) || settings.tables.length === 0) {
      throw new Error("Select at least one multiplication table.");
    }

    const seenTables = new Set();
    const normalizedTables = settings.tables.map((entry) => {
      if (!entry || !Number.isInteger(entry.table) || !multiplicationTableNumbers.includes(entry.table)) {
        throw new Error("Multiplication table must be a whole number from 1 to 12.");
      }
      if (!Number.isInteger(entry.maxMultiplier) || entry.maxMultiplier < 1 || entry.maxMultiplier > maximumMultiplier) {
        throw new Error(`Maximum multiplier must be a whole number from 1 to ${maximumMultiplier}.`);
      }
      if (seenTables.has(entry.table)) {
        throw new Error("Each multiplication table can only be selected once.");
      }

      seenTables.add(entry.table);
      return { table: entry.table, maxMultiplier: entry.maxMultiplier };
    });

    return { tables: normalizedTables };
  }

  function getBaseStepForPercentage(percentage) {
    let first = percentage;
    let second = 10;
    while (second !== 0) {
      [first, second] = [second, first % second];
    }
    return 10 / first;
  }

  function normalizePercentageSettings(settings) {
    if (!settings || !Array.isArray(settings.percentages) || settings.percentages.length === 0) {
      throw new Error("Select at least one percentage.");
    }
    if (!Number.isInteger(settings.minBase) || settings.minBase < 1 || settings.minBase > maximumPercentageBase) {
      throw new Error(`Minimum number must be from 1 to ${maximumPercentageBase}.`);
    }
    if (!Number.isInteger(settings.maxBase) || settings.maxBase < 1 || settings.maxBase > maximumPercentageBase) {
      throw new Error(`Maximum number must be from 1 to ${maximumPercentageBase}.`);
    }
    if (settings.minBase > settings.maxBase) {
      throw new Error("Minimum number must not exceed the maximum.");
    }

    const seenPercentages = new Set();
    const percentages = settings.percentages.map((percentage) => {
      if (!Number.isInteger(percentage) || percentage < 1 || percentage > 100) {
        throw new Error("Percentages must be whole numbers from 1% to 100%.");
      }
      if (seenPercentages.has(percentage)) {
        throw new Error("Each percentage can only be selected once.");
      }

      const baseStep = getBaseStepForPercentage(percentage);
      if (Math.ceil(settings.minBase / baseStep) > Math.floor(settings.maxBase / baseStep)) {
        throw new Error(`The number range has no valid one-decimal answer for ${percentage}%.`);
      }

      seenPercentages.add(percentage);
      return percentage;
    });

    return {
      percentages,
      minBase: settings.minBase,
      maxBase: settings.maxBase
    };
  }

  function makeQuestion(topic, difficulty, customSettings = null) {
    let first;
    let second;
    let answer;

    switch (topic) {
      case "addition": {
        const maximum = getMaximum(difficulty);
        first = randomInteger(1, maximum);
        second = randomInteger(1, maximum);
        // Keep swapped versions of the same addition from appearing as separate questions.
        [first, second] = [Math.min(first, second), Math.max(first, second)];
        answer = first + second;
        return formatQuestion(topic, `${first} + ${second}`, answer, String(answer));
      }

      case "subtraction": {
        const maximum = getMaximum(difficulty);
        first = randomInteger(1, maximum);
        second = randomInteger(1, maximum);
        [first, second] = [Math.max(first, second), Math.min(first, second)];
        answer = first - second;
        return formatQuestion(topic, `${first} − ${second}`, answer, String(answer));
      }

      case "multiplication": {
        if (customSettings) {
          const tableSetting = customSettings.tables[randomInteger(0, customSettings.tables.length - 1)];
          first = tableSetting.table;
          second = randomInteger(1, tableSetting.maxMultiplier);
          answer = first * second;
          return formatQuestion(topic, `${first} × ${second}`, answer, String(answer));
        }

        if (difficulty === "easy") {
          first = randomInteger(1, 10);
          second = randomInteger(1, 10);
        } else if (difficulty === "medium") {
          first = randomInteger(1, 20);
          second = randomInteger(1, 20);
        } else {
          // Hard includes larger factors, for example a three-digit number times a two-digit number.
          first = randomInteger(100, 250);
          second = randomInteger(12, 99);
        }
        [first, second] = [Math.min(first, second), Math.max(first, second)];
        answer = first * second;
        return formatQuestion(topic, `${first} × ${second}`, answer, String(answer));
      }

      case "division": {
        let divisorMinimum;
        let divisorMaximum;
        let quotientMinimum;
        let quotientMaximum;

        if (difficulty === "easy") {
          divisorMinimum = 2;
          divisorMaximum = 12;
          quotientMinimum = 2;
          quotientMaximum = 12;
        } else if (difficulty === "medium") {
          divisorMinimum = 2;
          divisorMaximum = 30;
          quotientMinimum = 10;
          quotientMaximum = 100;
        } else {
          divisorMinimum = 12;
          divisorMaximum = 250;
          quotientMinimum = 20;
          quotientMaximum = 999;
        }

        const divisor = randomInteger(divisorMinimum, divisorMaximum);
        answer = randomInteger(quotientMinimum, quotientMaximum);
        const dividend = divisor * answer;
        return formatQuestion(topic, `${dividend} ÷ ${divisor}`, answer, String(answer));
      }

      case "percentages": {
        let percentage;
        let base;

        if (customSettings) {
          percentage = customSettings.percentages[randomInteger(0, customSettings.percentages.length - 1)];
          const baseStep = getBaseStepForPercentage(percentage);
          const firstValidBase = Math.ceil(customSettings.minBase / baseStep) * baseStep;
          const lastValidBase = Math.floor(customSettings.maxBase / baseStep) * baseStep;
          base = randomInteger(firstValidBase / baseStep, lastValidBase / baseStep) * baseStep;
          const answerInTenths = (percentage * base) / 10;
          answer = answerInTenths / 10;
          const answerText = answerInTenths % 10 === 0
            ? String(answerInTenths / 10)
            : `${Math.floor(answerInTenths / 10)}.${answerInTenths % 10}`;
          return formatQuestion(topic, `${percentage}% of ${base}`, answer, answerText);
        }

        if (difficulty === "easy") {
          percentage = [10, 25, 50][randomInteger(0, 2)];
          // Multiples of 20 give whole-number answers for all easy percentages.
          base = randomInteger(1, 50) * 20;
        } else if (difficulty === "medium") {
          percentage = [5, 10, 15, 20, 25, 30, 50, 75][randomInteger(0, 7)];
          // Even bases keep each answer whole or at one decimal place.
          base = randomInteger(10, 1000) * 2;
        } else {
          percentage = [5, 15, 20, 30, 35, 45, 55, 65, 75, 85, 95][randomInteger(0, 10)];
          base = randomInteger(50, 5000) * 2;
        }

        const answerInTenths = (percentage * base) / 10;
        answer = answerInTenths / 10;
        const answerText = answerInTenths % 10 === 0
          ? String(answerInTenths / 10)
          : `${Math.floor(answerInTenths / 10)}.${answerInTenths % 10}`;
        return formatQuestion(topic, `${percentage}% of ${base}`, answer, answerText);
      }

      default:
        throw new Error(`Unknown maths topic: ${topic}`);
    }
  }

  function createRoundGenerator(topic, difficulty, customSettings = null) {
    if (!topics.includes(topic)) {
      throw new Error(`Unknown maths topic: ${topic}`);
    }
    if (!difficulties.includes(difficulty)) {
      throw new Error(`Unknown difficulty: ${difficulty}`);
    }

    const normalizedCustomSettings = topic === "multiplication" && customSettings
      ? normalizeMultiplicationSettings(customSettings)
      : topic === "percentages" && customSettings
        ? normalizePercentageSettings(customSettings)
        : null;

    const usedQuestions = new Set();

    return {
      nextQuestion() {
        let question;
        // Try fresh questions first; only allow a repeat if a small question pool is exhausted.
        for (let attempt = 0; attempt < 100; attempt += 1) {
          question = makeQuestion(topic, difficulty, normalizedCustomSettings);
          if (!usedQuestions.has(question.text)) {
            usedQuestions.add(question.text);
            return question;
          }
        }

        question = makeQuestion(topic, difficulty, normalizedCustomSettings);
        usedQuestions.add(question.text);
        return question;
      },
      get uniqueQuestionCount() {
        return usedQuestions.size;
      }
    };
  }

  window.MentalMathQuestions = Object.freeze({
    createRoundGenerator,
    normalizeMultiplicationSettings,
    normalizePercentageSettings
  });

  const homeScreen = document.getElementById("home-screen");
  const multiplicationSettingsScreen = document.getElementById("multiplication-settings");
  const percentageSettingsScreen = document.getElementById("percentage-settings");
  const gameScreen = document.getElementById("game-screen");
  const endScreen = document.getElementById("end-screen");
  const customiseMultiplicationButton = document.getElementById("customise-multiplication");
  const customisePercentagesButton = document.getElementById("customise-percentages");
  const tableSettingsList = document.getElementById("table-settings-list");
  const settingsMessage = document.getElementById("settings-message");
  const percentageOptionsList = document.getElementById("percentage-options-list");
  const percentageSettingsMessage = document.getElementById("percentage-settings-message");
  const questionText = document.getElementById("question-text");
  const questionCount = document.getElementById("question-count");
  const answerDisplay = document.getElementById("answer-display");
  const answerFeedback = document.getElementById("answer-feedback");
  const submitButton = document.getElementById("submit-answer");
  const decimalKey = document.getElementById("decimal-key");
  const timerValue = document.getElementById("timer-value");
  const timerProgress = document.getElementById("timer-progress");
  const resultSummary = document.getElementById("round-summary");
  const missedList = document.getElementById("missed-list");
  const noMissedMessage = document.getElementById("no-missed");

  let roundState = null;
  let lastRound = null;
  let timerInterval = null;
  let feedbackTimeout = null;
  let customMultiplicationSettings = loadSavedMultiplicationSettings();
  let customPercentageSettings = loadSavedPercentageSettings();

  function showScreen(screenName) {
    homeScreen.hidden = screenName !== "home";
    multiplicationSettingsScreen.hidden = screenName !== "multiplication-settings";
    percentageSettingsScreen.hidden = screenName !== "percentage-settings";
    gameScreen.hidden = screenName !== "game";
    endScreen.hidden = screenName !== "end";
  }

  function loadSavedMultiplicationSettings() {
    try {
      const saved = window.localStorage.getItem(multiplicationSettingsKey);
      return saved ? normalizeMultiplicationSettings(JSON.parse(saved)) : null;
    } catch {
      return null;
    }
  }

  function loadSavedPercentageSettings() {
    try {
      const saved = window.localStorage.getItem(percentageSettingsKey);
      return saved ? normalizePercentageSettings(JSON.parse(saved)) : null;
    } catch {
      return null;
    }
  }

  function createDifficultyDefaults() {
    const difficulty = document.querySelector('input[name="difficulty"]:checked').value;
    const defaultMaximum = difficulty === "easy" ? 10 : 20;
    return {
      tables: multiplicationTableNumbers
        .filter((table) => difficulty !== "easy" || table <= 10)
        .map((table) => ({
          table,
          maxMultiplier: defaultMaximum
        }))
    };
  }

  function renderTableSettings(settings) {
    const selectedTables = new Map(settings.tables.map(({ table, maxMultiplier: limit }) => [table, limit]));
    tableSettingsList.replaceChildren();

    multiplicationTableNumbers.forEach((table) => {
      const row = document.createElement("div");
      row.className = "table-setting";

      const label = document.createElement("label");
      label.className = "table-toggle";

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.dataset.table = String(table);
      checkbox.checked = selectedTables.has(table);

      const labelText = document.createElement("span");
      labelText.textContent = `Table ${table}`;
      label.append(checkbox, labelText);

      const select = document.createElement("select");
      select.className = "multiplier-select";
      select.dataset.multiplierFor = String(table);
      select.setAttribute("aria-label", `Table ${table} maximum multiplier`);

      for (let multiplier = 1; multiplier <= maximumMultiplier; multiplier += 1) {
        const option = document.createElement("option");
        option.value = String(multiplier);
        option.textContent = `× ${multiplier}`;
        select.append(option);
      }

      select.value = String(selectedTables.get(table) || 10);
      select.disabled = !checkbox.checked;
      checkbox.addEventListener("change", () => {
        select.disabled = !checkbox.checked;
      });

      row.append(label, select);
      tableSettingsList.append(row);
    });
  }

  function openMultiplicationSettings() {
    const settingsDraft = customMultiplicationSettings
      ? { tables: customMultiplicationSettings.tables.map((entry) => ({ ...entry })) }
      : createDifficultyDefaults();
    settingsMessage.textContent = "";
    renderTableSettings(settingsDraft);
    showScreen("multiplication-settings");
  }

  function readMultiplicationSettingsForm() {
    const tables = [];
    tableSettingsList.querySelectorAll("input[type='checkbox']:checked").forEach((checkbox) => {
      const table = Number(checkbox.dataset.table);
      const select = tableSettingsList.querySelector(`[data-multiplier-for="${table}"]`);
      tables.push({ table, maxMultiplier: Number(select.value) });
    });
    return normalizeMultiplicationSettings({ tables });
  }

  function createPercentageDifficultyDefaults() {
    const difficulty = document.querySelector('input[name="difficulty"]:checked').value;
    if (difficulty === "easy") {
      return { percentages: [10, 25, 50], minBase: 20, maxBase: 1000 };
    }
    if (difficulty === "medium") {
      return { percentages: [5, 10, 15, 20, 25, 30, 50, 75], minBase: 20, maxBase: 2000 };
    }
    return {
      percentages: [5, 15, 20, 30, 35, 45, 55, 65, 75, 85, 95],
      minBase: 100,
      maxBase: 10000
    };
  }

  function renderPercentageSettings(settings) {
    const selectedPercentages = new Set(settings.percentages);
    percentageOptionsList.replaceChildren();

    selectablePercentages.forEach((percentage) => {
      const label = document.createElement("label");
      label.className = "percentage-choice";

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.value = String(percentage);
      checkbox.checked = selectedPercentages.has(percentage);
      checkbox.setAttribute("aria-label", `${percentage}%`);

      const text = document.createElement("span");
      text.textContent = `${percentage}%`;
      label.append(checkbox, text);
      percentageOptionsList.append(label);
    });

    document.getElementById("percentage-min-base").value = String(settings.minBase);
    document.getElementById("percentage-max-base").value = String(settings.maxBase);
  }

  function openPercentageSettings() {
    const settings = customPercentageSettings || createPercentageDifficultyDefaults();
    percentageSettingsMessage.textContent = "";
    renderPercentageSettings(settings);
    showScreen("percentage-settings");
  }

  function readPercentageSettingsForm() {
    const percentages = [...percentageOptionsList.querySelectorAll("input[type='checkbox']:checked")]
      .map((checkbox) => Number(checkbox.value));
    const minBase = Number(document.getElementById("percentage-min-base").value);
    const maxBase = Number(document.getElementById("percentage-max-base").value);
    return normalizePercentageSettings({ percentages, minBase, maxBase });
  }

  function updateCustomiseButton() {
    const selectedTopic = document.querySelector('input[name="topic"]:checked').value;
    customiseMultiplicationButton.hidden = selectedTopic !== "multiplication";
    customisePercentagesButton.hidden = selectedTopic !== "percentages";
  }

  function clearRoundTimers() {
    window.clearInterval(timerInterval);
    window.clearTimeout(feedbackTimeout);
    timerInterval = null;
    feedbackTimeout = null;
  }

  function formatTime(milliseconds) {
    const totalSeconds = Math.ceil(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = String(totalSeconds % 60).padStart(2, "0");
    return `${minutes}:${seconds}`;
  }

  function getRemainingTime() {
    if (!roundState) return 0;
    return Math.max(0, roundState.durationMs - (performance.now() - roundState.startedAt));
  }

  function updateTimer() {
    if (!roundState) return;

    const remaining = getRemainingTime();
    timerValue.textContent = formatTime(remaining);
    const progress = (remaining / roundState.durationMs) * 100;
    timerProgress.style.width = `${progress}%`;
    timerValue.classList.toggle("is-urgent", remaining <= 10000);
    timerProgress.classList.toggle("is-urgent", remaining <= 10000);

    if (remaining <= 0) finishRound();
  }

  function renderAnswer() {
    answerDisplay.textContent = roundState.answer;
    answerDisplay.classList.toggle("is-empty", roundState.answer.length === 0);
    submitButton.disabled = roundState.answer.length === 0 || roundState.questionAnswered;
  }

  function setKeypadEnabled(enabled) {
    document.querySelectorAll("[data-key]").forEach((keyButton) => {
      keyButton.disabled = !enabled;
    });
    submitButton.disabled = !enabled || roundState.answer.length === 0;
  }

  function loadQuestion() {
    if (!roundState || getRemainingTime() <= 0) {
      finishRound();
      return;
    }

    roundState.currentQuestion = roundState.generator.nextQuestion();
    roundState.questionsPresented += 1;
    roundState.questionStartedAt = performance.now();
    roundState.answer = "";
    roundState.questionAnswered = false;

    questionText.textContent = roundState.currentQuestion.text;
    questionCount.textContent = `Question ${roundState.questionsPresented}`;
    decimalKey.hidden = !roundState.currentQuestion.answerText.includes(".");
    answerFeedback.textContent = "";
    answerFeedback.classList.remove("is-correct", "is-incorrect");
    document.querySelectorAll("[data-key]").forEach((keyButton) => {
      keyButton.disabled = false;
    });
    renderAnswer();
  }

  function startRound() {
    clearRoundTimers();

    const topic = document.querySelector('input[name="topic"]:checked').value;
    const difficulty = document.querySelector('input[name="difficulty"]:checked').value;
    const durationSeconds = Number(document.querySelector('input[name="duration"]:checked').value);
    const now = performance.now();

    roundState = {
      topic,
      difficulty,
      durationSeconds,
      durationMs: durationSeconds * 1000,
      startedAt: now,
      generator: createRoundGenerator(
        topic,
        difficulty,
        topic === "multiplication"
          ? customMultiplicationSettings
          : topic === "percentages"
            ? customPercentageSettings
            : null
      ),
      currentQuestion: null,
      questionStartedAt: now,
      questionAnswered: false,
      answer: "",
      questionsPresented: 0,
      attemptedCount: 0,
      correctCount: 0,
      incorrectCount: 0,
      unansweredCount: 0,
      missedQuestions: [],
      responseTimesMs: []
    };

    showScreen("game");
    loadQuestion();
    updateTimer();
    timerInterval = window.setInterval(updateTimer, 100);
  }

  function handleKey(key) {
    if (!roundState || roundState.questionAnswered || getRemainingTime() <= 0) {
      if (roundState && getRemainingTime() <= 0) finishRound();
      return;
    }

    if (key === "clear") {
      roundState.answer = "";
    } else if (key === ".") {
      if (!roundState.currentQuestion.answerText.includes(".") || roundState.answer.length === 0 || roundState.answer.includes(".")) return;
      roundState.answer += ".";
    } else if (/^\d$/.test(key) && roundState.answer.length < 12) {
      roundState.answer += key;
    }

    renderAnswer();
  }

  function submitAnswer() {
    if (!roundState || roundState.questionAnswered || roundState.answer.length === 0) return;
    if (getRemainingTime() <= 0) {
      finishRound();
      return;
    }

    const submittedAnswer = roundState.answer;
    const isCorrect = Number(submittedAnswer) === roundState.currentQuestion.answer;
    const responseTime = Math.max(0, performance.now() - roundState.questionStartedAt);
    roundState.questionAnswered = true;
    roundState.attemptedCount += 1;
    roundState.responseTimesMs.push(responseTime);

    if (isCorrect) {
      roundState.correctCount += 1;
      answerFeedback.textContent = "Correct";
      answerFeedback.classList.add("is-correct");
    } else {
      roundState.incorrectCount += 1;
      roundState.missedQuestions.push({
        question: roundState.currentQuestion.text,
        userAnswer: submittedAnswer,
        correctAnswer: roundState.currentQuestion.answerText,
        status: "incorrect"
      });
      answerFeedback.textContent = `Not quite. Answer: ${roundState.currentQuestion.answerText}`;
      answerFeedback.classList.add("is-incorrect");
    }

    setKeypadEnabled(false);
    feedbackTimeout = window.setTimeout(() => {
      feedbackTimeout = null;
      if (!roundState) return;
      if (getRemainingTime() <= 0) finishRound();
      else loadQuestion();
    }, isCorrect ? 500 : 1500);
  }

  function renderResults(result) {
    const topicNames = {
      addition: "Addition",
      subtraction: "Subtraction",
      multiplication: "Multiplication",
      division: "Division",
      percentages: "Percentages"
    };
    const accuracy = result.attemptedCount === 0
      ? 0
      : Math.round((result.correctCount / result.attemptedCount) * 100);
    const averageTimeMs = result.responseTimesMs.length === 0
      ? null
      : result.responseTimesMs.reduce((total, time) => total + time, 0) / result.responseTimesMs.length;

    resultSummary.textContent = `${topicNames[result.topic]} · ${result.difficulty[0].toUpperCase()}${result.difficulty.slice(1)} · ${result.durationSeconds} sec`;
    document.getElementById("result-correct").textContent = String(result.correctCount);
    document.getElementById("result-attempted").textContent = String(result.attemptedCount);
    document.getElementById("result-accuracy").textContent = `${accuracy}%`;
    document.getElementById("result-average-time").textContent = averageTimeMs === null
      ? "—"
      : `${(averageTimeMs / 1000).toFixed(1)} s`;

    missedList.replaceChildren();
    noMissedMessage.hidden = result.missedQuestions.length > 0;

    result.missedQuestions.forEach((missed) => {
      const item = document.createElement("li");
      item.className = "missed-item";

      const question = document.createElement("span");
      question.className = "missed-question";
      question.textContent = missed.question;

      const answers = document.createElement("div");
      answers.className = "missed-answers";

      const userAnswer = document.createElement("span");
      userAnswer.textContent = missed.status === "unanswered"
        ? (missed.userAnswer ? `Entered: ${missed.userAnswer} (not submitted)` : "Unanswered")
        : `You: ${missed.userAnswer}`;

      const correctAnswer = document.createElement("span");
      correctAnswer.className = "correct-answer";
      correctAnswer.textContent = `Answer: ${missed.correctAnswer}`;

      answers.append(userAnswer, correctAnswer);
      item.append(question, answers);
      missedList.append(item);
    });
  }

  function finishRound() {
    if (!roundState) return;

    clearRoundTimers();
    if (!roundState.questionAnswered && roundState.currentQuestion) {
      roundState.unansweredCount += 1;
      roundState.missedQuestions.push({
        question: roundState.currentQuestion.text,
        userAnswer: roundState.answer || null,
        correctAnswer: roundState.currentQuestion.answerText,
        status: "unanswered"
      });
      roundState.questionAnswered = true;
    }

    const elapsedMs = Math.min(roundState.durationMs, performance.now() - roundState.startedAt);
    lastRound = {
      topic: roundState.topic,
      difficulty: roundState.difficulty,
      durationSeconds: roundState.durationSeconds,
      elapsedMs,
      questionsPresented: roundState.questionsPresented,
      attemptedCount: roundState.attemptedCount,
      correctCount: roundState.correctCount,
      incorrectCount: roundState.incorrectCount,
      unansweredCount: roundState.unansweredCount,
      responseTimesMs: [...roundState.responseTimesMs],
      missedQuestions: [...roundState.missedQuestions]
    };

    renderResults(lastRound);
    roundState = null;
    showScreen("end");
  }

  function returnHome() {
    clearRoundTimers();
    roundState = null;
    showScreen("home");
  }

  customiseMultiplicationButton.addEventListener("click", openMultiplicationSettings);
  customisePercentagesButton.addEventListener("click", openPercentageSettings);
  document.getElementById("settings-back").addEventListener("click", () => showScreen("home"));
  document.getElementById("percentage-settings-back").addEventListener("click", () => showScreen("home"));
  document.querySelectorAll('input[name="topic"]').forEach((topicInput) => {
    topicInput.addEventListener("change", updateCustomiseButton);
  });
  document.getElementById("select-all-tables").addEventListener("click", () => {
    tableSettingsList.querySelectorAll("input[type='checkbox']").forEach((checkbox) => {
      checkbox.checked = true;
      checkbox.dispatchEvent(new Event("change"));
    });
  });
  document.getElementById("deselect-all-tables").addEventListener("click", () => {
    tableSettingsList.querySelectorAll("input[type='checkbox']").forEach((checkbox) => {
      checkbox.checked = false;
      checkbox.dispatchEvent(new Event("change"));
    });
  });
  document.getElementById("save-multiplication-settings").addEventListener("click", () => {
    let settings;
    try {
      settings = readMultiplicationSettingsForm();
    } catch (error) {
      settingsMessage.textContent = error.message;
      return;
    }

    customMultiplicationSettings = settings;
    try {
      window.localStorage.setItem(multiplicationSettingsKey, JSON.stringify(settings));
      settingsMessage.textContent = "";
      showScreen("home");
    } catch {
      settingsMessage.textContent = "Saved for this session only; browser storage is unavailable.";
    }
  });
  document.getElementById("reset-multiplication-settings").addEventListener("click", () => {
    try {
      window.localStorage.removeItem(multiplicationSettingsKey);
      customMultiplicationSettings = null;
      showScreen("home");
    } catch {
      settingsMessage.textContent = "Could not clear saved settings in this browser.";
    }
  });
  document.getElementById("select-all-percentages").addEventListener("click", () => {
    percentageOptionsList.querySelectorAll("input[type='checkbox']").forEach((checkbox) => {
      checkbox.checked = true;
    });
  });
  document.getElementById("deselect-all-percentages").addEventListener("click", () => {
    percentageOptionsList.querySelectorAll("input[type='checkbox']").forEach((checkbox) => {
      checkbox.checked = false;
    });
  });
  document.getElementById("save-percentage-settings").addEventListener("click", () => {
    let settings;
    try {
      settings = readPercentageSettingsForm();
    } catch (error) {
      percentageSettingsMessage.textContent = error.message;
      return;
    }

    customPercentageSettings = settings;
    try {
      window.localStorage.setItem(percentageSettingsKey, JSON.stringify(settings));
      percentageSettingsMessage.textContent = "";
      showScreen("home");
    } catch {
      percentageSettingsMessage.textContent = "Saved for this session only; browser storage is unavailable.";
    }
  });
  document.getElementById("reset-percentage-settings").addEventListener("click", () => {
    try {
      window.localStorage.removeItem(percentageSettingsKey);
      customPercentageSettings = null;
      showScreen("home");
    } catch {
      percentageSettingsMessage.textContent = "Could not clear saved settings in this browser.";
    }
  });
  document.getElementById("start-round").addEventListener("click", startRound);
  document.getElementById("play-again").addEventListener("click", startRound);
  document.getElementById("game-home").addEventListener("click", returnHome);
  document.getElementById("end-home").addEventListener("click", returnHome);
  document.getElementById("submit-answer").addEventListener("click", submitAnswer);
  document.querySelectorAll("[data-key]").forEach((keyButton) => {
    keyButton.addEventListener("click", () => handleKey(keyButton.dataset.key));
  });
  updateCustomiseButton();

  if ("serviceWorker" in navigator && window.location.protocol !== "file:") {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(() => {
        // The app remains usable online if service worker registration is unavailable.
      });
    });
  }
})();
