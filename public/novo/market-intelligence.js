/* ==========================================================================
   MARKET INTELLIGENCE — HUb.INTELLIG3NCE
   Carrega edição em destaque, biblioteca filtrável, contagem regressiva
   até 10/01/2027, leitor editorial em modal e inscrição na newsletter.
   ========================================================================== */
(function () {
  const API_BASE =
    window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
      ? ''
      : 'https://api.marinhoponci.com';

  const CATEGORY_LABELS = {
    relatorio: 'Relatório PDF',
    analise: 'Análise de Mercado',
    tendencia: 'Tendência',
    noticia: 'Notícia',
  };

  const FALLBACK_FEATURED = {
    slug: 'portugal-2026-2027-balanco-e-previsoes',
    title: 'Portugal 2026/2027',
    subtitle: 'Balanço de 2026 e previsões para 2027.',
    summary:
      'Relatório inaugural do Market Intelligence da HUb.INTELLIG3NCE com leitura prática do varejo, consumo, crédito, turismo e oportunidades reais para pequenos empresários em Portugal.',
    content_markdown: [
      '## O que a edição inaugural cobre',
      '',
      '- **Balanço de 2026 em Portugal**: comportamento do consumo nas regiões de Lisboa, Porto, Braga e Algarve, evolução de custos operacionais e margens no pequeno varejo.',
      '- **Previsões para 2027**: setores com demanda reprimida, mudanças de hábito do consumidor português e pontos de atenção para quem opera ou planeja abrir negócio.',
      '- **Oportunidades práticas para pequenos empresários**: decisões de ponto comercial, posicionamento de preço, fidelização e expansão com caixa protegido.',
    ].join('\n'),
    category: 'relatorio',
    edition_label: 'Edição #01 · Lançamento',
    cover_image_url: '/novo/market-portugal-2027.jpg',
    pdf_url: '',
    status: 'approved',
    scheduled_for: '2027-01-10T09:00:00Z',
  };

  let state = {
    featured: FALLBACK_FEATURED,
    featuredIsUpcoming: true,
    archive: [],
    upcoming: [],
    activeCategory: 'todos',
    searchQuery: '',
    whatsappUrl: '',
    launchDate: '2027-01-10T09:00:00Z',
  };

  function formatPtDate(iso) {
    if (!iso) return '10 de janeiro de 2027';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '10 de janeiro de 2027';
    return d.toLocaleDateString('pt-PT', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderSimpleMarkdown(md) {
    const lines = String(md || '').split('\n');
    let html = '';
    let inList = false;

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) {
        if (inList) {
          html += '</ul>';
          inList = false;
        }
        continue;
      }
      const formatted = escapeHtml(line).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      if (line.startsWith('## ')) {
        if (inList) { html += '</ul>'; inList = false; }
        html += `<h4>${formatted.slice(3)}</h4>`;
      } else if (line.startsWith('- ') || line.startsWith('* ')) {
        if (!inList) { html += '<ul>'; inList = true; }
        html += `<li>${formatted.slice(2)}</li>`;
      } else {
        if (inList) { html += '</ul>'; inList = false; }
        html += `<p>${formatted}</p>`;
      }
    }
    if (inList) html += '</ul>';
    return html || '<p>Prévia editorial disponível no lançamento oficial.</p>';
  }

  function openReaderModal(item) {
    const dialog = document.getElementById('mi-reader-dialog');
    if (!dialog) return;

    const metaEl = document.getElementById('mi-reader-meta');
    const titleEl = document.getElementById('mi-reader-title');
    const subEl = document.getElementById('mi-reader-sub');
    const contentEl = document.getElementById('mi-reader-content');
    const footerEl = document.getElementById('mi-reader-footer');

    const dateLabel = formatPtDate(item.published_at || item.scheduled_for);
    if (metaEl) metaEl.textContent = `${CATEGORY_LABELS[item.category] || 'Relatório'} · ${dateLabel}`;
    if (titleEl) titleEl.textContent = item.title || '';
    if (subEl) subEl.textContent = item.subtitle || item.summary || '';
    if (contentEl) {
      contentEl.innerHTML = renderSimpleMarkdown(item.content_markdown || item.summary);
    }
    if (footerEl) {
      if (item.status === 'published' && item.pdf_url) {
        footerEl.innerHTML = `<a class="mp-ed-btn" href="${API_BASE}/api/market-intelligence/reports/${encodeURIComponent(item.slug)}/download" target="_blank" rel="noopener noreferrer">Baixar Relatório Completo (PDF) ↓</a>`;
      } else {
        footerEl.innerHTML = `<button class="mp-ed-btn" type="button" id="mi-modal-notify-link">Receber o PDF completo no lançamento →</button>`;
        const link = document.getElementById('mi-modal-notify-link');
        if (link) {
          link.addEventListener('click', () => {
            if (typeof dialog.close === 'function') dialog.close();
            else dialog.removeAttribute('open');
            openSubscribeModal();
          });
        }
      }
    }

    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', 'true');
    }
  }

  function renderFeatured() {
    const item = state.featured || FALLBACK_FEATURED;
    const isUpcoming = state.featuredIsUpcoming || item.status !== 'published';

    const img = document.getElementById('mi-featured-img');
    const badge = document.getElementById('mi-featured-badge');
    const dateText = document.getElementById('mi-featured-date-text');
    const title = document.getElementById('mi-featured-title');
    const sub = document.getElementById('mi-featured-sub');
    const summary = document.getElementById('mi-featured-summary');
    const countdown = document.getElementById('mi-countdown');
    const cta = document.getElementById('mi-featured-cta');
    const ctaLabel = document.getElementById('mi-featured-cta-label');
    const readBtn = document.getElementById('mi-featured-read-btn');

    if (img && item.cover_image_url) img.src = item.cover_image_url;
    if (badge) badge.textContent = item.edition_label || (isUpcoming ? 'Próxima Edição' : 'Relatório em Destaque');
    if (dateText) {
      const prefix = isUpcoming ? '1ª Edição Oficial' : 'Relatório em destaque';
      dateText.textContent = `${prefix} · ${formatPtDate(item.published_at || item.scheduled_for)}`;
    }
    if (title) title.textContent = item.title;
    if (sub) sub.textContent = item.subtitle || '';
    if (summary) summary.textContent = item.summary || '';

    if (countdown) {
      countdown.style.display = isUpcoming ? 'flex' : 'none';
    }

    if (cta && ctaLabel) {
      if (!isUpcoming && item.pdf_url) {
        cta.href = `${API_BASE}/api/market-intelligence/reports/${encodeURIComponent(item.slug)}/download`;
        cta.target = '_blank';
        cta.rel = 'noopener noreferrer';
        cta.onclick = null;
        ctaLabel.textContent = 'Aceder ao relatório (PDF)';
      } else {
        cta.href = '#mi-subscribe-dialog';
        cta.removeAttribute('target');
        cta.removeAttribute('rel');
        cta.onclick = (e) => {
          e.preventDefault();
          openSubscribeModal();
        };
        ctaLabel.textContent = 'Receber no lançamento (PDF gratuito)';
      }
    }

    if (readBtn) {
      readBtn.textContent = isUpcoming ? 'Ver o que vem na edição' : 'Ler análise resumida';
      readBtn.onclick = () => openReaderModal(item);
    }
  }

  function renderLibrary() {
    const librarySection = document.getElementById('biblioteca');
    const quickFirst = document.getElementById('mi-quick-first');
    const quickFirstTitle = document.getElementById('mi-quick-first-title');
    const quickFirstSub = document.getElementById('mi-quick-first-sub');
    const container = document.getElementById('mi-library-list');
    if (!container) return;

    // Enquanto não houver edições anteriores arquivadas, mantém a biblioteca oculta
    if (state.archive.length === 0) {
      if (librarySection) librarySection.hidden = true;
      if (quickFirst) quickFirst.href = '#mi-featured-card';
      if (quickFirstTitle) quickFirstTitle.textContent = '1ª Edição Oficial';
      if (quickFirstSub) quickFirstSub.textContent = 'Estreia em 10/01/2027';
      container.innerHTML = '';
      return;
    }

    if (librarySection) librarySection.hidden = false;
    if (quickFirst) quickFirst.href = '#biblioteca';
    if (quickFirstTitle) quickFirstTitle.textContent = 'Relatórios anteriores';
    if (quickFirstSub) quickFirstSub.textContent = 'Biblioteca gratuita em PDF';

    let items = state.archive.slice();
    if (state.activeCategory !== 'todos') {
      items = items.filter((r) => r.category === state.activeCategory);
    }
    if (state.searchQuery) {
      const q = state.searchQuery.toLowerCase();
      items = items.filter((r) =>
        `${r.title} ${r.subtitle} ${r.summary} ${r.edition_label}`.toLowerCase().includes(q)
      );
    }

    if (items.length === 0) {
      container.innerHTML = `
        <div class="mp-mi-empty">
          <span class="mp-mi-empty-kicker">Nenhum resultado encontrado</span>
          <h3>Tente outro filtro ou termo de busca.</h3>
          <p>Limpe o filtro para visualizar todas as publicações disponíveis.</p>
          <button class="mp-ed-btn is-ghost" type="button" id="mi-clear-filters">Limpar filtros</button>
        </div>
      `;
      const clearBtn = document.getElementById('mi-clear-filters');
      if (clearBtn) {
        clearBtn.addEventListener('click', () => {
          state.activeCategory = 'todos';
          state.searchQuery = '';
          const input = document.getElementById('mi-search-input');
          if (input) input.value = '';
          document.querySelectorAll('[data-mi-cat]').forEach((b) => {
            b.classList.toggle('is-active', b.getAttribute('data-mi-cat') === 'todos');
          });
          renderLibrary();
        });
      }
      return;
    }

    container.innerHTML = items
      .map(
        (item, idx) => `
      <article class="mp-mi-lib-card">
        <div class="mp-mi-lib-top">
          <span class="mp-mi-lib-cat">${escapeHtml(CATEGORY_LABELS[item.category] || 'Relatório')}</span>
          <span class="mp-mi-lib-date">${escapeHtml(formatPtDate(item.published_at || item.scheduled_for))}</span>
        </div>
        <h3>${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.summary || item.subtitle)}</p>
        <div class="mp-mi-lib-actions">
          ${
            item.pdf_url
              ? `<a class="mp-mi-lib-link is-pdf" href="${API_BASE}/api/market-intelligence/reports/${encodeURIComponent(item.slug)}/download" target="_blank" rel="noopener noreferrer">Baixar PDF ↓</a>`
              : ''
          }
          <button class="mp-mi-lib-link" type="button" data-mi-read-idx="${idx}">Ler análise →</button>
        </div>
      </article>
    `
      )
      .join('');

    container.querySelectorAll('[data-mi-read-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-mi-read-idx'));
        if (items[idx]) openReaderModal(items[idx]);
      });
    });
  }

  function applySettings(settings) {
    if (!settings) return;
    if (settings.institutional_tagline) {
      const parts = settings.institutional_tagline.split('.');
      const tagEl = document.getElementById('mi-tagline');
      if (tagEl && parts.length >= 2) {
        tagEl.innerHTML = `${escapeHtml(parts[0].trim())}.<br><strong>${escapeHtml(parts.slice(1).join('.').trim())}</strong>`;
      }
    }
    if (settings.launch_date) {
      state.launchDate = settings.launch_date;
    }
    if (settings.whatsapp_channel_url) {
      state.whatsappUrl = settings.whatsapp_channel_url;
      const quickWa = document.getElementById('mi-quick-whatsapp');
      const boxWa = document.getElementById('mi-whatsapp-channel-btn');
      if (quickWa) {
        quickWa.href = settings.whatsapp_channel_url;
        quickWa.target = '_blank';
        quickWa.rel = 'noopener noreferrer';
      }
      if (boxWa) {
        boxWa.href = settings.whatsapp_channel_url;
        boxWa.target = '_blank';
        boxWa.rel = 'noopener noreferrer';
      }
    }
  }

  let countdownTimer = null;

  function startCountdown() {
    function tick() {
      const targetIso = (state.featured && state.featured.scheduled_for) || state.launchDate;
      const diff = new Date(targetIso).getTime() - Date.now();
      const dEl = document.getElementById('mi-cd-days');
      const hEl = document.getElementById('mi-cd-hours');
      const mEl = document.getElementById('mi-cd-mins');
      const sEl = document.getElementById('mi-cd-secs');
      if (!dEl || !hEl || !mEl) return;

      if (diff <= 0) {
        const cd = document.getElementById('mi-countdown');
        if (cd) cd.style.display = 'none';
        if (countdownTimer) clearInterval(countdownTimer);
        return;
      }
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const mins = Math.floor((diff / (1000 * 60)) % 60);
      const secs = Math.floor((diff / 1000) % 60);
      dEl.textContent = String(days).padStart(2, '0');
      hEl.textContent = String(hours).padStart(2, '0');
      mEl.textContent = String(mins).padStart(2, '0');
      if (sEl) sEl.textContent = String(secs).padStart(2, '0');
    }
    tick();
    if (countdownTimer) clearInterval(countdownTimer);
    countdownTimer = setInterval(tick, 1000);
  }

  function openSubscribeModal() {
    const dialog = document.getElementById('mi-subscribe-dialog');
    if (!dialog) return;
    const statusEl = document.getElementById('mi-sub-status');
    if (statusEl) {
      statusEl.textContent = '';
      statusEl.className = 'mp-mi-form-status';
    }
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', 'true');
    }
    const emailInput = document.getElementById('mi-sub-email');
    if (emailInput) setTimeout(() => emailInput.focus(), 60);
  }

  function closeSubscribeModal() {
    const dialog = document.getElementById('mi-subscribe-dialog');
    if (!dialog) return;
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  }

  async function loadPublicData() {
    try {
      const res = await fetch(`${API_BASE}/api/market-intelligence/public`);
      if (!res.ok) throw new Error('API indisponível');
      const data = await res.json();
      if (data.featured) {
        state.featured = data.featured;
        state.featuredIsUpcoming = Boolean(data.featured_is_upcoming);
      }
      state.archive = Array.isArray(data.archive) ? data.archive : [];
      state.upcoming = Array.isArray(data.upcoming) ? data.upcoming : [];
      applySettings(data.settings);
    } catch {
      // Mantém fallback editorial limpo quando API não está rodando em preview estático
    } finally {
      renderFeatured();
      renderLibrary();
      startCountdown();
    }
  }

  function setupInteractions() {
    document.querySelectorAll('[data-mi-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeCategory = btn.getAttribute('data-mi-cat') || 'todos';
        document.querySelectorAll('[data-mi-cat]').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        renderLibrary();
      });
    });

    const searchInput = document.getElementById('mi-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value.trim();
        renderLibrary();
      });
    }

    document.querySelectorAll('[data-mi-open-subscribe]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        const drawerClose = document.querySelector('.ws-drawer-close');
        if (drawerClose && document.body.classList.contains('ws-drawer-open')) {
          drawerClose.click();
        }
        openSubscribeModal();
      });
    });

    const quickWa = document.getElementById('mi-quick-whatsapp');
    if (quickWa) {
      quickWa.addEventListener('click', (e) => {
        if (!state.whatsappUrl) {
          e.preventDefault();
          openSubscribeModal();
        }
      });
    }

    const subDialog = document.getElementById('mi-subscribe-dialog');
    const subClose = document.getElementById('mi-sub-close');
    if (subClose && subDialog) {
      subClose.addEventListener('click', closeSubscribeModal);
      subDialog.addEventListener('click', (e) => {
        if (e.target === subDialog) closeSubscribeModal();
      });
    }

    const readerDialog = document.getElementById('mi-reader-dialog');
    const readerClose = document.getElementById('mi-reader-close');
    if (readerClose && readerDialog) {
      readerClose.addEventListener('click', () => {
        if (typeof readerDialog.close === 'function') readerDialog.close();
        else readerDialog.removeAttribute('open');
      });
      readerDialog.addEventListener('click', (e) => {
        if (e.target === readerDialog && typeof readerDialog.close === 'function') {
          readerDialog.close();
        }
      });
    }

    const form = document.getElementById('mi-newsletter-form');
    const statusEl = document.getElementById('mi-sub-status');
    const submitBtn = document.getElementById('mi-sub-btn');

    if (form && statusEl && submitBtn) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('mi-sub-email')?.value?.trim() || '';
        const name = document.getElementById('mi-sub-name')?.value?.trim() || '';

        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          statusEl.textContent = 'Por favor, informe um endereço de e-mail válido.';
          statusEl.className = 'mp-mi-form-status is-error';
          return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = 'Confirmando inscrição...';
        statusEl.textContent = '';

        try {
          const res = await fetch(`${API_BASE}/api/market-intelligence/newsletter`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Erro ao inscrever.');
          statusEl.textContent = data.message || 'Inscrição confirmada!';
          statusEl.className = 'mp-mi-form-status is-success';
          form.reset();
        } catch (err) {
          statusEl.textContent = err.message || 'Não foi possível concluir agora. Tente novamente em instantes.';
          statusEl.className = 'mp-mi-form-status is-error';
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Quero receber por e-mail →';
        }
      });
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    setupInteractions();
    loadPublicData();
  });
})();
