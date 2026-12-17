(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const isMobile = matchMedia('(max-width: 960px)').matches;
  const elements = document.querySelectorAll('.reveal');
  if (reduced.matches || !('IntersectionObserver' in window)) return;

  // Stagger delays within stagger-groups for fluid cascading reveals
  document.querySelectorAll('.stagger-group').forEach((group) => {
    const reveals = group.querySelectorAll('.reveal');
    reveals.forEach((el, index) => {
      const delay = isMobile ? Math.min(index * 55, 180) : index * 110;
      el.style.transitionDelay = `${delay}ms`;
    });
  });

  // Bidirecional (indo e voltando): anima ao entrar e reseta apenas quando sai totalmente da tela
  const observer = new IntersectionObserver((entries) => {
    const vh = window.innerHeight || 800;
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
      } else {
        const r = entry.boundingClientRect;
        if (r.top > vh + 40 || r.bottom < -40) {
          entry.target.classList.remove('visible');
        }
      }
    });
  }, {
    threshold: 0.04,
    rootMargin: '0px 0px -12px 0px'
  });

  elements.forEach(element => {
    element.classList.add('animate');
    observer.observe(element);
  });

  reduced.addEventListener('change', () => {
    if (reduced.matches) elements.forEach(element => element.classList.add('visible'));
  });
})();

(() => {
  const dialog = document.querySelector('.video-dialog');
  if (!dialog) return;
  const video = dialog.querySelector('video');
  const title = dialog.querySelector('#video-title');
  document.querySelectorAll('.testimonial[data-video]').forEach(button => {
    button.addEventListener('click', () => {
      title.textContent = `Depoimento de ${button.dataset.name}`;
      video.src = button.dataset.video;
      dialog.showModal();
      video.play().catch(() => {});
    });
  });
  dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { video.pause(); video.removeAttribute('src'); video.load(); });
})();

/* =========================================================================
   1. MENU LATERAL ANIMADO (OFF-CANVAS DRAWER)
   ========================================================================= */
(() => {
  const drawer = document.querySelector('.ws-side-drawer');
  const backdrop = document.querySelector('.ws-side-backdrop');
  const toggleBtns = document.querySelectorAll('.ws-menu-toggle-btn');
  const closeBtn = document.querySelector('.ws-drawer-close');
  if (!drawer || !backdrop) return;

  const openDrawer = () => {
    drawer.classList.add('is-active');
    backdrop.classList.add('is-active');
    document.body.style.overflow = 'hidden';
  };

  const closeDrawer = () => {
    drawer.classList.remove('is-active');
    backdrop.classList.remove('is-active');
    document.body.style.overflow = '';
  };

  toggleBtns.forEach(btn => btn.addEventListener('click', openDrawer));
  if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
  backdrop.addEventListener('click', closeDrawer);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('is-active')) {
      closeDrawer();
    }
  });

  // Fecha o menu ao clicar em qualquer link interno
  drawer.querySelectorAll('.ws-drawer-link').forEach(link => {
    link.addEventListener('click', closeDrawer);
  });
})();

/* =========================================================================
   2. HERO COM 3D APPLE-LIKE SCROLL ANIMATION
   ========================================================================= */
