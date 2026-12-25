// Camera controls, encounters and the private, browser-local photo journal.
(() => {
  'use strict';

  const game = document.querySelector('[data-pixel-game]');
  if (!game) return;
  const find = selector => game.querySelector(selector);
  const scene = new FrameScene();
  const screen = find('[data-photo-scene]');
  const ctx = screen.getContext('2d');
  const clock = find('#coast-time');
  const zoom = find('#coast-zoom');
  const film = find('[data-film]');
  const weather = find('[data-weather]');
  const help = find('[data-camera-status]');
  const progress = find('[data-progress]');
  const shutter = find('[data-camera-shutter]');
  const album = document.getElementById('camera-album');
  const journal = album.querySelector('[data-journal]');
  const print = album.querySelector('[data-postcard]');
  const heading = album.querySelector('h2');
  const close = album.querySelector('[data-close-camera]');
  const paper = print.querySelector('canvas');
  const download = print.querySelector('a');
  const touch = matchMedia('(pointer: coarse)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const W = screen.width, H = screen.height;
  const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
  const pad = n => String(n).padStart(2, '0');
  const lookup = {
    dawn: 'First light', day: 'Daylight', dusk: 'Golden hour', night: 'Starry night',
    clear: 'Clear sky', rain: 'Rain', mist: 'Sea mist', sail: 'Sailboat',
    gulls: 'Seagulls', rainbow: 'Rainbow', meteor: 'Shooting star', whale: 'Great whale'
  };
  const conditions = {
    clear: ['Clear', 'sun-o'], rain: ['Rain', 'tint'], mist: ['Mist', 'cloud']
  };
  const buildings = ['Lighthouse', 'Beach house', 'Museum', 'Observatory'];
  const durations = { gulls: 11.4, rainbow: 10, meteor: 7, whale: 8.4 };
  const state = {
    hour: clock.value / 4, film: film.value, building: 0, weather: 'clear',
    time: 0, event: null, age: 0
  };
  const camera = { x: 196, y: 82, focal: Number(zoom.value) };
  let subjects = [];
  let nextEvent = 1.8;
  let secretAt = Infinity;
  let tipUntil = 0;
  let tip = '';
  let onScreen = false;
  let started = !reduced.matches;
  let timer, lastTick;

  function period() {
    if (state.hour < 5 || state.hour >= 20) return 'night';
    if (state.hour < 9) return 'dawn';
    return state.hour < 16.5 ? 'day' : 'dusk';
  }

  function clockText() {
    return pad(Math.floor(state.hour) % 24) + ':' + pad(Math.round(state.hour % 1 * 60));
  }

  function frame() {
    const width = Math.round(336 * 36 / (camera.focal + 12));
    const height = Math.round(width * 9 / 16);
    return {
      x: clamp(Math.round(camera.x-width/2), 0, W-width),
      y: clamp(Math.round(camera.y-height/2), 0, H-height),
      width, height
    };
  }

  function drawFrame() {
    const { x, y, width, height } = frame();
    ctx.drawImage(scene.canvas, 0, 0);
    ctx.fillStyle = 'rgba(9,27,52,.44)';
    ctx.fillRect(0,0,W,y);
    ctx.fillRect(0,y+height,W,H-y-height);
    ctx.fillRect(0,y,x,height);
    ctx.fillRect(x+width,y,W-x-width,height);
    ctx.fillStyle = '#fffdf0';
    for (const dx of [-1,1]) {
      for (const dy of [-1,1]) {
        const left = dx === 1 ? x : x+width;
        const top = dy === 1 ? y : y+height;
        ctx.fillRect(left,top,dx*10,dy);
        ctx.fillRect(left,top,dx,dy*10);
      }
    }
    const midX = x+Math.floor(width/2), midY = y+Math.floor(height/2);
    ctx.fillStyle = 'rgba(255,253,240,.8)';
    ctx.fillRect(midX-3,midY,7,1);
    ctx.fillRect(midX,midY-3,1,7);
  }

  function showTip(message) {
    tip = message;
    tipUntil = state.time+2;
  }

  function render() {
    subjects = scene.paint(state);
    drawFrame();
    let message = '';
    if (state.event === 'whale') {
      message = state.age < 1.7 ? 'A plume of spray! Watch the center of the bay…' :
        state.age < 6.1 ? 'A giant whale! Catch it in the frame.' : 'The bay falls quiet again.';
    } else if (secretAt !== Infinity) {
      message = 'A deep rumble below the waves… Hold steady.';
    } else if (state.time < tipUntil) {
      message = tip;
    }
    const hint = touch.matches ? 'Drag to frame · Pinch to zoom' : 'Drag to frame · Scroll to zoom · Space to shoot';
    const text = message || hint;
    if (help.textContent !== text) {
      help.textContent = text;
      help.classList.toggle('is-event', Boolean(message));
    }
  }

  // Ordinary sightings are random. One combination also lets a patient
  // photographer summon a breach without repeatedly reloading the page.
  function armSecret() {
    secretAt = state.hour === 18 && camera.focal === 50 && state.event !== 'whale'
      ? state.time + 3 : Infinity;
  }

  function startEvent(type) {
    state.event = type;
    state.age = 0;
    if (type === 'whale') secretAt = Infinity;
  }

  function updateEvents(dt) {
    state.time += dt;
    state.age += dt;
    if (state.time >= secretAt) {
      startEvent('whale');
    } else if (state.event && state.age >= durations[state.event]) {
      state.event = null;
      nextEvent = state.time + 2 + Math.random()*5;
    } else if (!state.event && secretAt === Infinity && state.time >= nextEvent) {
      const roll = Math.random();
      if (roll < .035) startEvent('whale');
      else if (period() === 'night') startEvent('meteor');
      else startEvent(roll < (state.weather === 'rain' ? .8 : .34) ? 'rainbow' : 'gulls');
    }
  }

  function playback() {
    clearInterval(timer);
    if (!started || !onScreen || document.hidden || album.open) return;
    lastTick = performance.now();
    timer = setInterval(() => {
      const now = performance.now();
      updateEvents(Math.min(.2, (now-lastTick)/1000));
      lastTick = now;
      render();
    }, 1000/16);
  }
  function wake() {
    if (!started) {
      started = true;
      playback();
    }
  }
  new IntersectionObserver(entries => {
    onScreen = entries[0].isIntersecting;
    playback();
  }).observe(screen);
  document.addEventListener('visibilitychange', playback);
  game.addEventListener('pointerdown', wake);
  game.addEventListener('keydown', wake);

  function controls() {
    find('output[for="coast-time"]').textContent = clockText();
    find('output[for="coast-zoom"]').textContent = camera.focal+' mm';
    clock.setAttribute('aria-valuetext', clockText());
    zoom.setAttribute('aria-valuetext', camera.focal+' millimeters');
  }

  function setZoom(focal) {
    const next = clamp(Math.round(focal), Number(zoom.min), Number(zoom.max));
    if (next === camera.focal) return;
    zoom.value = camera.focal = next;
    controls();
    armSecret();
    render();
  }
  zoom.addEventListener('input', () => setZoom(Number(zoom.value)));
  clock.addEventListener('input', () => {
    const old = period();
    state.hour = Number(clock.value)/4;
    if (old !== period() && state.event !== 'whale') {
      state.event = null;
      nextEvent = state.time + 1.3;
    }
    armSecret();
    controls();
    render();
  });
  film.addEventListener('change', () => {
    state.film = film.value;
    render();
  });
  weather.addEventListener('click', () => {
    const options = Object.keys(conditions);
    state.weather = options[(options.indexOf(state.weather)+1)%options.length];
    const [label,icon] = conditions[state.weather];
    weather.querySelector('i').className = 'fa fa-'+icon;
    weather.querySelector('span').textContent = label;
    weather.setAttribute('aria-label','Weather: '+label+'. Change weather');
    showTip(lookup[state.weather]);
    render();
  });
  find('[data-building-random]').addEventListener('click', () => {
    state.building = (state.building+1+Math.floor(Math.random()*3)) % buildings.length;
    showTip(buildings[state.building]);
    render();
  });

  // Map pointer coordinates to the original scene, including on high DPI phones.
  const pointers = new Map();
  let anchor, pinch;
  function point(e) {
    const rect = screen.getBoundingClientRect();
    return { x: (e.clientX-rect.left)*W/rect.width, y: (e.clientY-rect.top)*H/rect.height };
  }
  function moveTo(x,y) {
    const f = frame();
    camera.x = clamp(x, f.width/2, W-f.width/2);
    camera.y = clamp(y, f.height/2, H-f.height/2);
    drawFrame();
  }
  function distance() {
    const [a,b] = pointers.values();
    return Math.max(1, Math.hypot(a.x-b.x,a.y-b.y));
  }
  function grab(p, recenter = true) {
    const f = frame();
    const inside = p.x>=f.x && p.x<=f.x+f.width && p.y>=f.y && p.y<=f.y+f.height;
    if (recenter && !inside) moveTo(p.x,p.y);
    const current = frame();
    anchor = { x: p.x-current.x-current.width/2, y: p.y-current.y-current.height/2 };
  }
  screen.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    screen.focus({preventScroll:true});
    screen.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, point(e));
    if (pointers.size === 1) grab(point(e));
    if (pointers.size === 2) pinch = { start: distance(), focal: camera.focal };
  });
  screen.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return;
    const p = point(e);
    pointers.set(e.pointerId,p);
    if (pointers.size === 2) setZoom(pinch.focal*distance()/pinch.start);
    else if (pointers.size === 1) moveTo(p.x-anchor.x,p.y-anchor.y);
  });
  function release(e) {
    if (!pointers.delete(e.pointerId)) return;
    // A lifted finger shouldn't snap the frame to the remaining fingertip.
    if (pointers.size === 1) grab(pointers.values().next().value, false);
  }
  for (const type of ['pointerup','pointercancel','lostpointercapture']) screen.addEventListener(type,release);
  screen.addEventListener('wheel', e => {
    if (e.ctrlKey || e.metaKey || !e.deltaY) return;
    const rect = screen.getBoundingClientRect();
    if (document.activeElement !== screen && (rect.top < 0 || rect.bottom > innerHeight)) return;
    const delta = -Math.sign(e.deltaY) * clamp(Math.round(Math.abs(e.deltaY)/25),1,6);
    if ((camera.focal === 24 && delta < 0) || (camera.focal === 84 && delta > 0)) return;
    e.preventDefault();
    wake();
    setZoom(camera.focal+delta);
  },{passive:false});
  screen.addEventListener('keydown', e => {
    const step = e.shiftKey ? 10 : 3;
    switch (e.key) {
      case 'ArrowLeft': moveTo(camera.x-step,camera.y); break;
      case 'ArrowRight': moveTo(camera.x+step,camera.y); break;
      case 'ArrowUp': moveTo(camera.x,camera.y-step); break;
      case 'ArrowDown': moveTo(camera.x,camera.y+step); break;
      case '+': case '=': setZoom(camera.focal+1); break;
      case '-': setZoom(camera.focal-1); break;
      default: return;
    }
    e.preventDefault();
  });
  document.addEventListener('keydown', e => {
    if (e.code !== 'Space' || e.altKey || e.ctrlKey || e.metaKey || e.repeat ||
        document.querySelector('dialog[open]') || !onScreen) return;
    const rect = screen.getBoundingClientRect();
    const inCamera = e.target === screen || e.target === clock || e.target === zoom;
    if (!inCamera && !(e.target === document.body && rect.top >= 0 && rect.bottom <= innerHeight)) return;
    e.preventDefault();
    wake();
    capture();
  });

  const journalKey = 'frontsea.frame-the-day.v1';
  let shots = [];
  let persistent = true;
  try {
    const stored = JSON.parse(localStorage.getItem(journalKey) || '[]');
    shots = stored.filter(s => s && typeof s.image === 'string' && s.image.startsWith('data:image/png;base64,') &&
      Array.isArray(s.tags) && s.tags.every(key => Object.hasOwn(lookup,key))).slice(0,18);
  } catch { persistent = false; }

  function discoveries() {
    return new Set(shots.flatMap(s => s.tags));
  }
  function updateProgress() {
    const count = discoveries().size;
    const total = Object.keys(lookup).length;
    progress.textContent = count+'/'+total;
    find('[data-open-journal]').setAttribute('aria-label','Field journal, '+count+' of '+total+' collected');
  }
  function saveShot(shot) {
    // Keep six recent shots and the latest example of each discovery.
    const seen = new Set();
    shots = [shot,...shots].filter((s,i) => {
      const keep = i < 6 || s.tags.some(id => !seen.has(id));
      s.tags.forEach(id => seen.add(id));
      return keep;
    });
    try {
      localStorage.setItem(journalKey, JSON.stringify(shots));
      persistent = true;
    } catch { persistent = false; }
    updateProgress();
  }

  function capture() {
    if (album.open) return;
    const f = frame();
    const crop = document.createElement('canvas');
    crop.width = f.width;
    crop.height = f.height;
    // Copy the very frame that was displayed, without reticle or overlays.
    crop.getContext('2d').drawImage(scene.canvas, -f.x, -f.y);
    const tags = new Set([period(),state.weather]);
    for (const {id,x,y,w,h} of subjects) {
      const overlapX = Math.min(f.x+f.width,x+w/2)-Math.max(f.x,x-w/2);
      const overlapY = Math.min(f.y+f.height,y+h/2)-Math.max(f.y,y-h/2);
      if (overlapX > 0 && overlapY > 0 && overlapX*overlapY >= .55*w*h) tags.add(id);
    }
    const title = ['whale','meteor','rainbow','gulls','sail'].find(id => tags.has(id)) || period();
    const date = new Date();
    const shot = {
      image: crop.toDataURL('image/png'), tags: [...tags], title: lookup[title],
      date: [date.getFullYear(),pad(date.getMonth()+1),pad(date.getDate())].join('-'),
      time: clockText(), focal: camera.focal, film: film.selectedOptions[0].textContent
    };
    const before = discoveries();
    const unlocked = shot.tags.filter(key => !before.has(key)).map(key => lookup[key]);
    saveShot(shot);
    showPrint(shot, unlocked);
  }

  function openAlbum(title, isPrint) {
    if (album.open) close.focus({preventScroll:true});
    heading.textContent = title;
    journal.hidden = isPrint;
    print.hidden = !isPrint;
    if (!album.open) album.showModal();
    album.scrollTop = 0;
    playback();
  }

  function tile(shot, label, secret) {
    const item = document.createElement(shot ? 'button' : 'div');
    item.className = 'camera-tile';
    if (secret) item.dataset.secret = '';
    if (shot) {
      item.type = 'button';
      const image = new Image();
      image.src = shot.image;
      image.alt = '';
      item.append(image);
      item.setAttribute('aria-label', 'View postcard: '+(label || shot.title)+' · '+shot.time);
      item.addEventListener('click', () => showPrint(shot));
    } else {
      const icon = document.createElement('i');
      icon.className = secret ? 'fa fa-question' : 'fa fa-lock';
      icon.setAttribute('aria-hidden','true');
      item.append(icon);
    }
    if (label) {
      const name = document.createElement('span');
      name.textContent = label;
      item.append(name);
    }
    return item;
  }

  function showJournal() {
    const reel = journal.querySelector('.camera-reel');
    const collection = journal.querySelector('.camera-collection');
    reel.replaceChildren(...shots.slice(0,6).map(s => tile(s)));
    collection.replaceChildren();
    for (const [key,name] of Object.entries(lookup)) {
      const shot = shots.find(s => s.tags.includes(key));
      const secret = !shot && key === 'whale';
      collection.append(tile(shot,secret ? '???' : name,secret));
    }
    const tip = discoveries().has('whale') ? '' : 'At 18:00, hold a 50 mm lens over the middle of the bay for three seconds. ';
    journal.querySelector('[data-storage-note]').textContent = tip + (persistent ?
      'Your last six photos and discoveries stay in this browser.' :
      'Storage unavailable. Save your postcards before leaving.');
    openAlbum('Field journal · '+progress.textContent,false);
  }

  function paintCard(shot, image) {
    const c = paper.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.fillStyle = '#fff9e8';
    c.fillRect(0,0,1280,880);
    c.drawImage(image,40,40,1200,675);
    c.fillStyle = '#163855';
    c.textAlign = 'left';
    c.font = '66px "Jersey 10", monospace';
    c.fillText(shot.title,42,790,695);
    c.font = '26px monospace';
    c.fillStyle = '#41677b';
    c.fillText([shot.date,shot.time,shot.focal+' mm',shot.film].join('  /  '),44,838,776);
    c.fillStyle = '#12577e';
    c.textAlign = 'right';
    c.font = '60px "Jersey 10", monospace';
    c.fillText('frontsea',1084,812,214);
    c.fillStyle = '#f06d46';
    c.fillRect(1089,812,20,6);
    // A little perforated sunset stamp, drawn locally for offline PNG exports.
    c.fillStyle = '#e4784c';
    c.fillRect(1142,740,96,116);
    c.fillStyle = '#fff9e8';
    for (let j=0; j<10; j++) {
      c.fillRect(1140,744+j*12,7,5); c.fillRect(1233,744+j*12,7,5);
      if (j<8) { c.fillRect(1146+j*12,738,5,7); c.fillRect(1146+j*12,851,5,7); }
    }
    c.fillRect(1151,750,78,96);
    c.fillStyle = '#ffc574'; c.fillRect(1156,755,68,48);
    c.fillStyle = '#fffbe5'; c.fillRect(1179,773,22,30); c.fillRect(1174,779,32,24);
    c.fillStyle = '#1d80a5'; c.fillRect(1156,803,68,38);
    c.fillStyle = '#90dce3';
    for (let i=0;i<4;i++) c.fillRect(1172+(i%2)*10,805+i*8,24,4);
  }

  let printVersion = 0;
  async function showPrint(shot, unlocked = []) {
    const version = ++printVersion;
    const photo = new Image();
    photo.src = shot.image;
    download.removeAttribute('href');
    paper.getContext('2d').clearRect(0,0,paper.width,paper.height);
    const caption = unlocked.length ? 'New in your journal · '+unlocked.join(' / ') :
      shot.tags.map(id => lookup[id]).join(' · ');
    print.querySelector('[data-discoveries]').textContent = caption;
    openAlbum('Your postcard',true);
    await Promise.all([photo.decode(), document.fonts.load('60px "Jersey 10"').catch(() => {})]);
    if (version !== printVersion) return;
    paintCard(shot,photo);
    paper.setAttribute('aria-label',shot.title+' · '+shot.time+' · '+shot.focal+' mm · '+shot.film);
    download.download = 'frontsea-'+shot.date+'-'+shot.time.replace(':','')+'-'+shot.focal+'mm.png';
    download.href = paper.toDataURL('image/png');
  }

  shutter.addEventListener('click',capture);
  document.querySelectorAll('[data-open-journal]').forEach(b => b.addEventListener('click',showJournal));
  close.addEventListener('click', () => album.close());
  album.addEventListener('click', e => {
    if (e.target !== album) return;
    const rect = album.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) album.close();
  });
  album.addEventListener('close', playback);
  updateProgress();
  controls();
  render();
})();
