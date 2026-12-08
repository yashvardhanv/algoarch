"""Runs the python blocks of data/new_lessons/ai36-agent-sdks.md (the lesson's own mini-framework) and checks each
agent-SDK primitive's behaviour with scripted fake models: schema validation, tool errors as observations, max turns,
handoffs and input filters, input and output guardrail scope, structured-output retries, sessions, approval interrupts
resumed from JSON state, and traces. Blocks fenced as ```python sdk-not-run (code shown from SDK docs) are skipped."""
import re, sys, json
src = open(sys.argv[1], encoding='utf-8').read()
blocks = re.findall(r"```python\n(.*?)```", src, re.S)
assert len(blocks) >= 3, len(blocks)
assert "```python sdk-not-run" in src            # the SDK snippets are present and fenced so they are skipped
ns = {}
for b in blocks:
    exec(b, ns)
validate, tool, Tool, Agent, Handoff = ns['validate'], ns['tool'], ns['Tool'], ns['Agent'], ns['Handoff']
Session, ScriptedModel, run, resume = ns['Session'], ns['ScriptedModel'], ns['run'], ns['resume']
remove_tool_items = ns['remove_tool_items']

# ---- schema validation ----------------------------------------------------------------------------------------------
S = {"type": "object", "additionalProperties": False, "required": ["sku", "qty"],
     "properties": {"sku": {"type": "string"}, "qty": {"type": "integer"}, "tags": {"type": "array"},
                    "opt": {"type": "object", "required": ["k"], "properties": {"k": {"type": "boolean"}}}}}
assert validate(S, {"sku": "a", "qty": 3}) == []
assert validate(S, {"sku": "a", "qty": 3, "tags": ["x"], "opt": {"k": False}}) == []
assert validate(S, {"sku": "a", "qty": 3, "opt": {}}) == ["$.opt.k: required"]
assert validate(S, {"sku": "a", "qty": 3, "opt": {"k": 1}}) == ["$.opt.k: expected boolean, got int"]
assert validate(S, {"sku": "a"}) == ["$.qty: required"]
assert validate(S, {"sku": "a", "qty": True}) == ["$.qty: expected integer, got bool"]      # bool is not an integer
assert validate(S, {"sku": "a", "qty": 2.0}) == ["$.qty: expected integer, got float"]
assert validate(S, {"sku": "a", "qty": 1, "extra": 1}) == ["$.extra: not allowed"]
assert validate(S, {"sku": "a", "qty": 1, "tags": "x"}) == ["$.tags: expected array, got str"]
assert validate(S, "not an object") == ["$: expected object, got str"]
assert validate({"type": "number"}, True) != [] and validate({"type": "number"}, 2) == []
assert validate({"type": "object", "properties": {"a": {"type": "string"}}}, {"b": 1}) == []   # open object by default

# ---- tools ------------------------------------------------------------------------------------------------------------
calls = []
@tool({"type": "object", "required": ["sku"], "properties": {"sku": {"type": "string"}}, "additionalProperties": False})
def lookup(sku):
    """Look up a product by SKU."""
    calls.append(("lookup", sku))
    if sku == "boom":
        raise RuntimeError("inventory service down")
    return {"sku": sku, "stock": 4}
assert isinstance(lookup, Tool) and lookup.name == "lookup" and lookup.description == "Look up a product by SKU."
assert lookup.spec()["parameters"]["required"] == ["sku"]

def last_tool_obs(log):
    return [m["content"] for m in log if m["role"] == "tool"][-1]

# basic run: one tool call, then an answer
a = Agent("Shop", tools=[lookup])
m = ScriptedModel([{"tool": "lookup", "args": {"sku": "x1"}}, {"final": "4 in stock"}])
r = run(a, "how many x1?", m)
assert r.stop_reason == "finished" and r.final_output == "4 in stock" and r.turns == 2 and len(m.calls) == 2
assert last_tool_obs(r.log) == {"result": {"sku": "x1", "stock": 4}} and calls == [("lookup", "x1")]
assert m.calls[1]["seen"][-1]["content"] == {"result": {"sku": "x1", "stock": 4}}   # the model sees the observation
assert m.calls[0]["offered"] == ["lookup"]

# unknown tool, bad arguments and a raising tool all become observations; the loop continues
calls.clear()
m = ScriptedModel([{"tool": "query_db", "args": {}}, {"tool": "lookup", "args": {"sku": 7}},
                   {"tool": "lookup", "args": {"sku": "boom"}}, {"final": "sorry"}])
