# Publish candidate

```json
{"schema":"proofship-runtime-policy-v2","profile":"publish","minCalls":1,"minExpected":1,"runs":2,"ruleText":"Run twice. Check an exact value for each called entry and every listed behavior. Block wrong or missing evidence.","perEntry":true,"required":[{"id":"keep-line","package":"strip-comments","check":{"mode":"require","args":["//update",{"line":false}],"equals":"//update"}},{"id":"strip-block","package":"strip-comments","check":{"mode":"require","args":["/*count*/",{"line":false}],"equals":""}},{"id":"blank-line","package":"strip-indent","check":{"mode":"import","export":"dedent","args":[" "],"equals":""}},{"id":"keep-text","package":"strip-indent","check":{"mode":"import","export":"dedent","args":[" \nalpha\n\t\n"],"equals":"alpha"}},{"id":"indent-depth","package":"strip-indent","check":{"mode":"import","export":"default","args":["\tunicorn\n\t\tcake"],"equals":"unicorn\n\tcake"}}]}
```
