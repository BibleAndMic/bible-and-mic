// B&M progressive enhancements — additive, static-host friendly, and easy to roll back.
(() => {
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = 'enhancements.css';
  document.head.appendChild(css);
  const finishCss = document.createElement('link');
  finishCss.rel = 'stylesheet';
  finishCss.href = 'finish-pass.css';
  document.head.appendChild(finishCss);

  // Lightweight loading + basic accessibility hygiene.
  document.querySelectorAll('img').forEach(img => {
    img.decoding = 'async';
    if (!img.closest('.feature-art')) img.loading = 'lazy';
  });
  const featuredImage = document.querySelector('.feature-art img');
  if (featuredImage) featuredImage.fetchPriority = 'high';
  document.querySelectorAll('button').forEach(button => {
    if (!button.getAttribute('type')) button.type = 'button';
  });
  document.querySelectorAll('.daily-story').forEach(button => {
    const label = button.querySelector('small')?.textContent?.trim();
    if (label && !button.getAttribute('aria-label')) button.setAttribute('aria-label', `Open Daily Walk: ${label}`);
  });

  // One icon language across the entire fixed nav: simple stroked SVGs, no OS emoji.
  const navIcons = {
    home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 11.2 12 5l7.5 6.2v7.3h-5v-5h-5v5h-5z"/></svg>',
    music: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6.5 17 12l-8 5.5z"/></svg>',
    bible: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 5.5c3.2-.8 5.7-.2 7.5 1.7v11c-1.8-1.9-4.3-2.5-7.5-1.7zM19.5 5.5c-3.2-.8-5.7-.2-7.5 1.7v11c1.8-1.9 4.3-2.5 7.5-1.7z"/></svg>',
    story: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 4.5h8l3 3v12h-11zM14.5 4.5v3h3M9 11h6M9 14h6"/></svg>',
    connect: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18 18 6M10 6h8v8"/></svg>'
  };
  document.querySelectorAll('.nav-item').forEach(item => {
    const key = item.dataset.bibleNav !== undefined ? 'bible' : item.dataset.target;
    const span = item.querySelector(':scope > span');
    if (span && navIcons[key]) {
      span.className = 'nav-line-icon';
      span.innerHTML = navIcons[key];
    }
  });

  const syncNavState = () => document.querySelectorAll('.nav-item').forEach(item => {
    if (item.classList.contains('active')) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  });
  syncNavState();
  document.querySelectorAll('.nav-item').forEach(item => new MutationObserver(syncNavState).observe(item,{attributes:true,attributeFilter:['class']}));

  // Existing free Bible access: both the hero card and nav open the same in-B&M sheet.
  const bibleUrl = 'https://www.youversion.com/bible-app';
  const bibleCard = document.querySelector('.bible-app-card');
  if (bibleCard) {
    bibleCard.id = 'bible';
    bibleCard.href = '#bible';
    bibleCard.removeAttribute('target');
    bibleCard.removeAttribute('rel');
    bibleCard.setAttribute('aria-label', 'Open Bible access');
    const button = bibleCard.querySelector('.bible-app-button');
    if (button) button.innerHTML = 'OPEN FREE<br>BIBLE <b>→</b>';
  }

  const sheet = document.createElement('div');
  sheet.className = 'bible-sheet';
  sheet.id = 'bibleSheet';
  sheet.setAttribute('aria-hidden','true');
  sheet.innerHTML = `
    <div class="bible-panel" role="dialog" aria-modal="true" aria-label="Free Bible access">
      <div class="bible-panel-head">
        <div><span class="kicker">READ THE WORD</span><h3>Free Bible.</h3></div>
        <button class="bible-close" type="button" aria-label="Close Bible access">×</button>
      </div>
      <p>B&M keeps your Bible access simple. Open the free YouVersion Bible when you’re ready to read.</p>
      <a class="bible-open" href="${bibleUrl}">OPEN YOUVERSION BIBLE →</a>
      <p class="bible-note">YouVersion is an external Bible service. Opening it leaves the B&M page, but the Bible tab itself stays inside B&M.</p>
    </div>`;
  document.body.appendChild(sheet);

  const bibleNav = document.querySelector('.nav-item[data-bible-nav]');
  const showBible = () => {
    sheet.classList.add('open');
    sheet.setAttribute('aria-hidden','false');
    document.body.style.overflow = 'hidden';
    bibleNav?.classList.add('active');
    syncNavState();
    sheet.querySelector('.bible-close')?.focus();
  };
  const hideBible = () => {
    sheet.classList.remove('open');
    sheet.setAttribute('aria-hidden','true');
    document.body.style.overflow = '';
    bibleNav?.classList.remove('active');
    syncNavState();
  };

  bibleNav?.addEventListener('click', event => {
    event.preventDefault();
    showBible();
  });
  bibleCard?.addEventListener('click', event => {
    event.preventDefault();
    showBible();
  });
  sheet.querySelector('.bible-close')?.addEventListener('click', hideBible);
  sheet.addEventListener('click', event => { if (event.target === sheet) hideBible(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && sheet.classList.contains('open')) hideBible(); });

  import('./tracks.js?v=88').then(({ tracks }) => {
    if (!Array.isArray(tracks) || !tracks.length) return;

    const audio = document.getElementById('globalAudio');
    const mini = document.getElementById('miniPlayer');
    const miniCopy = mini?.querySelector('.mini-copy');
    const miniTitle = document.getElementById('miniTitle');
    const music = document.getElementById('music');
    const feature = music?.querySelector('.feature-track');
    const grid = music?.querySelector('.song-grid');
    const count = music?.querySelector('.section-head .count');
    const latest = document.querySelector('[data-play]');
    let currentTrackIndex = -1;
    let nextPreloader = null;

    const byAudio = src => {
      if (!src) return null;
      const file = decodeURIComponent(new URL(src, location.href).pathname.split('/').pop());
      return tracks.find((track, index) => {
        if (track.audio === file) currentTrackIndex = index;
        return track.audio === file;
      }) || null;
    };

    const monogramMarkup = track => `<div class="letter-art"><span>${track.monogram || 'B&M'}</span><div class="bars"><i></i><i></i><i></i><i></i><i></i></div></div>`;

    const bindTrackButton = card => {
      const button = card.querySelector('.round-play,.square-play');
      button?.addEventListener('click', () => {
        const art = card.dataset.art || '';
        if (typeof window.loadAndPlay === 'function') {
          window.loadAndPlay({ src: card.dataset.src, title: card.dataset.title, art, card });
        }
      });
    };

    const featured = tracks[0];
    if (feature) {
      feature.dataset.trackId = featured.id;
      feature.dataset.src = featured.audio;
      feature.dataset.title = featured.title;
      feature.dataset.art = featured.cover || '';
      const image = feature.querySelector('.feature-art img');
      if (image && featured.cover) {
        image.src = featured.cover;
        image.alt = `${featured.title} cover art`;
        image.decoding = 'async';
        image.fetchPriority = 'high';
      }
      const title = feature.querySelector('h3');
      const producer = feature.querySelector('.feature-copy > p');
      const tag = feature.querySelector('.release-tag');
      const play = feature.querySelector('.round-play');
      if (title) title.textContent = featured.title;
      if (producer) producer.textContent = `Prod. by ${featured.producer}`;
      if (tag) tag.textContent = featured.releaseDate ? `NEW RELEASE · ${featured.releaseDate}` : 'NEW RELEASE';
      if (play) play.setAttribute('aria-label', `Play ${featured.title}`);
      const old = feature.querySelector('.round-play');
      const replacement = old?.cloneNode(true);
      if (old && replacement) {
        old.replaceWith(replacement);
        bindTrackButton(feature);
      }
    }

    if (grid) {
      grid.innerHTML = tracks.map(track => `
        <article class="track-card small-track" data-track-id="${track.id}" data-src="${track.audio}" data-title="${track.title.replace(/"/g,'&quot;')}" data-art="${track.cover || ''}">
          ${monogramMarkup(track)}
          <div class="small-copy"><span class="release-tag">RELEASE</span><h3>${track.title}</h3><p>Prod. by ${track.producer}</p></div>
          <button type="button" class="square-play" aria-label="Play ${track.title}">▶</button>
        </article>`).join('');
      grid.querySelectorAll('.track-card').forEach(bindTrackButton);
      const latestCard = document.createElement('article');
      latestCard.className = 'small-track track-card';
      latestCard.innerHTML = '<div class="letter-art"><span>AD</span><div class="bars"><i></i><i></i><i></i><i></i><i></i></div></div><div class="small-copy"><span class="release-tag">NEW RELEASE</span><h3>Ancient of Days</h3><p>Prod. by Encore</p></div><button class="square-play" type="button" aria-label="Watch Ancient of Days">▶</button>';
      latestCard.querySelector('button').addEventListener('click', () => {
        audio?.pause();
        document.getElementById('ancient-of-days')?.scrollIntoView({behavior:'smooth',block:'start'});
        const frame = document.querySelector('#ancient-of-days iframe');
        if (frame && !frame.src.includes('autoplay=1')) frame.src += '&autoplay=1';
      });
      grid.prepend(latestCard);
    }

    if (count) count.textContent = `${String(tracks.length + (document.getElementById('ancient-of-days') ? 1 : 0)).padStart(2,'0')} TRACKS`;
    if (latest) {
      latest.dataset.play = featured.audio;
      latest.dataset.title = featured.title;
      latest.dataset.art = featured.cover || '';
    }

    if (miniCopy && !miniCopy.querySelector('.mini-seek')) {
      const seek = document.createElement('div');
      seek.className = 'mini-seek';
      seek.innerHTML = '<time class="mini-current">0:00</time><input class="mini-range" type="range" min="0" max="1000" value="0" step="1" aria-label="Seek through current track"><time class="mini-duration">0:00</time>';
      miniCopy.appendChild(seek);
    }

    const range = miniCopy?.querySelector('.mini-range');
    const current = miniCopy?.querySelector('.mini-current');
    const duration = miniCopy?.querySelector('.mini-duration');
    const format = seconds => {
      if (!Number.isFinite(seconds)) return '0:00';
      const minutes = Math.floor(seconds / 60);
      const secs = Math.floor(seconds % 60).toString().padStart(2, '0');
      return `${minutes}:${secs}`;
    };

    const updateSeek = () => {
      if (!audio || !range) return;
      const pct = audio.duration ? audio.currentTime / audio.duration : 0;
      range.value = String(Math.round(pct * 1000));
      range.style.setProperty('--seek', `${pct * 100}%`);
      if (current) current.textContent = format(audio.currentTime);
      if (duration) duration.textContent = format(audio.duration);
      if ('mediaSession' in navigator && Number.isFinite(audio.duration)) {
        try {
          navigator.mediaSession.setPositionState({ duration: audio.duration, playbackRate: audio.playbackRate || 1, position: Math.min(audio.currentTime, audio.duration) });
        } catch (_) {}
      }
    };

    range?.addEventListener('input', () => {
      if (!audio?.duration) return;
      audio.currentTime = (Number(range.value) / 1000) * audio.duration;
      updateSeek();
    });
    audio?.addEventListener('timeupdate', updateSeek);
    audio?.addEventListener('durationchange', updateSeek);
    audio?.addEventListener('loadedmetadata', updateSeek);

    const preloadNext = index => {
      const next = tracks[index + 1];
      if (!next) return;
      nextPreloader = new Audio();
      nextPreloader.preload = 'metadata';
      nextPreloader.src = next.audio;
      nextPreloader.load();
    };

    const setMediaMetadata = track => {
      if (!('mediaSession' in navigator) || !track) return;
      const artwork = new URL(track.cover || 'icon-512.png', location.href).href;
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: `B&M · Prod. by ${track.producer}`,
        album: 'Bible & Mic',
        artwork: [{ src: artwork, sizes: '512x512' }]
      });
    };

    const playIndex = index => {
      if (index < 0 || index >= tracks.length) return;
      const track = tracks[index];
      currentTrackIndex = index;
      const card = music?.querySelector(`[data-src="${CSS.escape(track.audio)}"]`);
      if (typeof window.loadAndPlay === 'function') {
        window.loadAndPlay({ src: track.audio, title: track.title, art: track.cover || '', card });
      } else if (audio) {
        audio.src = track.audio;
        audio.dataset.src = track.audio;
        audio.dataset.title = track.title;
        audio.play().catch(() => {});
      }
      setMediaMetadata(track);
      preloadNext(index);
    };

    audio?.addEventListener('play', () => {
      const track = byAudio(audio.dataset.src || audio.currentSrc || audio.src);
      setMediaMetadata(track);
      if (currentTrackIndex >= 0) preloadNext(currentTrackIndex);
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';
    });
    audio?.addEventListener('pause', () => {
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
    });
    audio?.addEventListener('ended', () => {
      if (audio.bmNext) audio.bmNext(); else if (currentTrackIndex >= 0 && currentTrackIndex < tracks.length - 1) playIndex(currentTrackIndex + 1);
    });

    if ('mediaSession' in navigator) {
      const handlers = {
        play: () => audio?.play(),
        pause: () => audio?.pause(),
        previoustrack: () => playIndex(Math.max(0, currentTrackIndex - 1)),
        nexttrack: () => playIndex(Math.min(tracks.length - 1, currentTrackIndex + 1)),
        seekbackward: details => { if (audio) audio.currentTime = Math.max(0, audio.currentTime - (details.seekOffset || 10)); },
        seekforward: details => { if (audio?.duration) audio.currentTime = Math.min(audio.duration, audio.currentTime + (details.seekOffset || 10)); },
        seekto: details => { if (audio && Number.isFinite(details.seekTime)) audio.currentTime = details.seekTime; }
      };
      Object.entries(handlers).forEach(([action, handler]) => {
        try { navigator.mediaSession.setActionHandler(action, handler); } catch (_) {}
      });
    }


    // Unified listening room: uses the existing global audio element.
    if (grid && audio) {
      const player = document.createElement('div');
      player.className = 'bm-unified-player';
      const paths = {play:'M8 5l12 7-12 7z',pause:'M9 5v14M15 5v14',prev:'M5 5v14M19 5L8 12l11 7z',next:'M19 5v14M5 5l11 7-11 7z',shuffle:'M3 6h3c5 0 7 12 12 12h3m-4-4 4 4-4 4M3 18h3c5 0 7-12 12-12h3m-4-4 4 4-4 4',repeat:'m17 2 4 4-4 4M3 12V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4m14-2v3a3 3 0 0 1-3 3H3'};
      const icon = name => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';
      player.innerHTML = '<div class="bm-player-kicker">BIBLE &amp; MIC · LISTEN</div><div class="bm-player-art"><strong></strong><div class="bm-spectrum" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div></div><h3 class="bm-player-title"></h3><p class="bm-player-credit"></p><input class="bm-player-range" type="range" min="0" max="1000" value="0" aria-label="Seek through song"><div class="bm-player-times"><time>0:00</time><time>0:00</time></div><div class="bm-player-controls">'+['shuffle','prev','play','next','repeat'].map(n=>'<button type="button" data-bm-control="'+n+'" aria-label="'+n+'">'+icon(n)+'</button>').join('')+'</div><button type="button" class="bm-player-share">SHARE THIS SONG ↗</button><p class="bm-player-status" role="status"></p>';
      grid.before(player);
      grid.classList.add('bm-player-queue');
      const kicker = player.previousElementSibling;
      if(kicker && kicker.textContent.trim()==='MORE MUSIC') { kicker.textContent=''; kicker.style.display='none'; }
      const collection = document.createElement('div'); collection.className='bm-player-collection'; collection.textContent='THE COLLECTION'; grid.before(collection);
      const videoCard = grid.querySelector('.track-card:not([data-src])');
      if(videoCard){videoCard.querySelector('.release-tag').textContent='MUSIC VIDEO';videoCard.dataset.trackId='ancient-of-days';videoCard.querySelector('button').setAttribute('aria-label','Watch Ancient of Days music video');}
      let chosen = 0, shuffle = false, repeat = false, context, analyser, spectrum, frame = 0, levels = [0,0,0,0,0];
      const bars = [...player.querySelectorAll('.bm-spectrum i')];
      const reduced = matchMedia('(prefers-reduced-motion: reduce)');
      const status = player.querySelector('.bm-player-status');
      const seek = player.querySelector('.bm-player-range');
      const times = player.querySelectorAll('.bm-player-times time');
      const button = name => player.querySelector('[data-bm-control="'+name+'"]');
      const actual = () => tracks.findIndex(t=>t.audio===audio.dataset.src);
      const sync = () => {
        const i = actual(); if(i>=0) chosen=i;
        const track=tracks[chosen], playing=i>=0 && !audio.paused && !audio.ended;
        player.querySelector('.bm-player-art strong').textContent=track.monogram;
        player.querySelector('.bm-player-title').textContent=track.title;
        player.querySelector('.bm-player-credit').textContent='Prod. by '+track.producer;
        button('play').innerHTML=icon(playing?'pause':'play');button('play').setAttribute('aria-label',playing?'Pause':'Play');
        grid.querySelectorAll('.track-card').forEach(card=>{
          const selected=card.dataset.src===track.audio;
          card.classList.toggle('bm-selected',selected);
          const b=card.querySelector('.square-play');if(b){b.innerHTML=icon(selected&&playing?'pause':'play');b.setAttribute('aria-label',(selected&&playing?'Pause ':card.dataset.src?'Play ':'Watch ')+(card.dataset.title||'Ancient of Days'));}
        });
        seek.value=i>=0&&audio.duration?Math.round(audio.currentTime/audio.duration*1000):0;
        times[0].textContent=i>=0?format(audio.currentTime):'0:00';times[1].textContent=i>=0?format(audio.duration):'0:00';
      };
      function animate(){
        frame=0;
        if(audio.paused||audio.ended||reduced.matches||!analyser){bars.forEach(b=>b.style.transform='scaleY(.22)');return;}
        analyser.getByteFrequencyData(spectrum);
        const hz=context.sampleRate/analyser.fftSize;
        const bands=[[45,120],[120,300],[300,900],[900,2800],[2800,8500]];
        bands.forEach(([lo,hi],i)=>{let sum=0,n=0;for(let k=Math.max(1,Math.floor(lo/hz));k<Math.min(spectrum.length,Math.ceil(hi/hz));k++){sum+=spectrum[k];n++;}const target=Math.min(1,Math.pow((sum/Math.max(n,1))/255,1.5)*1.5);levels[i]+=(target-levels[i])*(target>levels[i] ? .58 : .20);bars[i].style.transform='scaleY('+(.12+.88*levels[i])+')';});
        frame=requestAnimationFrame(animate);
      }
      const beginSpectrum=()=>{
        if(reduced.matches)return;
        try{
          if(!context){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;context=new AC();analyser=context.createAnalyser();analyser.fftSize=2048;analyser.smoothingTimeConstant=.65;analyser.minDecibels=-85;analyser.maxDecibels=-15;spectrum=new Uint8Array(analyser.frequencyBinCount);const source=context.createMediaElementSource(audio);source.connect(analyser);analyser.connect(context.destination);}
          context.resume().catch(()=>{});if(!frame)frame=requestAnimationFrame(animate);
        }catch(e){status.textContent='Audio visualizer unavailable on this browser.';}
      };
      const stopSpectrum=()=>{if(frame)cancelAnimationFrame(frame);frame=0;levels.fill(0);bars.forEach(b=>b.style.transform='scaleY(.22)');};
      const nextIndex=(direction)=>shuffle&&tracks.length>1?(chosen+1+Math.floor(Math.random()*(tracks.length-1)))%tracks.length:(chosen+direction+tracks.length)%tracks.length;
      const choose=(index)=>{chosen=index;beginSpectrum();if(actual()===index&&!audio.paused){audio.currentTime=0;}else playIndex(index);sync();};
      player.addEventListener('click',e=>{
        const action=e.target.closest('[data-bm-control]')?.dataset.bmControl;
        if(action==='play'){beginSpectrum();if(actual()===chosen&&!audio.paused)audio.pause();else if(actual()===chosen)audio.play().catch(()=>{status.textContent='Tap play again to listen.';});else choose(chosen);}
        if(action==='next'||action==='prev')choose(nextIndex(action==='next'?1:-1));
        if(action==='shuffle'){shuffle=!shuffle;button(action).setAttribute('aria-pressed',String(shuffle));}
        if(action==='repeat'){repeat=!repeat;audio.loop=repeat;button(action).setAttribute('aria-pressed',String(repeat));}
        sync();
      });
      button('shuffle').setAttribute('aria-pressed','false');button('repeat').setAttribute('aria-pressed','false');
      grid.addEventListener('click',e=>{if(e.target.closest('.track-card[data-src] .square-play'))beginSpectrum();},true);
      document.getElementById('miniPlay')?.addEventListener('click',beginSpectrum,true);
      seek.addEventListener('input',()=>{if(actual()>=0&&Number.isFinite(audio.duration))audio.currentTime=audio.duration*Number(seek.value)/1000;});
      player.querySelector('.bm-player-share').addEventListener('click',async()=>{const track=tracks[chosen];const url=new URL(location.href);url.search='';url.hash='music';url.searchParams.set('track',track.id);try{if(navigator.share)await navigator.share({title:track.title+' — Bible & Mic',url:url.href});else{await navigator.clipboard.writeText(url.href);status.textContent='Link copied.';}}catch(e){if(e.name!=='AbortError')window.prompt('Copy this song link:',url.href);}});
      ['play','playing','pause','ended','loadedmetadata','durationchange','emptied'].forEach(name=>audio.addEventListener(name,sync));
      audio.addEventListener('timeupdate',()=>{if(Number.isFinite(audio.duration)&&audio.duration){seek.value=Math.round(audio.currentTime/audio.duration*1000);times[0].textContent=format(audio.currentTime);times[1].textContent=format(audio.duration);}});
      audio.addEventListener('playing',()=>{if(context&&!frame&&!reduced.matches)frame=requestAnimationFrame(animate);});
      audio.addEventListener('error',()=>{stopSpectrum();status.textContent='This song could not load. Please try again.';});
      audio.addEventListener('pause',stopSpectrum);audio.addEventListener('ended',stopSpectrum);
      // Existing auto-next handler delegates here to respect the player controls.
      audio.bmNext=()=>{if(!repeat){if(shuffle||chosen<tracks.length-1)choose(nextIndex(1));}};
      if('mediaSession' in navigator){try{navigator.mediaSession.setActionHandler('nexttrack',()=>choose(nextIndex(1)));navigator.mediaSession.setActionHandler('previoustrack',()=>choose(nextIndex(-1)));}catch(_){}}
      const shared=new URL(location.href).searchParams.get('track');const sharedIndex=tracks.findIndex(t=>t.id===shared);if(sharedIndex>=0)chosen=sharedIndex;
      sync();
    }

    if (miniTitle) miniTitle.setAttribute('aria-live', 'polite');
  }).catch(() => {});
})();