r = run(a, "q", m)
obs = [x["content"] for x in r.log if x["role"] == "tool"]
assert r.stop_reason == "finished" and r.turns == 4
assert "unknown tool 'query_db'" in obs[0]["error"] and "lookup" in obs[0]["error"]
assert obs[1]["error"].startswith("invalid arguments") and "expected string" in obs[1]["error"]
assert obs[2] == {"error": "RuntimeError: inventory service down"}
assert calls == [("lookup", "boom")]                      # invalid arguments never reached the function
fn_spans = [s for s in r.tracer.spans if s["kind"] == "function"]
assert len(fn_spans) == 1 and fn_spans[0]["ok"] is False

# ---- max turns: the final answer is a turn too ---------------------------------------------------------------------
three_then_answer = [{"tool": "lookup", "args": {"sku": f"s{i}"}} for i in range(3)] + [{"final": "done"}]
r = run(a, "q", ScriptedModel(three_then_answer), max_turns=4)
assert r.stop_reason == "finished" and r.turns == 4
m = ScriptedModel(three_then_answer)
r = run(a, "q", m, max_turns=3)
assert r.stop_reason == "max_turns" and r.turns == 3 and len(m.calls) == 3 and r.final_output is None
m = ScriptedModel([{"tool": "lookup", "args": {"sku": "loop"}}] * 50)
r = run(a, "q", m, max_turns=7)
assert r.stop_reason == "max_turns" and len(m.calls) == 7
r = run(a, "q", ScriptedModel([{"final": "x"}]), max_turns=0)
assert r.stop_reason == "max_turns" and r.turns == 0

# ---- handoffs, input filters, guardrail scope -------------------------------------------------------------------------
ran = []
def block_refund_words(text):
    ran.append("billing_input")
    return ("refund" in text, "billing input guardrail")
def no_secrets(text):
    ran.append("triage_output")
    return ("secret" in str(text), "triage output guardrail")
def no_card_numbers(text):
    ran.append("billing_output")
    return ("4111" in str(text), "card number in output")
def off_topic(text):
    ran.append("triage_input")
    return ("weather" in text, "off topic")

@tool({"type": "object", "properties": {}})
def invoice():
    """Fetch the latest invoice."""
    return {"amount": 42}

billing = Agent("Billing agent", tools=[invoice], input_guardrails=[block_refund_words], output_guardrails=[no_card_numbers])
triage = Agent("Triage agent", tools=[lookup], handoffs=[billing], input_guardrails=[off_topic], output_guardrails=[no_secrets])
assert triage.offered() == ["lookup", "transfer_to_billing_agent"]

script = [{"tool": "lookup", "args": {"sku": "z"}}, {"tool": "transfer_to_billing_agent"},
          {"tool": "invoice", "args": {}}, {"final": "your refund invoice is 42"}]
m = ScriptedModel(script); ran.clear()
r = run(triage, "I want a refund on my invoice", m)
assert r.stop_reason == "finished" and r.last_agent == "Billing agent"
assert [c["agent"] for c in m.calls] == ["Triage agent", "Triage agent", "Billing agent", "Billing agent"]
assert m.calls[2]["offered"] == ["invoice"]
# input guardrails: only the first agent's (billing's would have tripped on "refund"); output: only the last agent's
assert ran == ["triage_input", "billing_output"], ran
k = r.tracer.kinds()
assert k.count("agent") == 2 and k.count("handoff") == 1 and k.count("generation") == 4 and k.count("function") == 2
# without a filter the billing agent saw the triage agent's tool call and result
assert any(x.get("tool") == "lookup" for x in m.calls[2]["seen"])

# with remove_tool_items the next agent sees no tool items, but the log (and the session) keeps them
billing_f = Agent("Billing agent", tools=[invoice])
triage_f = Agent("Triage agent", tools=[lookup], handoffs=[Handoff(billing_f, input_filter=remove_tool_items)])
sess = Session("u1")
m = ScriptedModel(script)
r = run(triage_f, "refund please", m, session=sess)
assert r.stop_reason == "finished"
seen = m.calls[2]["seen"]
assert all(x["role"] != "tool" and "tool" not in x for x in seen) and seen[0]["content"] == "refund please"
saved = sess.get_items()
assert any(x.get("tool") == "lookup" for x in saved) and any(x["role"] == "tool" for x in saved)
assert saved == r.log

