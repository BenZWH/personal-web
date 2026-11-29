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
  const path=routePath();
  const active=path==='/work'||path.startsWith('/projects/')?'work':path==='/experience'?'experience':'about';
  return `<header class="site-header wrap"><a class="brand" href="${basePath}" data-home><span class="brand-mark" aria-hidden="true"></span><span class="brand-name">${escape(data.profile.name || 'Personal Web')}</span><small>WORK, LEARNING & IDEAS</small></a><nav class="nav" aria-label="主导航">${[['about','','About'],['work','work/','作品'],['experience','experience/','经历']].map(([key,route,label])=>`<a href="${basePath}${route}" data-nav ${active===key?'aria-current="page"':''}>${label}</a>`).join('')}</nav></header>`;
}
function footer() {
  return `<footer class="site-footer wrap"><span>BEN ZHONG · PERSONAL WEBSITE</span><a class="text-link" href="${basePath}#contact" data-nav>联系</a><button class="motion-toggle text-link" aria-pressed="${reduceMotion}" data-motion>减少动态效果${reduceMotion ? ' · 已开启' : ''}</button></footer>`;
}
function careerSection() {
  if (!data.career.length) return '';
  return `<section class="career" id="career" aria-labelledby="career-heading"><div class="experience-section-heading"><div><p class="eyebrow">CAREER</p><h2 id="career-heading">职业经历</h2></div><p>从量化研究到 AI 风险策略。</p></div><div class="career-list">${data.career.map(c=>`<article class="career-item" id="experience-${escape(c.id)}"><div class="career-brand"><img src="${basePath}assets/${c.id === 'ant-group' ? 'ant-group' : 'sinolink'}.png" alt="${escape(c.company)} Logo" width="${c.id==='ant-group'?256:420}" height="${c.id==='ant-group'?80:122}" loading="lazy"><span>${escape(c.english)}</span></div><div class="career-body"><div class="career-top"><div><h3>${escape(c.company)}</h3><p class="career-role">${escape(c.role)}</p><p class="career-team">${escape(c.team)}</p></div><p class="career-date">${escape(c.period)}<span>${escape(c.location)}</span></p></div><p class="career-summary">${escape(c.summary)}</p><ul class="career-tags" aria-label="${escape(c.company)}工作方向">${c.tags.map(t=>`<li>${escape(t)}</li>`).join('')}</ul></div></article>`).join('')}</div></section>`;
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
function pageHeading(eyebrow,title,description) {
  return `<div class="page-heading"><p class="eyebrow">${eyebrow}</p><div><h1 class="page-title">${title}</h1><p>${description}</p></div></div>`;
}
function home() {
  const p=data.profile;
  document.title=`About · ${p.name || 'Personal Web'}`;
  app.innerHTML=`${header()}<main id="main" class="wrap page-enter"><section class="hero home-hero" aria-labelledby="home-title"><div><p class="eyebrow">ABOUT · ${escape(p.name || 'PERSONAL WEB')}</p><h1 id="home-title">${escape(p.headline)}</h1></div><div class="hero-aside"><p>${escape(p.role)}</p><p class="home-intro">${escape(p.about || '')}</p><div class="home-actions"><a class="round-link" href="${basePath}work/" data-nav>浏览作品</a><a class="round-link" href="${basePath}experience/" data-nav>了解经历</a></div></div></section><section class="about personal-statement" id="about" aria-labelledby="about-heading"><div><p class="eyebrow">PERSONAL STATEMENT</p><h2 id="about-heading">关于我的思考</h2></div><div class="about-copy">${p.bio ? `<p class="statement-body">${escape(p.bio).replace(/\n/g,'<br>')}</p>`:'<h3>保持好奇，<br>在实践里继续学习。</h3><p>从金融工程到 AI，我希望把学习、研究与真实问题连接起来。完整的个人陈述正在整理。</p>'}</div></section><section class="contact" id="contact" aria-labelledby="contact-heading"><div><div class="contact-label">CONTACT</div><h2 id="contact-heading">下一段对话，从这里开始。</h2><p>${p.email?'关于研究、作品，或一次新的交流。':'可以在 GitHub 找到我的公开项目与更新。'}</p></div><div class="contact-links">${p.email?`<a class="text-link" href="mailto:${escape(p.email)}">${escape(p.email)}</a>`:''}<a class="text-link" href="https://github.com/BenZWH" target="_blank" rel="noopener noreferrer">GitHub · BenZWH<span class="sr-only">（新标签页）</span></a></div></section></main>${footer()}`;
}
function work() {
  currentFilter=history.state?.context?.filter || categories[slugs.indexOf(new URL(location.href).searchParams.get('type') || '')] || '全部';
  const filtered=data.projects.filter(p=>currentFilter==='全部'||p.category===currentFilter);
  document.title=`作品 · ${data.profile.name || 'Personal Web'}`;
  app.innerHTML=`${header()}<main id="main" class="wrap page-enter">${pageHeading('SELECTED WORK','想法的不同形状。','界面探索、视觉实验，以及其中的问题与取舍。')}<section id="work" aria-labelledby="work-heading"><div class="section-top"><h2 id="work-heading">作品选集 <span>SELECTED WORK</span></h2><div class="filters" role="group" aria-label="按作品类型筛选">${categories.map(c=>`<button class="filter" data-filter="${c}" aria-pressed="${c===currentFilter}">${c}</button>`).join('')}</div></div><p class="work-note">${data.projects.some(p=>p.isExample)?'以下作品包含结构与交互示例，不代表真实项目经历。':'作品与探索，持续整理中。'}</p><p class="return-notice" role="status">${history.state?.returned?'已回到刚才的位置，继续浏览。':''}</p><div class="projects" id="project-list">${filtered.length?filtered.map(card).join(''):'<p class="empty">这个分类还没有作品。</p>'}</div></section></main>${footer()}`;
}
function academicsSection() {
  const a=data.academics;if(!a)return '';
  const e=a.education,r=a.research;
  return `<section id="academics" class="academics" aria-labelledby="academics-heading"><div class="experience-section-heading"><div><p class="eyebrow">ACADEMICS</p><h2 id="academics-heading">教育与研究</h2></div><p>从课堂里的方法，走向开放的问题。</p></div><article class="academic-row education-row"><div class="academic-label">EDUCATION<span>教育背景</span></div><div><div class="career-top"><div><h3>${escape(e.school)}</h3><p class="academic-english">${escape(e.english)}</p><p class="career-role">${escape(e.degree)}</p><p class="career-team">${escape(e.minor)}</p></div><p class="career-date">${escape(e.period)}<span>${escape(e.location)}</span></p></div><p class="career-summary">${escape(e.summary)}</p></div></article><article class="academic-row research-row"><div class="academic-label">RESEARCH<span>研究经历</span></div><div><div class="career-top"><div><h3>${escape(r.title)}</h3><p class="career-role">${escape(r.subtitle)}</p><p class="career-team">${escape(r.role)}</p></div><p class="career-date">${escape(r.period)}<span>${escape(r.venue)}</span></p></div><p class="career-summary">${escape(r.summary)}</p><div class="academic-links"><a class="text-link" href="${escape(r.paperUrl)}" target="_blank" rel="noopener noreferrer">阅读论文<span class="sr-only">（新标签页）</span></a><a class="text-link" href="${escape(r.projectUrl)}" target="_blank" rel="noopener noreferrer">项目主页<span class="sr-only">（新标签页）</span></a></div></div></article><div class="research-interests"><p class="eyebrow">RESEARCH INTERESTS</p><div>${a.interests.map(t=>`<span>${escape(t)}</span>`).join('')}</div></div></section>`;
}
function experience() {
  document.title=`经历 · ${data.profile.name || 'Personal Web'}`;
  app.innerHTML=`${header()}<main id="main" class="wrap page-enter">${pageHeading('EXPERIENCE','在学习与实践之间。','职业经历与学术探索，两条互相连接的路径。')}<nav class="experience-index" aria-label="经历页内导航"><a href="#career">Career <span>职业经历</span></a><a href="#academics">Academics <span>教育与研究</span></a></nav>${careerSection()}${academicsSection()}</main>${footer()}`;
}
function detail(id) {
  const p = data.projects.find(p => p.id === id);
  if (!p) { app.innerHTML = `${header()}<main id="main" class="wrap empty"><h1>这件作品还不在这里。</h1><p>地址可能已变更，可以回到选集继续浏览。</p><a class="round-link" href="${basePath}work/#work" data-return>浏览作品选集</a></main>${footer()}`; return; }
  visited.add(p.id);
  try { sessionStorage.setItem('personal-web-visited', JSON.stringify([...visited])); } catch {}
  const next = data.projects[(data.projects.indexOf(p) + 1) % data.projects.length];
  document.title = `${p.title} · ${data.profile.name || 'Personal Web'}`;
  const context = history.state?.fromWork;
  app.innerHTML = `${header()}<main id="main" class="wrap page-enter"><div class="detail-bar"><a href="${basePath}work/#work" data-return>${context ? '返回作品 · 保留浏览位置' : '浏览全部作品'}</a><span>${escape(p.category)}${p.isExample ? ' / 示例项目' : ''}</span></div><section class="detail-title"><div><p class="eyebrow">${escape(p.label)}</p><h1 tabindex="-1" id="project-title">${escape(p.title)}</h1><p class="subtitle">${escape(p.subtitle)}</p></div><aside>${p.isExample ? '此页为结构与交互示例，不是个人真实项目。内容与图形均可替换。' : '项目说明与设计思考。图形为示意，可在后续替换为项目素材。'}</aside></section>${art(p,true)}<div class="detail-content"><section class="detail-row"><h2>项目概览 / CONTEXT</h2><p>${escape(p.intro)}</p></section><section class="detail-row"><h2>从一个问题开始</h2><p class="question">${escape(p.question)}</p></section><section class="detail-row"><h2>选择与取舍 / DECISION</h2><p>${escape(p.decision)}</p></section><section class="detail-row"><h2>继续生长 / REFLECTION</h2><p>${escape(p.reflection)}</p></section></div><div class="detail-end"><div><small>${context ? '回到来时的筛选与位置' : '从作品概览继续探索'}</small><a href="${basePath}work/#work" data-return>${context ? '返回作品选集' : '浏览全部作品'}</a></div>${data.projects.length > 1 ? `<div><small>继续阅读${next.isExample ? ' · 示例' : ''}</small><a href="${basePath}projects/${escape(next.id)}/" data-next>${escape(next.title)}</a></div>` : ''}</div></main>${footer()}`;
}
function capture() {
  if (routePath() !== '/work') return;
  const context={filter:currentFilter,scroll:window.scrollY,focus:document.activeElement?.id || ''};
  history.replaceState({...history.state,context},'',location.href);
  return context;
}
function render({restore=false,focus=false}={}) {
  if (routePath().startsWith('/projects/')) detail(decodeURIComponent(routePath().split('/')[2]));
  else if (routePath() === '/work') work();
  else if (routePath() === '/experience') experience();
  else home();
  {
    if (restore && routePath() === '/work' && history.state?.context) {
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
  if (history.state?.fromWork) { history.back(); }
  else navigate('/work/#work');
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
    navigate(link.getAttribute('href'),{state:{fromWork:true,context:ctx}});
  } else if(link.hasAttribute('data-return')) {e.preventDefault();returnHome();}
  else if(link.hasAttribute('data-next')){e.preventDefault();navigate(link.getAttribute('href'),{replace:true,state:history.state || {}});}
  else if(link.hasAttribute('data-home')){e.preventDefault();navigate('/');}
  else if(link.hasAttribute('data-nav')){e.preventDefault();if(link.getAttribute('href')===basePath+'work/' && history.state?.fromWork)returnHome();else navigate(link.getAttribute('href'));}
  else if(link.dataset.section && routePath()!=='/'){e.preventDefault();navigate(link.getAttribute('href'));}
});
window.addEventListener('popstate',()=>render({restore:true,focus:true}));
window.addEventListener('pagehide',capture);
async function init(){
  if (routePath() === '/edit') history.replaceState({},'',basePath);
  if (routePath() === '/' && ['#work','#career','#academics'].includes(location.hash)) {
    const route=location.hash==='#work'?'work/':'experience/';
    history.replaceState({},'',basePath+route+location.search+location.hash);
  }
  try{
    const response=await fetch(basePath + 'content.json' + (document.querySelector('meta[name="personal-web-content-version"]')?.content ? '?v='+document.querySelector('meta[name="personal-web-content-version"]').content : '')); if(!response.ok)throw new Error('无法读取内容文件');
    fileData=validate(await response.json());data=fileData;
    render({restore:true});
  }catch(e){app.innerHTML=`<main id="main" class="wrap empty"><h1>内容还没有准备好。</h1><p>${escape(e.message)}。请检查 content.json，再刷新页面。</p></main>`;}
}
init();
