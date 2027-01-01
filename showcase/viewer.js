const $ = selector => document.querySelector(selector);
const {cases, sourceTests, policies, atMs, expectedMs} = JSON.parse($('#records').textContent);
let en = location.hash === '#en', selected = 0, profile = 'release', animation;
const tr = (zh, us) => en ? us : zh;
const text = (selector, value) => { $(selector).textContent = value; };
const element = (tag, value) => {
  const el = document.createElement(tag);
  el.textContent = value;
  return el;
};
const time = ms => new Date(ms).toISOString().slice(14,23);
const end = Math.ceil((Math.max(expectedMs,...cases.map(c=>c.observedMs))-atMs+250)/500)*500;
const x = ms => (ms-atMs)/end*100+'%';
const facts = (root, rows) => {
  root.replaceChildren();
  for (const [title,value,cls] of rows) {
    const row = element('div','');
    const content = element('dd',value);
    if (cls) content.className = cls;
    row.append(element('dt',title),content);
    root.append(row);
  }
};

function stop() {
  cancelAnimationFrame(animation);
  animation = null;
  $('#cursor').style.visibility = 'hidden';
  for (const el of document.querySelectorAll('.track')) el.classList.remove('reached');
  text('#play',tr('半速回放','Replay at ½×'));
  $('#play').ariaLabel=$('#play').textContent;
}
$('#play').onclick = () => {
  if (animation) return stop();
  const started=performance.now();
  $('#play').ariaLabel=tr('停止回放','Stop replay');
  const cursor=$('#cursor');
  cursor.style.visibility='visible';
  const width=$('.graph').clientWidth;
  const tick=now=>{
    const dt=Math.max(0,Math.round((now-started)/2));
    if (dt>=end) return stop();
    cursor.style.transform='translateX('+ (dt/end * width) +'px)';
    text('#play',tr('停 ','Stop ')+time(atMs+dt).slice(3));
    $('.track').classList.toggle('reached',atMs+dt>=expectedMs);
    $('.observed').classList.toggle('reached',atMs+dt>=cases[selected].observedMs);
    animation=requestAnimationFrame(tick);
  };
  animation=requestAnimationFrame(tick);
};