# input guardrail trips: zero model calls, nothing saved
m = ScriptedModel(script); ran.clear(); sess = Session("u2")
r = run(triage, "what's the weather", m, session=sess)
assert r.stop_reason == "input_guardrail_tripped" and len(m.calls) == 0 and r.turns == 0 and r.info == "off topic"
assert sess.get_items() == [] and ran == ["triage_input"]
gs = [s for s in r.tracer.spans if s["kind"] == "guardrail"]
assert len(gs) == 1 and gs[0]["tripped"] is True

# output guardrail on the last agent trips; nothing from the run is saved
m = ScriptedModel(script[:3] + [{"final": "card 4111 on file"}]); sess = Session("u3"); ran.clear()
r = run(triage, "invoice please", m, session=sess)
assert r.stop_reason == "output_guardrail_tripped" and r.final_output is None and sess.get_items() == []
assert ran == ["triage_input", "billing_output"]
# the triage agent's output guardrail runs when triage itself answers
m = ScriptedModel([{"final": "the secret is out"}]); ran.clear()
r = run(triage, "hello", m)
assert r.stop_reason == "output_guardrail_tripped" and ran == ["triage_input", "triage_output"]

# ---- structured output with retries --------------------------------------------------------------------------------
OUT = {"type": "object", "required": ["sku", "qty"], "properties": {"sku": {"type": "string"}, "qty": {"type": "integer"}}}
ex = Agent("Extractor", output_schema=OUT)
m = ScriptedModel([{"final": {"sku": "a"}}, {"final": {"sku": "a", "qty": 2}}])
r = run(ex, "order two of a", m)
assert r.stop_reason == "finished" and r.final_output == {"sku": "a", "qty": 2} and r.turns == 2
assert json.loads(r.state)["retries"] == 1
assert "did not match the schema" in m.calls[1]["seen"][-1]["content"] and "$.qty: required" in m.calls[1]["seen"][-1]["content"]
m = ScriptedModel([{"final": {"qty": "x"}}] * 10)
r = run(ex, "q", m, max_output_retries=2)
assert r.stop_reason == "output_invalid" and len(m.calls) == 3 and r.final_output is None and r.info
m = ScriptedModel([{"final": {"qty": "x"}}] * 10)
r = run(ex, "q", m, max_output_retries=5, max_turns=4)
assert r.stop_reason == "max_turns" and len(m.calls) == 4       # retries are turns and the turn limit still holds

# ---- sessions across runs -------------------------------------------------------------------------------------------
sess = Session("chat")
r1 = run(a, "my name is Ana", ScriptedModel([{"final": "hi Ana"}]), session=sess)
m2 = ScriptedModel([{"final": "Ana"}])
r2 = run(a, "what is my name?", m2, session=sess, run_id="run-2")
assert [x["content"] for x in m2.calls[0]["seen"]] == ["my name is Ana", "hi Ana", "what is my name?"]
assert len(sess.get_items()) == 4 and sess.get_items()[-1] == {"role": "assistant", "content": "Ana"}
sess.get_items()[0]["content"] = "mutated"; assert sess.get_items()[0]["content"] == "my name is Ana"   # copies out
r3 = run(a, "hi", ScriptedModel([{"final": "x"}]))                   # no session: no history
assert r3.log == [{"role": "user", "content": "hi"}, {"role": "assistant", "content": "x"}]

# ---- approval interrupt, resumed from JSON alone ------------------------------------------------------------------
sent = []
@tool({"type": "object", "required": ["order_id"], "properties": {"order_id": {"type": "integer"}}}, needs_approval=True)
def refund(order_id):
    """Refund an order. Irreversible."""
    sent.append(order_id)
    return {"refunded": order_id}
