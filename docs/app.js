const app = document.querySelector('#app');
const announce = document.querySelector('#announcement');
const hosted = document.querySelector('meta[name="personal-web-mode"]')?.content === 'hosted';
const basePath = document.querySelector('meta[name="personal-web-base"]')?.content || '/';
function routePath() {
  const raw = location.pathname;
  const relative = basePath === '/' ? raw : (raw.startsWith(basePath) ? '/' + raw.slice(basePath.length) : raw);
  return relative.replace(/\/+$/, '') || '/';
}
const categories = ['全部', '界面探索', '视觉实验'];
const slugs = ['', 'interface', 'visual'];
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeRead = key => { try { return JSON.parse(sessionStorage.getItem(key) || 'null'); } catch { return null; } };
let data, fileData;
let reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
try { reduceMotion ||= localStorage.getItem('personal-web-reduce-motion') === 'true'; } catch {}
document.documentElement.classList.toggle('reduce-motion', reduceMotion);
let currentFilter = '全部';
let visited = new Set(safeRead('personal-web-visited') || []);
history.scrollRestoration = 'manual';
function validate(value) {
  if (!value || !value.profile || !Array.isArray(value.projects)) throw new Error('内容需要 profile 和 projects。');
  for (const k of ['name','role','bio','email','headline']) if (typeof value.profile[k] !== 'string') throw new Error(`个人资料的 ${k} 需要是文字。`);
  if (value.profile.email && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value.profile.email)) throw new Error('请填写有效邮箱，或将邮箱留空。');
  value.career ??= structuredClone(fileData?.career || []);
  if (!Array.isArray(value.career)) throw new Error('Career 需要是经历列表。');
  const careerIds = new Set();
  value.career.forEach(c => {
    if (!/^[a-z0-9-]+$/.test(c.id) || careerIds.has(c.id)) throw new Error('经历 id 需要唯一。');
    careerIds.add(c.id);
    for (const key of ['company','english','role','team','period','location','summary']) if (typeof c[key] !== 'string') throw new Error('经历字段需要是文字。');
    if (!Array.isArray(c.highlights) || c.highlights.some(h=>typeof h!=='string') || !Array.isArray(c.tags) || c.tags.some(t=>typeof t!=='string')) throw new Error('工作内容和标签需要是文字列表。');
  });
  const ids = new Set();
  value.projects.forEach(p => {
    if (!p.id || !/^[a-z0-9-]+$/.test(p.id) || ids.has(p.id)) throw new Error('项目 id 必须唯一，使用小写英文、数字或短横线。');
    ids.add(p.id);
    for (const k of ['title','subtitle','label','intro','question','decision','reflection']) if (typeof p[k] !== 'string') throw new Error(`项目的 ${k} 需要是文字。`);
    if (!categories.slice(1).includes(p.category) || !['reading','map','poster'].includes(p.visual) || typeof p.isExample !== 'boolean') throw new Error('项目分类、图形或示例标记无效。');
  });
  return value;
}
function header() {
  return `<header class="site-header wrap"><a class="brand" href="${basePath}" data-home><span class="brand-mark" aria-hidden="true"></span><span class="brand-name">${escape(data.profile.name || 'Personal Web')}</span><small>AN OPEN COLLECTION</small></a><nav class="nav" aria-label="主导航"><a href="${basePath}#career" data-section="career">经历</a><a href="${basePath}#work" data-section="work">作品</a><a href="${basePath}#about" data-section="about">关于</a><a href="${basePath}#contact" data-section="contact">联系</a></nav></header>`;
}
function footer() {
  return `<footer class="site-footer wrap"><span>PERSONAL WEB · ${hosted ? '线上示例版' : '本地预览'}</span><button class="motion-toggle text-link" aria-pressed="${reduceMotion}" data-motion>减少动态效果${reduceMotion ? ' · 已开启' : ''}</button></footer>`;
}
function careerSection() {
  if (!data.career.length) return '';
  return `<section class="career" id="career" aria-labelledby="career-heading"><div class="career-intro"><div><p class="eyebrow">CAREER</p><h2 id="career-heading">在真实问题里，<br>把想法落地。</h2></div><p>从量化研究到 AI 风险策略，<br>用数据理解问题，用系统改进体验。</p></div><div class="career-list">${data.career.map(c=>`<article class="career-item" id="experience-${escape(c.id)}"><div class="career-brand"><img src="${basePath}assets/${c.id === 'ant-group' ? 'ant-group' : 'sinolink'}.png" alt="${escape(c.company)} Logo" width="${c.id==='ant-group'?256:420}" height="${c.id==='ant-group'?80:122}" loading="lazy"><span>${escape(c.english)}</span></div><div class="career-body"><div class="career-top"><div><h3>${escape(c.company)}</h3><p class="career-role">${escape(c.role)}</p><p class="career-team">${escape(c.team)}</p></div><p class="career-date">${escape(c.period)}<span>${escape(c.location)}</span></p></div><p class="career-summary">${escape(c.summary)}</p><ul class="career-tags" aria-label="${escape(c.company)}工作方向">${c.tags.map(t=>`<li>${escape(t)}</li>`).join('')}</ul><ul class="career-highlights">${c.highlights.map(h=>`<li>${escape(h)}</li>`).join('')}</ul></div></article>`).join('')}</div></section>`;
}
function art(p, detail = false) {
  const contents = {
    reading:`<div class="reading-line"></div><div class="composition reading-object"><span class="tiny">A SPACE TO READ</span><span class="book-title">留白<br>之间</span><span class="book-foot">Less, but closer.</span></div>`,
    map:`<div class="map-grid"></div><svg class="composition map-svg" viewBox="0 0 600 450" fill="none" aria-hidden="true"><path d="M-60 330C90 365 95 100 230 105S285 370 430 320 465 75 660 120" stroke="#b5c991" stroke-width="65"/><path d="M100 320C215 340 126 150 264 160S252 300 376 255 410 120 493 145" stroke="#f7f8df" stroke-width="18" stroke-linecap="round"/><path d="M100 320C215 340 126 150 264 160S252 300 376 255 410 120 493 145" stroke="#3c563b" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="2 8"/><circle cx="100" cy="320" r="9" fill="#3c563b"/><circle cx="493" cy="145" r="10" fill="#eb684a" stroke="#f8f8e9" stroke-width="4"/><circle cx="264" cy="160" r="6" fill="#3c563b"/></svg><span class="map-label">在途中，慢一点。</span><span class="map-note">TAKE THE LONG WAY.</span>`,
    poster:`<div class="composition poster-composition">${'<i></i>'.repeat(9)}</div><span class="poster-word">form, again.</span><span class="poster-small">ONE FORM.<br>MANY POSSIBILITIES.</span>`
  };
  return `<div class="art art-${escape(p.visual)} ${detail ? 'detail-art' : ''}" role="img" aria-label="${escape(p.title)}：${p.isExample ? '示例图形' : '示意图形'}"><span class="art-corner">${escape(p.label)}</span>${contents[p.visual]}<span class="art-bottom">${p.isExample ? 'DEMONSTRATION · 示例图形' : 'CONCEPT VISUAL · 示意图形'}</span></div>`;
}
function card(p) {
  return `<a class="project-card" id="card-${escape(p.id)}" href="${basePath}projects/${escape(p.id)}/" data-project="${escape(p.id)}">${art(p)}<div class="card-meta"><div><h3>${escape(p.title)}</h3><p>${escape(p.subtitle)}</p></div><div class="card-action"><span>${escape(p.category)} ${p.isExample ? '<span class="badge">示例</span>' : ''}</span><span class="view">查看项目</span>${visited.has(p.id) ? '<span class="visited">已浏览</span>' : ''}</div></div></a>`;
}
function home() {
  currentFilter = history.state?.context?.filter || categories[slugs.indexOf(new URL(location.href).searchParams.get('type') || '')] || '全部';
  const p = data.profile;
  const filtered = data.projects.filter(p => currentFilter === '全部' || p.category === currentFilter);
  document.title = `${p.name || 'Personal Web'} · 作品与思考`;
  app.innerHTML = `${header()}<main id="main" class="wrap page-enter"><section class="hero"><div><p class="eyebrow">A PERSONAL SPACE FOR WORK & IDEAS</p><h1>${escape(p.headline || '想法，\n有了形状。')}</h1></div><div class="hero-aside"><p>${escape(p.role || '一些探索，一些尝试。')}<br>${p.name ? escape(p.name) + '的作品与思考，在这里慢慢展开。' : '一个关于作品与思考的个人空间，等待填入真实的你。'}</p><p class="small-note">${data.projects.some(p => p.isExample) ? '当前作品含交互示例，不代表真实项目经历。' : '作品集 · 持续整理中'}</p><a class="round-link" href="#work">开始浏览</a></div></section>${careerSection()}<section id="work" aria-labelledby="work-heading"><div class="section-top"><h2 id="work-heading">作品选集 <span>SELECTED WORK</span></h2><div class="filters" role="group" aria-label="按作品类型筛选">${categories.map(c => `<button class="filter" data-filter="${c}" aria-pressed="${c === currentFilter}">${c}</button>`).join('')}</div></div><p class="return-notice" role="status">${history.state?.returned ? '已回到刚才的位置，继续浏览。' : ''}</p><div class="projects" id="project-list">${filtered.length ? filtered.map(card).join('') : '<p class="empty">这个分类还没有作品。</p>'}</div></section><section class="about" id="about" aria-labelledby="about-heading"><h2 id="about-heading">关于 / ABOUT</h2><div class="about-copy"><h3>${escape(p.bio || '留一点空间，\n给真实的自己。').replace(/\n/g,'<br>')}</h3>${!p.bio ? '<p>个人陈述正在整理。职业经历已在 Career 中单独呈现，这里留给更完整的个人表达。</p>' : ''}<div class="profile-meta"><span>${p.name ? escape(p.name) : '姓名 · 待补充'}</span><span>${p.role ? escape(p.role) : '身份与履历 · 待补充'}</span></div></div></section><section class="contact" id="contact" aria-labelledby="contact-heading"><div><div class="contact-label">LET’S TALK</div><h2 id="contact-heading">下一段对话，从这里开始。</h2><p>${p.email ? '关于作品、想法，或一次新的交流。' : '联系方式等待补充。准备好后，这里会成为真实的联系入口。'}</p></div>${p.email ? `<a class="contact-placeholder text-link" href="mailto:${escape(p.email)}">${escape(p.email)}</a>` : '<span class="contact-placeholder">邮箱 · 待填写</span>'}</section></main>${footer()}`;
}
function detail(id) {
  const p = data.projects.find(p => p.id === id);
  if (!p) { app.innerHTML = `${header()}<main id="main" class="wrap empty"><h1>这件作品还不在这里。</h1><p>地址可能已变更，可以回到选集继续浏览。</p><a class="round-link" href="${basePath}#work" data-return>浏览作品选集</a></main>${footer()}`; return; }
  visited.add(p.id);
  try { sessionStorage.setItem('personal-web-visited', JSON.stringify([...visited])); } catch {}
  const next = data.projects[(data.projects.indexOf(p) + 1) % data.projects.length];
  document.title = `${p.title} · ${data.profile.name || 'Personal Web'}`;
  const context = history.state?.fromHome;
  app.innerHTML = `${header()}<main id="main" class="wrap page-enter"><div class="detail-bar"><a href="${basePath}#work" data-return>${context ? '返回作品 · 保留浏览位置' : '浏览全部作品'}</a><span>${escape(p.category)}${p.isExample ? ' / 示例项目' : ''}</span></div><section class="detail-title"><div><p class="eyebrow">${escape(p.label)}</p><h1 tabindex="-1" id="project-title">${escape(p.title)}</h1><p class="subtitle">${escape(p.subtitle)}</p></div><aside>${p.isExample ? '此页为结构与交互示例，不是个人真实项目。内容与图形均可替换。' : '项目说明与设计思考。图形为示意，可在后续替换为项目素材。'}</aside></section>${art(p,true)}<div class="detail-content"><section class="detail-row"><h2>项目概览 / CONTEXT</h2><p>${escape(p.intro)}</p></section><section class="detail-row"><h2>从一个问题开始</h2><p class="question">${escape(p.question)}</p></section><section class="detail-row"><h2>选择与取舍 / DECISION</h2><p>${escape(p.decision)}</p></section><section class="detail-row"><h2>继续生长 / REFLECTION</h2><p>${escape(p.reflection)}</p></section></div><div class="detail-end"><div><small>${context ? '回到来时的筛选与位置' : '从作品概览继续探索'}</small><a href="${basePath}#work" data-return>${context ? '返回作品选集' : '浏览全部作品'}</a></div>${data.projects.length > 1 ? `<div><small>继续阅读${next.isExample ? ' · 示例' : ''}</small><a href="${basePath}projects/${escape(next.id)}/" data-next>${escape(next.title)}</a></div>` : ''}</div></main>${footer()}`;
}
function capture() {
  if (routePath() !== '/') return;
  const context={filter:currentFilter,scroll:window.scrollY,focus:document.activeElement?.id || ''};
  history.replaceState({...history.state,context},'',location.href);
  return context;
}
function render({restore=false,focus=false}={}) {
  if (routePath().startsWith('/projects/')) detail(decodeURIComponent(routePath().split('/')[2]));
  else home();
  {
    if (restore && routePath() === '/' && history.state?.context) {
      const ctx=history.state.context;
      document.getElementById(ctx.focus)?.focus({preventScroll:true});
      window.scrollTo({top:ctx.scroll,behavior:'instant'});
      announce.textContent='已返回作品选集，筛选和浏览位置已保留。';
    } else if (location.hash) { document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView({behavior:'instant'}); }
    else { window.scrollTo({top:0,behavior:'instant'}); if(focus) { const target=document.querySelector('#project-title') || document.querySelector('#main'); target.tabIndex=-1;target.focus({preventScroll:true}); } }
  }
}
function navigate(url,opts={}) {
  if (url.startsWith('/') && basePath !== '/' && !url.startsWith(basePath)) url = basePath + url.slice(1);
  capture();
  history[opts.replace?'replaceState':'pushState'](opts.state || {},'',url);
  render({focus:true});
}
function returnHome() {
  if (history.state?.fromHome) { history.back(); }
  else navigate('/#work');
}
app.addEventListener('click', e => {
  const motion=e.target.closest('[data-motion]');
  if (motion) {
    reduceMotion = !reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.documentElement.classList.toggle('reduce-motion', reduceMotion);
    try { localStorage.setItem('personal-web-reduce-motion', String(reduceMotion)); } catch {}
    motion.setAttribute('aria-pressed',String(reduceMotion)); motion.textContent='减少动态效果'+(reduceMotion?' · 已开启':'');
    announce.textContent=reduceMotion?'减少动态效果已开启。':'已使用默认动态效果。'; return;
  }
  const filter=e.target.closest('[data-filter]');
  if(filter){
    const y=window.scrollY; currentFilter=filter.dataset.filter;
    const url=new URL(location.href); const slug=slugs[categories.indexOf(currentFilter)];
    if(slug) url.searchParams.set('type',slug); else url.searchParams.delete('type');
    history.replaceState({context:{filter:currentFilter,scroll:y,focus:''}},'',url);
    const list=document.querySelector('#project-list');
    list.innerHTML=data.projects.filter(p=>currentFilter==='全部'||p.category===currentFilter).map(card).join('') || '<p class="empty">这个分类还没有作品。</p>';
    document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===filter)));
    announce.textContent=`${currentFilter}，${list.querySelectorAll('.project-card').length} 件作品。`;
    return;
  }
  const link=e.target.closest('a');
  if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  if(link.hasAttribute('data-project')){
    e.preventDefault(); const ctx=capture(); ctx.focus=link.id;
    history.replaceState({context:ctx,returned:true},'',location.href);
    navigate(link.getAttribute('href'),{state:{fromHome:true,context:ctx}});
  } else if(link.hasAttribute('data-return')) {e.preventDefault();returnHome();}
  else if(link.hasAttribute('data-next')){e.preventDefault();navigate(link.getAttribute('href'),{replace:true,state:history.state || {}});}
  else if(link.hasAttribute('data-home')){e.preventDefault();if(history.state?.fromHome)returnHome();else navigate('/');}
  else if(link.hasAttribute('data-nav')){e.preventDefault();navigate(link.getAttribute('href'));}
  else if(link.dataset.section && routePath()!=='/'){e.preventDefault();navigate(link.getAttribute('href'));}
});
window.addEventListener('popstate',()=>render({restore:true,focus:true}));
window.addEventListener('pagehide',capture);
async function init(){
  if (routePath() === '/edit') history.replaceState({},'',basePath);
  try{
    const response=await fetch(basePath + 'content.json'); if(!response.ok)throw new Error('无法读取内容文件');
    fileData=validate(await response.json());data=fileData;
    render({restore:true});
  }catch(e){app.innerHTML=`<main id="main" class="wrap empty"><h1>内容还没有准备好。</h1><p>${escape(e.message)}。请检查 content.json，再刷新页面。</p></main>`;}
}
init();
