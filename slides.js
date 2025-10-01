const slides = Array.from(document.querySelectorAll('[data-slide]'));
const progressBar = document.querySelector('[data-progress-bar]');
const paginationContainer = document.querySelector('[data-pagination]');
const prevButton = document.querySelector('[data-prev]');
const nextButton = document.querySelector('[data-next]');
const notesPanel = document.querySelector('[data-notes]');
const notesContent = document.querySelector('[data-notes-content]');
const deck = document.querySelector('[data-deck]');
const lessonItems = Array.from(document.querySelectorAll('[data-lesson-item]'));

let currentIndex = 0;
let notesVisible = false;

function initSlides() {
  if (!slides.length) {
    return;
  }

  slides.forEach((slide, index) => {
    slide.setAttribute('role', 'group');
    slide.setAttribute('aria-roledescription', 'slide');
    slide.setAttribute('tabindex', index === 0 ? '0' : '-1');
    slide.setAttribute('aria-hidden', index === 0 ? 'false' : 'true');
  });

  buildPagination();
  attachControlListeners();
  attachKeyboardShortcuts();
  attachInteractiveElements();
  updateUI();
}

function buildPagination() {
  paginationContainer.innerHTML = '';
  slides.forEach((_, index) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = index === currentIndex ? 'active' : '';
    dot.setAttribute('aria-label', `${index + 1}번째 슬라이드로 이동`);
    dot.addEventListener('click', () => goToSlide(index));
    paginationContainer.appendChild(dot);
  });
}

function attachControlListeners() {
  prevButton?.addEventListener('click', () => goToSlide(currentIndex - 1));
  nextButton?.addEventListener('click', () => goToSlide(currentIndex + 1));
}

function attachKeyboardShortcuts() {
  document.addEventListener('keydown', (event) => {
    const { key } = event;

    switch (key) {
      case 'ArrowRight':
      case 'ArrowDown':
      case 'PageDown':
      case 'Enter':
      case ' ': {
        event.preventDefault();
        goToSlide(currentIndex + 1);
        break;
      }
      case 'ArrowLeft':
      case 'ArrowUp':
      case 'PageUp': {
        event.preventDefault();
        goToSlide(currentIndex - 1);
        break;
      }
      case 'Home': {
        goToSlide(0);
        break;
      }
      case 'End': {
        goToSlide(slides.length - 1);
        break;
      }
      case 'f':
      case 'F': {
        toggleFullscreen();
        break;
      }
      case 'p':
      case 'P': {
        event.preventDefault();
        toggleNotesPanel();
        break;
      }
      default:
        break;
    }
  });
}

function attachInteractiveElements() {
  // Run code buttons
  document.querySelectorAll('[data-run-code]').forEach((button) => {
    button.addEventListener('click', () => {
      const codeBlock = button.closest('[data-code-block]');
      if (!codeBlock) return;

      const codeElement = codeBlock.querySelector('pre code');
      const outputElement = codeBlock.querySelector('[data-console-output]');
      if (!codeElement || !outputElement) return;

      runCodeSnippet(codeElement.textContent ?? '', outputElement);
    });
  });

  // Quiz interactions
  document.querySelectorAll('[data-quiz]').forEach((quizForm) => {
    const feedback = quizForm.querySelector('[data-quiz-feedback]');
    const input = quizForm.querySelector('input');

    quizForm.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!input || !feedback) return;

      const normalize = (value) => String(value).trim().toLowerCase().replace(/\s+/g, ' ');
      const answer = normalize(input.value);
      const answersAttr = quizForm.dataset.answers;
      const acceptedAnswers = (answersAttr ? answersAttr.split(',') : ['length'])
        .map((value) => normalize(value))
        .filter(Boolean);
      const successMessage = quizForm.dataset.successMessage ?? '정답입니다! 👏';
      const failureMessage = quizForm.dataset.failureMessage ?? '아쉽지만 다시 생각해봐요.';

      const isCorrect = acceptedAnswers.includes(answer);

      feedback.textContent = isCorrect ? successMessage : failureMessage;
      feedback.classList.toggle('correct', isCorrect);
      feedback.classList.toggle('incorrect', !isCorrect);
    });
  });
}

