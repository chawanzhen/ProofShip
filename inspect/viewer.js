const $ = selector => document.querySelector(selector);
const text = (selector, value) => { $(selector).textContent = value; };
const drop = $('#drop'), paths = $('#paths'), report = $('#report');
const labels = [...document.querySelectorAll('[data-en]')].map(el => [el, el.textContent, el.dataset.en]);
let en = location.hash === '#en', file, format, request, result, error, copyState;
const tr = (zh, us) => en ? us : zh;

function render() {
  const npm = format === 'tgz';
  document.documentElement.lang = en ? 'en' : 'zh-CN';
  document.title = 'ProofShip · ' + tr('交付包检查', 'Package inspector');
  $('#language').lang = en ? 'zh-CN' : 'en';
  text('#language', tr('English', '中文'));
  for (const [el, zh, us] of labels) el.textContent = tr(zh, us);
  text('#filename', file ? file.name : tr('把文件拖到这里', 'Drop an archive here'));
  text('#pick', file ? tr('更换文件', 'Choose another file') : tr('选择文件', 'Choose file'));
  text('#format', npm ? 'NPM' : 'ZIP / WHL');
  text('#label', npm ? tr('入口文件', 'Entry points') : tr('要检查的文件', 'Expected files'));
  text('#hint', npm
    ? tr('自动读取 package.json，检查声明的入口文件是否在包内。', 'ProofShip reads package.json and looks for the declared entry points in the archive.')
    : tr('从压缩包根目录开始写，每行一个相对路径，区分大小写。', 'Enter one relative path per line, starting at the archive root. Paths are case-sensitive.'));
  paths.hidden = npm;
  paths.placeholder = tr('例如 dist/index.js', 'e.g. dist/index.js');
  const checking = tr('正在检查…', 'Checking…');
  text('#check', request ? checking : npm ? tr('重新检查', 'Check again') : tr('开始检查', 'Check files'));
  $('#check').disabled = !file || !!request;
  text('#error', error ? tr(...error) : '');
  report.hidden = !result;
  if (!result) return text('#status', request ? checking : '');

  const {targets, skipped, verdict, fileCount, sha256, package: pkg} = result;
  const missing = targets.filter(t => !t.present).length;
  const summary = {
    MISSING: tr('缺少 ' + missing + ' 个文件', missing + (missing === 1 ? ' missing file' : ' missing files')),
    PRESENT: tr('指定文件均在包内', 'All requested files found'),
    UNVERIFIED: tr('未能完整检查', 'Check incomplete')
  };
  report.dataset.result = verdict;
  text('#verdict', verdict);
  text('#count', summary[verdict]);
  text('#status', summary[verdict]);
  text('#meta', (pkg ? pkg.name + '@' + pkg.version + ' · ' : '') +
    tr('包内文件 ' + fileCount + ' · 已检查路径 ' + targets.length + ' · 缺失 ' + missing,
      'Files in archive ' + fileCount + ' · Paths checked ' + targets.length + ' · Missing ' + missing));
  text('#sha256', sha256);
  text('#copy', copyState ? tr(...copyState) : tr('复制 JSON', 'Copy JSON'));
  $('#targets').replaceChildren();
  for (const target of [...targets].sort((a,b) => a.present - b.present)) {
    const row = document.createElement('li');
    const name = document.createElement('code');
    name.textContent = target.path;
    const status = document.createElement('strong');
    status.textContent = target.present ? tr('存在', 'Found') : tr('缺失', 'Missing');
    if (!target.present) status.className = 'missing';
    row.append(name, status);
    if (npm && target.fields.length) {
      const fields = document.createElement('small');
      fields.textContent = target.fields.join(' · ');
      row.append(fields);
    }
    $('#targets').append(row);
  }
  $('#skipped').replaceChildren();
  if (!targets.length) {
    const empty = document.createElement('li');
    empty.textContent = tr('未找到可检查的路径。', 'No paths were available to check.');
    $('#skipped').append(empty);
  }
  for (const item of skipped) {
    const row = document.createElement('li');
    row.textContent = tr('已跳过 · ', 'Skipped · ') + item;
    $('#skipped').append(row);
  }
}

function reset() {
  request?.abort();
  request = result = error = copyState = null;
  $('#targets').scrollTop = 0;
}

async function inspect() {
  reset();
  const params = new URLSearchParams({format});
  if (format !== 'tgz') {
    for (const line of paths.value.split('\n')) if (line.trim()) params.append('required', line);
    if (!params.has('required')) {
      error = ['请至少填写一个文件路径。', 'Enter at least one file path.'];
      paths.focus();
      return render();
    }
    if (params.toString().length > 12000 || params.getAll('required').length > 512) {
      error = ['路径清单太长，请分批检查或使用命令行。', 'Split this path list into smaller groups or use the CLI.'];
      return render();
    }
  }
  const controller = new AbortController();
  request = controller;
  render();
  try {
    const res = await fetch('/inspect?' + params, {method:'POST', body:file, signal:controller.signal});
    const data = await res.json();
    if (controller.signal.aborted) return;
    if (!res.ok) error = ['检查失败，请核对压缩包格式和包内路径。', 'Inspection failed. ' + data.message];
    else result = data;
  } catch {
    if (controller.signal.aborted) return;
    error = ['无法读取检查结果，请确认本机服务正在运行。', 'Could not read the result. Check that the local service is running.'];
  }
  request = null;
  render();
  const output = result ? report : $('#error');
  if (output.getBoundingClientRect().top > innerHeight - 160) output.scrollIntoView({block:'start'});
}

function select(files) {
  reset();
  file = files[0];
  const suffix = file?.name.toLowerCase().match(/\.(tgz|tar\.gz|zip|whl)$/)?.[1];
  format = suffix === 'tar.gz' ? 'tgz' : suffix;
  if (files.length !== 1) error = ['请每次选择一个压缩包。', 'Choose one archive at a time.'];
  else if (!format) error = ['请选择 .tgz、.tar.gz、.zip 或 .whl 文件。', 'Choose a .tgz, .tar.gz, .zip or .whl file.'];
  else if (file.size > 32 * 1024 * 1024) error = ['压缩包不能超过 32 MiB。', 'The archive must be 32 MiB or smaller.'];
  if (error) file = format = null;
  if (format === 'tgz') return inspect();
  render();
  if (file) paths.focus();
  else $('#error').scrollIntoView({block:'nearest'});
}

$('#language').onclick = () => { en = !en; render(); };
drop.onclick = () => $('#file').click();
$('#file').onchange = event => {
  if (event.target.files.length) select(event.target.files);
  event.target.value = '';
};
document.ondragover = event => {
  event.preventDefault();
  drop.classList.toggle('drag', drop.contains(event.target));
};
document.ondragleave = () => drop.classList.remove('drag');
document.ondrop = event => {
  event.preventDefault();
  drop.classList.remove('drag');
  if (event.dataTransfer.files.length) select(event.dataTransfer.files);
};
paths.oninput = () => {
  if (request || result || error) { reset(); render(); }
};
$('form').onsubmit = event => {
  event.preventDefault();
  if (file && !request) inspect();
};
const json = () => JSON.stringify(result, null, 2);
$('#copy').onclick = async () => {
  const current = result;
  try {
    await navigator.clipboard.writeText(json());
    if (current === result) copyState = ['已复制', 'Copied'];
  } catch {
    if (current === result) copyState = ['复制失败，请保存', 'Copy failed. Try saving.'];
  }
  render();
};
$('#save').onclick = () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([json()], {type:'application/json'}));
  link.download = 'proofship-inspection.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
render();
