import { runLab } from './live.mjs'

const byId = id => document.getElementById(id)
const lab = byId('lab')
const question = byId('question')
const fixture = byId('fixture')
const fields = lab.querySelector('fieldset')
const results = byId('results')
const evidence = byId('evidence')
const summary = byId('summary')
let original

function item(tag, text, className = '') {
  const node = document.createElement(tag)
  node.className = className
  node.textContent = text
  return node
}

function describe({ rows, question }) {
  const changed = question !== original
  if (rows.some(row => row.verdict === 'UNVERIFIED')) {
    return 'Some checks are incomplete. Inspect both runs before drawing a conclusion.'
  }
  if (changed && rows.every(row => row.runs.every(run => !run.ok))) {
    return 'All three rejected the changed question as expected. Restore the original to test compatibility.'
  }
  if (!changed && rows.map(row => row.verdict).join() === 'PASS,BLOCK,PASS' &&
      rows[1].selfPassed && rows[1].runs.every(run => !run.ok)) {
    return `Knolo ${rows[1].version} passed its own test but rejected the older record twice. Both neighboring releases accepted it.`
  }
  return 'Inspect both runs to see which releases accepted the record and which refused it.'
}

function show(result) {
  question.value = result.question
  byId('runs').replaceChildren()
  for (const { version, verdict, runs, controlRejected, selfPassed } of result.rows) {
    const accepted = runs.filter(run => run.ok).length
    const row = document.createElement('article')
    row.dataset.version = version
    row.dataset.verdict = verdict
    const self = item('div', selfPassed ? 'Self-check passed' : 'Self-check failed', 'self')
    self.dataset.ok = selfPassed
    row.append(
      item('h3', 'Knolo ' + version), self, item('div', verdict, 'verdict'),
      item('p', ['Rejected twice', 'Accepted once', 'Accepted twice'][accepted])
    )
    results.append(row)

    const record = document.createElement('section')
    record.append(item('h3', 'Knolo ' + version))
    runs.forEach(({ ok, code, message }, index) => {
      record.append(item('p', [
        'Run ' + (index + 1), ok ? 'Accepted' : 'Rejected', code, message
      ].filter(Boolean).join(' · ')))
    })
    record.append(item('p', 'Mismatched question · ' + (controlRejected ? 'Rejected' : 'Accepted')))
    byId('runs').append(record)
  }
  byId('sha256').textContent = result.sha256
  byId('receipt').textContent = result.policy.receiptId
  byId('policy-hash').textContent = result.policy.sha256
  byId('state-root').textContent = result.policy.stateRoot
  summary.textContent = describe(result)
  evidence.hidden = false
  lab.dataset.state = 'ready'
}

function reset(state, message) {
  lab.dataset.state = state
  summary.textContent = message
  evidence.hidden = true
  results.replaceChildren()
}

async function run(value) {
  fields.disabled = true
  reset('running', 'Running the three Knolo releases…')
  try {
    const result = await runLab(value, fixture.value)
    if (value === undefined) original = result.question
    show(result)
  } catch (error) {
    reset('error', 'Replay could not finish. ' + error.message)
  } finally {
    fields.disabled = false
  }
}

lab.querySelector('form').addEventListener('submit', event => {
  event.preventDefault()
  run(question.value)
})
question.addEventListener('input', () => reset('editing', 'Run again to test the edited question against the saved record.'))
byId('change').addEventListener('click', () => run(question.value + '?'))
byId('restore').addEventListener('click', () => run())
fixture.addEventListener('change', () => run())
run()
