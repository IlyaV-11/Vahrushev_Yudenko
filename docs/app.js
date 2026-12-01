(() => {
  'use strict';
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const pointerQuery = matchMedia('(hover: hover) and (pointer: fine)');
  let userMotionOff = false;
  try { userMotionOff = localStorage.getItem('portfolio-motion-off') === 'true'; } catch {}
  const motionButton = $('.motion-toggle');
  const cursor = $('.cursor-frame');
  const hero = $('.hero');
  const lineOne = $('.hero-line-one');
  const lineTwo = $('.hero-line-two');
  const nav = $('.main-nav');
  const indicator = $('.nav-indicator');
  let pointer = { x: 0, y: 0, lastX: 0, lastY: 0, inside: false, scale: 1, targetScale: 1 };
  let frame = 0;
  const reduced = () => motionQuery.matches || userMotionOff;
  function updateMotion() {
    document.documentElement.classList.toggle('motion-off', reduced());
    document.body.classList.toggle('cursor-active', pointerQuery.matches && !reduced());
    motionButton.setAttribute('aria-pressed', String(reduced()));
    const label = reduced() ? 'Turn on motion effects' : 'Turn off motion effects';
    motionButton.setAttribute('aria-label', motionQuery.matches ? 'Reduced motion follows your device setting' : label);
    motionButton.title = motionQuery.matches ? 'Reduced motion follows your device setting' : label;
    motionButton.disabled = motionQuery.matches;
    $('.motion-label').textContent = reduced() ? 'Motion off' : 'Motion on';
    cursor.style.opacity = '0';
    schedule();
  }
  motionButton.addEventListener('click', () => {
    userMotionOff = !userMotionOff;
    try { localStorage.setItem('portfolio-motion-off', String(userMotionOff)); } catch {}
    updateMotion();
  });
  motionQuery.addEventListener('change', updateMotion);
  pointerQuery.addEventListener('change', updateMotion);
  function draw() {
    frame = 0;
    if (document.hidden) return;
    if (!reduced()) {
      const shift = Math.min(scrollY, hero.offsetHeight);
      lineOne.style.transform = `translate3d(0,${shift * .06}px,0)`;
      lineTwo.style.transform = `translate3d(0,${shift * -.025}px,0)`;
      if (pointerQuery.matches && pointer.inside) {
        pointer.lastX = pointer.x;
        pointer.lastY = pointer.y;
        pointer.scale = 1;
        cursor.style.transform = `translate3d(${pointer.lastX - 3}px,${pointer.lastY - 2.5}px,0)`;
        cursor.style.setProperty('--glint-shift', `${(pointer.x / innerWidth - .5) * 26}px`);
        cursor.style.setProperty('--glint-tilt', `${(pointer.y / innerHeight - .5) * 18}deg`);
        cursor.style.opacity = '1';
        if (Math.abs(pointer.x-pointer.lastX) > .1 || Math.abs(pointer.y-pointer.lastY) > .1 || Math.abs(pointer.scale-pointer.targetScale) > .005) schedule();
      }
    }
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(draw); }
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || !pointerQuery.matches || reduced()) return;
    if (!pointer.inside) { pointer.lastX = e.clientX; pointer.lastY = e.clientY; }
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.inside = true;
    const project = e.target.closest('[data-cursor]');
    const control = e.target.closest('a,button,summary');
    cursor.classList.toggle('is-project', !!project);
    cursor.classList.toggle('is-link', !!control);
    pointer.targetScale = 1;
    schedule();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { pointer.inside = false; cursor.style.opacity = '0'; });
  document.addEventListener('keydown', (e) => { if(e.key === 'Tab') { pointer.inside = false; cursor.style.opacity = '0'; } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else schedule(); });
  addEventListener('scroll', schedule, { passive: true });
  function setActiveNav(id) {
    $$('.nav-link').forEach(link => {
      const active = link.hash === '#' + id;
      link.classList.toggle('is-active', active);
      if (active) {
        link.setAttribute('aria-current', 'location');
        indicator.style.width = `${link.offsetWidth}px`;
        indicator.style.transform = `translateX(${link.offsetLeft - parseFloat(getComputedStyle(nav).paddingLeft)}px)`;
      } else link.removeAttribute('aria-current');
    });
  }
  let navQueued = false;
  function syncNav() {
    navQueued = false;
    let id = 'work';
    for(const section of [$('#work'), $('#about'), $('#contact')]) if(section.getBoundingClientRect().top < innerHeight * .48) id = section.id;
    setActiveNav(id);
  }
  addEventListener('scroll', () => { if(!navQueued) { navQueued = true; requestAnimationFrame(syncNav); } }, {passive:true});
  addEventListener('resize', () => { syncNav(); schedule(); });
  const projects = $$('.project');
  let filter = 'all';
  function applyFilter(value, updateUrl = true) {
    const filters = ['all', ...$$('.filter').map(button => button.dataset.filter)];
    filter = filters.includes(value) ? value : 'all';
    $$('.filter').forEach(b => { const active = b.dataset.filter === filter; b.classList.toggle('is-active',active); b.setAttribute('aria-pressed',String(active)); });
    projects.forEach(p => {
      p.hidden = filter === 'all' ? !p.dataset.featuredOrder : p.dataset.category !== filter;
      p.style.order = filter === 'all' ? (p.dataset.featuredOrder || '') : '';
      $$('.project-film', p).forEach((film, index) => { film.hidden = filter === 'all' && index > 0; });
      if (p.hidden) $$('video', p).forEach(video => video.pause());
    });
    projects.filter(p => !p.hidden).forEach((project, index) => {
      $('.project-number', project).textContent = String(index + 1).padStart(2, '0');
    });
    $('.project-grid').classList.toggle('is-filtered',filter !== 'all');
    $('.project-grid').classList.toggle('is-curated',filter === 'all');
    const visible = projects.filter(p=>!p.hidden).length;
    $('#filter-status').textContent = `${visible} ${visible === 1 ? 'project' : 'projects'} shown.`;
    if(updateUrl) { const url = new URL(location.href); if(filter === 'all') url.searchParams.delete('collection'); else url.searchParams.set('collection',filter); history.replaceState(null,'',url); }
  }
  $$('.filter').forEach(b=>b.addEventListener('click',()=>applyFilter(b.dataset.filter)));
  applyFilter(new URL(location.href).searchParams.get('collection') || 'all',false);
  addEventListener('popstate',()=>applyFilter(new URL(location.href).searchParams.get('collection') || 'all',false));
  const videos = $$('video');
  videos.forEach(video => video.addEventListener('play', () => {
    videos.forEach(other => { if (other !== video && !other.paused) other.pause(); });
  }));
  $$('.video-cover').forEach(cover => {
    const player = cover.closest('.project-player');
    const video = $('video', player);
    const iframe = $('.vimeo-player', player);
    cover.addEventListener('click', async () => {
      if (iframe && player.dataset.vimeoId) {
        $$('.vimeo-player').forEach(other => {
          if (other === iframe || other.hidden) return;
          other.src = '';
          other.hidden = true;
          const otherCover = $('.video-cover', other.closest('.project-player'));
          if (otherCover) otherCover.hidden = false;
        });
        iframe.src = `https://player.vimeo.com/video/${encodeURIComponent(player.dataset.vimeoId)}?autoplay=1&title=0&byline=0&portrait=0&dnt=1`;
        iframe.hidden = false;
        cover.hidden = true;
        return;
      }
      if (!video) return;
      cover.hidden = true;
      try { await video.play(); }
      catch (error) {
        console.error('Video playback failed', error?.name, error?.message);
        cover.hidden = false;
      }
    });
    if (video) video.addEventListener('ended', () => {
        video.currentTime = 0;
        cover.hidden = false;
      });
  });
  $('#year').textContent = new Date().getFullYear();
  if(window.ScrollCraft) window.ScrollCraft.mount(document.body);
  updateMotion(); syncNav();
})();