function render() {
  stop();
  const c=cases[selected], result=c.results[profile], policy=policies[profile];
  const preview=profile==='preview', stale=c.actualPayloadSha256!==c.expectedPayloadSha256;
  const missing=c.checks.artifact==='MISSING', required=policy.required.includes('artifact');
  const delta=c.observedMs-expectedMs;
  const names=tr(['错装旧版','缺少测试','已验证版本','重新压缩'],['Stale build','Missing test','Tested build','Repacked ZIP']);
  document.documentElement.lang=en?'en':'zh-CN';
  text('#language',tr('English','中文'));
  $('#language').lang=en?'zh-CN':'en';
  text('#edition',tr('CueFit 交付验收','CueFit release review'));
  $('#headline').replaceChildren(element('span',tr(sourceTests+' 项源码测试全过，',sourceTests+' source tests pass.')),en?' ':'',element('span',tr('交付包能发吗？','Can we ship the ZIP?')));
  text('#intro',tr('同一份 CueFit 源码，四种交付情况。切换场景，检查用户拿到的 ZIP。','One CueFit source tree, four delivery scenarios. Inspect what actually ships.'));
  $('#cases').ariaLabel=tr('交付场景','Packaging scenarios');
  cases.forEach((item,i)=>{
    const button=$('#cases').children[i];
    button.textContent=names[i];
    button.setAttribute('aria-pressed',String(i===selected));
  });
  text('#timing',tr('字幕时间对比','Subtitle timing'));
  text('#comparison',delta===0?tr('时间一致','In sync'):delta<0?tr('字幕提前','Early in ZIP'):tr('字幕延后','Late in ZIP'));
  text('#delta',Math.abs(delta));
  $('.plot').classList.toggle('early',delta!==0);
  text('#reference',tr('参考构建','Reference build'));
  text('#candidate',tr('交付包','Candidate ZIP'));
  text('#targetTime',time(expectedMs));
  text('#candidateTime',time(c.observedMs));
  $('.strip').style.width=x(expectedMs);
  $('.observed .strip').style.width=x(c.observedMs);
  text('#scope',tr('原字幕起点 '+time(atMs)+'。这里展示独立的浏览器实测记录。验收命令只读取 ZIP，不执行包内代码。','Original cue at '+time(atMs)+'. Times come from a separate browser run. ProofShip reads the ZIP without running its code.'));
  text('#policyLabel',tr('验收规则','Knolo policy'));
  text('#preview',tr('预览','Preview'));
  text('#release',tr('发布','Release'));
  for(const b of $('#policy').children) b.setAttribute('aria-pressed',String(profile===b.id));
  const stories={
    stale:tr('参考构建通过了测试，交付包却装了旧版 ','The reference build passed. The ZIP contains an older '),
    untested:required?
      tr('与场景 03 的 ZIP 完全相同，但少了成品测试记录。切到预览规则，看同一份证据能否通过。','This ZIP matches case 03 byte for byte, but the build lacks a test record. Switch to Preview to compare.'):
      tr('预览只要求源码测试和文件匹配。同一份证据切到发布规则，就会缺少成品测试。','Preview requires source tests and matching files. Release also requires evidence of a build test.'),
    fixed:tr('交付内容与通过测试的参考构建逐文件一致。换一种压缩方式，结论会变吗？','Every file matches the tested reference build. Would repacking it change the verdict?'),
    repacked:tr('ZIP 的摘要变了，解压后的文件路径和内容保持一致，验收仍通过。','The ZIP digest changed. File paths and contents still match the tested build, so the check passes.')
  };
  const verdicts={PASS:tr(preview?'可预览':'验收通过',preview?'Preview OK':'Release OK'),MISMATCH:tr('内容不符','Files differ'),UNVERIFIED:tr('证据不足','Test required')};
  $('#decision').dataset.result=result.verdict;
  text('#verdict',verdicts[result.verdict]);
  text('#code',result.verdict);
  text('#story',stories[c.id]);
  if (stale) $('#story').append(element('code',c.changes[0].path), tr('。请用已测版本重新打包。','. Repack the tested build.'));
  const ok=tr('通过','Passed');
  facts($('#checks'),[
    [tr('源码测试','Source checks'),c.checks.source==='PASS'?ok:c.checks.source],
    [tr('参考成品测试','Reference build test'),missing?(required?tr('缺少记录','Missing'):tr('缺少记录 · 非必需','Missing · Optional')):ok,missing?(required?'bad':'skip'):''],
    [tr('交付文件比对','Payload comparison'),stale?tr('不一致','Mismatch'):tr('一致','Match'),stale?'bad':'']
  ]);
  const next=names[(selected+1)%cases.length];
  text('#next',tr('下一场景 · '+next,'Next · '+next));
  text('#detailsTitle',tr('验收证据','Evidence'));
  text('#name',c.file);
  text('#contentTitle',tr('文件差异与 SHA-256 摘要','File changes and SHA-256 digests'));
  const rows=[
    [tr('源码','Source'),c.sourceSha256],
    [tr('参考构建内容','Reference payload'),c.expectedPayloadSha256],
    [tr('交付包内容','Candidate payload'),c.actualPayloadSha256],
    [tr('ZIP 文件','Archive'),c.archiveSha256]
  ];
  if(c.id==='repacked') rows.push([tr('重新压缩前的 ZIP','Original ZIP'),cases.find(v=>v.id==='fixed').archiveSha256]);
  if(c.id==='untested') rows.push([tr('场景 03 的 ZIP','Case 03 archive'),cases.find(v=>v.id==='fixed').archiveSha256]);
  facts($('#hashes'),rows);
  $('#changes').replaceChildren();
  for(const change of c.changes) {
    const dl=element('dl','');
    facts(dl,[[tr('路径','Path'),change.path],[tr('变更','Change'),change.type],[tr('参考文件','Reference file'),change.expected],[tr('交付文件','Candidate file'),change.actual]]);
    $('#changes').append(dl);
  }
  if(!c.changes.length) $('#changes').append(element('p',tr('没有文件差异。','No payload changes.')));
  text('#receiptTitle',tr('Knolo 规则与检索凭证','Knolo rule and retrieval receipt'));
  text('#rule',policy.ruleText);
  facts($('#receipt'),Object.entries({profile,required:policy.required.join(', '),query:policy.query,receiptId:policy.receiptId,objectId:policy.objectId,stateRoot:policy.stateRoot,sha256:policy.sha256}));
  text('#jsonTitle',tr('原始场景数据','Recorded case data'));
  text('#raw',JSON.stringify(c,null,2));
  text('#footer',tr('离线回放，切换操作只读取已保存的结果。Knolo 凭证可校验规则检索，验收结论只适用于所选规则和记录的检查。','Offline replay of recorded results. Knolo receipts verify rule retrieval. Verdicts cover only the selected policy and recorded checks.'));
}
cases.forEach((c,i)=>{
  const button=document.createElement('button');
  button.type='button';
  button.dataset.index=String(i+1).padStart(2,'0');
  button.onclick=()=>{selected=i;render()};
  $('#cases').append(button);
});
$('#language').onclick=()=>{en=!en;render()};
for (const button of $('#policy').children) button.onclick=()=>{profile=button.id;render()};
$('#next').onclick=()=>{
  selected=(selected+1)%cases.length;
  render();
  if($('#cases').getBoundingClientRect().top<0) $('#cases').scrollIntoView({block:'start'});
};
for(let ms=0;ms<=end;ms+=500) {
  const label=element('span',time(atMs+ms).slice(3));
  label.style.left=x(atMs+ms);
  $('#ruler').append(label);
}
render();
