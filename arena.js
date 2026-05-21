/**
 * arena.js — Tour pela Neo Química Arena
 * Sport Club Corinthians Paulista
 * Depende de script.js (carregado antes).
 */

(() => {
  'use strict';

  const $  = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
  const throttle = (fn, limit = 16) => {
    let last = 0;
    return (...args) => {
      const now = Date.now();
      if (now - last >= limit) { last = now; fn(...args); }
    };
  };

  /* ================================================================
     1. PLAYER DE VÍDEO
     FIX: o wrapper precisa manter altura após remover padding-bottom.
     Solução: aspect-ratio já definido no CSS; iframe usa position:absolute
     dentro de um wrapper com position:relative + padding-bottom fixo.
     Nunca zeramos o padding-bottom — deixamos o CSS cuidar do layout.
  ================================================================ */


  /* ================================================================
     2. PARALLAX NO HERO
  ================================================================ */
  const initHeroParallax = () => {
    const heroBg = $('.arena-hero-bg');
    if (!heroBg) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const heroH = $('.arena-hero')?.offsetHeight ?? window.innerHeight;
    const onScroll = throttle(() => {
      const y = window.scrollY;
      if (y > heroH) return;
      heroBg.style.transform = `scale(1.05) translateY(${y * 0.22}px)`;
    }, 16);

    window.addEventListener('scroll', onScroll, { passive: true });
  };

  /* ================================================================
     3. CONTADOR ANIMADO
  ================================================================ */
  const initStatCounters = () => {
    if (!window.IntersectionObserver) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const stats = $$('.arena-stat-num');
    if (!stats.length) return;

    stats.forEach(el => { el.dataset.original = el.textContent.trim(); });

    const animateCounter = el => {
      const original = el.dataset.original;
      const numMatch = original.match(/\d[\d.,]*/);
      if (!numMatch) return;

      const rawNum  = parseFloat(numMatch[0].replace(/\./g, '').replace(',', '.'));
      if (isNaN(rawNum)) return;

      const prefix     = original.slice(0, numMatch.index);
      const suffix     = original.slice(numMatch.index + numMatch[0].length);
      const hasDecimal = numMatch[0].includes(',');
      const duration   = 1600;
      const start      = performance.now();

      const tick = now => {
        const p  = Math.min((now - start) / duration, 1);
        const e  = 1 - Math.pow(2, -10 * p);
        const v  = rawNum * e;
        const fmt = hasDecimal
          ? v.toFixed(1).replace('.', ',')
          : Math.floor(v).toLocaleString('pt-BR');
        el.textContent = prefix + fmt + suffix;
        if (p < 1) requestAnimationFrame(tick);
        else el.textContent = original;
      };
      requestAnimationFrame(tick);
    };

    const obs = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { animateCounter(entry.target); obs.unobserve(entry.target); }
      });
    }, { threshold: 0.6 });

    stats.forEach(el => obs.observe(el));
  };

  /* ================================================================
     4. GALERIA LIGHTBOX
     FIX principal: <dialog> com display:flex quebra em Safari porque
     o navegador não expõe o display do dialog aberto diretamente.
     Solução: usar position:fixed + inset:0 no dialog em vez de flex,
     e colocar o flex no elemento filho .alb-wrap.
     FIX galeria: itens NÃO recebem arena-reveal (conflito opacity).
  ================================================================ */
  const initGalleryLightbox = () => {
    const items = $$('.arena-galeria-item');
    if (!items.length) return;

    const images = items.map(item => {
      const img = item.querySelector('img');
      return {
        src:     img?.src || '',
        alt:     img?.alt || '',
        caption: item.querySelector('.arena-galeria-overlay span')?.textContent?.trim() || '',
      };
    });

    const dialog = document.createElement('dialog');
    dialog.id    = 'arena-lightbox';
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-label', 'Galeria de imagens');
    dialog.innerHTML = `
      <div class="alb-wrap">
        <button class="alb-close" aria-label="Fechar galeria"><i class="fas fa-xmark"></i></button>
        <button class="alb-prev"  aria-label="Imagem anterior"><i class="fas fa-chevron-left"></i></button>
        <figure class="alb-figure">
          <img class="alb-img" src="" alt="">
          <figcaption class="alb-caption"></figcaption>
        </figure>
        <button class="alb-next" aria-label="Próxima imagem"><i class="fas fa-chevron-right"></i></button>
      </div>`;

    const style = document.createElement('style');
    style.textContent = `
      #arena-lightbox {
        margin:0; padding:0; border:0;
        position:fixed; inset:0;
        width:100%; height:100%;
        max-width:100%; max-height:100%;
        background:rgba(0,0,0,0.96);
        overflow:hidden;
      }
      #arena-lightbox::backdrop { background:rgba(0,0,0,0.7); }
      .alb-wrap {
        width:100%; height:100%;
        display:flex; align-items:center; justify-content:center;
        position:relative; padding:1rem; box-sizing:border-box;
      }
      .alb-figure {
        margin:0; display:flex; flex-direction:column;
        align-items:center; gap:.75rem;
        max-width:min(92vw,1100px); max-height:90vh;
      }
      .alb-img {
        display:block; max-width:100%; max-height:80vh;
        object-fit:contain; border-radius:6px;
        box-shadow:0 20px 60px rgba(0,0,0,.8);
        animation:albIn .22s ease;
      }
      @keyframes albIn { from{opacity:0;transform:scale(.94)} to{opacity:1;transform:scale(1)} }
      .alb-caption {
        font-family:'Barlow Condensed',sans-serif; font-size:.78rem;
        letter-spacing:.12em; text-transform:uppercase;
        color:rgba(245,240,235,.45); text-align:center;
      }
      .alb-close,.alb-prev,.alb-next {
        position:absolute; background:rgba(255,255,255,.07);
        border:1px solid rgba(255,255,255,.14); color:#fff;
        border-radius:50%; cursor:pointer;
        display:flex; align-items:center; justify-content:center;
        transition:background .2s; font-size:1rem;
      }
      .alb-close { top:1rem; right:1rem; width:44px; height:44px; }
      .alb-prev  { left:1rem; top:50%; transform:translateY(-50%); width:50px; height:50px; }
      .alb-next  { right:1rem; top:50%; transform:translateY(-50%); width:50px; height:50px; }
      .alb-close:hover { background:rgba(200,16,46,.8); border-color:transparent; }
      .alb-prev:hover,.alb-next:hover { background:rgba(255,255,255,.16); }
      @media(max-width:480px) {
        .alb-prev{left:.3rem;width:38px;height:38px;}
        .alb-next{right:.3rem;width:38px;height:38px;}
      }
    `;
    document.head.appendChild(style);
    document.body.appendChild(dialog);

    const imgEl   = dialog.querySelector('.alb-img');
    const capEl   = dialog.querySelector('.alb-caption');
    let   current = 0;

    const show = idx => {
      current = ((idx % images.length) + images.length) % images.length;
      imgEl.style.animation = 'none';
      void imgEl.offsetWidth; // reflow para reiniciar animação
      imgEl.style.animation = '';
      imgEl.src = images[current].src;
      imgEl.alt = images[current].alt;
      capEl.textContent = images[current].caption
        ? `${images[current].caption}  ·  ${current + 1} / ${images.length}`
        : `${current + 1} / ${images.length}`;
    };

    const open  = idx => { show(idx); dialog.showModal(); };
    const close = ()  => { dialog.close(); };

    items.forEach((item, i) => {
      item.style.cursor = 'pointer';
      item.setAttribute('tabindex', '0');
      item.setAttribute('role', 'button');
      item.setAttribute('aria-label', `Ampliar: ${images[i].caption || images[i].alt}`);
      item.addEventListener('click', () => open(i));
      item.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i); }
      });
    });

    dialog.querySelector('.alb-close').addEventListener('click', close);
    dialog.querySelector('.alb-prev').addEventListener('click', () => show(current - 1));
    dialog.querySelector('.alb-next').addEventListener('click', () => show(current + 1));
    dialog.addEventListener('click', e => { if (e.target === dialog) close(); });
    dialog.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft')  { e.preventDefault(); show(current - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); show(current + 1); }
    });
  };

  /* ================================================================
     5. SCROLL REVEAL
     FIX: galeria excluída (opacity conflita com lightbox).
     FIX: stagger calculado por posição no array global, não por irmãos.
  ================================================================ */
  const initArenaReveal = () => {
    if (!window.IntersectionObserver) return;

    const s = document.createElement('style');
    s.textContent = `
      .arena-reveal { opacity:0; transform:translateY(22px);
        transition:opacity .5s cubic-bezier(.4,0,.2,1),transform .5s cubic-bezier(.4,0,.2,1); }
      .arena-reveal.arena-revealed { opacity:1!important; transform:none!important; }
    `;
    document.head.appendChild(s);

    const targets = [
      '.arena-highlight-item',
      '.arena-info-card',
      '.arena-section-intro',
      '.arena-cta-inner',
      '.agend-beneficio',
      '.agend-horarios',
      '.agend-form-card',
    ];

    targets.forEach(sel => {
      $$(sel).forEach((el, i) => {
        el.classList.add('arena-reveal');
        el.style.transitionDelay = `${Math.min(i * 65, 360)}ms`;
      });
    });

    const obs = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('arena-revealed'); obs.unobserve(e.target); }
      });
    }, { threshold: 0.06, rootMargin: '0px 0px -24px 0px' });

    $$('.arena-reveal').forEach(el => obs.observe(el));
  };

  /* ================================================================
     6. BARRA DE PROGRESSO DE LEITURA
  ================================================================ */
  const initReadingProgress = () => {
    const bar = document.createElement('div');
    bar.setAttribute('role', 'progressbar');
    bar.setAttribute('aria-label', 'Progresso de leitura');
    bar.setAttribute('aria-valuemin', '0');
    bar.setAttribute('aria-valuemax', '100');
    bar.setAttribute('aria-valuenow', '0');
    Object.assign(bar.style, {
      position:'fixed', top:'72px', left:'0',
      width:'0%', height:'3px',
      background:'#c8102e', zIndex:'1001',
      transition:'width 0.08s linear',
      boxShadow:'0 0 8px rgba(200,16,46,0.5)',
      pointerEvents:'none',
    });
    const hVar = getComputedStyle(document.documentElement).getPropertyValue('--header-h').trim();
    if (hVar) bar.style.top = hVar;
    document.body.appendChild(bar);

    const update = throttle(() => {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      const pct   = total > 0 ? Math.min(100, (window.scrollY / total) * 100) : 0;
      bar.style.width = `${pct}%`;
      bar.setAttribute('aria-valuenow', Math.round(pct));
    }, 16);

    window.addEventListener('scroll', update, { passive: true });
    update();
  };

  /* ================================================================
     7. FORMULÁRIO DE AGENDAMENTO
  ================================================================ */
  const initAgendamento = () => {
    const card = $('#agend-form-card');
    if (!card) return;

    let passoAtual = 1;

    /* Data mínima = amanhã */
    const dataInput = $('#agend-data');
    if (dataInput) {
      const amanha = new Date();
      amanha.setDate(amanha.getDate() + 1);
      dataInput.min = amanha.toISOString().split('T')[0];
    }

    /* Máscara telefone */
    const telInput = $('#agend-telefone');
    if (telInput) {
      telInput.addEventListener('input', () => {
        let v = telInput.value.replace(/\D/g, '').slice(0, 11);
        if      (v.length > 10) v = v.replace(/^(\d{2})(\d{5})(\d{4})$/, '($1) $2-$3');
        else if (v.length > 6)  v = v.replace(/^(\d{2})(\d{4})(\d*)$/, '($1) $2-$3');
        else if (v.length > 2)  v = v.replace(/^(\d{2})(\d*)$/, '($1) $2');
        telInput.value = v;
      });
    }

    /* Contador textarea */
    const textarea = $('#agend-mensagem');
    const contador = $('#agend-mensagem-contador');
    if (textarea && contador) {
      textarea.addEventListener('input', () => {
        contador.textContent = `${textarea.value.length}/400`;
      });
    }

    /* Hint de desconto */
    const pessoasInput = $('#agend-pessoas');
    const descontoHint = $('#agend-desconto-hint');
    if (pessoasInput && descontoHint) {
      pessoasInput.addEventListener('input', () => {
        const n = parseInt(pessoasInput.value, 10);
        descontoHint.textContent = n >= 10
          ? `🎉 Grupo de ${n} — 20% de desconto aplicado!`
          : (n >= 1 ? `Faltam ${10 - n} pessoas para o desconto de grupo.` : '');
      });
    }

    /* Helpers de feedback */
    const setErro  = (id, msg) => { const el = $(`#${id}`); if (el) el.textContent = msg; };
    const clrErro  = id        => setErro(id, '');
    const markOk   = (el, ok)  => {
      if (!el) return;
      el.classList.toggle('agend-input--erro', !ok);
      el.classList.toggle('agend-input--ok',    ok);
    };

    /* Validações por passo */
    const validarPasso1 = () => {
      let ok = true;
      const nome  = $('#agend-nome');
      const email = $('#agend-email');
      const tel   = $('#agend-telefone');

      const nomeVal = nome?.value.trim() ?? '';
      if (nomeVal.length < 3 || !nomeVal.includes(' ')) {
        setErro('agend-nome-erro', 'Informe nome e sobrenome.');
        markOk(nome, false); ok = false;
      } else { clrErro('agend-nome-erro'); markOk(nome, true); }

      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email?.value.trim() ?? '');
      if (!emailOk) {
        setErro('agend-email-erro', 'E-mail inválido.');
        markOk(email, false); ok = false;
      } else { clrErro('agend-email-erro'); markOk(email, true); }

      const telVal = tel?.value.trim() ?? '';
      if (telVal && telVal.length < 14) {
        setErro('agend-tel-erro', 'Telefone incompleto. Ex: (11) 99999-9999');
        markOk(tel, false); ok = false;
      } else { clrErro('agend-tel-erro'); if (telVal) markOk(tel, true); }

      return ok;
    };

    const validarPasso2 = () => {
      let ok = true;
      const data    = $('#agend-data');
      const horario = $('#agend-horario');
      const pessoas = $('#agend-pessoas');

      const dataVal = data?.value ?? '';
      if (!dataVal) {
        setErro('agend-data-erro', 'Escolha uma data.'); markOk(data, false); ok = false;
      } else {
        const d = new Date(dataVal + 'T12:00:00');
        if (d.getDay() === 1) {
          setErro('agend-data-erro', 'Segunda-feira está fechado.'); markOk(data, false); ok = false;
        } else { clrErro('agend-data-erro'); markOk(data, true); }
      }

      if (!horario?.value) {
        setErro('agend-horario-erro', 'Escolha um horário.'); markOk(horario, false); ok = false;
      } else { clrErro('agend-horario-erro'); markOk(horario, true); }

      const n = parseInt(pessoas?.value, 10);
      if (!n || n < 1 || n > 50) {
        setErro('agend-pessoas-erro', 'Entre 1 e 50 pessoas.'); markOk(pessoas, false); ok = false;
      } else { clrErro('agend-pessoas-erro'); markOk(pessoas, true); }

      return ok;
    };

    const validarPasso3 = () => {
      if (!$('#agend-termos')?.checked) {
        setErro('agend-termos-erro', 'Aceite os termos para continuar.'); return false;
      }
      clrErro('agend-termos-erro'); return true;
    };

    /* Preenche resumo na etapa 3 */
    const preencherResumo = () => {
      const resumo = $('#agend-resumo');
      if (!resumo) return;
      const get     = id  => $(id)?.value?.trim() ?? '';
      const getRadio = nm => $(`input[name="${nm}"]:checked`)?.value ?? '';
      const dataFmt = (() => {
        const v = get('#agend-data');
        return v ? new Date(v + 'T12:00:00').toLocaleDateString('pt-BR', {
          weekday:'long', day:'2-digit', month:'long', year:'numeric'
        }) : '—';
      })();
      const motivoEl  = $('#agend-motivo');
      const motivoTxt = motivoEl?.options[motivoEl?.selectedIndex]?.text || '—';
      const contato   = getRadio('contato-pref') || 'e-mail';

      resumo.innerHTML = [
        { l:'Nome',        v: get('#agend-nome')    || '—' },
        { l:'E-mail',      v: get('#agend-email')   || '—' },
        { l:'Telefone',    v: get('#agend-telefone') || '—' },
        { l:'Data',        v: dataFmt },
        { l:'Horário',     v: get('#agend-horario') ? `${get('#agend-horario')}h` : '—' },
        { l:'Pessoas',     v: get('#agend-pessoas') || '—' },
        { l:'Motivo',      v: motivoTxt },
        { l:'Confirmação', v: contato.charAt(0).toUpperCase() + contato.slice(1) },
      ].map(({ l, v }) => `
        <div class="agend-resumo-item">
          <span class="agend-resumo-label">${l}</span>
          <span class="agend-resumo-valor">${v}</span>
        </div>`).join('');
    };

    /* Navegação entre passos */
    const irParaPasso = alvo => {
      if (alvo > passoAtual) {
        const ok = passoAtual === 1 ? validarPasso1()
                 : passoAtual === 2 ? validarPasso2()
                 : true;
        if (!ok) return;
      }

      // Oculta passo atual
      const cur = $(`#agend-passo-${passoAtual}`);
      if (cur) { cur.classList.add('agend-passo--hidden'); cur.setAttribute('aria-hidden','true'); }

      // Atualiza indicadores
      $$('.agend-step').forEach((btn, i) => {
        const n = i + 1;
        btn.classList.toggle('active', n === alvo);
        btn.classList.toggle('done',   n < alvo);
        n === alvo ? btn.setAttribute('aria-current','step') : btn.removeAttribute('aria-current');
      });
      $$('.agend-step-line').forEach((line, i) => line.classList.toggle('done', i + 1 < alvo));

      passoAtual = alvo;

      // Exibe novo passo
      const novo = $(`#agend-passo-${alvo}`);
      if (novo) {
        novo.classList.remove('agend-passo--hidden');
        novo.removeAttribute('aria-hidden');
        if (alvo === 3) preencherResumo();
        const t = novo.querySelector('.agend-passo-title');
        if (t) { t.setAttribute('tabindex','-1'); t.focus({ preventScroll:true }); }
      }

      card.scrollIntoView({ behavior:'smooth', block:'nearest' });
    };

    /* Botões de avançar/voltar */
    $$('[data-passo-alvo]', card).forEach(btn => {
      btn.addEventListener('click', () => irParaPasso(+btn.dataset.passoAlvo));
    });

    /* Envio */
    const btnEnviar = $('#agend-btn-enviar');
    if (btnEnviar) {
      btnEnviar.addEventListener('click', async () => {
        if (!validarPasso3()) return;

        btnEnviar.classList.add('loading');
        btnEnviar.disabled = true;

        await new Promise(r => setTimeout(r, 1800));

        const nome    = $('#agend-nome')?.value?.trim() || 'visitante';
        const email   = $('#agend-email')?.value?.trim() || '';
        const dataV   = $('#agend-data')?.value || '';
        const dataFmt = dataV ? new Date(dataV + 'T12:00:00').toLocaleDateString('pt-BR', {
          weekday:'long', day:'2-digit', month:'long'
        }) : '';
        const hora    = $('#agend-horario')?.value || '';
        const n       = $('#agend-pessoas')?.value || '';

        const dadosEl = $('#agend-sucesso-resumo');
        if (dadosEl) {
          dadosEl.innerHTML = `
            <strong>${nome}</strong>, seu agendamento está confirmado!<br>
            📅 ${dataFmt} às ${hora}h<br>
            👥 ${n} pessoa${parseInt(n,10) > 1 ? 's' : ''}<br>
            📧 Confirmação enviada para <strong>${email}</strong>
          `;
        }

        $$('.agend-passo').forEach(p => { p.classList.add('agend-passo--hidden'); p.setAttribute('aria-hidden','true'); });
        const stepsEl = $('.agend-steps');
        if (stepsEl) stepsEl.style.display = 'none';

        const sucesso = $('#agend-sucesso');
        if (sucesso) { sucesso.classList.remove('agend-passo--hidden'); sucesso.removeAttribute('aria-hidden'); }

        btnEnviar.classList.remove('loading');
      });
    }

    /* Novo agendamento */
    const btnNovo = $('#agend-btn-novo');
    if (btnNovo) {
      btnNovo.addEventListener('click', () => {
        $$('input, select, textarea', card).forEach(el => {
          if (el.type === 'checkbox' && el.id === 'agend-novidades') { el.checked = true; }
          else if (el.type === 'checkbox' || el.type === 'radio')    { el.checked = el.defaultChecked; }
          else { el.value = el.defaultValue || ''; }
          el.classList.remove('agend-input--erro', 'agend-input--ok');
        });
        $$('.agend-erro', card).forEach(e => e.textContent = '');
        $$('.agend-hint', card).forEach(e => e.textContent = '');
        if (contador) contador.textContent = '0/400';

        const stepsEl = $('.agend-steps');
        if (stepsEl) stepsEl.style.display = '';

        const sucesso = $('#agend-sucesso');
        if (sucesso) { sucesso.classList.add('agend-passo--hidden'); sucesso.setAttribute('aria-hidden','true'); }

        passoAtual = 0;
        irParaPasso(1);
      });
    }

    /* Validação em tempo real no blur */
    $('#agend-nome')?.addEventListener('blur', validarPasso1);
    $('#agend-email')?.addEventListener('blur', validarPasso1);
    $('#agend-telefone')?.addEventListener('blur', validarPasso1);
    $('#agend-data')?.addEventListener('change', validarPasso2);
    $('#agend-horario')?.addEventListener('change', validarPasso2);
    $('#agend-pessoas')?.addEventListener('blur', validarPasso2);
    $('#agend-termos')?.addEventListener('change', () => {
      if ($('#agend-termos')?.checked) clrErro('agend-termos-erro');
    });
  };

  /* ── INIT ── */
  const init = () => {
    initHeroParallax();
    initStatCounters();
    initGalleryLightbox();
    initArenaReveal();
    initReadingProgress();
    initAgendamento();
  };

  document.readyState === 'loading'
    ? document.addEventListener('DOMContentLoaded', init)
    : init();

})();