(() => {
  const section = document.querySelector('.ws-apple-scroll-section');
  if (!section) return;

  const stage = section.querySelector('.ws-3d-stage');
  const heroText = section.querySelector('.ws-apple-hero-text');
  const hint = section.querySelector('.ws-scroll-hint');
  if (!stage) return;

  let ticking = false;

  const onScroll = () => {
    if (!ticking) {
      requestAnimationFrame(() => {
        const rect = section.getBoundingClientRect();
        const windowH = window.innerHeight;
        const totalScrollable = rect.height - windowH;

        if (totalScrollable <= 0) {
          ticking = false;
          return;
        }

        // Progresso de 0.0 (topo) a 1.0 (final da seção)
        const scrolled = -rect.top;
        const progress = Math.min(Math.max(scrolled / totalScrollable, 0), 1);

        // Interpolação 3D suave estilo Apple
        const rotX = (1 - progress) * 18; // 18deg -> 0deg
        const rotY = (1 - progress) * -8; // -8deg -> 0deg
        const scale = 0.84 + progress * 0.16; // 0.84 -> 1.0
        const transZ = (1 - progress) * -70; // -70px -> 0px

        stage.style.transform = `perspective(1300px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale(${scale.toFixed(3)}) translateZ(${transZ.toFixed(1)}px)`;

        if (heroText) {
          const textOpacity = Math.max(0, 1 - progress * 1.8);
          const textTransY = progress * -40;
          heroText.style.opacity = textOpacity.toFixed(2);
          heroText.style.transform = `translateY(${textTransY.toFixed(1)}px)`;
        }

        if (hint) {
          hint.style.opacity = progress > 0.06 ? '0' : '1';
        }

        ticking = false;
      });
      ticking = true;
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();
})();

/* =========================================================================
   3. CARDS TO BUTTON SCROLL EFFECT (CONVERGÊNCIA DINÂMICA & PARALLAX)
   ========================================================================= */
(() => {
  const section = document.querySelector('.ws-cards-to-btn-section');
  if (!section) return;

  const cards = section.querySelectorAll('.ws-converge-card');
  const targetBtn = section.querySelector('.ws-converge-target-btn');
  const stage = section.querySelector('.ws-converge-stage');
  if (!cards.length || !targetBtn || !stage) return;

  let ticking = false;
  let mouseXOffset = 0;
  let mouseYOffset = 0;

  const updateConvergence = () => {
    if (!ticking) {
      requestAnimationFrame(() => {
        if (window.innerWidth <= 900) {
          cards.forEach(card => {
            card.style.transform = '';
            card.style.opacity = '';
          });
          ticking = false;
          return;
        }

        const rect = section.getBoundingClientRect();
        const windowH = window.innerHeight;
        const total = rect.height - windowH;
        if (total <= 0) {
          ticking = false;
          return;
        }

        const scrolled = -rect.top;
        const progress = Math.min(Math.max(scrolled / total, 0), 1);

        // Fase de convergência: 0.0 até 0.8
        const pNorm = Math.min(progress / 0.8, 1);
        const pNormInv = 1 - pNorm;

        // Coordenadas relativas ao centro do estágio
        const stageRect = stage.getBoundingClientRect();
        const centerX = stageRect.width / 2;
        const centerY = stageRect.height / 2;

        cards.forEach((card, idx) => {
          const cardLeft = card.offsetLeft + card.offsetWidth / 2;
          const cardTop = card.offsetTop + card.offsetHeight / 2;

          const deltaX = (centerX - cardLeft) * pNorm;
          const deltaY = (centerY - cardTop) * pNorm;
          const scale = 1 - pNorm * 0.55;
          const opacity = Math.max(0, 1 - pNorm * 1.05);

          // Efeito magnético de mouse: puxar para os lados dinamicamente
          const mX = (idx % 2 === 0 ? -1 : 1) * mouseXOffset * pNormInv;
          const mY = (idx < 2 ? -1 : 1) * mouseYOffset * pNormInv;
          const rotZ = (idx % 2 === 0 ? -1 : 1) * (mouseXOffset * 0.18) * pNormInv;

          const finalX = deltaX + mX;
          const finalY = deltaY + mY;

          card.style.transform = `translate3d(${finalX.toFixed(1)}px, ${finalY.toFixed(1)}px, 0) scale(${scale.toFixed(2)}) rotate(${rotZ.toFixed(1)}deg)`;
          card.style.opacity = opacity.toFixed(2);
        });

        if (targetBtn) {
          const btnScale = 1 + (pNorm >= 0.85 ? 0.08 : 0);
          targetBtn.style.transform = `scale(${btnScale})`;
        }

        ticking = false;
      });
      ticking = true;
    }
  };

  // Interatividade táctil com o cursor do mouse sobre o palco
  stage.addEventListener('mousemove', (e) => {
    const rect = stage.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width - 0.5; // -0.5 a 0.5
    const relY = (e.clientY - rect.top) / rect.height - 0.5; // -0.5 a 0.5
    mouseXOffset = relX * 36;
    mouseYOffset = relY * 28;
    updateConvergence();
  });

  stage.addEventListener('mouseleave', () => {
    mouseXOffset = 0;
    mouseYOffset = 0;
    updateConvergence();
  });

  window.addEventListener('scroll', updateConvergence, { passive: true });
  window.addEventListener('resize', updateConvergence, { passive: true });
  updateConvergence();
})();

/* =========================================================================
   3.1 SHOWCASE INTERATIVO DUAL-GLOBE (ORG4NIZE.Up & SC4LE.Up)
   Hover dinâmico nos lados esquerdo e direito com foco e glow esmeralda
   ========================================================================= */
(() => {
  const showcase = document.querySelector('#ecosystem-showcase');
  if (!showcase) return;

  const section = showcase.closest('.mp-ecosystem, .ws-ecosystem-section') || showcase;
  const leftPanel = showcase.querySelector('[data-side="left"], .panel-organize');
  const rightPanel = showcase.querySelector('[data-side="right"], .panel-scale');

  if (leftPanel) {
    leftPanel.addEventListener('mouseenter', () => {
      section.classList.add('is-hover-left');
      section.classList.remove('is-hover-right');
      showcase.classList.add('is-hover-left');
      showcase.classList.remove('is-hover-right');
    });
  }

  if (rightPanel) {
    rightPanel.addEventListener('mouseenter', () => {
      section.classList.add('is-hover-right');
      section.classList.remove('is-hover-left');
      showcase.classList.add('is-hover-right');
      showcase.classList.remove('is-hover-left');
    });
  }

  showcase.addEventListener('mouseleave', () => {
    section.classList.remove('is-hover-left', 'is-hover-right');
    showcase.classList.remove('is-hover-left', 'is-hover-right');
  });

  // Toque / Mobile: alternar lado ativo ao clicar
  [leftPanel, rightPanel].forEach(panel => {
    if (!panel) return;
    panel.addEventListener('click', (e) => {
      if (e.target.closest('a')) return;
      const side = panel.dataset.side;
      if (side === 'left') {
        const isActive = showcase.classList.contains('is-hover-left');
        section.classList.remove('is-hover-left', 'is-hover-right');
        showcase.classList.remove('is-hover-left', 'is-hover-right');
        if (!isActive) {
          section.classList.add('is-hover-left');
          showcase.classList.add('is-hover-left');
        }
      } else {
        const isActive = showcase.classList.contains('is-hover-right');
        section.classList.remove('is-hover-left', 'is-hover-right');
        showcase.classList.remove('is-hover-left', 'is-hover-right');
        if (!isActive) {
          section.classList.add('is-hover-right');
          showcase.classList.add('is-hover-right');
        }
      }
    });
  });
})();

/* =========================================================================
   4. HERO CINEMATOGRÁFICO DE MARINHO PONCI (GSAP + SCROLLTRIGGER)
   Transição de 2 Cenas em Tela Cheia Controladas por Rolagem Reversível
   ========================================================================= */
(() => {
  const initCinematicHero = () => {
    const heroSection = document.querySelector('#hero-cinematic');
    if (!heroSection) return;

    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
      gsap.registerPlugin(ScrollTrigger);

      // Timeline calibrada para Apple Vision Pro scroll:
      // Pinned em 100vh de scroll runway (end: '+=100%'), scrub ágil e sem float (0.6s)
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: heroSection,
          start: 'top top',
          end: '+=100%',
          pin: true,
          scrub: 0.6,
          anticipatePin: 1,
          invalidateOnRefresh: true
        }
      });

      let resizeTimer;
      window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => ScrollTrigger.refresh(), 160);
      });

      // 1. Transição da Cena 1: Fotografia escala suavemente em profundidade e sai de cena
      tl.to('.cinematic-portrait', {
        scale: 1.10,
        y: -35,
        opacity: 0,
        duration: 0.45,
        ease: 'power1.inOut'
      }, 0)
      .to('.cinematic-scene-1-meta', {
        opacity: 0,
        y: -20,
        duration: 0.35,
        ease: 'power1.inOut'
      }, 0)
      .to('.cinematic-watermarks', {
        scale: 1.08,
        opacity: 0,
        duration: 0.40,
        ease: 'power1.inOut'
      }, 0)
      .set('.cinematic-scene-1', {
        visibility: 'hidden',
        pointerEvents: 'none'
      }, 0.45);

      // 2. Transição da Cena 2: Proposta de Valor entra com protagonismo tipográfico
      tl.fromTo('.cinematic-scene-2', {
        opacity: 0,
        scale: 0.92,
        y: 35,
        pointerEvents: 'none',
        visibility: 'visible'
      }, {
        opacity: 1,
        scale: 1,
        y: 0,
        pointerEvents: 'auto',
        visibility: 'visible',
        duration: 0.42,
        ease: 'power1.out'
      }, 0.35);

      // 3. Janela de estabilização (Hold): a Cena 2 permanece 100% nítida, estável e interativa
      // de 0.77 a 1.00 antes do unpin. Isso elimina totalmente a sensação de animação dupla/travamento!
      tl.to({}, { duration: 0.23 }, 0.77);

      // Header fixa com background dinâmico ao rolar
      ScrollTrigger.create({
        trigger: heroSection,
        start: '100px top',
        onEnter: () => document.querySelector('.cinematic-header')?.classList.add('is-scrolled'),
        onLeaveBack: () => document.querySelector('.cinematic-header')?.classList.remove('is-scrolled')
      });
    } else {
      // Fallback suave via requestAnimationFrame se a CDN estiver off
      heroSection.classList.add('is-fallback-scroll');
      let ticking = false;
      const onNativeScroll = () => {
        if (!ticking) {
          requestAnimationFrame(() => {
            const rect = heroSection.getBoundingClientRect();
            const total = rect.height - window.innerHeight;
            if (total > 0) {
              const progress = Math.min(Math.max(-rect.top / total, 0), 1);
              const scene1Op = Math.max(0, 1 - progress * 2.2);
              const scene1Scale = 1 + progress * 0.12;
              const scene2Op = Math.min(Math.max((progress - 0.32) / 0.48, 0), 1);
              const scene2Scale = 0.92 + scene2Op * 0.08;

              const portrait = heroSection.querySelector('.cinematic-portrait');
              const meta = heroSection.querySelector('.cinematic-scene-1-meta');
              const scene2 = heroSection.querySelector('.cinematic-scene-2');
              const header = document.querySelector('.cinematic-header');

              if (portrait) {
                portrait.style.transform = `scale(${scene1Scale})`;
                portrait.style.opacity = scene1Op;
              }
              if (meta) {
                meta.style.opacity = scene1Op;
              }
              if (scene2) {
                scene2.style.transform = `scale(${scene2Scale})`;
                scene2.style.opacity = scene2Op;
                scene2.style.pointerEvents = scene2Op > 0.6 ? 'auto' : 'none';
              }
              if (header) {
                if (progress > 0.08) header.classList.add('is-scrolled');
                else header.classList.remove('is-scrolled');
              }
            }
            ticking = false;
          });
          ticking = true;
        }
      };

      window.addEventListener('scroll', onNativeScroll, { passive: true });
      onNativeScroll();
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCinematicHero);
  } else {
    initCinematicHero();
  }

  // Checkout direto Stripe para os Dossiês
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-checkout-product]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.preventDefault();
        const productKey = btn.getAttribute('data-checkout-product');
        const fallbackUrl = btn.getAttribute('href') || 'https://www.marinhoponci.com/ebook';
        const originalText = btn.textContent;
        btn.textContent = 'Abrindo checkout...';
        btn.style.pointerEvents = 'none';

        try {
          const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
          const apiBase = isLocal ? 'http://localhost:3001' : 'https://api.marinhoponci.com';
          const resp = await fetch(`${apiBase}/api/checkout/create-session`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ productKey }),
          });
          const data = await resp.json();
          if (resp.ok && data && data.url) {
            window.location.href = data.url;
            return;
          }
        } catch (_) {
          // Fallback para a página oficial de checkout em produção
        }
        window.location.href = fallbackUrl;
        setTimeout(() => {
          btn.textContent = originalText;
          btn.style.pointerEvents = '';
        }, 3000);
      });
    });
  });
})();