ops = Agent("Ops", tools=[lookup, refund])
script = [{"tool": "lookup", "args": {"sku": "q"}}, {"tool": "refund", "args": {"order_id": 9}}, {"final": "refunded 9"}]
sess = Session("ops")
r = run(ops, "refund order 9", ScriptedModel(script), session=sess)
assert r.stop_reason == "interrupted" and sent == [] and sess.get_items() == []
assert r.interruptions == [{"call_id": "run-1:2", "agent": "Ops", "tool": "refund", "args": {"order_id": 9}}]
state_json = r.state
assert isinstance(state_json, str) and json.loads(state_json)["pending"]["tool"] == "refund"
assert r.tracer.kinds()[-1] == "interrupt"
# no decision yet: still paused, nothing executed
r_wait = resume(state_json, ops, ScriptedModel(script), {})
assert r_wait.stop_reason == "interrupted" and sent == []
# approve, in a "new process": only the JSON string and the agent definitions
m = ScriptedModel(script)
r_ok = resume(state_json, ops, m, {"run-1:2": True}, session=sess)
assert r_ok.stop_reason == "finished" and r_ok.final_output == "refunded 9" and sent == [9] and r_ok.turns == 3
assert len(m.calls) == 1 and m.calls[0]["seen"][-1]["content"] == {"result": {"refunded": 9}}
assert sess.get_items() == r_ok.log and sess.get_items()[0] == {"role": "user", "content": "refund order 9"}
assert r_ok.tracer.kinds() == ["trace", "agent", "function", "generation"]
# reject: never executed, the model reads the rejection
sent.clear()
m = ScriptedModel(script[:2] + [{"final": "could not refund"}])
r_no = resume(state_json, ops, m, {"run-1:2": "manager said no"})
assert r_no.stop_reason == "finished" and sent == []
assert m.calls[0]["seen"][-1]["content"] == {"error": "rejected by a human: manager said no"}
# False is a rejection, not an approval
sent.clear()
r_f = resume(state_json, ops, ScriptedModel(script), {"run-1:2": False})
assert sent == [] and r_f.stop_reason == "finished" and "rejected by a human" in str(r_f.log[-2]["content"])
# a decision for a different call id does not approve this one
r_other = resume(state_json, ops, ScriptedModel(script), {"run-1:1": True})
assert r_other.stop_reason == "interrupted" and sent == []
try:
    resume(r_ok.state, ops, ScriptedModel(script), {}); raise SystemExit("resume of a finished run must raise")
except ValueError:
    pass
# an approval-gated tool behind a handoff resumes on the agent that asked
ops2 = Agent("Ops2", tools=[refund]); front = Agent("Front", handoffs=[ops2])
r = run(front, "refund 5", ScriptedModel([{"tool": "transfer_to_ops2"}, {"tool": "refund", "args": {"order_id": 5}}, {"final": "ok"}]))
assert r.stop_reason == "interrupted" and r.last_agent == "Ops2"
r = resume(r.state, front, ScriptedModel([{"tool": "transfer_to_ops2"}, {"tool": "refund", "args": {"order_id": 5}}, {"final": "ok"}]), {"run-1:2": True})
assert r.stop_reason == "finished" and sent == [5] and r.last_agent == "Ops2"

# cyclic handoffs (A <-> B) still resolve agents by name on resume
A = Agent("A"); B = Agent("B", tools=[refund], handoffs=[A]); A.handoffs.append(Handoff(B))
sc = [{"tool": "transfer_to_b"}, {"tool": "transfer_to_a"}, {"tool": "transfer_to_b"},
      {"tool": "refund", "args": {"order_id": 7}}, {"final": "done"}]
sent.clear()
r = run(A, "go", ScriptedModel(sc))
assert r.stop_reason == "interrupted" and r.last_agent == "B" and r.tracer.kinds().count("handoff") == 3
r = resume(r.state, A, ScriptedModel(sc), {"run-1:4": True})
assert r.stop_reason == "finished" and sent == [7]

# ---- traces --------------------------------------------------------------------------------------------------------
r = run(a, "q", ScriptedModel([{"tool": "lookup", "args": {"sku": "t"}}, {"final": "ok"}]))
sp = r.tracer.spans
assert [s["kind"] for s in sp] == ["trace", "agent", "generation", "function", "generation"]
assert sp[0]["name"] == "run-1" and sp[1]["name"] == "Shop" and sp[3] == {"kind": "function", "name": "lookup", "call_id": "run-1:1", "ok": True}
assert [s["turn"] for s in sp if s["kind"] == "generation"] == [1, 2]

# ---- determinism ---------------------------------------------------------------------------------------------------
x1 = run(triage, "invoice", ScriptedModel([{"tool": "transfer_to_billing_agent"}, {"final": "42"}]))
x2 = run(triage, "invoice", ScriptedModel([{"tool": "transfer_to_billing_agent"}, {"final": "42"}]))
assert x1.state == x2.state and x1.tracer.spans == x2.tracer.spans
print("ai36 code checks passed")
