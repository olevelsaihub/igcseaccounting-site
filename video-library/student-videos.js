/* Teach Me: English lessons, plus available narrated language versions. */
(() => {
  'use strict';
  if (window.olvAccountingVideosLoaded) return;
  window.olvAccountingVideosLoaded = true;
  const base = '/igcseaccounting/video-library/';
  const style = document.createElement('link');
  style.rel = 'stylesheet'; style.href = base + 'student-videos.css?v=0199676a89'; document.head.append(style);
  const chapterPlayerReady = new Promise(resolve => {
    if (window.olvCreateChapterPlayer) { resolve(window.olvCreateChapterPlayer); return; }
    const script = document.createElement('script');
    script.src = base + 'chapter-player.js?v=0199676a89';
    script.onload = () => resolve(window.olvCreateChapterPlayer);
    script.onerror = () => resolve(null);
    document.head.append(script);
  });
  const mounted = new WeakSet();
  let guidedAssets;
  function loadGuidedPlayer() {
    guidedAssets ||= chapterPlayerReady.then(() => new Promise(resolve => {
      if (window.olvMountGuidedPlayer) { resolve(window.olvMountGuidedPlayer); return; }
      const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = base + 'guided-player.css?v=0199676a89'; document.head.append(css);
      const script = document.createElement('script'); script.src = base + 'guided-player.js?v=0199676a89';
      script.onload = () => resolve(window.olvMountGuidedPlayer); script.onerror = () => resolve(null); document.head.append(script);
    }));
    return guidedAssets;
  }
  // Teach Me questions and progress (Nov 2026), also used to open the worked example and practice.
  let quizApi;
  function loadQuizApi() {
    quizApi ||= window.olvVideoQuiz ? Promise.resolve(window.olvVideoQuiz) : new Promise(resolve => {
      const script = document.createElement('script'); script.src = base + 'video-questions.js?v=0199676a89';
      script.onload = () => resolve(window.olvVideoQuiz || null); script.onerror = () => resolve(null); document.head.append(script);
    });
    return quizApi;
  }
  let catalogue, serial = 0;
  const clock = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
  function node(tag, text, className) {
    const item = document.createElement(tag);
    if (text !== undefined) item.textContent = text;
    if (className) item.className = className;
    return item;
  }
  function lessons() {
    catalogue ||= fetch(base + 'index.json', {credentials: 'same-origin', cache: 'no-store'}).then(response => {
      if (!response.ok) throw new Error('Lessons unavailable');
      return response.json();
    }).catch(error => { catalogue = undefined; throw error; });
    return catalogue;
  }
  function mount(root) {
    if (mounted.has(root)) return;
    mounted.add(root);
    const id = root.dataset.typeLesson || root.dataset.methodCard;
    if (!/^ACC-[A-Z0-9-]+$/.test(id || '')) return;
    const held = root.matches('[data-type-lesson]') ? holdSections(root) : null;
    // The direct lesson link stays useful even if the catalogue cannot load.
    const page = base + 'english/' + id.toLowerCase() + '/index.html';
    const entry = node('aside', undefined, 'accounting-teach-me-entry');
    entry.dataset.englishVideo = id;
    const primary = node('a', undefined, 'accounting-teach-me-action'); primary.href = page;
    const icon = node('span', '▶', 'accounting-teach-me-icon'); icon.setAttribute('aria-hidden', 'true');
    const wording = node('span', undefined, 'accounting-teach-me-wording');
    wording.append(node('strong', 'Teach Me', 'accounting-video-title'), node('span', 'Watch this type explained, step by step.', 'accounting-teach-me-description'));
    const duration = node('span', 'English video', 'accounting-video-duration');
    primary.append(icon, wording, duration); entry.append(primary);
    if (root.matches('[data-type-lesson]')) root.prepend(entry); else root.before(entry);
    const launchers = [primary];
    const practice = root.querySelector('#practice');
    if (practice) {
      const shortcut = node('a', '▶  Teach Me', 'accounting-teach-me-practice'); shortcut.href = page;
      shortcut.setAttribute('aria-label', 'Teach Me: watch the video for this question type');
      practice.prepend(shortcut); launchers.push(shortcut);
    }
    const preparedLanguages = new Set();
    function prepare(lesson, language = 'English', lessonLaunchers = launchers, badge = duration) {
      if (preparedLanguages.has(language) || !entry.isConnected) return;
      preparedLanguages.add(language);
      badge.textContent = `${language} · ${clock(lesson.duration)}`;
      for (const launcher of lessonLaunchers) {
        launcher.href = base + lesson.page;
        launcher.setAttribute('aria-label', `Teach Me in ${language}: ${lesson.title}`);
        launcher.setAttribute('aria-haspopup', 'dialog');
      }
      const dialog = node('dialog', undefined, 'accounting-video-dialog');
      dialog.dataset.videoType = id;
      dialog.dataset.videoLanguage = lesson.language || 'en';
      dialog.id = 'accounting-teach-me-dialog-' + (++serial);
      const heading = node('h2', lesson.title + ' · ' + language); heading.id = dialog.id + '-title';
      dialog.setAttribute('aria-labelledby', heading.id);
      const header = node('div', undefined, 'accounting-video-header');
      const close = node('button', 'Close video', 'accounting-video-close'); close.type = 'button';
      close.addEventListener('click', () => dialog.close());
      header.append(heading, close); dialog.append(header);
      const body = node('div', undefined, 'accounting-video-body');
      body.append(node('p', lesson.guidedSteps ? 'The video stops for a question every few sentences; the dots on the timeline show where. Answer each one to keep watching: you cannot move past a question until you answer it, and you get one try. Your score shows at the end, and finishing the lesson opens the worked example and practice questions.' : 'Start with the idea, follow the worked example, then try a short question yourself.'));
      const video = node('video'); video.controls = true; video.playsInline = true; video.preload = 'none';
      video.setAttribute('aria-label', lesson.title + ', ' + language + ' explanation'); video.poster = base + lesson.poster;
      const track = node('track'); track.kind = language === 'English' ? 'captions' : 'subtitles'; track.srclang = 'en'; track.label = 'English'; track.src = base + lesson.captions;
      video.append(track); body.append(video);
      const controls = node('div', undefined, 'accounting-video-controls');
      const speedLabel = node('label', 'Playback speed '), speed = node('select'); speed.setAttribute('aria-label', 'Playback speed');
      for (const rate of [0.85, 1, 1.15]) { const option = node('option', rate + '×'); option.value = rate; option.selected = rate === 1; speed.append(option); }
      speed.addEventListener('change', () => { video.playbackRate = Number(speed.value); });
      speedLabel.append(speed); controls.append(speedLabel);
      const full = node('a', 'Open full lesson'); full.href = base + lesson.page; controls.append(full);
      const browse = node('a', 'All video lessons'); browse.href = base + 'lessons.html'; controls.append(browse); body.append(controls);
      const chapters = node('div', undefined, 'accounting-video-chapters'); chapters.setAttribute('aria-label', 'Lesson chapters');
      const ensureSource = () => { if (!video.src) { video.src = base + lesson.video; video.load(); } };
      const seekStatus = node('p', '', 'accounting-video-seek-status');
      seekStatus.setAttribute('role', 'status'); seekStatus.setAttribute('aria-live', 'polite');
      let chapterPlayer, guidedPlayer, guidedMount, selection = 0;
      const ensureGuided = () => {
        if (!lesson.guidedSteps) return Promise.resolve(null);
        guidedMount ||= loadGuidedPlayer().then(async mount => {
          if (!mount || !dialog.isConnected) return null;
          const quiz = window.olvLoadVideoQuiz ? await window.olvLoadVideoQuiz(id, lesson.language || 'en', lesson.guidedSteps) : null;
          if (!dialog.isConnected) return null;
          guidedPlayer = mount(video, lesson.guidedSteps, {status:seekStatus, quiz});
          return guidedPlayer;
        });
        return guidedMount;
      };
      const requestChapter = async seconds => {
        const request = ++selection;
        seekStatus.textContent = `Opening ${clock(seconds)}…`;
        // 14 Nov 2026: a guided lesson pauses only when the jump is allowed (a part not watched yet keeps playing).
        if (!lesson.guidedSteps) video.pause();
        if (lesson.guidedSteps) {
          const guided = await ensureGuided();
          if (request !== selection || !dialog.open || !dialog.isConnected) return;
          if (!guided) { seekStatus.textContent = 'Please use Open full lesson to open this part.'; return; }
          ensureSource(); guided.seek(seconds); return;
        }
        const createPlayer = await chapterPlayerReady;
        if (request !== selection || !dialog.open || !dialog.isConnected) return;
        if (!createPlayer) { seekStatus.textContent = 'Please use Open full lesson to jump to a step.'; return; }
        chapterPlayer ||= createPlayer(video, (state, time) => {
          const stamp = clock(time);
          seekStatus.textContent = state === 'loading' ? `Opening ${stamp}…` : state === 'ready' ? `Playing from ${stamp}.` : state === 'paused' ? `Ready at ${stamp}. Press Play.` : 'The video could not open this step yet. Please try again.';
        });
        ensureSource(); chapterPlayer.seek(seconds);
      };
      for (const chapter of lesson.chapters) {
        const button = node('button', clock(chapter.start) + ' · ' + chapter.title); button.type = 'button';
        button.addEventListener('click', () => requestChapter(chapter.start));
        chapters.append(button);
      }
      body.append(seekStatus);
      body.append(chapters);
      const transcript = node('details', undefined, 'accounting-video-transcript'); transcript.append(node('summary', lesson.transcriptLabel || 'Read the narration'));
      transcript.addEventListener('toggle', async () => {
        if (!transcript.open || transcript.dataset.loaded) return;
        const textBox = node('div'); transcript.append(textBox); transcript.dataset.loaded = 'true';
        try {
          const response = await fetch(base + lesson.transcript, {credentials: 'same-origin'});
          if (!response.ok) throw new Error('Transcript unavailable');
          const text = await response.text();
          if (text.trim().startsWith('<')) throw new Error('Transcript unavailable');
          for (const part of text.trim().split(/\n\s*\n/)) textBox.append(node('p', part));
        } catch (_) { textBox.textContent = 'Please use the full lesson link to read the narration.'; }
      }); body.append(transcript); dialog.append(body); entry.append(dialog);
      let opener;
      dialog.addEventListener('close', () => { selection++; chapterPlayer?.cancel(); guidedPlayer?.cancel(); video.pause(); seekStatus.textContent = ''; opener?.focus({preventScroll: true}); });
      dialog.addEventListener('click', event => { if (event.target === dialog) { const r = dialog.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close(); } });
      for (const launcher of lessonLaunchers) launcher.addEventListener('click', async event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0 || !dialog.showModal) return;
        event.preventDefault(); opener = launcher;
        document.querySelectorAll('.accounting-video-dialog[open]').forEach(other => { if (other !== dialog) other.close(); });
        dialog.showModal(); ensureSource();
        if (lesson.guidedSteps) {
          const request = ++selection, guided = await ensureGuided();
          if (request !== selection || !dialog.open) return;
          if (!guided) { seekStatus.textContent = 'Please use Open full lesson to open this part.'; return; }
          if (guided.getState().checkpoint !== null) return;
        }
        video.play().catch(() => {});
      });
    }
    lessons().then(data => {
      const lesson = data.lessons[id];
      if (!lesson) { held?.finish('open'); return; }
      prepare(lesson);
      const urdu = lesson.variants?.ur;
      lockUntilWatched(root, lesson, () => [['▶  Teach Me', primary]].concat(urdu ? [['▶  Teach Me in Urdu', entry.querySelector('.accounting-teach-me-action-urdu') || primary]] : []), held);
      if (!urdu) return;
      const urduLink = node('a', undefined, 'accounting-teach-me-action accounting-teach-me-action-urdu');
      urduLink.href = base + urdu.page;
      const urduIcon = node('span', '▶', 'accounting-teach-me-icon'); urduIcon.setAttribute('aria-hidden', 'true');
      const urduWording = node('span', undefined, 'accounting-teach-me-wording');
      urduWording.append(node('strong', 'Teach Me in Urdu', 'accounting-video-title'), node('span', 'Urdu explanation with English exam words.', 'accounting-teach-me-description'));
      const urduDuration = node('span', 'Urdu video', 'accounting-video-duration');
      urduLink.append(urduIcon, urduWording, urduDuration); primary.after(urduLink);
      const urduLaunchers = [urduLink];
      if (practice) {
        const shortcut = node('a', '▶  Teach Me in Urdu', 'accounting-teach-me-practice accounting-teach-me-practice-urdu');
        shortcut.href = base + urdu.page; launchers[1].after(shortcut); urduLaunchers.push(shortcut);
      }
      prepare(urdu, 'Urdu', urduLaunchers, urduDuration);
    }).catch(() => held?.finish('open'));
  }
  /* The worked example and practice questions open once the Teach Me video has been watched to the end,
     in English or in Urdu (either counts). Teachers always see them. They are hidden at once, before the server
     replies (course.css hides them until data-tm-state is "open"), so they never show and then disappear. */
  function holdSections(root) {
    const sections = ['#worked-example', '#practice'].map(s => root.querySelector(s)).filter(Boolean);
    if (!sections.length) return null;
    root.dataset.tmState = 'pending';
    const note = node('p', 'Checking your Teach Me progress…', 'accounting-teachme-checking');
    sections[0].before(note);
    const finish = state => { note.remove(); root.dataset.tmState = state; };
    return {sections, finish};
  }
  /* 8 Nov 2026 (owner, after student feedback): a type the student has marked complete, or has already checked a
     practice answer on, is never locked again (students who did the type before the lock came in). */
  function alreadyWorked(typeId) {
    try {
      if ((JSON.parse(localStorage.getItem('igcseaccounting-completed-types-v1') || '[]') || []).includes(typeId)) return true;
      const results = JSON.parse(localStorage.getItem('igcseaccounting-practice-results-v1') || '{}') || {};
      return Object.values(results).some(r => r && r.typeId === typeId && r.status && (r.status !== 'draft' || r.checkKind));
    } catch (_) { return false; }
  }
  function lockUntilWatched(root, lesson, open, held) {
    if (!held) return;
    const {sections, finish} = held;
    if (!lesson.guidedSteps || alreadyWorked(lesson.id)) { finish('open'); return; }
    loadQuizApi().then(api => api && api.watched(lesson.id)).then(state => {
      if (!state || state.done || !state.signedIn) { finish('open'); return; }
      const cards = sections.map(section => {
        const what = section.id === 'practice' ? 'Practice questions' : 'Worked example';
        const card = node('section', undefined, 'accounting-teachme-lock');
        card.setAttribute('aria-label', what + ' (locked)');
        card.append(node('p', '🔒 ' + what, 'accounting-teachme-lock-title'),
          node('p', 'Watch the Teach Me video for this type to the end first, in English or in Urdu. Answer the questions in the video as you go. This opens straight after.'));
        const buttons = node('div', undefined, 'accounting-teachme-lock-actions');
        for (const [label, launch] of open()) {
          const button = node('button', label); button.type = 'button';
          button.addEventListener('click', () => launch.click());
          buttons.append(button);
        }
        card.append(buttons);
        section.before(card);
        return card;
      });
      finish('locked');
      const unlock = event => {
        if (event.detail?.type !== lesson.id) return;
        window.removeEventListener('olv:teachme-complete', unlock);
        cards.forEach(card => card.remove()); finish('open');
      };
      window.addEventListener('olv:teachme-complete', unlock);
    }).catch(() => finish('open'));
  }
  function initialise(root = document) {
    const types = [...root.querySelectorAll('[data-type-lesson]')];
    if (root.matches?.('[data-type-lesson]')) types.unshift(root);
    for (const type of types) mount(type);
    // Older standalone method pages use the same canonical IDs.
    for (const card of root.querySelectorAll('[data-method-card]')) if (!card.closest('[data-type-lesson]')) mount(card);
  }
  document.addEventListener('accounting:content-ready', event => initialise(event.detail?.root || document));
  // The plan and type workspaces (bank.js) announce loaded lessons as olv:content-ready.
  document.addEventListener('olv:content-ready', event => initialise(event.detail?.root || document));
  initialise();
})();