/* =========================================================================
   3.2 HEADER EDITORIAL SCROLL STATE (DS v2)
   ========================================================================= */
(() => {
  const header = document.querySelector('#mp-header');
  if (!header) return;
  const onScroll = () => {
    if (window.scrollY > 48) header.classList.add('is-scrolled');
    else header.classList.remove('is-scrolled');
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();

/* =========================================================================
   3.3 FIT PIXEL-PERFECT: SUA LIBERDADE (100%) + COMEÇA (ESQ) / EM UMA DECISÃO (DIR)
   ========================================================================= */
(() => {
  const giantSpan = document.querySelector('#mp-hero-giant-text');
  const subLeft = document.querySelector('#mp-hero-sub-left');
  const subRight = document.querySelector('#mp-hero-sub-right');
  const container = document.querySelector('.mp-hero-type-desktop');
  if (!giantSpan || !container) return;

  const fitHeroLockup = () => {
    if (window.innerWidth <= 960) {
      giantSpan.style.fontSize = '';
      if (subLeft) subLeft.style.fontSize = '';
      if (subRight) subRight.style.fontSize = '';
      return;
    }
    const containerWidth = container.getBoundingClientRect().width;
    if (!containerWidth) return;

    const probeSize = 100;
    giantSpan.style.fontSize = probeSize + 'px';
    const measured = giantSpan.getBoundingClientRect().width;
    if (!measured) return;

    const giantSize = (containerWidth / measured) * probeSize;
    giantSpan.style.fontSize = giantSize.toFixed(2) + 'px';

    const subSize = (giantSize * 0.33).toFixed(2) + 'px';
    if (subLeft) subLeft.style.fontSize = subSize;
    if (subRight) subRight.style.fontSize = subSize;
  };

  window.addEventListener('resize', fitHeroLockup, { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      fitHeroLockup();
      requestAnimationFrame(fitHeroLockup);
    });
  }
  fitHeroLockup();
})();

/* =========================================================================
   3.4 MODAIS EDITORIAIS (MANIFESTO & CITAÇÕES)
   ========================================================================= */
(() => {
  document.querySelectorAll('[data-open-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dialog = document.getElementById(btn.getAttribute('data-open-modal'));
      if (dialog && typeof dialog.showModal === 'function') {
        dialog.showModal();
        document.body.style.overflow = 'hidden';
      }
    });
  });

  document.querySelectorAll('.mp-modal').forEach((dialog) => {
    dialog.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => dialog.close());
    });
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => {
      document.body.style.overflow = '';
    });
  });
})();

/* =========================================================================
   3.5 PRELOADER RÁPIDO
   ========================================================================= */
(() => {
  const preloader = document.getElementById('mp-preloader');
  if (!preloader) return;
  let hidden = false;
  const hide = () => {
    if (hidden) return;
    hidden = true;
    preloader.classList.add('is-done');
    setTimeout(() => preloader.remove(), 360);
  };
  const ready = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
  Promise.race([ready, new Promise((r) => setTimeout(r, 380))]).then(() => {
    setTimeout(hide, 120);
  });
  setTimeout(hide, 550);
})();

/* =========================================================================
   3.6 CARROSSEL ARRASTÁVEL DE DEPOIMENTOS
   ========================================================================= */
(() => {
  const grid = document.querySelector('.mp-testimonials-grid');
  if (!grid) return;

  const updateDraggable = () => {
    grid.classList.toggle('is-draggable', grid.scrollWidth > grid.clientWidth + 4);
  };
  window.addEventListener('resize', updateDraggable, { passive: true });
  updateDraggable();

  let isDown = false;
  let startX = 0;
  let startScrollLeft = 0;
  let dragged = false;

  grid.addEventListener('mousedown', (e) => {
    if (grid.scrollWidth <= grid.clientWidth + 4) return;
    isDown = true;
    dragged = false;
    startX = e.pageX - grid.offsetLeft;
    startScrollLeft = grid.scrollLeft;
    grid.classList.add('is-dragging');
  });

  window.addEventListener('mousemove', (e) => {
    if (!isDown) return;
    const x = e.pageX - grid.offsetLeft;
    const walk = x - startX;
    if (Math.abs(walk) > 6) dragged = true;
    if (dragged) {
      e.preventDefault();
      grid.scrollLeft = startScrollLeft - walk * 1.15;
    }
  });

  window.addEventListener('mouseup', () => {
    if (!isDown) return;
    isDown = false;
    grid.classList.remove('is-dragging');
  });

  grid.addEventListener('click', (e) => {
    if (dragged) {
      e.preventDefault();
      e.stopPropagation();
      dragged = false;
    }
  }, true);
})();


/* =========================================================================
   3.7 SCROLL PROGRESS & PARALLAX EDITORIAL (GPU-COMPOSITED)
   ========================================================================= */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches) return;

  // Painéis do ecossistema ficam sempre visíveis e interativos

  // Barra fina de progresso de leitura no topo
  const progressWrap = document.createElement('div');
  progressWrap.className = 'mp-scroll-progress';
  progressWrap.setAttribute('aria-hidden', 'true');
  const progressBar = document.createElement('span');
  progressBar.className = 'mp-scroll-progress-bar';
  progressWrap.appendChild(progressBar);
  document.body.appendChild(progressWrap);

  const hero = document.querySelector('.mp-hero');
  const heroPhoto = hero ? hero.querySelector('.mp-hero-photo') : null;
  const heroStage = hero ? hero.querySelector('.mp-hero-stage') : null;
  const ecoSection = document.querySelector('.mp-ecosystem');
  const ecoBgImg = ecoSection ? ecoSection.querySelector('.mp-ecosystem-bg img') : null;

  let ticking = false;
  const onScrollMotion = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const scrollY = window.scrollY || window.pageYOffset;
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      const progress = docH > 0 ? Math.min(Math.max(scrollY / docH, 0), 1) : 0;
      progressBar.style.transform = `scaleX(${progress.toFixed(4)})`;

      // Parallax sutil na hero (desktop)
      if (hero && heroPhoto && window.innerWidth > 960) {
        const h = hero.offsetHeight || window.innerHeight;
        if (scrollY <= h * 1.2) {
          const p = Math.min(Math.max(scrollY / h, 0), 1);
          heroPhoto.style.transform = `translate3d(0, ${(p * 42).toFixed(1)}px, 0) scale(${(1.01 + p * 0.05).toFixed(3)})`;
          if (heroStage) {
            heroStage.style.transform = `translate3d(0, ${(-p * 26).toFixed(1)}px, 0)`;
            heroStage.style.opacity = `${Math.max(0.25, 1 - p * 0.72).toFixed(3)}`;
          }
        }
      } else if (heroPhoto && heroStage) {
        heroPhoto.style.transform = '';
        heroStage.style.transform = '';
        heroStage.style.opacity = '';
      }

      // Parallax atmosférico no globo do ecossistema UP
      if (ecoSection && ecoBgImg && window.innerWidth > 960) {
        const rect = ecoSection.getBoundingClientRect();
        const vh = window.innerHeight;
        if (rect.bottom > 0 && rect.top < vh) {
          const ratio = (vh - rect.top) / (vh + rect.height);
          const offsetY = (ratio - 0.5) * 44;
          ecoBgImg.style.transform = `translate3d(0, ${offsetY.toFixed(1)}px, 0) scale(1.05)`;
        }
      }

      ticking = false;
    });
  };

  window.addEventListener('scroll', onScrollMotion, { passive: true });
  window.addEventListener('resize', onScrollMotion, { passive: true });
  onScrollMotion();
})();


