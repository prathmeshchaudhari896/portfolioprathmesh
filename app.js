(function(){
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(pointer: fine)').matches;
  var EMAIL = 'prathmeshchaudhary896@gmail.com';
  function $(id){ return document.getElementById(id); }

  function copyText(text, btn, label){
    var done = function(){ btn.textContent = 'Copied'; setTimeout(function(){ btn.textContent = label; }, 1800); };
    var fail = function(){ btn.textContent = 'Select & copy'; setTimeout(function(){ btn.textContent = label; }, 1800); };
    try { navigator.clipboard.writeText(text).then(done, fail); } catch(e){ fail(); }
  }

  /* nav: mobile menu, active link, progress, back to top */
  var menu = $('menu-btn'), links = $('links');
  menu.addEventListener('click', function(){ var o = links.classList.toggle('open'); menu.setAttribute('aria-expanded', String(o)); });
  links.addEventListener('click', function(e){ if (e.target.tagName === 'A'){ links.classList.remove('open'); menu.setAttribute('aria-expanded','false'); } });
  var navA = Array.prototype.slice.call(links.querySelectorAll('a'));
  var secs = navA.map(function(a){ return document.querySelector(a.getAttribute('href')); });
  var scrollFrame = 0;
  function onScroll(){
    if (scrollFrame) return;
    scrollFrame = requestAnimationFrame(function(){
      scrollFrame = 0;
      var y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
      var idx = 0;
      secs.forEach(function(s, i){ if (s && s.getBoundingClientRect().top < innerHeight*.35) idx = i; });
      $('progress').style.transform = 'scaleX(' + (max > 0 ? y/max : 0) + ')';
      $('top-btn').classList.toggle('show', y > innerHeight*.8);
      navA.forEach(function(a, i){ a.classList.toggle('on', i === idx); });
    });
  }
  addEventListener('scroll', onScroll, {passive:true}); onScroll();
  $('top-btn').addEventListener('click', function(){ scrollTo({top:0, behavior: reduce ? 'auto' : 'smooth'}); });

  /* cursor glow */
  if (fine && !reduce){
    var glow = $('glow');
    addEventListener('pointermove', function(e){ glow.style.opacity = '1'; glow.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)'; }, {passive:true});
  }

  /* typed roles */
  var roles = ['Full-Stack Developer','MERN Stack Developer','React Developer','Competitive Programmer'];
  if (!reduce){
    var ri = 0, ci = roles[0].length, del = true, tEl = $('typed');
    setTimeout(function tick(){
      var w = roles[ri];
      if (del){ ci--; if (ci <= 0){ del = false; ri = (ri+1)%roles.length; } }
      else { ci++; if (ci >= roles[ri].length){ del = true; tEl.textContent = roles[ri]; return setTimeout(tick, 1800); } }
      tEl.textContent = roles[ri].slice(0, Math.max(ci,0));
      setTimeout(tick, del ? 40 : 75);
    }, 2200);
  }

  /* count-up stats */
  if (!reduce){
    document.querySelectorAll('[data-count]').forEach(function(el){
      var to = parseFloat(el.dataset.count), dec = +(el.dataset.dec||0), suf = el.dataset.suffix||'', t0 = performance.now();
      (function step(now){
        var p = Math.min((now - t0)/1400, 1), e = 1 - Math.pow(1-p, 3);
        el.textContent = (to*e).toFixed(dec) + suf;
        if (p < 1) requestAnimationFrame(step);
      })(t0);
    });
  }

  /* hero email */
  $('hero-mail').addEventListener('click', function(){
    var n = $('hero-mail-note');
    try { navigator.clipboard.writeText(EMAIL).then(function(){ n.textContent = 'Email copied'; setTimeout(function(){ n.textContent = EMAIL; }, 1800); }, function(){}); } catch(e){}
  });
  $('copy-mail').addEventListener('click', function(){ copyText(EMAIL, this, 'Copy'); });

  /* skills */
  var SK = [
    ['React.js','fe','Re','#149ECA','Frontend library'],['JavaScript','fe lang','JS','#C9A400','ES6+'],['HTML5','fe','H5','#E2522B','Semantic markup'],['CSS3','fe','C3','#2F6FE0','Responsive layouts'],
    ['Redux','fe','Rx','#7650C1','State management'],['Node.js','be','No','#3C873A','Runtime'],['Express.js','be','Ex','#4B5563','REST APIs'],['JWT & bcrypt','be','Jw','#B03A6F','Auth & security'],
    ['MongoDB','db','Mg','#13AA52','NoSQL database'],['Mongoose','db','Ms','#880000','ODM'],['MySQL','db','SQL','#00758F','Relational DB'],
    ['Java','lang','Jv','#E76F00','OOP · DSA'],['C','lang','C','#5C6BC0','Fundamentals'],
    ['Git','tools','Gt','#F05032','Version control'],['GitHub','tools','GH','#24292F','Collaboration'],['VS Code','tools','VS','#007ACC','Editor'],['CodeChef','tools','CC','#5B4638','Competitive coding'],['HackerRank','tools','HR','#1BA94C','Problem solving']
  ];
  var grid = $('skills-grid');
  SK.forEach(function(s){
    var d = document.createElement('div'); d.className = 'card skill tilt'; d.dataset.cat = s[1]; d.setAttribute('data-tilt','');
    var mk = document.createElement('span'); mk.className = 'mk'; mk.style.background = s[3]; mk.textContent = s[2];
    var b = document.createElement('b'); b.textContent = s[0];
    var sm = document.createElement('small'); sm.textContent = s[4];
    d.appendChild(mk); d.appendChild(b); d.appendChild(sm); grid.appendChild(d);
  });
  document.querySelectorAll('.tab').forEach(function(t){
    t.addEventListener('click', function(){
      document.querySelectorAll('.tab').forEach(function(x){ x.setAttribute('aria-pressed', String(x === t)); });
      var f = t.dataset.f;
      grid.querySelectorAll('.skill').forEach(function(el){ el.classList.toggle('dim', f !== 'all' && el.dataset.cat.split(' ').indexOf(f) < 0); });
    });
  });

  /* projects */
  var PR = [
    {name:'TaskFlow', type:'MERN · Productivity', c1:'#2B3A8C', c2:'#4E6BFF', ui:'kan',
     desc:'A task and team management app for creating, assigning and tracking work, with role-based access for team leads and members.',
     list:['JWT-based authentication with role-based access and RESTful APIs to create, assign and track tasks.','MongoDB schema for users, projects and tasks, with CRUD operations through Express.js and Mongoose.','Responsive React front end with protected routes, real-time status updates, and filter and search.'],
     tags:['MongoDB','Express','React','Node.js','JWT']},
    {name:'ShopEase', type:'MERN · E-commerce', c1:'#8A4B00', c2:'#F5A524', ui:'shop',
     desc:'A full-stack online store with product listings, category filters, a shopping cart and a complete checkout flow.',
     list:['Product listings, category filters, shopping cart and order checkout flow.','Secure sign-in and authorization with JWT and bcrypt, plus REST APIs for products, cart and orders.','State managed with React Context and Redux, with Axios for client-server communication.'],
     tags:['MongoDB','Express','React','Node.js','Redux','Axios']},
    {name:'Smart Crop Advisor', type:'Web app · AgriTech', c1:'#0F5C3A', c2:'#34A86F', ui:'crop',
     desc:'A web app that recommends crops and builds a care schedule from soil type, climate and seasonal patterns.',
     list:['Recommends suitable crops based on soil type, climate and seasonal patterns.','Generates a planting, watering and harvesting schedule for the chosen crop.','Lightweight build in plain HTML, CSS and JavaScript.'],
     tags:['HTML','CSS','JavaScript']}
  ];
  var UI = {
    kan:'<div class="kan"><div><span class="a"></span><span></span><span></span></div><div><span class="a"></span><span></span></div><div><span></span><span class="a"></span><span></span><span></span></div></div>',
    shop:'<div class="shop"><div></div><div></div><div></div><div></div><div></div><div></div></div>',
    crop:'<div class="cropui"><div class="f"><span></span><span></span><span></span><span></span></div><div class="s"><i style="width:40%"></i><i style="width:85%"></i><i style="width:60%;margin-left:30%"></i></div></div>'
  };
  var pg = $('proj-grid');
  PR.forEach(function(p, i){
    var a = document.createElement('article'); a.className = 'card proj tilt'; a.setAttribute('data-tilt','');
    a.innerHTML = '<div class="shot" style="--c1:' + p.c1 + ';--c2:' + p.c2 + '"><div class="screen"><div class="sbar"><i></i><i></i><i></i></div>' + UI[p.ui] + '</div></div>' +
      '<div class="proj-body"><div class="proj-top"><span class="ptype"></span></div><h3></h3><p></p><div class="tags"></div>' +
      '<div class="proj-actions"><button class="btn sm primary" type="button">View details</button><a class="btn sm" href="#contact">Discuss</a></div></div>';
    a.querySelector('.ptype').textContent = p.type;
    a.querySelector('h3').textContent = p.name;
    a.querySelector('p').textContent = p.desc;
    var tg = a.querySelector('.tags');
    p.tags.forEach(function(t){ var s = document.createElement('span'); s.className = 'tag'; s.textContent = t; tg.appendChild(s); });
    a.querySelector('button').addEventListener('click', function(){ openModal(i, this); });
    a.querySelector('a').addEventListener('click', function(){ prefill(p.name); });
    pg.appendChild(a);
  });
  var modal = $('modal'), lastFocus = null, curP = 0;
  function openModal(i, from){
    var p = PR[i]; curP = i; lastFocus = from;
    $('m-type').textContent = p.type; $('m-title').textContent = p.name; $('m-desc').textContent = p.desc;
    var ul = $('m-list'); ul.innerHTML = ''; p.list.forEach(function(t){ var li = document.createElement('li'); li.textContent = t; ul.appendChild(li); });
    var tg = $('m-tags'); tg.innerHTML = ''; p.tags.forEach(function(t){ var s = document.createElement('span'); s.className = 'tag'; s.textContent = t; tg.appendChild(s); });
    modal.hidden = false; $('m-close').focus();
  }
  function closeModal(){ modal.hidden = true; if (lastFocus) lastFocus.focus(); }
  $('m-close').addEventListener('click', closeModal);
  modal.addEventListener('click', function(e){ if (e.target === modal) closeModal(); });
  addEventListener('keydown', function(e){ if (e.key === 'Escape' && !modal.hidden) closeModal(); });
  $('m-ask').addEventListener('click', function(){ modal.hidden = true; prefill(PR[curP].name); });
  function prefill(name){
    $('t3').checked = false; $('t1').checked = true;
    var m = $('f-msg'); if (!m.value.trim()) m.value = 'Hi Prathmesh, I came across ' + name + ' on your portfolio and would like to talk about ';
  }

  /* 3D tilt on cards */
  if (fine && !reduce){
    document.addEventListener('pointermove', function(e){
      var el = e.target.closest && e.target.closest('[data-tilt]'); if (!el) return;
      var r = el.getBoundingClientRect(), px = (e.clientX - r.left)/r.width - .5, py = (e.clientY - r.top)/r.height - .5;
      el.style.transform = 'perspective(900px) rotateX(' + (-py*7).toFixed(2) + 'deg) rotateY(' + (px*9).toFixed(2) + 'deg) translateY(-3px)';
    });
    document.addEventListener('pointerout', function(e){
      var el = e.target.closest && e.target.closest('[data-tilt]'); if (el && !el.contains(e.relatedTarget)) el.style.transform = '';
    });
    var slotEl = $('portrait-slot'), por = $('portrait');
    $('home').addEventListener('pointermove', function(e){
      var r = slotEl.getBoundingClientRect(), px = (e.clientX - r.left)/r.width - .5, py = (e.clientY - r.top)/r.height - .5;
      por.style.transform = 'rotateY(' + (px*14).toFixed(2) + 'deg) rotateX(' + (-py*10).toFixed(2) + 'deg)';
    });
    $('home').addEventListener('pointerleave', function(){ por.style.transform = ''; });
  }

  /* ---------- hero 3D: particle field + skill orbits around the portrait ---------- */
  if (!window.THREE) return;
  var T = THREE, hero = $('home'), canvas = $('gl'), slot = $('portrait-slot'), renderer;
  try { renderer = new T.WebGLRenderer({canvas:canvas, antialias:true, alpha:true}); } catch(e){ return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio||1, 2)); renderer.setClearColor(0, 0);
  var scene = new T.Scene(), camera = new T.PerspectiveCamera(40, 1, .1, 200);
  camera.position.z = 22;
  function css(v){ return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); }
  var accent = new T.Color(css('--accent') || '#F5A524'), cool = new T.Color(css('--cool') || '#6EA8FF'), inkC = new T.Color(css('--sky') || '#5AA9FF');

  /* particle network */
  var N = 90, P = new Float32Array(N*3), V = [];
  for (var i = 0; i < N; i++){ P[i*3] = (Math.random()-.5)*44; P[i*3+1] = (Math.random()-.5)*26; P[i*3+2] = (Math.random()-.5)*8 - 4; V.push([(Math.random()-.5)*.6, (Math.random()-.5)*.6]); }
  var pg2 = new T.BufferGeometry(); pg2.setAttribute('position', new T.BufferAttribute(P, 3));
  var pmat = new T.PointsMaterial({color: cool, size: .16, transparent: true, opacity: .9});
  scene.add(new T.Points(pg2, pmat));
  var MAXL = 400, LP = new Float32Array(MAXL*6), lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(LP, 3));
  var lmat = new T.LineBasicMaterial({color: cool, transparent: true, opacity: .14});
  var lines = new T.LineSegments(lg, lmat); scene.add(lines);

  /* orbit system */
  var world = new T.Group(); scene.add(world);
  var orbits = [
    {r:5.2, tilt:[1.25,.15,.3], speed:.22, color:accent, items:['React','Node.js','MongoDB','Express']},
    {r:6.6, tilt:[1.45,-.5,-.35], speed:-.15, color:cool, items:['JavaScript','Java','Redux']},
    {r:8.0, tilt:[1.1,.6,.5], speed:.1, color:inkC, items:['Git','MySQL','JWT']}
  ];
  var nodes = [], lbl = $('labels');
  orbits.forEach(function(o, oi){
    var piv = new T.Group(); piv.rotation.set(o.tilt[0], o.tilt[1], o.tilt[2]); world.add(piv);
    var pts = []; for (var k = 0; k <= 180; k++){ var a = k/180*Math.PI*2; pts.push(new T.Vector3(Math.cos(a)*o.r, Math.sin(a)*o.r, 0)); }
    piv.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({color:o.color, transparent:true, opacity:.28})));
    o.sp = new T.Group(); piv.add(o.sp);
    o.items.forEach(function(name, k){
      var a = k/o.items.length*Math.PI*2 + oi*.8;
      var m = new T.Mesh(new T.SphereGeometry(.18, 16, 16), new T.MeshBasicMaterial({color:o.color}));
      m.position.set(Math.cos(a)*o.r, Math.sin(a)*o.r, 0); o.sp.add(m);
      
    });
  });

  var W = 1, H = 1, vw = 1, vh = 1;
  function layout(){
    W = hero.clientWidth; H = hero.clientHeight;
    renderer.setSize(W, H, false); camera.aspect = W/H; camera.updateProjectionMatrix();
    vh = 2*Math.tan(camera.fov*Math.PI/360)*camera.position.z; vw = vh*camera.aspect;
    var hr = hero.getBoundingClientRect(), sr = slot.getBoundingClientRect();
    var cx = (sr.left - hr.left + sr.width/2)/W, cy = (sr.top - hr.top + sr.height*.55)/H;
    world.position.set((cx-.5)*vw, -(cy-.5)*vh, 0);
    world.scale.setScalar(Math.max(.4, Math.min(sr.width, sr.height)/H*vh/16.5));
  }
  var mx = 0, my = 0, sx = 0, sy = 0;
  hero.addEventListener('pointermove', function(e){ var r = hero.getBoundingClientRect(); mx = (e.clientX - r.left)/r.width*2-1; my = (e.clientY - r.top)/r.height*2-1; }, {passive:true});

  var v = new T.Vector3(), wp = new T.Vector3();
  function render(dt){
    sx += (mx - sx)*.05; sy += (my - sy)*.05;
    for (var i = 0; i < N; i++){
      P[i*3] += V[i][0]*dt; P[i*3+1] += V[i][1]*dt;
      if (Math.abs(P[i*3]) > 22) V[i][0] *= -1;
      if (Math.abs(P[i*3+1]) > 13) V[i][1] *= -1;
    }
    pg2.attributes.position.needsUpdate = true;
    var c = 0, mxW = sx*vw/2, myW = -sy*vh/2;
    for (var a = 0; a < N && c < MAXL; a++){
      for (var b = a+1; b < N && c < MAXL; b++){
        var dx = P[a*3]-P[b*3], dy = P[a*3+1]-P[b*3+1];
        if (dx*dx + dy*dy < 16){ LP.set([P[a*3],P[a*3+1],P[a*3+2],P[b*3],P[b*3+1],P[b*3+2]], c*6); c++; }
      }
    }
    lg.setDrawRange(0, c*2); lg.attributes.position.needsUpdate = true;
    world.rotation.y = sx*.3; world.rotation.x = sy*.18;
    orbits.forEach(function(o){ o.sp.rotation.z += dt*o.speed; });
    scene.rotation.y = sx*.04;
    renderer.render(scene, camera);
    world.getWorldPosition(wp);
    for (var n = 0; n < nodes.length; n++){
      var nd = nodes[n]; nd.m.getWorldPosition(v);
      var behind = v.z < wp.z; v.project(camera);
      nd.el.style.transform = 'translate(' + ((v.x*.5+.5)*W).toFixed(1) + 'px,' + ((-v.y*.5+.5)*H).toFixed(1) + 'px) translate(-50%,-150%)';
      nd.el.style.opacity = behind ? '.3' : '1';
      nd.el.style.zIndex = behind ? '1' : '5';
    }
  }
  /* labels behind the portrait sit under it, in front sit above it */
  lbl.style.zIndex = 'auto';
  if ('ResizeObserver' in window) new ResizeObserver(layout).observe(hero);
  addEventListener('resize', layout); layout();
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', function(){
    accent.set(css('--accent')); cool.set(css('--cool')); inkC.set(css('--sky'));
  });
  var visible = !('IntersectionObserver' in window), animationFrame = 0, last = 0;
  function loop(now){
    animationFrame = 0;
    if (!visible) return;
    var dt = Math.min((now-last)/1000, .05); last = now;
    render(dt);
    animationFrame = requestAnimationFrame(loop);
  }
  function setVisible(nextVisible){
    visible = nextVisible;
    if (reduce){ if (visible) render(0); return; }
    if (visible && !animationFrame){ last = performance.now(); animationFrame = requestAnimationFrame(loop); }
    else if (!visible && animationFrame){ cancelAnimationFrame(animationFrame); animationFrame = 0; }
  }
  if ('IntersectionObserver' in window){
    new IntersectionObserver(function(es){ setVisible(es[0].isIntersecting); }).observe(hero);
  } else {
    setVisible(true);
  }
  if (reduce && visible) render(0);
  else if (!reduce && visible) setVisible(true);
})();
