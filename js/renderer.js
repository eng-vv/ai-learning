(function() {
  'use strict';

  window.Renderer = {
    renderTopic(topic, phase, module) {
      // Hide landing, show topic view
      document.getElementById('landing').style.display = 'none';
      document.getElementById('topicView').style.display = 'block';

      // Set title and meta badges
      document.getElementById('topicTitle').textContent = topic.title;
      document.getElementById('topicMeta').innerHTML = `
        <span class="badge badge-module">${module.code}</span>
        <span class="badge badge-difficulty badge-${topic.difficulty.toLowerCase()}">${topic.difficulty}</span>
        <span class="badge badge-time"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg> ${topic.readingTime}</span>
      `;

      // Set body content
      document.getElementById('topicBody').innerHTML = topic.content;

      // Set takeaway
      document.getElementById('topicTakeaway').innerHTML = topic.takeaway ? `
        <div class="takeaway-box">
          <div class="takeaway-label">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
            Teaching Takeaway
          </div>
          <blockquote class="takeaway-quote">${topic.takeaway}</blockquote>
        </div>
      ` : '';

      // Render breadcrumbs
      document.getElementById('breadcrumbs').innerHTML = `
        <a href="#" class="crumb crumb-home">Course</a>
        <span class="crumb-sep">›</span>
        <span class="crumb">${phase.title}</span>
        <span class="crumb-sep">›</span>
        <span class="crumb">Module ${module.code}</span>
      `;

      // Scroll to top
      document.getElementById('main').scrollTo(0, 0);
    },

    renderNav(prev, next) {
      const nav = document.getElementById('topicNav');
      let html = '';
      if (prev) {
        html += `<a href="#topic-${prev.id}" class="nav-btn nav-prev"><span class="nav-dir">← Previous</span><span class="nav-topic-title">${prev.title}</span></a>`;
      }
      if (next) {
        html += `<a href="#topic-${next.id}" class="nav-btn nav-next"><span class="nav-dir">Next →</span><span class="nav-topic-title">${next.title}</span></a>`;
      }
      nav.innerHTML = html;
    },

    renderSidebar(phases, activeTopicId, completedTopics) {
      const nav = document.getElementById('sidebarNav');
      let html = '';
      phases.forEach(phase => {
        html += `<div class="nav-phase"><div class="nav-phase-title">Phase ${phase.number}: ${phase.title}</div>`;
        phase.modules.forEach(module => {
          const moduleTopics = module.topics;
          const completedInModule = moduleTopics.filter(t => completedTopics.has(t.id)).length;
          const isExpanded = moduleTopics.some(t => t.id === activeTopicId);

          html += `<div class="nav-module">`;
          html += `<button class="nav-module-btn" data-module="${module.id}">`;
          html += `<span class="nav-module-arrow">${isExpanded ? '▾' : '▸'}</span>`;
          html += `<span class="nav-module-code">${module.code}</span>`;
          html += `<span class="nav-module-title">${module.title}</span>`;
          html += `</button>`;

          // Module progress bar
          const pct = moduleTopics.length ? Math.round((completedInModule / moduleTopics.length) * 100) : 0;
          html += `<div class="nav-module-progress"><div class="progress-bar progress-bar-sm"><div class="progress-fill" style="width:${pct}%"></div></div></div>`;

          html += `<div class="nav-topics ${isExpanded ? 'visible' : ''}">`;
          moduleTopics.forEach(topic => {
            const isActive = topic.id === activeTopicId;
            const isCompleted = completedTopics.has(topic.id);
            const indicator = isCompleted ? '●' : (isActive ? '◉' : '○');
            const cls = isActive ? 'active' : (isCompleted ? 'completed' : '');
            html += `<a href="#topic-${topic.id}" class="nav-topic ${cls}">`;
            html += `<span class="nav-indicator">${indicator}</span>`;
            html += `<span class="nav-topic-num">${topic.number}.</span>`;
            html += `<span class="nav-topic-name">${topic.title}</span>`;
            html += `</a>`;
          });
          html += `</div></div>`;
        });
        html += `</div>`;
      });
      nav.innerHTML = html;

      // Module toggle handlers
      nav.querySelectorAll('.nav-module-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const topics = btn.parentElement.querySelector('.nav-topics');
          topics.classList.toggle('visible');
          const arrow = btn.querySelector('.nav-module-arrow');
          arrow.textContent = topics.classList.contains('visible') ? '▾' : '▸';
        });
      });
    },

    renderLanding(phases, completedTopics) {
      const container = document.getElementById('landingPhases');
      let html = '';
      phases.forEach(phase => {
        const totalTopics = phase.modules.reduce((sum, m) => sum + m.topics.length, 0);
        const completedCount = phase.modules.reduce((sum, m) => sum + m.topics.filter(t => completedTopics.has(t.id)).length, 0);
        const pct = totalTopics ? Math.round((completedCount / totalTopics) * 100) : 0;

        html += `<div class="phase-card phase-${phase.number}">`;
        html += `<div class="phase-number">Phase ${phase.number}</div>`;
        html += `<div class="phase-title">${phase.title}</div>`;
        html += `<div class="phase-subtitle">${phase.subtitle}</div>`;
        html += `<div class="phase-modules">`;
        phase.modules.forEach(m => {
          html += `<div class="phase-module"><span class="phase-module-code">${m.code}</span><span class="phase-module-title">${m.title}</span><span class="phase-module-count">${m.topics.length} topics</span></div>`;
        });
        html += `</div>`;
        html += `<div class="phase-progress"><div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div><div class="progress-text">${completedCount}/${totalTopics} complete</div></div>`;
        html += `</div>`;
      });
      container.innerHTML = html;
    }
  };
})();