/* =========================================================================
   3.8 RELÓGIO EDITORIAL & RESPOSTA SUTIL AO SCROLL (CONCEITUAL)
   ========================================================================= */
(() => {
  // Relógio minimalista no header (/ Brasil · Europa — HH:MM)
  const clockEl = document.getElementById('mp-header-clock');
  if (clockEl) {
    const updateClock = () => {
      try {
        const now = new Intl.DateTimeFormat('pt-BR', {
          hour: '2-digit',
          minute: '2-digit',
          timeZone: 'America/Sao_Paulo'
        }).format(new Date());
        clockEl.textContent = `/ Brasil · Europa · ${now}`;
      } catch (_) {
        clockEl.textContent = '/ Brasil · Europa';
      }
    };
    updateClock();
    setInterval(updateClock, 30000);
  }

  // Parallax sutil nos retratos de depoimentos durante a rolagem (desktop)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches) return;

  const testimonials = Array.from(document.querySelectorAll('.mp-testimonial'));
  if (!testimonials.length) return;

  let raf = false;
  const updateGalleryDepth = () => {
    if (raf) return;
    raf = true;
    requestAnimationFrame(() => {
      if (window.innerWidth > 960) {
        const vh = window.innerHeight;
        testimonials.forEach((card, idx) => {
          const rect = card.getBoundingClientRect();
          if (rect.bottom > 0 && rect.top < vh) {
            const centerOffset = (rect.top + rect.height / 2 - vh / 2) / vh;
            const factor = idx % 2 === 0 ? -14 : 14;
            const img = card.querySelector('img');
            if (img) {
              img.style.transform = `scale(1.06) translate3d(0, ${(centerOffset * factor).toFixed(1)}px, 0)`;
            }
          }
        });
      }
      raf = false;
    });
  };

  window.addEventListener('scroll', updateGalleryDepth, { passive: true });
  window.addEventListener('resize', updateGalleryDepth, { passive: true });
  updateGalleryDepth();
})();


/* =========================================================================
   3.9 SPOTLIGHT DE COR NO GLOBO (#solucoes)
   ========================================================================= */
(() => {
  const eco = document.querySelector('#solucoes');
  if (!eco) return;

  const setPos = (clientX, clientY) => {
    const rect = eco.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    eco.style.setProperty('--mx', `${x.toFixed(1)}px`);
    eco.style.setProperty('--my', `${y.toFixed(1)}px`);
  };

  eco.addEventListener('pointerenter', (e) => {
    eco.classList.add('has-pointer');
    setPos(e.clientX, e.clientY);
  });

  eco.addEventListener('pointermove', (e) => {
    if (!eco.classList.contains('has-pointer')) eco.classList.add('has-pointer');
    setPos(e.clientX, e.clientY);
  });

  eco.addEventListener('pointerleave', () => {
    eco.classList.remove('has-pointer');
  });
})();


/* =========================================================================
   3.10 ESCULTURA 3D UP NO SCROLL (#solucoes)
   ========================================================================= */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches) return;

  const eco = document.querySelector('#solucoes');
  const emblem = document.getElementById('mp-eco-3d-emblem');
  if (!eco || !emblem) return;

  let raf = false;
  const updateEmblem = () => {
    if (raf) return;
    raf = true;
    requestAnimationFrame(() => {
      const rect = eco.getBoundingClientRect();
      const vh = window.innerHeight;
      if (rect.bottom > 0 && rect.top < vh) {
        const progress = Math.min(Math.max((vh - rect.top) / (vh + rect.height), 0), 1);
        const ry = -32 + progress * 64;
        const rx = 12 - progress * 16;
        emblem.style.setProperty('--eco-ry', `${ry.toFixed(1)}deg`);
        emblem.style.setProperty('--eco-rx', `${rx.toFixed(1)}deg`);
      }
      raf = false;
    });
  };

  window.addEventListener('scroll', updateEmblem, { passive: true });
  window.addEventListener('resize', updateEmblem, { passive: true });
  updateEmblem();
})();


/* =========================================================================
   3.11 SHOWCASE EXPANSÍVEL AVIX (#solucoes)
   ========================================================================= */
(() => {
  const row = document.querySelector('.mp-avix-row');
  if (!row) return;
  const cards = Array.from(row.querySelectorAll('.mp-avix-card'));
  if (!cards.length) return;

  const activate = (target) => {
    cards.forEach((c) => c.classList.toggle('is-active', c === target));
  };

  cards.forEach((card) => {
    card.addEventListener('mouseenter', () => {
      if (window.innerWidth > 960) activate(card);
    });
    card.addEventListener('focusin', () => activate(card));
    card.addEventListener('click', (e) => {
      if (e.target.closest('a')) return;
      activate(card);
    });
  });
})();


/* =========================================================================
   3.12 PALCO CINEMATOGRÁFICO DE DOSSIÊS & DOCK DE COMPRA (VILMAR STYLE)
   ========================================================================= */
(() => {
  const cinema = document.querySelector('.mp-dossier-cinema');
  const dock = document.getElementById('mp-dossier-dock');
  if (!cinema && !dock) return;

  const slides = cinema ? Array.from(cinema.querySelectorAll('.mp-cinema-slide')) : [];
  const pills = cinema ? Array.from(cinema.querySelectorAll('.mp-cinema-pill')) : [];
  const counter = document.getElementById('mp-cinema-counter');
  const dockTitle = document.getElementById('mp-dock-title');
  const titles = ['Dossiê do Futuro Franqueado', 'Dossiê do Futuro Franqueador'];
  let activeIdx = 0;

  const setSlide = (idx) => {
    const clamped = Math.max(0, Math.min(slides.length - 1, idx));
    activeIdx = clamped;
    slides.forEach((s, i) => {
      s.classList.toggle('is-active', i === clamped);
      s.classList.toggle('is-past', i < clamped);
    });
    pills.forEach((p, i) => p.classList.toggle('is-active', i === clamped));
    if (counter) counter.textContent = `0${clamped + 1} / 0${slides.length}`;
    if (dockTitle) dockTitle.textContent = titles[clamped] || 'Dossiês de Franquias';
  };

  const scrollToSlide = (idx) => {
    if (!cinema) return;
    if (window.innerWidth <= 1020) {
      slides[idx]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    const top = cinema.getBoundingClientRect().top + window.scrollY;
    const runnable = Math.max(1, cinema.offsetHeight - window.innerHeight);
    const targetY = top + (idx === 0 ? 10 : runnable * 0.65);
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  };

  pills.forEach((pill) => {
    pill.addEventListener('click', () => {
      const idx = Number(pill.dataset.cinemaTarget || 0);
      setSlide(idx);
      scrollToSlide(idx);
    });
  });

  cinema?.querySelectorAll('[data-cinema-step]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const step = Number(btn.dataset.cinemaStep || 1);
      const next = (activeIdx + step + slides.length) % slides.length;
      setSlide(next);
      scrollToSlide(next);
    });
  });

  let raf = false;
  const onScrollCinema = () => {
    if (raf) return;
    raf = true;
    requestAnimationFrame(() => {
      if (dock) {
        dock.classList.toggle('is-visible', window.scrollY > 360);
      }
      if (cinema && slides.length && window.innerWidth > 1020) {
        const rect = cinema.getBoundingClientRect();
        const runnable = Math.max(1, cinema.offsetHeight - window.innerHeight);
        const progress = Math.min(Math.max(-rect.top / runnable, 0), 1);
        const target = progress >= 0.48 ? 1 : 0;
        if (target !== activeIdx) setSlide(target);
      }
      raf = false;
    });
  };

  window.addEventListener('scroll', onScrollCinema, { passive: true });
  window.addEventListener('resize', onScrollCinema, { passive: true });
  onScrollCinema();
})();


