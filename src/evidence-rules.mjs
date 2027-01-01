import { declaration } from './readme.mjs';

// Bind a documented API heading only to an import that is called in the same example.
function evidence(name, markdown) {
  const targets = new Map();
  const claims = [];
  let heading, fence, bindings;
  for (const [index, raw] of markdown.split(/\r\n?|\n/).entries()) {
    const line = raw.trim();
    const marker = /^(```+|~~~+)\s*(\S*)/.exec(line);
    if (!fence && marker) {
      fence = marker[1];
      if (/^(?:[cm]?js|javascript|typescript|ts|node)?$/i.test(marker[2])) bindings = new Map();
      continue;
    }
    if (fence) {
      if (line.startsWith(fence) && /^(`+|~+)$/.test(line)) {
        fence = bindings = undefined;
        continue;
      }
      if (!bindings || !line || line.startsWith('//')) continue;
      if (line.length > 8192) { bindings = undefined; continue; }
      if (declaration(line, name, bindings)) continue;
      const call = /^(?:(?:(?:const|var|let)\s+)?[$\w]+\s*=\s*)?(?:console\.log\(\s*)?([$\w]+)\s*\(/.exec(line);
      const binding = bindings.get(call?.[1]);
      if (binding && binding.key !== '*') {
        const target = { mode: binding.mode, export: binding.key };
        for (const key of new Set([call[1], target.export].filter(Boolean))) {
          const prev = targets.get(key);
          targets.set(key, prev === undefined || prev?.mode === target.mode && prev.export === target.export ? target : null);
        }
      }
      if (!call || line.includes('`')) bindings = undefined;
      continue;
    }
    if (/^#{1,6}\s/.test(line)) {
      heading = /^#{1,6}\s+[`\[]?([$\w]+)(?:\]|\(|`|$)/.exec(line)?.[1];
      continue;
    }
    if (!heading || line.length > 8192) continue;
    const text = line.replace(/[`*]/g, '').trim();
    const option = /^(?:[-+]\s*)?(?:options\.)?([$\w]+)\s+\{?boolean\}?\s*:\s*(?:if|when)\s+false,?\s+(?:strip|remove)s?\s+only\s+(block|line)\s+comments(?:,\s*default\s+true)?\.?$/i.exec(text);
    const blank = /^(?:strip leading whitespace from each line (?:in a string )?and )?(?:remove|strip)s? surrounding blank lines\.?$/i.test(text);
    if (option || blank) claims.push({ heading, line: index + 1, option });
  }
  return { targets, claims };
}

export function inferRules({ name, markdown }) {
  const { targets, claims } = evidence(name, markdown);
  const comments = [], blanks = [], keys = new Set();
  for (const { heading, line, option } of claims) {
    const target = targets.get(heading);
    if (!target) continue;
    const rows = option ? comments : blanks;
    function add(rule, args, equals) {
      rows.push({ ...target, args, equals, source: 'rule:' + rule + ':README:L' + line });
    }
    if (option && comments.length < 24) {
      if (keys.has(option[1]) || ['__proto__', 'constructor', 'prototype'].includes(option[1])) continue;
      keys.add(option[1]);
      const removeBlock = option[2].toLowerCase() === 'block';
      for (const prefix of ['', 'tick();']) {
        const block = '/*count*/', tail = '//update';
        const kept = removeBlock ? tail : block;
        const stripped = removeBlock ? block : tail;
        const args = input => [input, { [option[1]]: false }];
        add('comment-preserve', args(prefix + kept), prefix + kept);
        add('comment-strip', args(prefix + stripped), prefix);
        const body = prefix + 'n += 2;';
        add('comment-only', args(block + body + tail), removeBlock ? body + tail : block + body);
        add('comment-only', args(body + block + 'tick();' + tail), body + (removeBlock ? 'tick();' + tail : block + 'tick();'));
      }
    } else if (!option && !blanks.length) {
      for (const end of ['', '\n']) {
        for (const pad of ['', ' ', '\t', ' \t', '  \n\t', '\t\r\n ', '\n \t\n  ']) add('blank-lines', [pad + end], '');
        for (const body of ['alpha', 'alpha\n\nbeta']) add('blank-control', [' \n' + body + '\n\t' + end], body);
      }
    }
  }
  return [...comments, ...blanks];
}
