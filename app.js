const $ = selector => document.querySelector(selector);
const films = [
  ['nushu','女书','AI 创作','02:55','非遗短片','剧本、分镜、生成、剪辑','两人用四天完成。我负责剧本、分镜、图像与视频生成及剪辑。作品获 NCDA 校赛三等奖。'],
  ['tiesuo','铁索寒','AI 创作','03:59','上海交通大学 AIGC 训练营','剧本、生成','上海交通大学 AIGC 训练营作品。我负责剧本和 AI 生成。故事跟随战士走上铁索桥，从山谷中的行军推进到桥上的交锋。'],
  ['basketball','Ball is life','AI 创作','00:54','篮球漫剧','独立创作','从第一人称视角跟随篮球穿过街头和教室。我独立完成剧本、分镜、角色设计、图生视频与剪辑。'],
  ['time','如果有时间','AI 创作','04:58','音乐短片 MV','提示词设计、图生视频','在五人团队中，我负责提示词设计与图生视频。成片在湖南师范大学的专业展映中放映。'],
  ['bikini','比奇堡','AI 创作','00:45','二创漫剧','独立创作','用同一个角色串起餐厅、卧室和球场。我独立完成剧本、分镜、角色设计、图生视频与剪辑。'],
  ['forever','咏结·同心','实拍','02:35','舞蹈短片','摄影','我负责摄影。红绳在指间交织，舞者在红幕之间穿行。手部特写与群像交替出现，呼应编结时的节奏。'],
  ['star','师大之星','实拍','00:54','校园人物短片','导演、联合摄像','泳池边戴上泳镜的动作，接到教室里伏案书写的身影。光线从泳池的冷蓝色切换到一束桌面亮光，串起同一个人的不同侧面。'],
  ['gift','最想要的礼物','实拍','02:04','三九胃泰广告','导演、摄像','孩子在圣诞前夕写下愿望。门边的礼物盒几次入画，直到孩子从盒子里取出那份为妈妈许下的礼物。'],
  ['weilong','卫龙广告','实拍','00:57','创意广告','策划、参演','我参与策划并出镜表演。外星人与地球人坐上谈判桌，一包辣条成了双方的共同语言。'],
  ['twenty','生前预嘱 · 二十岁','实拍','03:27','公益短片','拍摄、剪辑、后期','从校园里的对谈切入，记录年轻人对生前预嘱的思考。我参与拍摄，负责剪辑与后期。'],
  ['doctor','生前预嘱 · 医生版','实拍','02:51','公益短片','拍摄、剪辑、后期','从医生的视角讲述病房里的沟通。我参与拍摄，负责剪辑与后期。'],
  ['patient','生前预嘱 · 病人版','实拍','03:11','公益短片','拍摄、剪辑、后期','从病人的视角重看家属与医生的讨论。我参与拍摄，负责剪辑与后期。']
];
const viewer = $('#viewer');
const screenBox = $('#screen');
const groups = {'AI 创作': $('#ai-films .gallery'), '实拍': $('#live-films .gallery')};
let activeGroup, current;
function openFilm(key) {
  const [,title,type,,genre,role,description] = films.find(f => f[0] === key);
  activeGroup = films.filter(f => f[2] === type);
  current = activeGroup.findIndex(f => f[0] === key);
  $('#filmTitle').textContent = title;
  $('#filmRole').textContent = genre+'　/　'+role;
  $('#description').textContent = description;
  $('#position').textContent = type+'　'+(current+1)+' / '+activeGroup.length;
  const video = document.createElement('video');
  video.controls = true;
  video.playsInline = true;
  video.setAttribute('aria-label',title);
  video.poster = 'posters/'+key+'.jpg';
  video.src = 'media/'+key+'.mp4';
  video.onerror = () => {
    if (video.isConnected) screenBox.textContent = '视频暂时无法播放。';
  };
  screenBox.querySelector('video')?.pause();
  screenBox.replaceChildren(video);
  if (!viewer.open) viewer.showModal();
  video.play().catch(()=>{ /* 可使用原生播放按钮 */ });
}
for (const [key,title,type,duration,genre,role] of films) {
  const card = document.createElement('button');
  card.className = 'film';
  card.dataset.key = key;
  card.setAttribute('aria-haspopup','dialog');
  card.setAttribute('aria-label','播放《'+title+'》，'+role);
  card.innerHTML = `<span class="still"><img src="posters/${key}.jpg" loading="lazy" alt=""><span class="circle"></span></span>
    <strong>${title}</strong><span class="genre">${genre}</span><span class="role">${role}</span>
    <time>${duration}</time>`;
  card.onclick = () => openFilm(key);
  groups[type].append(card);
}
$('#prev').onclick = () => openFilm(activeGroup[(current+activeGroup.length-1)%activeGroup.length][0]);
$('#next').onclick = () => openFilm(activeGroup[(current+1)%activeGroup.length][0]);
// 只切换当前分类，保留网格或列表的阅读偏好。
const categories = [...document.querySelectorAll('.categories a')];
const more = $('#more');
for (const link of categories) {
  const total = $(link.hash+'-films').querySelectorAll('.film').length;
  link.querySelector('sup').textContent = String(total).padStart(2,'0');
}
function showCategory(hash) {
  const linkedFilm = films.find(f => '#film-'+f[0] === hash);
  const live = hash === '#live' || linkedFilm?.[2] === '实拍';
  for (const link of categories) {
    const selected = link.hash === (live ? '#live' : '#ai');
    $(link.hash+'-films').hidden = !selected;
    if (selected) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  if (linkedFilm) {
    const trigger = document.querySelector('[data-key="'+linkedFilm[0]+'"]');
    trigger.focus({preventScroll:true});
    openFilm(linkedFilm[0]);
    history.replaceState(null, '',live ? '#live' : '#ai');
  }
  more.href = live ? '#ai' : '#live';
  more.textContent = live ? '浏览 AI 创作　→' : '浏览实拍作品　→';
}
for (const link of [...categories,more]) {
  link.onclick = event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const hash = link.hash;
    if (location.hash !== hash) history.pushState(null,'',hash);
    showCategory(hash);
    if (link === more) categories.find(a=>a.hash===hash).focus({preventScroll:true});
    window.scrollTo(0,0);
  };
}
history.scrollRestoration = 'manual';
window.addEventListener('hashchange',()=>{
  showCategory(location.hash);
  window.scrollTo(0,0);
});
window.addEventListener('pageshow',()=>window.scrollTo(0,0));
showCategory(location.hash);
const views = document.querySelectorAll('.views button');
views.forEach((btn,i) => btn.onclick = () => {
  views.forEach(b => b.setAttribute('aria-pressed',String(b===btn)));
  $('#films').classList.toggle('list',i===1);
});
{
  const dialog = viewer;
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.addEventListener('click',e=>{
    const r=dialog.getBoundingClientRect();
    if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close();
  });
}
viewer.onkeydown = event => {
  if (event.target.tagName === 'VIDEO') return;
  if (event.key === 'ArrowLeft') $('#prev').click();
  if (event.key === 'ArrowRight') $('#next').click();
};
viewer.onclose = () => {
  screenBox.querySelector('video')?.pause();
  screenBox.replaceChildren();
};