/* =========================================================================
   3.13 PORTAL HUB.INTELLIG3NCE & DOSSIÊS NO MOUSE
   ========================================================================= */
(() => {
  // 1. Movimento do mundo dentro das letras de HUB.INTELLIG3NCE conforme o mouse
  const portalLink = document.getElementById('mp-up-portal-link');
  const maskedWord = document.getElementById('mp-up-masked-word');
  if (portalLink && maskedWord) {
    portalLink.addEventListener('pointermove', (e) => {
      const rect = portalLink.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
      const py = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
      const bgX = 25 + px * 0.5;
      const bgY = 25 + py * 0.5;
      maskedWord.style.backgroundPosition = `${bgX.toFixed(1)}% ${bgY.toFixed(1)}%`;
    });
  }

  // 2. Dossiês na home: interação pura no mouse trocando texto expandido e capa lateral
  const dhList = document.getElementById('mp-dh-list');
  const dhStage = document.getElementById('mp-dh-stage');
  if (dhList && dhStage) {
    const items = Array.from(dhList.querySelectorAll('.mp-dh-item'));
    const previews = Array.from(dhStage.querySelectorAll('.mp-dh-preview'));
    const activateDossier = (idx) => {
      items.forEach((it, i) => it.classList.toggle('is-active', i === idx));
      previews.forEach((pr, i) => pr.classList.toggle('is-active', i === idx));
    };
    items.forEach((item, idx) => {
      item.addEventListener('mouseenter', () => activateDossier(idx));
      item.addEventListener('focus', () => activateDossier(idx));
    });
  }
})();


/* =========================================================================
   3.14 SOLUÇÕES CROSSFADE & PORTAL SCROLL HUB.INTELLIG3NCE
   ========================================================================= */
(() => {
  // 1. Soluções: hover troca o item expandido + fundo cinematográfico full-bleed
  const solSection = document.getElementById('solucoes');
  if (solSection) {
    const entries = Array.from(solSection.querySelectorAll('.mp-sol-entry'));
    const bgs = Array.from(solSection.querySelectorAll('.mp-sol-bg'));
    const activateSol = (key) => {
      entries.forEach((el) => el.classList.toggle('is-active', el.dataset.solTarget === key));
      bgs.forEach((img) => img.classList.toggle('is-active', img.dataset.solBg === key));
    };
    entries.forEach((entry) => {
      entry.addEventListener('mouseenter', () => activateSol(entry.dataset.solTarget));
      entry.addEventListener('focus', () => activateSol(entry.dataset.solTarget));
    });
  }

  // 2. Portal Imersivo HUB.INTELLIG3NCE controlado pelo scroll (abre -> domina a tela -> encolhe revelando Dossiês)
  const immersion = document.getElementById('up-intelligence');
  const giant = document.getElementById('mp-up-giant');
  const caption = document.getElementById('mp-up-caption');
  const ambient = document.getElementById('mp-up-ambient');
  if (!immersion || !giant) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches) return;

  let raf = false;
  const updatePortal = () => {
    if (raf) return;
    raf = true;
    requestAnimationFrame(() => {
      if (window.innerWidth <= 960) {
        giant.style.transform = '';
        giant.style.opacity = '1';
        if (caption) {
          caption.style.opacity = '1';
          caption.style.transform = 'none';
        }
        raf = false;
        return;
      }

      const rect = immersion.getBoundingClientRect();
      const runnable = Math.max(1, immersion.offsetHeight - window.innerHeight);
      const p = Math.min(Math.max(-rect.top / runnable, 0), 1);

      let scale = 1;
      let opacity = 1;
      let y = 0;
      let capOp = 0;
      let capY = 20;

      if (p < 0.36) {
        // Fase 1: abre vindo de perto (2.4 -> 1.0)
        const t = p / 0.36;
        const ease = 1 - Math.pow(1 - t, 3);
        scale = 2.4 - ease * 1.4;
        opacity = 0.15 + ease * 0.85;
        y = (1 - ease) * 24;
        capOp = Math.max(0, (t - 0.55) / 0.45);
        capY = (1 - capOp) * 18;
      } else if (p < 0.68) {
        // Fase 2: pausa imersiva dominando a tela
        const t = (p - 0.36) / 0.32;
        scale = 1.0 - t * 0.04;
        opacity = 1;
        y = 0;
        capOp = 1;
        capY = 0;
      } else {
        // Fase 3: encolhe e recua abrindo espaço para a próxima seção (Dossiês)
        const t = (p - 0.68) / 0.32;
        const ease = t * t;
        scale = 0.96 - ease * 0.44;
        opacity = Math.max(0, 1 - ease * 1.15);
        y = -ease * 48;
        capOp = Math.max(0, 1 - t * 1.8);
        capY = -t * 14;
      }

      giant.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
      giant.style.opacity = opacity.toFixed(3);
      giant.style.backgroundPosition = `${(35 + p * 30).toFixed(1)}% ${(42 + p * 16).toFixed(1)}%`;

      if (caption) {
        caption.style.opacity = capOp.toFixed(3);
        caption.style.transform = `translate3d(0, ${capY.toFixed(1)}px, 0)`;
      }
      if (ambient) {
        ambient.style.opacity = (opacity * 0.95).toFixed(3);
        ambient.style.transform = `scale(${(0.85 + opacity * 0.3).toFixed(3)})`;
      }

      raf = false;
    });
  };

  window.addEventListener('scroll', updatePortal, { passive: true });
  window.addEventListener('resize', updatePortal, { passive: true });
  updatePortal();
})();


/* =========================================================================
   3.15 PORTAL 3D UP -> LOGO OFICIAL HUB.INTELLIG3NCE (SCROLL SCRUB)
   ========================================================================= */
