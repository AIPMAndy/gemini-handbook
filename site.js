(()=>{'use strict';
const d=window.GEMINI_GUIDE;
if (!d || !['modules','prompts','paths','day7','days30','faq','resources'].every(k=>Array.isArray(d[k]) && d[k].length)) {
  document.querySelectorAll('#paths,#lessons,#prompts,#bootcamp,#faq,#sources').forEach(section => {
    section.querySelectorAll('input,select,button').forEach(control => { control.disabled = true; });
    const message = document.createElement('div');
    message.className = 'load-note';
    message.setAttribute('role','status');
    message.textContent = '课程资料未能加载。请检查网络连接后刷新页面。';
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'load-retry';
    retry.textContent = '刷新页面';
    retry.addEventListener('click', () => location.reload());
    message.append(retry);
    const heading = section.querySelector('.section-heading,.section-head');
    if (heading) heading.after(message);
    else section.prepend(message);
  });
  return;
}
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cleanUrl=s=>{try{const u=new URL(s,location.href);return ['https:','http:'].includes(u.protocol)?u.href:'#'}catch{return '#'}};
const local={get(k){try{return window.localStorage.getItem(k)}catch{return null}},set(k,v){try{window.localStorage.setItem(k,v);return true}catch{return false}},remove(k){try{window.localStorage.removeItem(k);return true}catch{return false}}};
let toastHandle;function toast(msg){const el=$('toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastHandle);toastHandle=setTimeout(()=>el.classList.remove('show'),2500)}
function promptText(p){return ['【任务目标】'+p.task,'【输入材料】'+p.input+'。材料不足时先提问，不得编造。','【执行要求】先列计划和证据约束；严格依照我实际提供的输入。','【输出格式】'+p.output,'【验收标准】'+p.accept,'【风险边界】'+p.boundary+'。不擅自删除、外发、支付、联网传输敏感资料。','【结果报告】逐项写明「通过 / 失败 / 未验证」，列出需要我人工复核的地方。','','我的材料：','[在此粘贴你有权使用的内容]'].join('\n')}
async function copy(s){if(!s)return;try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(s);toast('已复制到剪贴板 ✓');return}}catch{}const t=document.createElement('textarea');t.value=s;t.style.position='fixed';t.style.opacity='0';document.body.appendChild(t);t.select();let ok=false;try{ok=document.execCommand('copy')}catch{}t.remove();toast(ok?'已复制到剪贴板 ✓':'复制不可用，请手动选择文字')}
function makePath(){const root=$('path-cards');root.innerHTML=d.paths.map((p,i)=>'<button type="button" class="path-card" data-role="path" data-path="'+esc(p.id)+'" aria-pressed="false"><span class="path-number">0'+(i+1)+' / ROUTE</span><strong>'+esc(p.title)+'</strong><small>'+esc(p.subtitle)+'</small><span class="path-days">'+esc(p.days)+' ↗</span></button>').join('');const selected=local.get('gemini-path')||'beginner';setPath(d.paths.some(p=>p.id===selected)?selected:'beginner')}
function setPath(id){const p=d.paths.find(x=>x.id===id)||d.paths[0];document.querySelectorAll('[data-role="path"]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.path===p.id)));const items=p.lessonIds.map(x=>d.modules.find(m=>m.id===x)).filter(Boolean);$('path-result').innerHTML='<div><strong>'+esc(p.title)+' · '+esc(p.days)+'学习路线</strong><p>建议顺序：'+items.map(x=>esc(x.id+' '+x.title)).join(' → ')+'</p></div><a href="#lessons">开始阅读对应章节 ↗</a>';local.set('gemini-path',p.id);}
let lessonGroup='全部';
const groups=['全部',...new Set(d.modules.map(m=>m.group))];
function makeLessonFilters(){$('lesson-filters').innerHTML=groups.map((g,i)=>'<button class="chip" data-role="lesson-filter" data-group="'+esc(g)+'" aria-pressed="'+(i===0)+'" type="button">'+esc(g)+'</button>').join('')}
let lessonCards;
function renderLessons(){
  if(!lessonCards){
    $('lesson-list').innerHTML=d.modules.map(m=>'<details class="lesson" id="lesson-'+esc(m.id)+'"><summary><div class="lesson-meta"><b>'+esc(m.id)+'</b><span>'+esc(m.group)+'</span><span>'+esc(m.level)+'</span><span>'+esc(m.mins)+' MIN</span></div><h3>'+esc(m.title)+'</h3><p class="lesson-goal">'+esc(m.goal)+'</p></summary><div class="lesson-body"><h4>操作步骤 · STEP BY STEP</h4><ol>'+m.steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol><div class="lesson-results"><p><b>动手练习：</b>'+esc(m.exercise)+'</p><p><b>交付文件：</b>'+esc(m.deliverable)+'</p><p><b>验收标准：</b>'+esc(m.acceptance)+'</p></div><p class="lesson-warning">⚠ '+esc(m.warning)+'</p><div class="lesson-source">'+m.sources.map((url,i)=>'<a href="'+esc(cleanUrl(url))+'" target="_blank" rel="noopener noreferrer">原始资料 '+(i+1)+' ↗</a>').join('')+'</div></div></details>').join('');
    lessonCards=[...$('lesson-list').querySelectorAll('.lesson')];
  }
  const q=$('lesson-search').value.trim().toLocaleLowerCase();
  let visible=0;
  lessonCards.forEach((card,i)=>{
    const m=d.modules[i];
    const match=(lessonGroup==='全部'||m.group===lessonGroup)&&[m.title,m.id,m.goal,m.group,m.exercise,m.deliverable,m.steps.join(' ')].join(' ').toLocaleLowerCase().includes(q);
    card.hidden=!match;if(match)visible++;
  });
  $('lesson-empty').hidden=visible!==0;
  $('lesson-count').textContent=visible+' / '+d.modules.length+' 章';
  $('lesson-reset').hidden=!q&&lessonGroup==='全部';
}
function setLessonGroup(group){lessonGroup=group;document.querySelectorAll('[data-role="lesson-filter"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.group===group)));renderLessons()}
const cats=['all',...new Set(d.prompts.map(p=>p.category))];
function makePromptFilters(){$('prompt-category').innerHTML=cats.map(c=>'<option value="'+esc(c)+'">'+(c==='all'?'全部场景':esc(c))+'</option>').join('')}
let promptCards;
function renderPrompts(){
  if(!promptCards){
    $('prompt-grid').innerHTML=d.prompts.map(p=>'<article class="prompt-card"><div class="prompt-meta"><b>'+esc(p.id)+'</b><i>'+esc(p.category)+'</i></div><h3>'+esc(p.title)+'</h3><p>'+esc(p.task)+'</p><div class="output-note"><b>输出</b> '+esc(p.output)+'</div><button type="button" data-role="copy-prompt" data-prompt="'+esc(p.id)+'" aria-label="复制完整任务协议 ↗ · '+esc(p.title)+'">复制完整任务协议 ↗</button></article>').join('');
    promptCards=[...$('prompt-grid').querySelectorAll('.prompt-card')];
  }
  const q=$('prompt-search').value.trim().toLocaleLowerCase(),c=$('prompt-category').value;
  let visible=0;
  promptCards.forEach((card,i)=>{
    const p=d.prompts[i];
    const match=(c==='all'||p.category===c)&&[p.id,p.title,p.category,p.task,p.input,p.output].join(' ').toLocaleLowerCase().includes(q);
    card.hidden=!match;if(match)visible++;
  });
  $('prompt-count').textContent=visible+' / '+d.prompts.length+' 份';
  $('prompt-empty').hidden=visible!==0;$('prompt-reset').hidden=!q&&c==='all';
}
const progressKey='gemini-7-day-v1';
let progress=[],undoProgress=null,readIssue='';
try {
  const parsed=JSON.parse(window.localStorage.getItem(progressKey)||'[]');
  if(!Array.isArray(parsed))throw Error('invalid progress');
  progress=[...new Set(parsed.filter(x=>Number.isInteger(x)&&x>=0&&x<d.day7.length))].sort((a,b)=>a-b);
  if(progress.length!==parsed.length)readIssue='旧记录包含无效打卡，已忽略无效项。';
}catch{readIssue='无法读取本机旧进度；打卡可能不会保留。'}
const progressMessage=message=>{const el=$('progress-status');el.textContent=message;el.hidden=!message;};
function renderDay7(){$('day7-list').innerHTML=d.day7.map((a,i)=>'<label class="day7"><input type="checkbox" data-day="'+i+'" '+(progress.includes(i)?'checked':'')+'><span><strong>DAY 0'+(i+1)+' · '+esc(a[1])+'</strong><p>'+esc(a[2])+'</p><small>验收：'+esc(a[3])+'</small></span></label>').join('');updateProgress();if(readIssue)progressMessage(readIssue);}
function updateProgress(){
  $('day7-list').querySelectorAll('input[data-day]').forEach(box=>{box.checked=progress.includes(Number(box.dataset.day));});
  const v=Math.round(progress.length/d.day7.length*100);
  $('progress-percent').textContent=v+'%';
  $('progress-meter').setAttribute('aria-valuenow',String(v));
  $('progress-meter').setAttribute('aria-valuetext',progress.length+' / '+d.day7.length+' 天');
  $('progress-bar').style.transform='scaleX('+v/100+')';
  $('reset-progress').disabled=progress.length===0;
  $('undo-progress').hidden=undoProgress===null;
}
function persistProgress(message){const saved=local.set(progressKey,JSON.stringify(progress));progressMessage(saved?message:'本机保存失败；当前进度仅在本次页面有效。');return saved;}
function renderDay30(){
    $('day30-list').innerHTML=d.days30.map(a=>{
      const day='第'+String(a.day).padStart(2,'0')+'天';
      return '<button type="button" data-role="day30" data-day30="'+a.day+'" aria-pressed="'+(a.day===1?'true':'false')+'" aria-label="'+day+' · '+esc(a.title)+'"><b>'+day+'</b></button>';
    }).join('');
    const detail=document.createElement('div');detail.id='day30-detail';detail.className='day30-detail';detail.setAttribute('role','status');$('day30-list').after(detail);setDay30(1)}
function setDay30(day){const a=d.days30.find(x=>x.day===day);if(!a)return;document.querySelectorAll('[data-role="day30"]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.day30)===day)));$('day30-detail').textContent='第 '+day+' 天 · '+a.title+'。建议产物：'+a.artifact+'。完工后记录输入、修改和验收证据。'}
function renderFaq(){$('faq-list').innerHTML=d.faq.map((a,i)=>'<details><summary>'+String(i+1).padStart(2,'0')+' · '+esc(a[0])+'</summary><p>'+esc(a[1])+'</p></details>').join('')}
function renderResources(){$('resource-list').innerHTML=d.resources.map(r=>'<a href="'+esc(cleanUrl(r.url))+'" target="_blank" rel="noopener noreferrer"><span>'+esc(r.type)+' ↗</span><strong>'+esc(r.title)+'</strong></a>').join('')}
document.addEventListener('click',ev=>{const el=ev.target.closest('[data-role],[data-copy]');if(!el)return;
if(el.dataset.copy==='first')copy($('first-prompt').textContent);
if(el.dataset.copy==='wechat')copy(d.wechat);
if(el.dataset.role==='path')setPath(el.dataset.path);
if(el.dataset.role==='lesson-filter')setLessonGroup(el.dataset.group);
if(el.dataset.role==='copy-prompt'){const p=d.prompts.find(x=>x.id===el.dataset.prompt);if(p)copy(promptText(p))}
if(el.dataset.role==='day30')setDay30(Number(el.dataset.day30));
});
$('lesson-search').addEventListener('input',renderLessons);$('prompt-search').addEventListener('input',renderPrompts);$('prompt-category').addEventListener('change',renderPrompts);
$('lesson-reset').addEventListener('click',()=>{$('lesson-search').value='';setLessonGroup('全部');$('lesson-search').focus({preventScroll:true})});
$('prompt-reset').addEventListener('click',()=>{$('prompt-search').value='';$('prompt-category').value='all';renderPrompts();$('prompt-search').focus({preventScroll:true})});
$('day7-list').addEventListener('change',ev=>{
  const box=ev.target.closest('input[data-day]');if(!box)return;const day=Number(box.dataset.day);
  if(!Number.isInteger(day)||day<0||day>=d.day7.length)return;
  undoProgress=null;
  progress=box.checked?[...new Set([...progress,day])]:progress.filter(x=>x!==day);
  progress.sort((a,b)=>a-b);updateProgress();persistProgress('学习进度已保存。');
});
$('reset-progress').addEventListener('click',()=>{
  if(!progress.length||!confirm('清空当前浏览器的 7 天打卡记录？清空后可立即撤销。'))return;
  undoProgress=progress.slice();progress=[];updateProgress();persistProgress('已清空本机打卡，可撤销。');$('undo-progress').focus({preventScroll:true});
});
$('undo-progress').addEventListener('click',()=>{
  if(undoProgress===null)return;
  progress=undoProgress;undoProgress=null;updateProgress();persistProgress('已撤销清空。');$('reset-progress').focus({preventScroll:true});
});
makePath();makeLessonFilters();renderLessons();makePromptFilters();renderPrompts();renderDay7();renderDay30();renderFaq();renderResources();
if(location.hash.startsWith('#lesson-')){const el=document.getElementById(location.hash.slice(1));if(el)el.open=true}
})();

/* Bilingual task reader. The share link only carries the selected public example. */
;(() => {
  'use strict';
  const one = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const root = document.documentElement;
  const langKey = 'gemini-handbook.language';
  const params = new URLSearchParams(location.search);
  let saved = '';
  try { saved = localStorage.getItem(langKey) } catch {}
  const requested = params.get('lang');
  const valid = lang => ['zh', 'en'].includes(lang);
  let english = valid(requested) ? requested === 'en' : valid(saved) ? saved === 'en' :
      !/^zh(?:-|$)/i.test(navigator.language || 'zh');
  const t = (zh, en) => english ? en : zh;
  const current = new Map();
  const pick = (key, options) => {
    const index = options.indexOf(params.get(key));
    return index < 0 ? 0 : index;
  };
  const status = one('.book-pop');
  let delay;
  function say(message) {
    status.textContent = message;
    clearTimeout(delay);
    delay = setTimeout(() => { status.textContent = '' }, 3000);
  }
  const manual = one('.manual-copy');
  async function copy(value, result) {
    try {
      await navigator.clipboard.writeText(value);
      say(result || t('已复制，可直接粘贴','Copied to clipboard'));
    } catch {
      const field = manual.querySelector('textarea');
      field.value = value;
      field.rows = value.length < 50 ? 1 : 5;
      if (!manual.open) manual.showModal();
      field.focus();
      field.select();
    }
  }
  function choose(selector,fn) {
    const items = all(selector);
    return items.map((item,i) => {
      item.addEventListener('click', () => {
        items.forEach((el,j) => el.setAttribute('aria-pressed', String(j===i)));
        fn(i);
      });
      return item;
    });
  }
  const lang = one('.book-lang');
  const menu = one('.book-more');
  const toggle = one('.book-menu');
  function openMenu(show) {
    menu.hidden = !show;
    menu.classList.toggle('open', show);
    toggle.setAttribute('aria-expanded', String(show));
    toggle.querySelector('path').setAttribute('d', show ? 'M5 5l14 14M5 19L19 5' : 'M3 7h18M3 12h18M3 17h18');
    toggle.setAttribute('aria-label',show ? t('关闭菜单','Close menu') : t('打开菜单','Open menu'));
  }
  toggle.addEventListener('click', () => openMenu(menu.hidden));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !menu.hidden) {
      openMenu(false);
      toggle.focus();
    }
  });
  document.addEventListener('click', event => {
    if (!toggle.contains(event.target) && !menu.hidden) openMenu(false);
    const wx = event.target.closest('.book-wechat, [data-copy-wechat], [data-wechat], [data-copy="wechat"], [data-copy="AIPMAndy"], #wechatCopy');
    if (wx) {
      event.preventDefault();
      event.stopImmediatePropagation();
      copy('AIPMAndy', t('已复制微信号 AIPMAndy','WeChat ID copied · AIPMAndy'));
    }
  },true);
  document.addEventListener('focusin', e => {
    if (!menu.hidden && !one('.book-bar').contains(e.target)) openMenu(false);
  });
  matchMedia('(min-width:1024px)').addEventListener('change', () => openMenu(false));
  one('.book-share').addEventListener('click', () => takeaway.share());
  all('[data-lesson-copy]').forEach(button => button.addEventListener('click', () => {
    copy(button.closest('.practice').querySelector('p').innerText);
  }));
  function showTarget(id) {
    const el = document.getElementById(id);
    if (!el) return;
    if (id==='edition' || el.closest('.original-source,.book-end')) root.classList.add('show-source');
    if (el.matches('details')) el.open = true;
    const detail = el.querySelector('details.lesson-detail');
    if (detail) detail.open = true;
    const trigger = el.querySelector('.team-trigger');
    if (trigger?.getAttribute('aria-expanded') === 'false') trigger.click();
  }
  document.addEventListener('click',event => {
    const anchor = event.target.closest('a[href^="#"]');
    if (anchor) showTarget(anchor.hash.slice(1));
  });
  window.addEventListener('hashchange',() => showTarget(location.hash.slice(1)));
  function jumpTo(id) {
    showTarget(id);
    const node = document.getElementById(id);
    if (!node) return;
    if (location.hash !== '#'+id) location.hash = id;
    node.tabIndex = -1;
    node.focus({preventScroll:true});
    node.scrollIntoView({block:'start'});
  }
  const tracks = [
  [
    "study",
    "M05",
    "一份有出处的研究简报",
    "A sourced brief",
    "Deep Research",
    "列出三个待验证的问题，要求每条结论附上原始资料、发布日期和一条反例。先审查研究计划，再开始搜集。",
    "List three questions to investigate. Ask for an original source, publication date and counterexample for each finding. Review the research plan first."
  ],
  [
    "prototype",
    "M04",
    "一个可点击的原型",
    "A clickable prototype",
    "Canvas",
    "用虚构商品做一个单页目录。支持搜索、清空和无结果提示，逐一验证手机与键盘操作，不要发布。",
    "Use fictional products to create a one-page catalog with search, reset and an empty state. Test it on mobile and with a keyboard. Keep it unpublished."
  ],
  [
    "data",
    "M09",
    "一份可复算的报表",
    "A checkable report",
    "CSV",
    "读取我提供的模拟订单表，标出空值和重复行。写明筛选条件、分母和公式，再用三行样本复算结果。",
    "Use the sample order sheet. Flag missing and duplicate rows. Document filters, denominators and formulas, then check the result on three rows."
  ],
  [
    "writing",
    "M08",
    "一篇有依据的文章",
    "A fact-checked article",
    "Gemini",
    "仅用给定材料做文章提纲。每段先列来源和原话，再写草稿。把还需要采访才能确认的内容单列出来。",
    "Outline an article using only the supplied material. Match each section to its source before drafting. List any detail that needs another interview."
  ],
  [
    "code",
    "M13",
    "一次可审查的修改",
    "A reviewable code change",
    "Gemini CLI",
    "只读查看练习项目，找到问题入口和受影响的文件。先交测试计划，获得批准后再改动。汇报差异和运行结果。",
    "Inspect the practice project in read-only mode. Find the entry point and affected files. Propose a test plan and wait for approval before editing. Report changes and results."
  ]
];

  let chosen = pick('goal',tracks.map(row=>row[0]));
  const goals = choose('.goals button', i => {chosen=i;renderTask()});
  function renderTask() {
    const [slug,id,goal,goalEN,toolName,brief,briefEN] = tracks[chosen];
    current.set('goal',slug);
    goals.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===chosen)));
    one('#model-id').textContent = id;
    one('#model-tool').textContent = toolName;
    one('#goal-name').textContent = t(goal,goalEN);
    one('#goal-copy').textContent = t(brief,briefEN);
    one('#goal-go').href = one('#lessons .load-note') ? '#lessons' : '#lesson-' + id;
    one('.spectrum').style.filter = 'hue-rotate(' + chosen*23 + 'deg)';
    takeaway.update();
  }
  one('#goal-go').addEventListener('click', () => {
    if (!one('#lesson-reset').hidden) one('#lesson-reset').click();
  });
  one('#ask-gemini').addEventListener('click', () => copy(one('#goal-copy').textContent));

  // The companion index points to the same roles, chapter IDs and templates as the full edition.
  const entries = [
  [
    "Gemini interfaces",
    "Match a task to the app, AI Studio, CLI or API. Confirm which account and input sources you may use before starting."
  ],
  [
    "Six-part prompt",
    "State the outcome, inputs, scope, format, acceptance criteria and stop conditions. Ask what is missing before drafting."
  ],
  [
    "Long files and images",
    "Extract dates, quotes and figures with page references. Verify an example against the source before drawing conclusions."
  ],
  [
    "Canvas prototype",
    "Build a catalog with fictional products. Include search, an empty state and reset. Test with the keyboard and on a phone."
  ],
  [
    "Deep Research",
    "Write three research questions and an exclusion list. Review the proposed plan and request original sources and counterexamples."
  ],
  [
    "Workspace summary",
    "Use only approved excerpts. Create a dated decision log with conflicting statements flagged. Keep replies in draft form."
  ],
  [
    "NotebookLM study",
    "Turn the reading list into five questions. Cite a source location for each answer and flag unsupported details."
  ],
  [
    "Writing and editing",
    "Match each paragraph of an outline to evidence. Draft a short article and list missing facts that need confirmation."
  ],
  [
    "Spreadsheet audit",
    "Check a sample CSV for units, duplicates and missing rows. Show formulas and verify three rows by hand."
  ],
  [
    "Job application",
    "Match each requirement to a verified work example. Leave gaps explicit and avoid inventing achievements."
  ],
  [
    "Validate demand",
    "Turn the idea into assumptions, interview questions and a small test. Specify what would change your decision."
  ],
  [
    "Reusable skills",
    "Document inputs, steps, output shape and review checks. Try a second example and note where the instructions fail."
  ],
  [
    "Gemini CLI",
    "Inspect the sample project in read-only mode. Identify the relevant files and propose a minimal change and test. Wait for approval before editing."
  ],
  [
    "AI Studio prototype",
    "Prepare fictional inputs and an expected response format. Check invalid inputs and document failure behavior without exposing credentials."
  ],
  [
    "Multimodal review",
    "Describe visible details in an approved clip with timestamps. Separate observations from interpretations."
  ],
  [
    "Client delivery",
    "List the expected files, evidence, review rounds and sign-off owner. Include a sample and leave publication pending."
  ],
  [
    "Privacy",
    "Remove personal details from the sample. List required permissions and inspect the output before sharing."
  ],
  [
    "Practice roadmap",
    "Start with a small task each day. Choose a repeatable workflow for a month-long project and define its success measure."
  ]
];
  const finder = one('#index-search');
  const list = one('#index-results');
  const more = one('#index-more');
  const tally = one('#index-tally');
  let limit = 5;
  function node(tag, text) {
    const element = document.createElement(tag);
    element.textContent = text;
    return element;
  }
  function renderIndex() {
    const query = finder.value.trim().toLowerCase();
    const hits = entries.map(([title,brief],index)=>({title,brief,index})).filter(row =>
      (row.title+' '+row.brief).toLowerCase().includes(query)
    );
    const fragment = document.createDocumentFragment();
    hits.slice(0,limit).forEach(({title,brief,index}) => {
      const detail = document.createElement('details');
      const n = String(index+1).padStart(2,'0');
      const heading = node('summary',title);
      heading.prepend(node('span',n));
      const intro = node('p',brief);
      const action = node('button','Copy exercise');
      action.type='button';
      action.addEventListener('click',() => copy(title+'\n\n'+brief));
      const original = node('a','Full version in Chinese ↗');
      original.href=one('#lessons .load-note') ? '#lessons' : '#lesson-M'+n;
      original.addEventListener('click',()=>{if(!one('#lesson-reset').hidden)one('#lesson-reset').click()});
      detail.append(heading,intro,action,original);
      fragment.append(detail);
    });
    list.replaceChildren(fragment);
    tally.textContent = hits.length ? hits.length + ' of ' + entries.length : 'No matches. Try a shorter term.';
    more.hidden = hits.length <= limit;
    more.textContent = 'Show all '+hits.length;
  }
  finder.addEventListener('input',()=>{limit=5;renderIndex()});
  one('#index-clear').addEventListener('click',()=>{
    finder.value='';
    limit=5;
    renderIndex();
    finder.focus();
  });
  more.addEventListener('click',()=>{
    limit=entries.length;
    renderIndex();
    list.querySelectorAll('summary')[5]?.focus();
  });
  renderIndex();

  // This exercise runs entirely on this page, including feedback and reset.
  const checkForm = one('#practice-check form');
  const result = checkForm.querySelector('.feedback');
  checkForm.addEventListener('submit', event => {
    event.preventDefault();
    const v = Object.fromEntries(new FormData(checkForm));
    const matches = Number(v.raw)===130 && Number(v.final)===115;
    result.textContent = matches ? "Correct. The ten values total 130. Removing the second A3 subtracts 15 and leaves nine orders worth 115." : "Try again. Use the order ID to find the repeated row. Subtract only the second A3 from the total.";
    if (result.getBoundingClientRect().bottom > innerHeight) result.scrollIntoView({block:'nearest'});
  });
  checkForm.addEventListener('input', () => { result.textContent = '' });
  checkForm.addEventListener('reset', () => {
    result.textContent = '';
    checkForm.querySelector('input,select').focus();
  });
  all('.to-index,.end-index,.read-return a').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      link.closest('dialog')?.close();
      jumpTo('field-index');
    });
  });

  // Only public, enumerated examples go into URLs. Notes and checkmarks stay in memory.
  const takeaway=(() => {
    const edition="gemini-handbook";
    const text=selector=>one(selector).textContent.trim();
    const shared=params.get('via')==='example';
    const origin=shared?'example':document.referrer.startsWith('https://aipmandy.github.io/FreeKit/')?'freekit':document.referrer?'referral':'direct';
    const recorded=new Set();
    function metric(name){
      if(recorded.has(name))return;
      recorded.add(name);
      const key='freekit.'+edition+'.'+origin+'.'+name;
      try{sessionStorage.setItem(key,String((Number(sessionStorage.getItem(key))||0)+1))}catch{}
      document.dispatchEvent(new CustomEvent('freekit:handbook',{detail:{edition,origin,name,language:t('zh','en')}}));
    }
    function sampleURL(){
      const address=new URL(one('link[rel="canonical"]').href);
      current.forEach((value,key)=>address.searchParams.set(key,value));
      address.searchParams.set('lang',t('zh','en'));
      address.searchParams.set('via','example');
      address.hash='take-home';
      return address.href;
    }
    function selection(){
      return [text('#model-tool')+' · '+text('#goal-name'),text('#goal-copy')];
    }
    function steps(){
      return [
        t("先写一个可验证的标准，再把示例指令改成自己的任务。", "Set one testable criterion, then adapt the example prompt to your task."),
        [
          t("回到原文查一条关键结论，写明出处、日期和适用范围。", "Check a central claim against the original. Note its source, date and scope."),
          t("用键盘从入口走到结果，再试一次无效输入。", "Use the keyboard from start to result and try an invalid input."),
          t("手算一组数，与原表核对单位、缺失值和去重规则。", "Calculate a sample manually. Check units, missing values and duplicates against the source."),
          t("把事实、引用和个人判断分开，删去无法核实的论断。", "Separate facts, quotations and opinion. Remove claims you cannot substantiate."),
          t("审阅修改范围，用同一测试对比修改前后的结果。", "Review the scope of the change and run the same test before and after.")
        ][chosen],
        t("列出仍无法确认的内容，把下一次需要补的材料写清楚。", "List unresolved items and the evidence you need for the next round.")
      ];
    }
    const sheet=one('#take-home');
    // Keep classic handbook controls usable if the browser still has an earlier page.
    if(!sheet)return {begin(){},update(){},share:()=>copy(sampleURL())};
    const open=document.createElement('button');
    open.id='take-open';
    open.type='button';
    open.setAttribute('aria-expanded','false');
    open.setAttribute('aria-controls','take-home');
    one(".desk .route-card").append(open);
    const get=id=>sheet.querySelector('#take-'+id);
    const boxes=Array.from(sheet.querySelectorAll('input[type="checkbox"]'));
    const draftFields=[get('goal'),get('issue')];
    let previous,missing=false;
    const name=()=>t("成果核验单", "Quality check");
    const topic=()=>t("把作品变成可信的项目经历", "Turning a work sample into credible experience");
    function sum(){
      const count=boxes.filter(b=>b.checked).length;
      get('progress').textContent=count===3?t('已核对 3 项','All 3 checked'):t('已核对 ','Checked ')+count+' / 3';
      if(count===3)metric('checklist_complete');
    }
    function asText(){
      return [name()+' · '+text('#take-name'),text('#take-example'),'',
        ...steps().map((line,i)=>(boxes[i].checked?'[x] ':'[ ] ')+line),
        '',t('公开练习链接','Public exercise link'),sampleURL(),'Andy · FreeKit'].join('\n');
    }
    function clearDraft(){
      get('error').textContent='';
      draftFields.forEach(el=>el.removeAttribute('aria-invalid'));
      get('out').hidden=true;
      get('note').textContent='';
    }
    function update(){
      const key=JSON.stringify([...current]);
      if(key!==previous){
        boxes.forEach(el=>el.checked=false);
        if(previous!==undefined)missing=false;
        previous=key;
      }
      clearDraft();
      open.textContent=t("生成成果核验单", "Make a quality check")+'  ↓';
      const [title,body]=selection();
      get('name').textContent=title;
      get('example').textContent=body;
      get('type').textContent=name();
      get('scope').textContent=topic();
      const labels={
        back: t("↑ 返回任务", "↑ Back to task"),
        check: t("交付前核对", "Before you hand it over"),
        copy: t("复制记录", "Copy review"),
        save: t("下载 TXT", "Save TXT"),
        share: t("复制公开练习链接", "Copy exercise link"),
        safe: t("链接只打开公开示例，不含你的输入、勾选和咨询草稿。", "Links open a public example. Your inputs, checks and consultation draft stay private."),
        prepare: t("带着结果咨询 Andy", "Discuss your work with Andy"),
        fit: t("单次咨询前，先写清问题", "Plan a one-time consultation"),
        offer: t("如果还不确定下一步怎么做，可把目标和难点整理好，再到个人官网咨询。是否适合、费用、时长和交付范围由双方事先确认。", "If you need help deciding what to do next, prepare a question for Andy. Confirm fit, fees, duration and scope before booking."),
        privacy: t("这里只生成草稿，不联网提交。请隐去姓名、客户信息和内部数据。", "This draft stays on this page. Leave out names, client details and confidential data."),
        goal: t("你希望做出什么？（6–160 字）", "What do you want to achieve? (6–160 characters)"),
        issue: t("试过什么，卡在哪里？（6–160 字）", "What have you tried and where are you stuck? (6–160 characters)"),
        make: t("生成咨询草稿", "Prepare draft"),
        next: t("还未发送。复制后到官网选择单次咨询，粘贴到需求栏，确认再提交。", "Nothing has been sent. Copy the draft, select a one-time consultation on the Chinese form, paste it into the request field and review it before submitting."),
        copyNote: t("复制草稿", "Copy draft"),
        go: t("前往官网预约 ↗", "Open form (ZH) ↗")
      };
      sheet.querySelectorAll('[data-word]').forEach(el=>{el.textContent=labels[el.dataset.word]});
      steps().forEach((line,i)=>boxes[i].nextElementSibling.textContent=line);
      get('shared').hidden=!shared;
      get('shared').textContent=missing ?
        t('原示例已变更，已打开当前可用的练习。','That example has changed. You can use the current exercise instead.') :
        t('这是公开练习。请按你自己的情况核对。','This is a public exercise. Make your own checks below.');
      sum();
    }
    function reveal(focus){
      sheet.hidden=false;
      open.setAttribute('aria-expanded','true');
      if(focus){
        get('name').focus({preventScroll:true});
        sheet.scrollIntoView({block:'start'});
        metric('sheet_open');
      }
    }
    function begin(){
      metric('visit');
      if(shared||location.hash==='#take-home'){
        missing=shared && ([...current].some(([key,value])=>params.get(key)!==value) ||
          [...params.keys()].some(key=>!current.has(key)&&key!=='lang'&&key!=='via'&&!key.startsWith('utm_')));
        update();
        reveal(false);
        if(shared)metric('shared_open');
      }
    }
    open.addEventListener('click',()=>reveal(true));
    get('back').addEventListener('click',()=>{
      sheet.hidden=true;
      open.setAttribute('aria-expanded','false');
      open.focus({preventScroll:true});
      open.scrollIntoView({block:'center'});
    });
    boxes.forEach(box=>box.addEventListener('change',sum));
    async function copyHere(value,msg,event){
      await copy(value,msg);
      if(manual.open)return;
      metric(event);
      if(event==='result_copy' && boxes.every(b=>b.checked) && value===asText())metric('review_activated');
    }
    get('copy').addEventListener('click',()=>copyHere(asText(),t('已复制核对记录','Review copied'),'result_copy'));
    get('save').addEventListener('click',()=>{
      try{
        const temp=URL.createObjectURL(new Blob(['\uFEFF',asText()],{type:'text/plain;charset=utf-8'}));
        const file=document.createElement('a');
        file.download=edition+'-'+t('核对记录','review')+'.txt';
        file.href=temp;
        sheet.append(file);file.click();file.remove();
        setTimeout(()=>URL.revokeObjectURL(temp),4000);
        metric('download_requested');
        say(t('已请求下载。若未保存，请复制记录。','Download requested. You can also copy the review.'));
      }catch{say(t('浏览器无法下载，请使用复制。','Download unavailable. Use Copy instead.'))}
    });
    async function share(){
      await copyHere(sampleURL(),t('已复制公开示例链接','Public example link copied'),'share_link_copy');
    }
    get('share').addEventListener('click',share);
    get('ask').addEventListener('toggle',()=>{if(get('ask').open)metric('consult_open')});
    draftFields.forEach(field=>field.addEventListener('input',clearDraft));
    get('form').addEventListener('submit',e=>{
      e.preventDefault();
      clearDraft();
      const bad=draftFields.find(el=>el.value.trim().length<6);
      if(bad){
        bad.setAttribute('aria-invalid','true');
        get('error').textContent=t('请把目标和卡点各写满 6 个字符。','Use at least six characters each for your goal and obstacle.');
        bad.focus();
        return;
      }
      const [goal,issue]=draftFields.map(el=>el.value.trim());
      get('note').textContent=[t('希望单次咨询','One-time consultation request')+' · '+topic(),
        t('我用过的练习','Exercise')+' · '+name()+' / '+edition,
        t('入口','Source')+' · '+({example:t('分享练习','Public exercise'),freekit:'FreeKit',referral:t('外部链接','Referral'),direct:t('直接访问','Direct')})[origin],
        t('希望达成','Goal')+' · '+goal,t('目前的卡点','Obstacle')+' · '+issue,
        t('请先确认是否适合、时间和费用。','Please confirm fit, availability and fees first.')].join('\n');
      get('out').hidden=false;
      get('note').focus();
      metric('brief_ready');
    });
    get('copy-note').addEventListener('click',()=>copyHere(get('note').textContent,t('已复制，尚未发送','Copied. Nothing has been sent.'),'brief_copy'));
    get('consult').addEventListener('click',()=>metric('consult_form_open_requested'));
    return {begin,update,share};
  })();


  const title = document.title;
  const desc = one('meta[name="description"]');
  const summary = desc.content;
  function localize() {
    root.lang = t('zh-CN','en');
    lang.lang = t('en','zh-CN');
    lang.setAttribute('aria-label',t('EN · Switch to English','中文 · 切换到中文'));
    document.title = t(title,lang.dataset.title);
    desc.content = t(summary,lang.dataset.description);
    for (const key of ['title','description']) {
      const value = key==='title' ? document.title : desc.content;
      all('meta[property="og:'+key+'"],meta[name="twitter:'+key+'"]').forEach(el=>{el.content=value});
    }
    openMenu(false);
    all('[data-zh-label]').forEach(el => el.setAttribute('aria-label', t(el.dataset.zhLabel,el.dataset.enLabel)));
    renderTask();
  }
  lang.addEventListener('click', () => {
    english = !english;
    const code = t('zh','en');
    try { localStorage.setItem(langKey,code) } catch {}
    const url = new URL(location.href);
    if (url.searchParams.has('lang')) {
      url.searchParams.set('lang',code);
      try {history.replaceState(history.state,'',url)} catch {}
    }
    root.classList.toggle('show-source',!!one('.original-source') && scrollY > one('.colophon').offsetTop);
    localize();
  });
  localize();
  takeaway.begin();
  if (location.hash) requestAnimationFrame(() => {
    const id = location.hash.slice(1);
    showTarget(id);
    document.getElementById(id)?.scrollIntoView({block:'start',behavior:'instant'});
  });
})();
