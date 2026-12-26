(function(){
'use strict';
var META = window.DSA_META, BYID = {};
META.forEach(function(m, i){ m.idx = i; BYID[m.id] = m; });
var loaded = {}, waiting = {};
var main = document.querySelector('main .wrap');
var side = document.querySelector('.side');
function store(k, v){ try{ if(v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); }catch(e){ return null; } }

/* ---------- 讲义按需加载（file:// 下用 script 标签） ---------- */
window.DSA_LOAD = function(id, html){
  var pane = document.getElementById('pane-' + id);
  pane.innerHTML = html + pager(id);
  loaded[id] = true;
  enhance(pane);
  (waiting[id] || []).forEach(function(f){ f(); }); delete waiting[id];
};
function load(id, cb){
  if(loaded[id]){ cb && cb(); return; }
  (waiting[id] = waiting[id] || []).push(cb || function(){});
  if(waiting[id].length > 1) return;
  var s = document.createElement('script'); s.src = 'data/' + id + '.js'; document.body.appendChild(s);
}
function loadAll(cb){
  var n = META.length;
  META.forEach(function(m){ load(m.id, function(){ if(--n === 0) cb(); }); });
}
function pager(id){
  var m = BYID[id], pv = META[m.idx - 1], nx = META[m.idx + 1], h = '<nav class="pager">';
  if(pv) h += '<a class="pv" href="#' + pv.id + '"><small>← 上一篇</small>' + pv.short + '</a>';
  if(nx) h += '<a class="nx" href="#' + nx.id + '"><small>下一篇 →</small>' + nx.short + '</a>';
  return h + '</nav>';
}

/* ---------- 正文增强：答案开关、复制、灯箱 ---------- */
var answersHidden = false;
function enhance(pane){
  if(answersHidden) pane.querySelectorAll('details.answer').forEach(function(d){ d.open = false; });
  pane.querySelectorAll('button.copy').forEach(function(b){
    b.onclick = function(){
      var t = b.parentNode.querySelector('pre').innerText;
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function(){
        b.textContent = '已复制'; setTimeout(function(){ b.textContent = '复制'; }, 1200);
      }, function(){
        var ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select();
        try{ document.execCommand('copy'); b.textContent = '已复制'; }catch(e){}
        ta.remove(); setTimeout(function(){ b.textContent = '复制'; }, 1200);
      });
    };
  });
  pane.querySelectorAll('.fig img').forEach(function(img){
    img.onclick = function(){ lbImg.src = img.src; lb.classList.add('show'); };
  });
}
var lb = document.createElement('div'); lb.className = 'lb';
var lbImg = document.createElement('img'); lb.appendChild(lbImg); document.body.appendChild(lb);
lb.onclick = function(){ lb.classList.remove('show'); };

var tog = document.getElementById('tog');
tog.onclick = function(){
  answersHidden = !answersHidden;
  document.querySelectorAll('details.answer').forEach(function(d){ d.open = !answersHidden; });
  tog.textContent = answersHidden ? '显示全部解答' : '隐藏解答（自测）';
};

/* ---------- 侧栏目录 ---------- */
function buildToc(m){
  var nav = document.querySelector('.pagetoc[data-doc="' + m.id + '"]');
  if(nav.dataset.built) return nav; nav.dataset.built = 1;
  var h = '', open = false;
  m.toc.forEach(function(t, i){
    if(t[0] === 1){
      if(open) h += '</div></div>';
      var hasSub = m.toc[i + 1] && m.toc[i + 1][0] === 2;
      h += '<div class="toc-node"><div class="row"><button class="toc-tog' + (hasSub ? '' : ' empty') + '" aria-label="展开"></button>' +
           '<a class="l1" data-sec="' + t[1] + '" href="#' + m.id + '/' + t[1] + '">' + t[2] + '</a></div><div class="sub">';
      open = true;
    } else if(t[0] === 2){
      h += '<a class="l2" data-sec="' + t[1] + '" href="#' + m.id + '/' + t[1] + '">' + t[2] + '</a>';
    }
  });
  if(open) h += '</div></div>';
  nav.innerHTML = h;
  nav.querySelectorAll('.toc-tog').forEach(function(b){
    b.onclick = function(){ var n = b.parentNode.parentNode; n.classList.toggle('open'); if(n.classList.contains('open')) delete n.dataset.userClosed; else n.dataset.userClosed = 1; };
  });
  nav.querySelectorAll('a[data-sec]').forEach(function(a){
    a.onclick = function(e){
      if(decodeURIComponent(location.hash) === a.getAttribute('href')){
        e.preventDefault(); route();
      }
    };
  });
  return nav;
}
var curDoc = null;
function setCurrent(id){
  document.querySelectorAll('.doc-link').forEach(function(a){ a.classList.toggle('cur', a.dataset.doc === id); });
  document.querySelectorAll('.pagetoc').forEach(function(n){ n.classList.toggle('show', n.dataset.doc === id); });
  document.querySelectorAll('.doc-pane').forEach(function(p){ p.classList.toggle('active', p.id === 'pane-' + id); });
  if(id !== 'home'){ buildToc(BYID[id]); }
  curDoc = id;
  document.title = id === 'home' ? 'DSA 复习讲义' : BYID[id].short + ' · DSA 复习讲义';
}
function spy(){
  if(!curDoc || curDoc === 'home') return;
  var nav = document.querySelector('.pagetoc.show'); if(!nav) return;
  var links = nav.querySelectorAll('a[data-sec]'), y = 90, cur = null;
  for(var i = 0; i < links.length; i++){
    var el = document.getElementById(links[i].dataset.sec);
    if(el && el.getBoundingClientRect().top <= y) cur = links[i];
  }
  links.forEach(function(a){ a.classList.toggle('on', a === cur); });
  if(cur){
    var node = cur.closest('.toc-node');
    if(node && !node.classList.contains('open') && !node.dataset.userClosed){
      nav.querySelectorAll('.toc-node.open').forEach(function(n){ if(n !== node) n.classList.remove('open'); });
      node.classList.add('open');
    }
    var r = cur.getBoundingClientRect(), sr = side.getBoundingClientRect();
    if(r.top < sr.top + 80 || r.bottom > sr.bottom - 20) side.scrollTop += r.top - sr.top - sr.height / 3;
    store('dsa_last', curDoc + '/' + cur.dataset.sec);
  }
}
var spyT = null;
addEventListener('scroll', function(){ if(spyT) return; spyT = setTimeout(function(){ spyT = null; spy(); }, 80); }, {passive: true});

/* ---------- 路由 ---------- */
function flash(el){ el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
var jumpToken = 0;
function jumpTo(el){
  var tok = ++jumpToken, imgs = [];
  var go = function(){ if(tok === jumpToken) el.scrollIntoView(); };
  var cleanup = function(){
    removeEventListener('wheel', cancel);
    removeEventListener('touchstart', cancel);
    removeEventListener('pointerdown', cancel);
    removeEventListener('keydown', cancel);
    imgs.forEach(function(img){ img.removeEventListener('load', go); });
    imgs = [];
  };
  var cancel = function(){ if(tok === jumpToken) jumpToken++; cleanup(); };
  addEventListener('wheel', cancel, {passive: true, once: true});
  addEventListener('touchstart', cancel, {passive: true, once: true});
  addEventListener('pointerdown', cancel, {passive: true, once: true});
  addEventListener('keydown', cancel, {passive: true, once: true});
  go(); flash(el);
  var pane = el.closest('.doc-pane');
  if(pane){
    pane.querySelectorAll('img').forEach(function(img){
      if(!img.complete && (img.compareDocumentPosition(el) & 4)){
        imgs.push(img);
        img.addEventListener('load', go, {once: true});
      }
    });
  }
  setTimeout(function(){ go(); cancel(); }, 450);
}
function route(){
  var h = decodeURIComponent(location.hash.slice(1)) || 'home';
  var parts = h.split('/'), id = parts[0], sec = parts[1];
  if(id !== 'home' && !BYID[id]) id = 'home';
  document.body.classList.remove('nav-open');
  setCurrent(id);
  if(id === 'home'){ scrollTo(0, 0); renderResume(); return; }
  load(id, function(){
    if(sec){
      var el = document.getElementById(sec);
      if(el){ jumpTo(el); }
    } else scrollTo(0, 0);
    spy();
  });
}
addEventListener('hashchange', route);

function renderResume(){
  var r = document.getElementById('resume'), last = store('dsa_last');
  if(!r || !last) return;
  var id = last.split('/')[0]; if(!BYID[id]) return;
  var t = ''; BYID[id].toc.forEach(function(x){ if(x[1] === last.split('/')[1]) t = x[3]; });
  r.innerHTML = '<a class="resume" href="#' + last + '">继续阅读：' + BYID[id].short + (t ? ' · ' + t : '') + '</a>';
}

/* ---------- 搜索 ---------- */
var input = document.querySelector('.search'), hits = document.querySelector('.hits'), mode = 'title';
document.querySelectorAll('.search-modes button').forEach(function(b){
  b.onclick = function(){
    document.querySelectorAll('.search-modes button').forEach(function(x){ x.classList.toggle('active', x === b); });
    mode = b.dataset.mode; doSearch(); input.focus();
  };
});
function esc(s){ return s.replace(/[&<>]/g, function(c){ return {'&': '&amp;', '<': '&lt;', '>': '&gt;'}[c]; }); }
function mark(s, q){
  var i = s.toLowerCase().indexOf(q.toLowerCase());
  if(i < 0) return esc(s);
  return esc(s.slice(0, i)) + '<mark>' + esc(s.slice(i, i + q.length)) + '</mark>' + esc(s.slice(i + q.length));
}
var blocks = null;
function indexBlocks(){
  blocks = [];
  META.forEach(function(m){
    var pane = document.getElementById('pane-' + m.id), sec = '', secT = '';
    pane.querySelectorAll('h2,h3,h4,.doc-body p,.doc-body li,.doc-body tr,.doc-body pre,.doc-body figcaption,.box-title,summary,.cover dd').forEach(function(el){
      if(/^H[234]$/.test(el.tagName)){ sec = el.id; secT = el.textContent.replace(/#$/, ''); }
      if(el.closest('.pager')) return;
      var text;
      if(el.tagName === 'TR') text = [].map.call(el.children, function(c){ return c.textContent; }).join(' ｜ ');
      else text = el.textContent;
      if(/^H[234]$/.test(el.tagName)) text = secT;
      blocks.push({doc: m.id, sec: sec, secT: secT, el: el, text: text.replace(/\s+/g, ' ')});
    });
  });
}
function doSearch(){
  var q = input.value.trim();
  if(!q){ hits.innerHTML = ''; return; }
  var out = [], ql = q.toLowerCase();
  if(mode === 'title'){
    META.forEach(function(m){
      m.toc.forEach(function(t){
        if(t[3].toLowerCase().indexOf(ql) >= 0 && out.length < 80)
          out.push('<a href="#' + m.id + '/' + t[1] + '">' + mark(t[3], q) + '<small>' + m.short + '</small></a>');
      });
    });
    hits.innerHTML = out.join('') || '<div class="none">没有匹配的标题；可切换到「搜正文」。</div>';
  } else {
    hits.innerHTML = '<div class="none">正在载入全部讲义……</div>';
    loadAll(function(){
      if(!blocks) indexBlocks();
      var n = 0;
      blocks.forEach(function(b, bi){
        var i = b.text.toLowerCase().indexOf(ql);
        if(i < 0) return;
        n++;
        if(out.length >= 120) return;
        var s = Math.max(0, i - 24), snip = (s > 0 ? '…' : '') + b.text.slice(s, i + q.length + 40) + '…';
        out.push('<a href="#" data-bi="' + bi + '">' + mark(snip, q) + '<small>' + BYID[b.doc].short + (b.secT ? ' · ' + esc(b.secT) : '') + '</small></a>');
      });
      hits.innerHTML = (n ? '<div class="none">共 ' + n + ' 处' + (n > 120 ? '（显示前 120 处）' : '') + '</div>' : '') +
        (out.join('') || '<div class="none">正文中没有找到。</div>');
      hits.querySelectorAll('a[data-bi]').forEach(function(a){
        a.onclick = function(e){
          e.preventDefault();
          var b = blocks[+a.dataset.bi];
          hits.querySelectorAll('a.sel').forEach(function(x){ x.classList.remove('sel'); });
          a.classList.add('sel');
          if(location.hash.slice(1).split('/')[0] !== b.doc) history.replaceState(null, '', '#' + b.doc + (b.sec ? '/' + b.sec : ''));
          setCurrent(b.doc);
          var d = b.el.closest('details'); if(d) d.open = true;
          var fl = b.el.tagName === 'TR' ? b.el : b.el;
          b.el.scrollIntoView({block: 'center'}); flash(b.el);
          document.body.classList.remove('nav-open');
          spy();
        };
      });
    });
  }
}
var st = null;
input.addEventListener('input', function(){ clearTimeout(st); st = setTimeout(doSearch, mode === 'title' ? 60 : 250); });
input.addEventListener('keydown', function(e){
  if(e.key === 'Enter'){ var a = hits.querySelector('a'); if(a) a.click(); }
  if(e.key === 'Escape'){ input.value = ''; doSearch(); input.blur(); }
});
addEventListener('keydown', function(e){
  if((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k'){ e.preventDefault(); input.focus(); input.select(); }
  else if(e.key === '/' && document.activeElement !== input){ e.preventDefault(); input.focus(); }
  else if(e.key === 'Escape') lb.classList.remove('show');
});

/* ---------- 侧栏收起 ---------- */
var rail = document.querySelector('.rail');
if(store('dsa_collapsed') === '1') document.body.classList.add('collapsed');
rail.onclick = function(){
  document.body.classList.toggle('collapsed');
  store('dsa_collapsed', document.body.classList.contains('collapsed') ? '1' : '0');
};
document.querySelector('.menu').onclick = function(){ document.body.classList.toggle('nav-open'); };
main.addEventListener('click', function(){ document.body.classList.remove('nav-open'); });

route();
})();