(() => {
  const immersion = document.getElementById('up-intelligence');
  const hero3d = document.getElementById('mp-up-3d-hero');
  const rotor = document.getElementById('mp-up-3d-hero-rotor');
  const lockup = document.getElementById('mp-up-logo-lockup');
  const caption = document.getElementById('mp-up-caption');
  const backdrop = document.getElementById('mp-up-backdrop');
  const ambient = document.getElementById('mp-up-ambient');
  if (!immersion || !hero3d || !lockup) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches) {
    hero3d.style.opacity = '0';
    lockup.style.opacity = '1';
    if (caption) caption.style.opacity = '1';
    return;
  }

  let raf = false;
  const update = () => {
    if (raf) return;
    raf = true;
    requestAnimationFrame(() => {
      if (window.innerWidth <= 960) {
        hero3d.style.opacity = '1';
        hero3d.style.transform = '';
        lockup.style.opacity = '1';
        lockup.style.transform = '';
        if (caption) {
          caption.style.opacity = '1';
          caption.style.transform = 'none';
        }
        raf = false;
        return;
      }

      const rect = immersion.getBoundingClientRect();
      const runnable = Math.max(1, immersion.offsetHeight - window.innerHeight);
      const p = Math.min(Math.max(-rect.top / runnable, 0), 1);

      // Fase 1 (0.00 -> 0.34): Ícone Up 3D abre girando no centro
      // Fase 2 (0.28 -> 0.72): Up 3D cede espaço para a Logo Oficial HUb.INTELLIG3NCE nítida
      // Fase 3 (0.72 -> 1.00): Logo Oficial encolhe e recua abrindo para os Dossiês
      let upOp = 0;
      let upScale = 1;
      let upRotY = 0;
      let upRotX = 8;
      let upY = 0;

      if (p < 0.24) {
        const t = p / 0.24;
        const ease = 1 - Math.pow(1 - t, 3);
        upOp = 0.2 + ease * 0.8;
        upScale = 1.9 - ease * 0.85;
        upRotY = -65 + ease * 65;
        upRotX = 16 - ease * 8;
      } else if (p < 0.42) {
        const t = (p - 0.24) / 0.18;
        upOp = Math.max(0, 1 - t * 1.15);
        upScale = 1.05 - t * 0.35;
        upRotY = t * 95;
        upY = -t * 36;
      } else {
        upOp = 0;
      }

      let logoOp = 0;
      let logoScale = 1;
      let logoY = 0;
      let capOp = 0;
      let capY = 18;

      if (p < 0.26) {
        logoOp = 0;
        logoScale = 1.28;
        logoY = 24;
      } else if (p < 0.46) {
        const t = (p - 0.26) / 0.20;
        const ease = 1 - Math.pow(1 - t, 3);
        logoOp = ease;
        logoScale = 1.24 - ease * 0.24;
        logoY = (1 - ease) * 22;
        capOp = Math.max(0, (t - 0.35) / 0.65);
        capY = (1 - capOp) * 16;
      } else if (p < 0.72) {
        const t = (p - 0.46) / 0.26;
        logoOp = 1;
        logoScale = 1.0 - t * 0.04;
        logoY = 0;
        capOp = 1;
        capY = 0;
      } else {
        const t = (p - 0.72) / 0.28;
        const ease = t * t;
        logoOp = Math.max(0, 1 - ease * 1.18);
        logoScale = 0.96 - ease * 0.38;
        logoY = -ease * 44;
        capOp = Math.max(0, 1 - t * 1.9);
        capY = -t * 14;
      }

      hero3d.style.opacity = upOp.toFixed(3);
      hero3d.style.transform = `translate3d(0, ${upY.toFixed(1)}px, 0) scale(${upScale.toFixed(3)})`;
      if (rotor) {
        rotor.style.transform = `rotateY(${upRotY.toFixed(1)}deg) rotateX(${upRotX.toFixed(1)}deg)`;
      }

      lockup.style.opacity = logoOp.toFixed(3);
      lockup.style.transform = `translate3d(0, ${logoY.toFixed(1)}px, 0) scale(${logoScale.toFixed(3)})`;

      if (caption) {
        caption.style.opacity = capOp.toFixed(3);
        caption.style.transform = `translate3d(0, ${capY.toFixed(1)}px, 0)`;
      }

      const bgOp = p < 0.75 ? Math.min(1, 0.35 + p * 1.2) : Math.max(0, 1 - ((p - 0.75) / 0.25) * 1.1);
      if (backdrop) {
        backdrop.style.opacity = bgOp.toFixed(3);
        backdrop.style.transform = `scale(${(1.06 - p * 0.06).toFixed(3)})`;
      }
      if (ambient) {
        ambient.style.opacity = (bgOp * 0.9).toFixed(3);
      }

      raf = false;
    });
  };

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  update();
})();


/* =========================================================================
   3.16 PORTAL VÍDEO NA LOGO OFICIAL (SCROLL SCRUB — DESKTOP + MOBILE)
   ========================================================================= */
(() => {
  const immersion = document.getElementById('up-intelligence');
  const maskBox = document.getElementById('mp-up-video-mask');
  const caption = document.getElementById('mp-up-caption');
  const techBg = document.getElementById('mp-up-tech-bg');
  if (!immersion || !maskBox) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches) {
    if (caption) {
      caption.style.opacity = '1';
      caption.style.transform = 'none';
    }
    return;
  }

  let raf = false;
  const update = () => {
    if (raf) return;
    raf = true;
    requestAnimationFrame(() => {
      const isMobile = window.innerWidth <= 960;
      const rect = immersion.getBoundingClientRect();
      const runnable = Math.max(1, immersion.offsetHeight - window.innerHeight);
      const p = Math.min(Math.max(-rect.top / runnable, 0), 1);

      let scale = 1;
      let op = 1;
      let y = 0;
      let capOp = 0;
      let capY = 18;

      if (isMobile) {
        // Mobile: scrub rápido e fluido (indo e voltando) dentro de faixa compacta sem tela preta
        if (p < 0.38) {
          const t = p / 0.38;
          const ease = 1 - Math.pow(1 - t, 3);
          scale = 0.80 + ease * 0.22;
          op = 0.35 + ease * 0.65;
          y = (1 - ease) * 20;
          capOp = Math.max(0, (t - 0.35) / 0.65);
          capY = (1 - capOp) * 14;
        } else if (p < 0.75) {
          const t = (p - 0.38) / 0.37;
          scale = 1.02 + t * 0.03;
          op = 1;
          y = 0;
          capOp = 1;
          capY = 0;
        } else {
          const t = (p - 0.75) / 0.25;
          const ease = t * t;
          scale = 1.05 - ease * 0.09;
          op = Math.max(0.65, 1 - ease * 0.35);
          y = -ease * 12;
          capOp = Math.max(0.45, 1 - ease * 0.55);
          capY = -ease * 6;
        }
      } else if (p < 0.34) {
        // Entrada limpa enquadrada na viewport (0.78 -> 1.00, sem cortes laterais)
        const t = p / 0.34;
        const ease = 1 - Math.pow(1 - t, 3);
        scale = 0.78 + ease * 0.22;
        op = 0.12 + ease * 0.88;
        y = (1 - ease) * 26;
        capOp = Math.max(0, (t - 0.55) / 0.45);
        capY = (1 - capOp) * 14;
      } else if (p < 0.72) {
        // Pausa imersiva com leve expansão controlada (1.00 -> 1.04)
        const t = (p - 0.34) / 0.38;
        scale = 1.0 + t * 0.04;
        op = 1;
        y = 0;
        capOp = 1;
        capY = 0;
      } else {
        // Saída suave recuando para abrir a seção do YouTube
        const t = (p - 0.72) / 0.28;
        const ease = t * t;
        scale = 1.04 - ease * 0.16;
        op = Math.max(0, 1 - ease * 1.12);
        y = -ease * 28;
        capOp = Math.max(0, 1 - t * 1.8);
        capY = -t * 10;
      }

      maskBox.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
      maskBox.style.opacity = op.toFixed(3);

      if (caption) {
        caption.style.opacity = capOp.toFixed(3);
        caption.style.transform = `translate3d(0, ${capY.toFixed(1)}px, 0)`;
      }
      if (techBg) {
        const bgOp = p < 0.72 ? Math.min(1, 0.45 + p * 1.1) : Math.max(0, 1 - ((p - 0.72) / 0.28) * 1.1);
        techBg.style.opacity = bgOp.toFixed(3);
      }

      raf = false;
    });
  };

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  update();
})();