function goToSlide(index) {
  if (!slides.length) return;

  const clampedIndex = Math.max(0, Math.min(index, slides.length - 1));
  if (clampedIndex === currentIndex) return;

  const currentSlide = slides[currentIndex];
  const targetSlide = slides[clampedIndex];

  currentSlide.classList.remove('active');
  currentSlide.setAttribute('aria-hidden', 'true');
  currentSlide.setAttribute('tabindex', '-1');

  targetSlide.classList.add('active');
  targetSlide.setAttribute('aria-hidden', 'false');
  targetSlide.setAttribute('tabindex', '0');
  targetSlide.focus({ preventScroll: false });

  currentIndex = clampedIndex;
  updateUI();
}

function updateUI() {
  updateProgress();
  updateControlsState();
  highlightPagination();
  updateNotes();
  updateLessonIndicator();
}

function updateProgress() {
  if (!progressBar) return;
  const progress = ((currentIndex + 1) / slides.length) * 100;
  progressBar.style.width = `${progress}%`;
}

function updateControlsState() {
  if (prevButton) {
    prevButton.disabled = currentIndex === 0;
  }
  if (nextButton) {
    nextButton.disabled = currentIndex === slides.length - 1;
  }
}

function highlightPagination() {
  if (!paginationContainer) return;
  const dots = Array.from(paginationContainer.children);
  dots.forEach((dot, index) => {
    dot.classList.toggle('active', index === currentIndex);
  });
}

function updateNotes() {
  if (!notesPanel || !notesContent) return;
  const activeSlide = slides[currentIndex];
  const note = activeSlide?.dataset.note || '노트가 아직 준비되지 않았습니다.';
  notesContent.textContent = note;
  notesPanel.hidden = !notesVisible;
}

function updateLessonIndicator() {
  if (!lessonItems.length) return;
  const activeSlide = slides[currentIndex];
  const lesson = activeSlide?.dataset.lesson;

  lessonItems.forEach((item) => {
    const isActive = item.dataset.lessonItem === lesson;
    item.classList.toggle('active', isActive);
    if (isActive) {
      item.setAttribute('aria-current', 'true');
    } else {
      item.removeAttribute('aria-current');
    }
  });
}

async function toggleFullscreen() {
  try {
    if (!document.fullscreenElement) {
      await (deck?.requestFullscreen?.() ?? document.documentElement.requestFullscreen());
    } else {
      await document.exitFullscreen();
    }
  } catch (error) {
    console.error('전체 화면 전환 중 오류가 발생했습니다.', error);
  }
}

function toggleNotesPanel() {
  if (!notesPanel) return;
  notesVisible = !notesVisible;
  notesPanel.hidden = !notesVisible;
  if (notesVisible) {
    updateNotes();
  }
}

function runCodeSnippet(source, outputElement) {
  const localConsole = createBufferedConsole(outputElement);

  try {
    outputElement.classList.remove('error');
    outputElement.textContent = '실행 중...';

    const normalizedSource = normalizeCode(source);
    // eslint-disable-next-line no-new-func
    const runner = new Function('console', normalizedSource);
    runner(localConsole);

    const logs = localConsole.flush();
    outputElement.textContent = logs.length ? logs.join('\n') : '콘솔 출력이 없습니다.';
  } catch (error) {
    outputElement.classList.add('error');
    outputElement.textContent = error.message ?? '코드 실행 중 오류가 발생했습니다.';
  }
}

function createBufferedConsole(outputElement) {
  const buffer = [];

  const format = (value) => {
    if (typeof value === 'string') return value;
    if (typeof value === 'number' || typeof value === 'boolean' || value === null || value === undefined) {
      return String(value);
    }
    try {
      return JSON.stringify(value, null, 2);
    } catch (error) {
      return Object.prototype.toString.call(value);
    }
  };

  const push = (...values) => {
    buffer.push(values.map(format).join(' '));
  };

  return {
    log: (...values) => push(...values),
    info: (...values) => push(...values),
    warn: (...values) => push(...values),
    error: (...values) => {
      outputElement.classList.add('error');
      push(...values);
    },
    flush: () => buffer.splice(0, buffer.length),
  };
}

function normalizeCode(source) {
  const lines = source
    .replace(/\t/g, '  ')
    .split('\n');

  while (lines.length && !lines[0].trim()) {
    lines.shift();
  }

  while (lines.length && !lines[lines.length - 1].trim()) {
    lines.pop();
  }

  const indent = lines.reduce((minIndent, line) => {
    if (!line.trim()) return minIndent;
    const leadingSpaces = line.match(/^\s*/)?.[0].length ?? 0;
    return minIndent === null ? leadingSpaces : Math.min(minIndent, leadingSpaces);
  }, null);

  return lines
    .map((line) => line.slice(indent ?? 0))
    .join('\n');
}

initSlides();
