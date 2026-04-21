(function () {
  'use strict';

  const STORAGE_KEY = 'verivolt-ai-learning';
  let state = {
    currentTopicId: null,
    completedTopics: new Set(),
    searchHighlightIndex: 0
  };

  // --- Data helpers ---
  function getAllTopics() {
    const topics = [];
    window.CURRICULUM.phases.forEach(phase => {
      phase.modules.forEach(module => {
        module.topics.forEach(topic => {
          topics.push({ topic, module, phase });
        });
      });
    });
    return topics;
  }

  function findTopicContext(topicId) {
    for (const phase of window.CURRICULUM.phases) {
      for (const module of phase.modules) {
        for (const topic of module.topics) {
          if (topic.id === topicId) return { topic, module, phase };
        }
      }
    }
    return null;
  }

  function getAdjacentTopics(topicId) {
    const all = getAllTopics();
    const idx = all.findIndex(t => t.topic.id === topicId);
    return {
      prev: idx > 0 ? all[idx - 1].topic : null,
      next: idx < all.length - 1 ? all[idx + 1].topic : null
    };
  }

  // --- State persistence ---
  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        state.completedTopics = new Set(parsed.completedTopics || []);
      }
    } catch (e) { /* ignore */ }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        completedTopics: [...state.completedTopics]
      }));
    } catch (e) { /* ignore */ }
  }

  // --- Navigation ---
  function navigateTo(topicId) {
    const ctx = findTopicContext(topicId);
    if (!ctx) return;
    state.currentTopicId = topicId;
    window.location.hash = `topic-${topicId}`;
    window.Renderer.renderTopic(ctx.topic, ctx.phase, ctx.module);
    const adj = getAdjacentTopics(topicId);
    window.Renderer.renderNav(adj.prev, adj.next);
    window.Renderer.renderSidebar(window.CURRICULUM.phases, topicId, state.completedTopics);
    updateCompleteButton(topicId);
    updateProgress();
    closeSidebar();
    document.getElementById('main').scrollTo(0, 0);
  }

  function navigateHome() {
    state.currentTopicId = null;
    window.location.hash = '';
    document.getElementById('topicView').style.display = 'none';
    document.getElementById('landing').style.display = 'block';
    window.Renderer.renderLanding(window.CURRICULUM.phases, state.completedTopics);
    window.Renderer.renderSidebar(window.CURRICULUM.phases, null, state.completedTopics);
    updateProgress();
    document.getElementById('main').scrollTo(0, 0);
    closeSidebar();
  }

  function handleHashChange() {
    const hash = window.location.hash.slice(1);
    if (hash.startsWith('topic-')) {
      navigateTo(hash.replace('topic-', ''));
    } else {
      navigateHome();
    }
  }

  // --- Progress ---
  function updateProgress() {
    const all = getAllTopics();
    const total = all.length;
    const done = all.filter(t => state.completedTopics.has(t.topic.id)).length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    document.getElementById('progressFill').style.width = pct + '%';
    document.getElementById('progressText').textContent = `${done} / ${total} topics`;
  }

  function updateCompleteButton(topicId) {
    const bar = document.getElementById('topicCompleteBar');
    const btn = document.getElementById('markCompleteBtn');
    if (state.completedTopics.has(topicId)) {
      bar.classList.add('completed');
      btn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6 9 17l-5-5"/></svg> Completed!';
    } else {
      bar.classList.remove('completed');
      btn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6 9 17l-5-5"/></svg> Mark as Complete';
    }
  }

  function toggleComplete() {
    if (!state.currentTopicId) return;
    if (state.completedTopics.has(state.currentTopicId)) {
      state.completedTopics.delete(state.currentTopicId);
    } else {
      state.completedTopics.add(state.currentTopicId);
    }
    saveState();
    updateCompleteButton(state.currentTopicId);
    updateProgress();
    window.Renderer.renderSidebar(window.CURRICULUM.phases, state.currentTopicId, state.completedTopics);
  }

  // --- Search ---
  function initSearch() {
    const input = document.getElementById('searchInput');
    const results = document.getElementById('searchResults');
    let debounceTimer;

    input.addEventListener('input', () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        const query = input.value.trim().toLowerCase();
        if (query.length < 2) { results.classList.remove('visible'); return; }

        const all = getAllTopics();
        const matches = all.filter(t => {
          const text = (t.topic.title + ' ' + t.topic.content + ' ' + (t.topic.takeaway || '')).toLowerCase();
          return text.includes(query);
        }).slice(0, 8);

        if (matches.length === 0) {
          results.innerHTML = '<div class="search-empty">No results found</div>';
        } else {
          state.searchHighlightIndex = 0;
          results.innerHTML = matches.map((m, i) => {
            const excerpt = getExcerpt(m.topic.content, query);
            return `<a href="#topic-${m.topic.id}" class="search-result ${i === 0 ? 'highlighted' : ''}">
              <div class="search-result-title">${m.topic.number}. ${m.topic.title}</div>
              <div class="search-result-excerpt">${excerpt}</div>
            </a>`;
          }).join('');
        }
        results.classList.add('visible');
      }, 200);
    });

    input.addEventListener('keydown', (e) => {
      const items = results.querySelectorAll('.search-result');
      if (!items.length) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); state.searchHighlightIndex = Math.min(state.searchHighlightIndex + 1, items.length - 1); }
      if (e.key === 'ArrowUp') { e.preventDefault(); state.searchHighlightIndex = Math.max(state.searchHighlightIndex - 1, 0); }
      if (e.key === 'Enter') { e.preventDefault(); items[state.searchHighlightIndex]?.click(); input.value = ''; results.classList.remove('visible'); return; }
      if (e.key === 'Escape') { results.classList.remove('visible'); input.blur(); return; }
      items.forEach((el, i) => el.classList.toggle('highlighted', i === state.searchHighlightIndex));
    });

    document.addEventListener('click', (e) => { if (!e.target.closest('.search-container')) results.classList.remove('visible'); });
    document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); input.focus(); } });
  }

  function getExcerpt(html, query) {
    const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const idx = text.toLowerCase().indexOf(query);
    if (idx === -1) return '';
    const start = Math.max(0, idx - 60);
    const end = Math.min(text.length, idx + query.length + 60);
    let excerpt = (start > 0 ? '...' : '') + text.slice(start, end) + (end < text.length ? '...' : '');
    const re = new RegExp('(' + query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');
    return excerpt.replace(re, '<mark>$1</mark>');
  }

  // --- Sidebar mobile ---
  function closeSidebar() {
    document.body.classList.remove('sidebar-open');
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebarOverlay').classList.remove('visible');
  }

  // --- Init ---
  function init() {
    loadState();
    initSearch();

    // Sidebar nav click delegation
    document.getElementById('sidebarNav').addEventListener('click', (e) => {
      const link = e.target.closest('.nav-topic');
      if (link) { e.preventDefault(); const id = link.getAttribute('href').replace('#topic-', ''); navigateTo(id); }
      const home = e.target.closest('.crumb-home');
      if (home) { e.preventDefault(); navigateHome(); }
    });

    // Breadcrumb home click
    document.getElementById('breadcrumbs')?.addEventListener('click', (e) => {
      const home = e.target.closest('.crumb-home');
      if (home) { e.preventDefault(); navigateHome(); }
    });

    // Topic nav (prev/next) click delegation
    document.getElementById('topicNav').addEventListener('click', (e) => {
      const link = e.target.closest('.nav-btn');
      if (link) { e.preventDefault(); const id = link.getAttribute('href').replace('#topic-', ''); navigateTo(id); }
    });

    // Start button
    document.getElementById('startBtn').addEventListener('click', () => {
      const first = getAllTopics()[0];
      if (first) navigateTo(first.topic.id);
    });

    // Complete button
    document.getElementById('markCompleteBtn').addEventListener('click', toggleComplete);

    // Hamburger
    document.getElementById('hamburger').addEventListener('click', () => {
      document.body.classList.toggle('sidebar-open');
      document.getElementById('sidebar').classList.toggle('open');
      document.getElementById('sidebarOverlay').classList.toggle('visible');
    });
    document.getElementById('sidebarOverlay').addEventListener('click', closeSidebar);

    // Hash routing
    window.addEventListener('hashchange', handleHashChange);
    handleHashChange();

    // Update landing and sidebar
    window.Renderer.renderLanding(window.CURRICULUM.phases, state.completedTopics);
    window.Renderer.renderSidebar(window.CURRICULUM.phases, state.currentTopicId, state.completedTopics);
    updateProgress();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