/* =========================================================================
   3.17 ANIMAÇÕES MOBILE POR SCROLL (#solucoes crossfade + DOSSIÊS fill verde)
   ========================================================================= */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches || !('IntersectionObserver' in window)) return;

  const solSection = document.getElementById('solucoes');
  if (solSection) {
    const entries = Array.from(solSection.querySelectorAll('.mp-sol-entry'));
    const bgs = Array.from(solSection.querySelectorAll('.mp-sol-bg'));
    const solObs = new IntersectionObserver((items) => {
      if (window.innerWidth > 960) return;
      items.forEach((item) => {
        if (item.isIntersecting) {
          const key = item.target.dataset.solTarget;
          entries.forEach((el) => el.classList.toggle('is-active', el.dataset.solTarget === key));
          bgs.forEach((img) => img.classList.toggle('is-active', img.dataset.solBg === key));
        }
      });
    }, { threshold: 0.55 });
    entries.forEach((entry) => solObs.observe(entry));
  }

  // 2. No mobile, DOSSIÊS começa branco e colore de verde ao tocar ou deslizar o dedo sobre o título
  const word = document.querySelector('.mp-article-word');
  if (word) {
    let resetTimer;
    const setFillFromX = (clientX) => {
      const rect = word.getBoundingClientRect();
      const ratio = Math.min(Math.max((clientX - rect.left) / Math.max(1, rect.width), 0), 1);
      const pos = (100 - ratio * 100).toFixed(1);
      word.style.backgroundPosition = `${pos}% 0`;
      word.classList.add('is-touched');
      clearTimeout(resetTimer);
    };

    word.addEventListener('touchstart', (e) => {
      if (e.touches[0]) {
        word.style.backgroundPosition = '0% 0';
        word.classList.add('is-touched');
        clearTimeout(resetTimer);
      }
    }, { passive: true });

    word.addEventListener('touchmove', (e) => {
      if (e.touches[0]) setFillFromX(e.touches[0].clientX);
    }, { passive: true });

    word.addEventListener('touchend', () => {
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        word.style.backgroundPosition = '';
        word.classList.remove('is-touched');
      }, 1400);
    }, { passive: true });
  }
})();

/* =========================================================================
   3.18 SEÇÃO 2 (#SOBRE): PAREDE FULL-BLEED DE LIVROS (TOQUE/TECLADO)
   ========================================================================= */
(() => {
  const wall = document.getElementById('mp-books-strip');
  if (!wall) return;

  const panels = Array.from(wall.querySelectorAll('.mp-book-panel'));
  if (!panels.length) return;

  const setActive = (target) => {
    panels.forEach((panel) => {
      panel.classList.toggle('is-active', panel === target);
    });
  };

  panels.forEach((panel) => {
    panel.addEventListener('click', () => {
      if (panel.classList.contains('is-active')) {
        panel.classList.remove('is-active');
      } else {
        setActive(panel);
      }
    });

    panel.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (panel.classList.contains('is-active')) panel.classList.remove('is-active');
        else setActive(panel);
      }
    });
  });

  document.addEventListener('click', (e) => {
    if (!wall.contains(e.target)) {
      panels.forEach((panel) => panel.classList.remove('is-active'));
    }
  });
})();

/* =========================================================================
   3.19 SEÇÃO 2 (#SOBRE): CORTINA COM ASSINATURA RABISCANDO (DIR->ESQ) + BIO
   ========================================================================= */
(() => {
  const cinema = document.getElementById('mp-about-cinema');
  if (!cinema) return;

  const header = document.getElementById('mp-header');
  const targets = Array.from(cinema.querySelectorAll('.mp-type-target'));
  const sig = cinema.querySelector('.mp-bio-sig-reveal');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const fillInstant = () => {
    targets.forEach((el) => {
      el.textContent = el.dataset.typeText || '';
    });
    cinema.classList.add('is-signing', 'is-opening');
    if (sig) sig.classList.add('is-visible');
  };

  if (reduced || !('IntersectionObserver' in window)) {
    fillInstant();
    return;
  }

  let started = false;

  const typeParagraphs = (index = 0) => {
    if (index >= targets.length) {
      if (sig) sig.classList.add('is-visible');
      return;
    }

    const el = targets[index];
    const fullText = el.dataset.typeText || '';
    const words = fullText.split(' ');
    let cursor = 0;

    el.classList.add('is-typing');

    const step = () => {
      cursor += 1;
      el.textContent = words.slice(0, cursor).join(' ');
      if (cursor < words.length) {
        setTimeout(step, index === 0 ? 34 : 20);
      } else {
        el.classList.remove('is-typing');
        setTimeout(() => typeParagraphs(index + 1), 160);
      }
    };

    step();
  };

  const isMobileCinema = matchMedia('(max-width: 960px)').matches;

  const runSequence = () => {
    if (started) return;
    started = true;

    if (isMobileCinema) {
      // Mobile: assinatura rabisca com fluidez -> cortina abre rápido -> bio entra limpa
      targets.forEach((el) => {
        el.textContent = el.dataset.typeText || '';
      });
      requestAnimationFrame(() => cinema.classList.add('is-signing'));
      setTimeout(() => {
        cinema.classList.add('is-opening');
      }, 950);
      setTimeout(() => {
        if (sig) sig.classList.add('is-visible');
      }, 1250);
      return;
    }

    // 1. Esconde o topo durante a apresentação de cinema e inicia a escrita da direita para a esquerda
    if (header) header.classList.add('is-cinema-hidden');
    requestAnimationFrame(() => cinema.classList.add('is-signing'));

    // 2. Depois que a assinatura termina de ser escrita (1.75s + respiro), abre as cortinas
    setTimeout(() => {
      cinema.classList.add('is-opening');
    }, 2050);

    // 3. Restaura suavemente o menu do topo e inicia a escrita da biografia na lateral
    setTimeout(() => {
      if (header) header.classList.remove('is-cinema-hidden');
      typeParagraphs(0);
    }, 2700);
  };

  // Dispara quando a 2ª sessão entra em foco
  const obs = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        runSequence();
        obs.disconnect();
      }
    });
  }, { threshold: 0.04 });

  obs.observe(cinema);
})();

/* ==========================================================================
   3.20 SEQUÊNCIA DE PRODUTOS EM TRAÇO MINIMALISTA (ORG4NIZ.Up -> SC4LE.UP)
   Fase 1: Centro da página inteira desenhando/montando
   Fase 2: Recolhe suavemente para a lateral esquerda + revela marca/descrição
   Fase 3: Movimento contínuo vivo + re-sincroniza ao subir/voltar na página
   ========================================================================== */
