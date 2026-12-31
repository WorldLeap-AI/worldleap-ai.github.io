(() => {
  'use strict';
  const one = selector => document.querySelector(selector);
  const all = selector => document.querySelectorAll(selector);
  const root = document.documentElement;
  const header = one('#site-header');
  const menu = one('#menu-toggle');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const isChinese = () => root.dataset.lang === 'zh';
  const film = one('#film');
  const assessment = one('#assessment');
  const video = one('#demonstration');
  const preview = one('.preview');
  const task = one('#task');
  const notes = one('#task-detail');

  function showMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    header.classList.toggle('open', open);
  }
  menu.addEventListener('click', () => showMenu(!header.classList.contains('open')));
  document.addEventListener('click', e => {
    if (!header.contains(e.target)) showMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && header.classList.contains('open')) {
      showMenu(false);
      menu.focus();
    }
  });
  matchMedia('(max-width: 900px)').addEventListener('change', () => showMenu(false));
  const updateHeader = () => header.classList.toggle('scrolled', scrollY > 28);
  window.addEventListener('scroll', updateHeader, {passive:true});

  // Keep links from older editions of the site working.
  const routes = new Map([
    ['home',['home']], ['solutions',['solutions']], ['technology',['technology']], ['careers',['careers']],
    ['research',['technology','leap-os-release']], ['leap-os',['technology','leap-os-release']],
    ['leap-os-release',['technology','leap-os-release']], ['careers-roles',['careers','careers-roles']],
    ...['workstations','partnerships','why-it-scales'].map(id => [id,['home',id]])
  ]);
  function renderRoute() {
    const [page,anchor] = routes.get(location.hash.slice(1)) || ['home'];
    const osOnly = anchor === 'leap-os-release';
    const osReport = one('#leap-os-release');
    if (!osOnly && !osReport.hidden) osReport.querySelectorAll('video').forEach(el => el.pause());
    osReport.hidden = !osOnly;
    one('.research-index').hidden = osOnly;
    const samePage = document.body.dataset.view === page;
    showMenu(false);
    all('dialog[open]').forEach(dialog => dialog.close());
    if (!samePage) all('video').forEach(el => el.pause());
    document.body.dataset.view = page;
    all('[data-tab]').forEach(link => {
      if (link.dataset.tab === page) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    all('.view').forEach(section => {
      section.hidden = section.id !== 'view-' + page;
      section.classList.toggle('active', !section.hidden);
    });
    const behavior = samePage && anchor && !reduceMotion.matches ? 'smooth' : 'instant';
    if (anchor && !osOnly) document.getElementById(anchor).scrollIntoView({behavior});
    else window.scrollTo({top:0,behavior:'instant'});
    updateHeader();
  }
  all('a[href^="#"]').forEach(link => link.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (!routes.has(link.hash.slice(1))) return;
    e.preventDefault();
    if (link.hash !== location.hash) history.pushState(null,'',link.hash);
    renderRoute();
  }));
  history.scrollRestoration = 'manual';
  window.addEventListener('hashchange', renderRoute);

  // The six angles are discrete product renders, ordered around the platform.
  const angles = [
    ['01-front-three-quarter', '右前方', 'Front three-quarter'],
    ['02-front', '正面', 'Front'],
    ['03-left-three-quarter', '左前方', 'Opposite three-quarter'],
    ['04-side', '侧面', 'Side'],
    ['05-rear', '背面', 'Rear'],
    ['06-overhead', '俯视', 'Overhead']
  ];
  let angle = 0;
  const machine = one('#machine');
  const turntable = one('.turntable');
  const describeAngle = () => {
    machine.alt = 'FRAMER 01 · ' + angles[angle][isChinese() ? 1 : 2];
    one('#angle-name').textContent = machine.alt;
  };
  function turn(step) {
    angle = (angle + step + angles.length) % angles.length;
    turntable.dataset.angle = String(angle);
    machine.removeAttribute('srcset');
    machine.src = 'assets/home/framer/' + angles[angle][0] + '-1600.webp';
    describeAngle();
    if (!reduceMotion.matches) machine.animate([{opacity:.45},{opacity:1}],{duration:300});
  }
  all('[data-turn]').forEach(button => button.addEventListener('click',() => turn(Number(button.dataset.turn))));
  one('.angle-buttons').addEventListener('keydown', e => {
    if (['ArrowLeft','ArrowRight'].includes(e.key)) {
      e.preventDefault();
      turn(e.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  let startX = null;
  turntable.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    turntable.setPointerCapture(e.pointerId);
    startX = e.clientX;
  });
  turntable.addEventListener('pointercancel', () => {startX = null;});
  turntable.addEventListener('pointerup', e => {
    if (startX !== null && Math.abs(e.clientX - startX) > 28) turn(e.clientX < startX ? 1 : -1);
    startX = null;
  });
  all('[data-feature]').forEach(button => button.addEventListener('click', () => {
    const id = button.dataset.feature;
    all('[data-feature]').forEach(el => el.setAttribute('aria-pressed',String(el === button)));
    all('[data-note]').forEach(el => el.hidden = el.dataset.note !== id);
    const component = one('#component');
    component.src = 'assets/home/framer/' + id + '-1280.webp';
    if (!reduceMotion.matches) component.animate([{opacity:.2},{opacity:1}],{duration:350});
  }));

  // A single player loads only the selected clip and stops when dismissed.
  const durations = {weighing:'00:12', induction:'00:15', packing:'00:20'};
  function showJob(id) {
    all('[data-job]').forEach(button => {
      const active = button.dataset.job === id;
      button.setAttribute('aria-expanded',String(active));
      document.getElementById(button.dataset.job).hidden = !active;
    });
    preview.dataset.watch = id;
    one('.preview img').src = 'assets/home/' + id + '.jpg';
    one('.duration').textContent = durations[id];
  }
  all('[data-job]').forEach(button => button.addEventListener('click', () => showJob(button.dataset.job)));
  function playDemo(id) {
    showJob(id);
    all('[data-film]').forEach(btn => btn.setAttribute('aria-pressed',String(btn.dataset.film === id)));
    const lab = id === 'packing';
    one('.film-caption [data-zh]').textContent = (lab ? '研发演示' : '仓库现场实拍') + ' · 1× 原速';
    one('.film-caption [data-en]').textContent = (lab ? 'R&D demo' : 'Warehouse pilot') + ' · 1× speed';
    video.setAttribute('aria-label',one('[data-film="' + id + '"] [data-' + root.dataset.lang + ']').textContent);
    video.poster = 'assets/home/' + id + '.jpg';
    video.src = 'assets/home/' + id + '.mp4';
    if (!film.open) film.showModal();
    video.play().catch(() => {}); // Native controls allow playback if autoplay is blocked.
  }
  all('[data-watch],[data-film]').forEach(button => button.addEventListener('click', () => playDemo(button.dataset.watch || button.dataset.film)));
  film.addEventListener('close', () => {
    video.pause();
    video.removeAttribute('src');
    video.load();
  });
  all('dialog').forEach(dialog => {
    dialog.querySelector('.dismiss').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', e => {
      const box = dialog.getBoundingClientRect();
      if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close();
    });
  });
  const real = one('#real-card video');
  one('#real-card').addEventListener('mouseenter', () => {
    if (!reduceMotion.matches) real.play().catch(() => {});
  });
  one('#real-card').addEventListener('mouseleave', () => { if (!document.fullscreenElement) real.pause(); });

  // No backend is needed. Only the visitor's mail application receives the draft.
  function updateDraft() {
    const name = task.selectedOptions[0].textContent;
    const subject = (isChinese() ? 'WorldLeap 工位评估 · ' : 'WorldLeap workstation assessment · ') + name;
    const intro = isChinese() ? 'WorldLeap 团队，你好！\n\n我想评估「' + name + '」工位。' : 'Hello WorldLeap,\n\nI would like to discuss a pilot for ' + name.toLowerCase() + '.';
    const detail = notes.value.trim() || (isChinese() ? '包裹类型及目标节拍：\n现有设备：' : 'Parcel mix and target throughput\nExisting equipment');
    one('#compose').href = 'mailto:contact@worldleap.ai?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(intro + '\n\n' + detail);
  }
  task.addEventListener('change',updateDraft);
  notes.addEventListener('input',updateDraft);
  all('[data-contact]').forEach(btn => btn.addEventListener('click', () => {
    showMenu(false);
    if (!notes.value) task.value = preview.dataset.watch;
    updateDraft();
    assessment.showModal();
  }));
  all('[data-copy]').forEach(button => {
    const labels = [...button.childNodes];
    let timer;
    button.addEventListener('click', async () => {
      let result;
      try {
        await navigator.clipboard.writeText(button.dataset.copy);
        result = isChinese() ? '已复制' : 'Copied';
      } catch {
        result = isChinese() ? '请手动复制邮箱' : 'Select the address to copy';
      }
      clearTimeout(timer);
      button.textContent = result;
      timer = setTimeout(() => button.replaceChildren(...labels),1800);
    });
  });

  all('[data-cfilter]').forEach(button => button.addEventListener('click', () => {
    const key = button.dataset.cfilter;
    all('[data-cfilter]').forEach(btn => {
      btn.classList.toggle('active', btn === button);
      btn.setAttribute('aria-pressed', String(btn === button));
    });
    all('#c-role-groups .c-group').forEach(group => {
      let count = 0;
      group.querySelectorAll('.c-role-row').forEach(role => {
        role.hidden = key !== 'all' && key !== role.dataset.type && key !== role.dataset.city;
        if (!role.hidden) count++;
      });
      group.hidden = count === 0;
      group.querySelector('.c-group-head span[data-zh]').textContent = count + ' 个岗位';
      group.querySelector('.c-group-head span[data-en]').textContent = count + (count === 1 ? ' role' : ' roles');
    });
  }));

  function setLang(lang) {
    root.dataset.lang = lang === 'zh' ? 'zh' : 'en';
    root.lang = isChinese() ? 'zh-CN' : 'en';
    describeAngle();
    all('[data-href-zh]').forEach(link => {
      link.href = isChinese() ? link.dataset.hrefZh : link.dataset.hrefEn;
    });
    document.title = isChinese() ? 'WorldLeap — 让机器人学会应变' : 'WorldLeap — Robots that adapt';
    one('#lang-toggle').setAttribute('aria-label', isChinese() ? 'Switch to English' : '切换为中文');
    for (const option of task.options) option.textContent = isChinese() ? option.dataset.zhName : option.dataset.enName;
    notes.placeholder = isChinese() ? '例如，每小时约 800 件，软包和纸箱混线，已有扫码器。' : 'For example, 800 parcels per hour, mixed cartons and mailers, existing scanner.';
    updateDraft();
    try { localStorage.setItem('wl_lang',root.dataset.lang); } catch {}
  }
  one('#lang-toggle').addEventListener('click', () => {
    setLang(isChinese() ? 'en' : 'zh');
    const url = new URL(location.href);
    url.searchParams.set('lang',root.dataset.lang);
    if (location.protocol !== 'file:') history.replaceState(null,'',url);
  });
  let saved;
  try { saved = localStorage.getItem('wl_lang'); } catch {}
  setLang(new URLSearchParams(location.search).get('lang') || saved || (navigator.language.startsWith('zh') ? 'zh' : 'en'));
  renderRoute();
})();