(() => {
  const scenes = Array.from(document.querySelectorAll('#sol-organize, #sol-scale'));
  if (!scenes.length) return;

  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    scenes.forEach((scene) => scene.classList.add('is-drawn', 'is-settled'));
    return;
  }

  const stateMap = new WeakMap();

  const armStrokes = (scene) => {
    const lines = Array.from(scene.querySelectorAll('.sk-line'));
    lines.forEach((el, idx) => {
      try {
        const len = typeof el.getTotalLength === 'function' ? el.getTotalLength() : 320;
        const step = Number(el.dataset.step || el.closest('[data-step]')?.dataset.step || 1);
        const delay = ((step - 1) * 0.16 + (idx % 5) * 0.035).toFixed(2);
        el.style.transition = 'none';
        el.style.strokeDasharray = `${len + 4}`;
        el.style.strokeDashoffset = `${len + 4}`;
        el.style.transitionDelay = `${delay}s`;
      } catch (_) {}
    });
    scene.classList.add('js-sketch-armed');
  };

  scenes.forEach((scene) => {
    stateMap.set(scene, { timers: [], playedOnce: false, active: false });
    armStrokes(scene);
  });

  const clearTimers = (st) => {
    st.timers.forEach((id) => clearTimeout(id));
    st.timers = [];
  };

  const playScene = (scene) => {
    const st = stateMap.get(scene);
    if (!st || st.active) return;
    st.active = true;
    clearTimers(st);

    // Restaura transições e inicia desenho no centro da página inteira
    scene.querySelectorAll('.sk-line').forEach((el) => {
      el.style.transition = '';
    });
    // Força reflow para garantir início limpo do traço
    void scene.offsetWidth;

    scene.classList.add('is-drawn');
    scene.querySelectorAll('.sk-line').forEach((el) => {
      el.style.strokeDashoffset = '0';
    });

    const isMobileScene = window.innerWidth <= 960;
    const isScale = scene.id === 'sol-scale';
    // Mobile: desenho rápido e consistente (620ms); desktop mantém coreografia completa
    const settleDelay = isMobileScene ? 620 : (st.playedOnce ? 1050 : (isScale ? 1800 : 1600));
    st.playedOnce = true;

    st.timers.push(setTimeout(() => {
      scene.classList.add('is-settled');
    }, settleDelay));

    st.timers.push(setTimeout(() => {
      scene.classList.add('is-alive');
    }, settleDelay + (isMobileScene ? 320 : 520)));
  };

  const resetScene = (scene) => {
    const st = stateMap.get(scene);
    if (!st || !st.active) return;
    st.active = false;
    clearTimers(st);
    scene.classList.remove('is-drawn', 'is-settled', 'is-alive');
    armStrokes(scene);
  };

  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver((entries) => {
      const vh = window.innerHeight || 800;
      entries.forEach((entry) => {
        const minRatio = window.innerWidth <= 960 ? 0.12 : 0.2;
        if (entry.isIntersecting && entry.intersectionRatio >= minRatio) {
          playScene(entry.target);
        } else if (!entry.isIntersecting) {
          const r = entry.boundingClientRect;
          if (r.top > vh + 60 || r.bottom < -60) {
            resetScene(entry.target);
          }
        }
      });
    }, {
      threshold: [0, 0.12, 0.2]
    });

    scenes.forEach((scene) => obs.observe(scene));
  } else {
    scenes.forEach(playScene);
  }

  // Micro-parallax contínuo na rolagem (desktop; no mobile dispara de forma consistente indo e voltando)
  let ticking = false;
  const updateParallax = () => {
    ticking = false;
    const vh = window.innerHeight || 900;
    const isMobileScroll = window.innerWidth <= 960;
    scenes.forEach((scene) => {
      const r = scene.getBoundingClientRect();
      if (r.bottom > 0 && r.top < vh) {
        if (!isMobileScroll) {
          const centerOffset = ((r.top + r.height * 0.5) - vh * 0.5) / vh;
          const shift = Math.max(-18, Math.min(18, centerOffset * 26));
          scene.style.setProperty('--scroll-parallax', `${shift.toFixed(1)}px`);
        }
        if (r.top < vh * 0.82 && r.bottom > vh * 0.18) {
          playScene(scene);
        }
      }
    });
  };

  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateParallax);
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  updateParallax();
})();

/* =========================================================================
   3.21 YOUTUBE MODAL PLAYER & PALESTRANTE INTERNACIONAL COREOGRAFIA
   ========================================================================= */
(() => {
  // 1. Player inline YouTube (<dialog>) + hidratação das miniaturas oficiais
  const modal = document.getElementById('mp-yt-modal');
  const frameHost = document.getElementById('mp-yt-modal-frame');
  const modalTitle = document.getElementById('mp-yt-modal-title');
  const modalExt = document.getElementById('mp-yt-modal-ext');
  const closeBtn = document.getElementById('mp-yt-modal-close');
  const cards = Array.from(document.querySelectorAll('.mp-yt-card[data-yt-id]'));

  if (cards.length) {
    cards.forEach((card) => {
      const id = card.getAttribute('data-yt-id');
      const img = card.querySelector('.mp-yt-thumb-img');
      if (id && img) {
        const hq = `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`;
        img.addEventListener('error', () => {
          if (img.src !== hq) img.src = hq;
        }, { once: true });
        img.src = `https://i.ytimg.com/vi/${encodeURIComponent(id)}/sddefault.jpg`;
      }
    });
  }

  if (modal && frameHost && cards.length) {
    const closeModal = () => {
      frameHost.innerHTML = '';
      if (modal.open) modal.close();
    };

    cards.forEach((card) => {
      card.addEventListener('click', () => {
        const id = card.getAttribute('data-yt-id');
        const title = card.getAttribute('data-yt-title') || 'Marinho Ponci no YouTube';
        if (!id) return;
        if (modalTitle) modalTitle.textContent = title;
        if (modalExt) modalExt.href = `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
        frameHost.innerHTML = '';
        const iframe = document.createElement('iframe');
        iframe.title = title;
        iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
        iframe.allowFullscreen = true;
        iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`;
        frameHost.appendChild(iframe);
        if (typeof modal.showModal === 'function') {
          modal.showModal();
        } else {
          window.open(`https://www.youtube.com/watch?v=${encodeURIComponent(id)}`, '_blank', 'noopener,noreferrer');
        }
      });
    });

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    modal.addEventListener('cancel', () => { frameHost.innerHTML = ''; });
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
  }

  // 2. Palestrante Internacional — fotos chegam em sequência -> depois revela o título monumental
  const stage = document.getElementById('mp-spk-stage');
  if (!stage) return;

  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    stage.classList.add('is-entered', 'is-titled');
    return;
  }

  stage.classList.add('js-spk-armed');
  let titleTimer = null;

  const playStage = () => {
    if (stage.classList.contains('is-entered')) return;
    stage.classList.add('is-entered');
    clearTimeout(titleTimer);
    const isMobileStage = window.innerWidth <= 960;
    titleTimer = setTimeout(() => {
      stage.classList.add('is-titled');
    }, isMobileStage ? 360 : 680);
  };

  const resetStage = () => {
    clearTimeout(titleTimer);
    stage.classList.remove('is-entered', 'is-titled');
  };

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          playStage();
        } else {
          const r = stage.getBoundingClientRect();
          if (r.top > window.innerHeight * 1.08 || r.bottom < -120) {
            resetStage();
          }
        }
      });
    }, { threshold: 0.08 });
    io.observe(stage);
  } else {
    playStage();
  }

  const checkStage = () => {
    const r = stage.getBoundingClientRect();
    const vh = window.innerHeight || 900;
    if (r.top < vh * 0.94 && r.bottom > 40) {
      playStage();
    }
  };

  window.addEventListener('scroll', checkStage, { passive: true });
  window.addEventListener('resize', checkStage, { passive: true });
  checkStage();

  // 3. Gaveta expansível de Temas & Onde já palestrou + abas
  const toggleBtn = document.getElementById('mp-spk-toggle');
  const drawer = document.getElementById('mp-spk-drawer');
  if (toggleBtn && drawer) {
    const labelEl = toggleBtn.querySelector('.mp-spk-expand-label');
    toggleBtn.addEventListener('click', () => {
      const open = !drawer.classList.contains('is-open');
      drawer.classList.toggle('is-open', open);
      drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
      toggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (labelEl) {
        labelEl.textContent = open ? 'Fechar temas e locais' : 'Ver temas e onde já palestrou';
      }
    });

    const tabs = Array.from(drawer.querySelectorAll('.mp-spk-tab[data-spk-tab]'));
    const panels = Array.from(drawer.querySelectorAll('.mp-spk-tabpanel[data-spk-panel]'));
    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const target = tab.getAttribute('data-spk-tab');
        tabs.forEach((t) => {
          const active = t === tab;
          t.classList.toggle('is-active', active);
          t.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        panels.forEach((p) => {
          const active = p.getAttribute('data-spk-panel') === target;
          p.classList.toggle('is-active', active);
          p.hidden = !active;
        });
      });
    });
  }
})();
