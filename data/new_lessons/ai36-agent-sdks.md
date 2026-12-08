# Lesson 36 — Agent SDKs in Practice

> **Priority:** ★★★☆☆ — to answer "would you use a framework for this agent?" you need to know what each SDK primitive does in the loop you already built by hand.
>
> **Study time:** 70 minutes. **Do this after:** The Agent Loop (ai10), Orchestration, State & Durability (ai11) and Multi-Agent (ai13) and Agent Memory (Lesson 35).
>
> **Level:** advanced.

Lesson 11 ended by saying LangGraph and the vendor SDKs give you the ai10 and ai11 pieces as primitives. This lesson names those primitives in the OpenAI Agents SDK, the Claude Agent SDK and LangGraph, maps each onto your loop, and ends with when to use a framework instead of a thin loop.

**What is real and what is ours.** SDK code is **shown from the official docs, not run here** (it needs keys and network), fenced `python sdk-not-run` so the test skips it; docs read 2026-12-08, versions in Sources. The **runnable** code is the lesson's own mini-framework with a scripted fake model, not any SDK's implementation. It is a simplified, blocking, synchronous version of each primitive (for example, its input guardrails always run before the model, where OpenAI's default is parallel), deterministic so `test/lesson_code/ai36_check.py` can assert it.

---

## 1. Mental Model

> **Every agent SDK is the ai10 loop plus named hooks into it. Before adopting one, be able to point at each primitive and say which line of your loop it replaces, and what policy it chooses for you.**

- **The loop is the same:** model, tools, repeat until an answer with no tool call. The OpenAI runner and Claude agent-loop pages both describe exactly this.
- **Primitives are places in that loop:** before the first model call (input guardrails), around each tool call (schemas, approval, hooks), at the final answer (output guardrails, structured output), between turns (handoffs, turn limits), across runs (sessions, checkpoints).
- **The SDKs differ in policy:** which agent runs a guardrail, whether a limit raises or returns, what a handed-off agent sees, whether approval blocks or suspends. Bugs live there, so that is what the tests pin down.

---

## 2. Recognition Reflex

| The prompt says | Reach for |
|---|---|
| "One agent, a few tools, a few steps" | The ai10 loop. A framework adds more than it saves |
| "Route each customer to billing or refunds" | A handoff (OpenAI `handoffs`, LangGraph conditional edge), with a filter on what the next agent sees |
| "Research a subtask without filling the main context" | A subagent or agent-as-tool that returns only its final message (ai13's context isolation) |
| "A human approves the refund, maybe tomorrow" | A **suspendable** interrupt with serialized state (ai11), not a blocking callback |
| "The result feeds a database" | Structured output with a schema, a retry limit and a named failure |

---

## 3. The Primitives, Mapped

"Not read" means that page was not read, so nothing is claimed. Section 5's mini-framework uses the same names for simplified versions; its structured-output retries follow the Claude page, not OpenAI's `output_type`.

| Primitive | ai10 / ai11 | OpenAI Agents SDK | Claude Agent SDK | LangGraph |
|---|---|---|---|---|
| Agent | prompt + tool list | `Agent(name=, instructions=, tools=, handoffs=, output_type=)` | `query()` with `ClaudeAgentOptions(system_prompt=, allowed_tools=, ...)`; subagents as `AgentDefinition` | a compiled `StateGraph` |
| Tools | tool table, validated args | decorated function; schema from the signature via Pydantic; `failure_error_function` | `@tool(name, description, schema)` in `create_sdk_mcp_server`, called `mcp__{server}__{tool}`; `"is_error": True` | not read |
| Handoff | ai13 | `handoffs=[...]`, a tool named `transfer_to_<agent_name>`; `input_filter`; `Agent.as_tool()` | subagents via the `Agent` tool: fresh context unless forked, only the final message returns; background by default | `Command(goto=...)`, conditional edges |
| Guardrails | ai10 §6 | `input_guardrails` (first agent), `output_guardrails` (last agent); a tripwire raises | `PreToolUse` hook returning `permissionDecision: "deny"`; allow and deny rules | no named primitive on pages read |
| Sessions | ai07, ai11 | `session=SQLiteSession(...)`; `get_items`, `add_items`, `pop_item`, `clear_session` | on disk; `resume=`, `fork_session=`, `continue_conversation=`; `ClaudeSDKClient` | checkpointer + `thread_id`; Store across threads |
| Tracing | ai16 | on by default: agent, generation, function, guardrail, handoff spans | message stream (`ResultMessage` carries cost, turns, session id) and hooks; no tracing page read | LangSmith mentioned, not read |
| Approval | ai11 §3 | `needs_approval`; `result.interruptions`; `to_state()`, `approve`, `reject` | `can_use_tool` callback; a `PreToolUse` hook can return `defer` | `interrupt()` + checkpointer + `Command(resume=...)` |
| Stop | ai10 §4 | `max_turns` raises `MaxTurnsExceeded` by default (`error_handlers={"max_turns": ...}` can return an output instead) | `max_turns`, `max_budget_usd`; subtypes `error_max_turns`, `error_max_budget_usd` | `recursion_limit` raises `GraphRecursionError` |
| Structured output | ai07, ai25 | `output_type=` a Pydantic model | `output_format={"type": "json_schema", ...}`; `error_max_structured_output_retries` | not read |

Two things a feature list hides:

1. **Limits surface differently:** by default two SDKs raise, Claude returns a result subtype (and a single-shot `query()` then raises too). Convert all of them into your own stop reasons at one boundary; ai10 already said to read stop reasons, not answers.
2. **"Handoff" means two things.** An OpenAI handoff *transfers control*: the next agent sees the conversation (unless filtered) and gives the final answer. A Claude subagent is *delegation*: by default it starts fresh with only the prompt string, only its final message returns, and the parent stays in charge. Two exceptions on the Subagents page: a **fork** (`subagent_type: "fork"`, which Claude can start with nothing configured from Claude Code v2.1.302) inherits the parent conversation, and subagents run in the **background** by default (the Agent tool returns `status: "async_launched"` and the report arrives in a later turn). Control transfer versus delegation is ai13's split.

---

## 4. The SDKs on the Page (shown from the docs, not run here)

Copied from the pages named, read 2026-12-08. Check them against the version you pin.

**OpenAI Agents SDK.** Handoffs (Handoffs page); a run is `Runner.run_sync(agent, "...")` and its answer is `result.final_output` (home page):

```python sdk-not-run
from agents import Agent, handoff

billing_agent = Agent(name="Billing agent")
refund_agent = Agent(name="Refund agent")

triage_agent = Agent(name="Triage agent", handoffs=[billing_agent, handoff(refund_agent)])
```

For tools, the Agents page imports `tool` from `agents.decorators` and the Tools page also uses `@function_tool`: two documented names for the same decorator. Approval on the Human-in-the-loop page (separate pieces, body elided):

```python sdk-not-run
# 1. mark the tool
@tool(needs_approval=True)
async def cancel_order(order_id: int) -> str:
    ...

# 2. after the run pauses: state = result.to_state(), then for each item in result.interruptions
state.approve(interruption, always_approve=False)

# 3. resume the top-level agent with the state
result = await Runner.run(agent, state)
```

The page warns that serialized state is not authenticated and that approval does not guarantee exactly-once execution: ai11's trusted state and idempotency keys.

**Claude Agent SDK.** Guardrails are hooks: the Hooks page registers `hooks={"PreToolUse": [HookMatcher(matcher="Write|Edit", hooks=[protect_env_files])]}`, and the callback returns `"permissionDecision": "deny"` inside `hookSpecificOutput` for a `.env` path, or `{}` for no decision.

The agent-loop page says `max_turns` counts each tool-calling turn **plus one** for the final answer; without it the run ends `error_max_turns`. The approvals page says `can_use_tool` keeps the run paused until it returns, and suggests a hook returning `defer` when the human may take longer than the process can wait: ai11's blocking versus suspending.

**LangGraph.** An interrupt (Interrupts page; resume by invoking again with `Command(resume=True)` and the same `thread_id` config):

```python sdk-not-run
from langgraph.types import interrupt

def approval_node(state: State):
    # Pause and ask for approval
    approved = interrupt("Do you approve this action?")

    # When you resume, Command(resume=...) returns that value here
    return {"approved": approved}
```

The rules: a checkpointer and `thread_id` are required; **the node restarts from the top on resume**, so code before `interrupt()` runs twice and must be idempotent; `interrupt()` raises, so a bare `try/except` swallows the pause.

---

## 5. The Same Primitives, Built Small and Tested

The lesson's own code, on ai10's conventions: a tool error is an observation the model can act on, every stop has a name, and an approval suspends the run into JSON that a new process can resume (ai11's durability test).

### 5.1 Tools, traces, sessions

Arguments the model wrote are untrusted input (ai10 §6), so they are validated before the function runs. Note the `bool` check: `isinstance(True, int)` is true in Python, so without it `{"qty": True}` passes as an integer.

```python
import json

TYPES = {"string": str, "integer": int, "number": (int, float), "boolean": bool, "object": dict, "array": list}

def validate(schema, value, path="$"):
    """A tiny JSON Schema subset (type, required, properties, additionalProperties). Empty list means valid."""
    t = schema.get("type")
    if t and (not isinstance(value, TYPES[t]) or (isinstance(value, bool) and t in ("integer", "number"))):
        return [f"{path}: expected {t}, got {type(value).__name__}"]
    errs = []
    if t == "object":
        props = schema.get("properties", {})
        errs += [f"{path}.{k}: required" for k in schema.get("required", []) if k not in value]
        for k, v in value.items():
            if k in props:
                errs += validate(props[k], v, f"{path}.{k}")
            elif schema.get("additionalProperties", True) is False:
                errs.append(f"{path}.{k}: not allowed")
    return errs

class Tool:
    def __init__(self, name, description, schema, fn, needs_approval=False):
        self.name, self.description, self.schema, self.fn = name, description, schema, fn
        self.needs_approval = needs_approval

    def spec(self):  # what the model is shown
        return {"name": self.name, "description": self.description, "parameters": self.schema}

def tool(schema, needs_approval=False):
    """Decorator: the function name becomes the tool name, the docstring the description."""
    return lambda fn: Tool(fn.__name__, (fn.__doc__ or "").strip(), schema, fn, needs_approval)

class Tracer:  # flat, ordered spans with no clock, so runs compare exactly; real SDKs nest them
    def __init__(self):
        self.spans = []

    def add(self, kind, name, **attrs):
        self.spans.append({"kind": kind, "name": name, **attrs})

    def kinds(self):
        return [s["kind"] for s in self.spans]

class Session:  # two of the four methods of the OpenAI session protocol, synchronous here
    def __init__(self, session_id):
        self.session_id, self._items = session_id, []

    def get_items(self):
        return [dict(i) for i in self._items]

    def add_items(self, items):
        self._items.extend(dict(i) for i in items)
```

### 5.2 Agents, handoffs, the scripted model

```python
class Handoff:
    def __init__(self, agent, input_filter=None):
        self.agent, self.input_filter = agent, input_filter
        self.tool_name = "transfer_to_" + agent.name.lower().replace(" ", "_")

class Agent:
    def __init__(self, name, instructions="", tools=(), handoffs=(), input_guardrails=(), output_guardrails=(),
                 output_schema=None):
        self.name, self.instructions, self.tools = name, instructions, list(tools)
        self.handoffs = [h if isinstance(h, Handoff) else Handoff(h) for h in handoffs]
        self.input_guardrails, self.output_guardrails = list(input_guardrails), list(output_guardrails)
        self.output_schema = output_schema

    def offered(self):  # a handoff is offered to the model as one more tool
        return [t.name for t in self.tools] + [h.tool_name for h in self.handoffs]

def remove_tool_items(messages):
    """A handoff input filter: drop tool calls and tool results."""
    return [m for m in messages if m["role"] != "tool" and "tool" not in m]

class ScriptedModel:
    """Stands in for the LLM: turn n of a run returns script[n], {"tool": name, "args": {...}} or {"final": x}.
    The turn count lives in the run state, so a resumed run picks up the script where it paused."""
    def __init__(self, script):
        self.script, self.calls = script, []

    def __call__(self, agent, messages, offered, turn):
        self.calls.append({"agent": agent.name, "offered": list(offered), "seen": [dict(m) for m in messages]})
        return self.script[turn] if turn < len(self.script) else {"final": "(script exhausted)"}
```

### 5.3 The runner

The state is one JSON-serializable dict. `messages` is what the current model sees; `log` is what happened, and it is what goes to the session. They differ after a filtered handoff, so a filter that hides tool results from the next agent does not erase them from your records.

```python
GUARDRAIL_STOPS = ("input_guardrail_tripped", "output_guardrail_tripped")

class RunResult:
    def __init__(self, stop_reason, final_output, state, tracer, info=None):
        s = json.loads(state)
        self.stop_reason, self.final_output, self.state, self.tracer, self.info = stop_reason, final_output, state, tracer, info
        self.last_agent, self.turns, self.log = s["agent"], s["turns"], s["log"]
        self.interruptions = [s["pending"]] if s["pending"] else []

def _add(state, msg):
    state["messages"].append(msg)
    state["log"].append(msg)

def _finish(state, reason, output, tracer, session, info=None):
    # a tripped guardrail leaves nothing in memory; a paused run is saved when it finishes
    if session is not None and reason not in GUARDRAIL_STOPS and reason != "interrupted":
        session.add_items(state["log"][state["new_from"]:])
    return RunResult(reason, output, json.dumps(state), tracer, info)

def _execute(state, t, args, call_id, tracer):
    try:
        obs = {"result": t.fn(**args)}
    except Exception as e:  # an exception becomes an observation, not a crash
        obs = {"error": f"{type(e).__name__}: {e}"}
    tracer.add("function", t.name, call_id=call_id, ok="error" not in obs)
    _add(state, {"role": "tool", "call_id": call_id, "content": obs})

def _agents_by_name(agent, seen=None):
    seen = {} if seen is None else seen
    if agent.name not in seen:
        seen[agent.name] = agent
        for h in agent.handoffs:
            _agents_by_name(h.agent, seen)
    return seen

def run(agent, user_input, model, session=None, max_turns=10, max_output_retries=2, run_id="run-1"):
    tracer = Tracer()
    history = session.get_items() if session is not None else []
    state = {"run_id": run_id, "agent": agent.name, "turns": 0, "retries": 0, "pending": None,
             "new_from": len(history), "messages": [dict(m) for m in history], "log": [dict(m) for m in history]}
    _add(state, {"role": "user", "content": user_input})
    tracer.add("trace", run_id)
    tracer.add("agent", agent.name)
    for g in agent.input_guardrails:  # first agent only, before the first model call
        tripped, info = g(user_input)
        tracer.add("guardrail", g.__name__, tripped=tripped)
        if tripped:
            return _finish(state, "input_guardrail_tripped", None, tracer, session, info)
    return _loop(state, agent, model, session, max_turns, max_output_retries, tracer)

def _loop(state, agent, model, session, max_turns, max_output_retries, tracer):
    while True:
        if state["turns"] >= max_turns:
            return _finish(state, "max_turns", None, tracer, session)
        reply = model(agent, state["messages"], agent.offered(), state["turns"])
        state["turns"] += 1
        tracer.add("generation", agent.name, turn=state["turns"])
        if "final" in reply:
            out = reply["final"]
            _add(state, {"role": "assistant", "content": out})
            errs = validate(agent.output_schema, out) if agent.output_schema else []
            if errs:
                if state["retries"] >= max_output_retries:
                    return _finish(state, "output_invalid", None, tracer, session, errs)
                state["retries"] += 1
                _add(state, {"role": "system", "content": "Your answer did not match the schema: " + "; ".join(errs)})
                continue
            for g in agent.output_guardrails:  # only the agent that produced the final output
                tripped, info = g(out)
                tracer.add("guardrail", g.__name__, tripped=tripped)
                if tripped:
                    return _finish(state, "output_guardrail_tripped", None, tracer, session, info)
            return _finish(state, "finished", out, tracer, session)
        name, args = reply["tool"], reply.get("args", {})
        call_id = f"{state['run_id']}:{state['turns']}"  # stable across resume: usable as an idempotency key
        _add(state, {"role": "assistant", "tool": name, "args": args, "call_id": call_id})
        handoff = next((h for h in agent.handoffs if h.tool_name == name), None)
        if handoff is not None:
            tracer.add("handoff", f"{agent.name} -> {handoff.agent.name}")
            _add(state, {"role": "tool", "call_id": call_id, "content": {"transferred_to": handoff.agent.name}})
            if handoff.input_filter:
                state["messages"] = handoff.input_filter(state["messages"])
            agent, state["agent"] = handoff.agent, handoff.agent.name
            tracer.add("agent", agent.name)
            continue
        t = next((t for t in agent.tools if t.name == name), None)
        if t is None:
            err = f"unknown tool {name!r}; valid tools: {', '.join(agent.offered())}"
        else:
            errs = validate(t.schema, args)
            err = "invalid arguments: " + "; ".join(errs) if errs else None
        if err:
            _add(state, {"role": "tool", "call_id": call_id, "content": {"error": err}})
            continue
        if t.needs_approval:
            state["pending"] = {"call_id": call_id, "agent": agent.name, "tool": name, "args": args}
            tracer.add("interrupt", name, call_id=call_id)
            return _finish(state, "interrupted", None, tracer, session)
        _execute(state, t, args, call_id, tracer)

def resume(state_json, start_agent, model, decisions, session=None, max_turns=10, max_output_retries=2):
    """Continue a paused run from its JSON state alone. decisions maps a call_id to True (approve) or to a
    rejection message the model will read."""
    state = json.loads(state_json)
    if not state["pending"]:
        raise ValueError("run is not interrupted")
    agent = _agents_by_name(start_agent)[state["agent"]]
    tracer = Tracer()
    tracer.add("trace", state["run_id"])
    tracer.add("agent", agent.name)
    p = state["pending"]
    d = decisions.get(p["call_id"])
    if d is None:  # no decision yet: stay paused
        return _finish(state, "interrupted", None, tracer, session)
    state["pending"] = None
    if d is True:
        _execute(state, next(t for t in agent.tools if t.name == p["tool"]), p["args"], p["call_id"], tracer)
    else:
        _add(state, {"role": "tool", "call_id": p["call_id"], "content": {"error": f"rejected by a human: {d}"}})
    return _loop(state, agent, model, session, max_turns, max_output_retries, tracer)
```

The checks drive every primitive above with scripted models, and each assert was confirmed to fail on a deliberately broken copy.

---

## 6. Policies the SDKs Choose for You

1. **Parallel input guardrails.** The OpenAI page says input guardrails run alongside the agent by default (`run_in_parallel=True`), so a tripwire can fire after the model, and maybe tools, have started. `run_in_parallel=False` makes it finish first. With side-effecting tools, block.
2. **Guardrail scope.** First agent for input, last agent for output, so a check on a middle agent may never run. The same page has tool guardrails that run on every guarded function-tool invocation (not on handoff calls or hosted tools); put must-run checks on the tools.
3. **What a handed-off agent sees:** everything by default; `remove_all_tools` does not redact tool data copied into ordinary messages.
4. **Blocking versus suspending approval.** A Claude `can_use_tool` callback holds the run open; OpenAI and LangGraph interrupts hand you state to resume later. A human will not approve inside your HTTP timeout (ai11).
5. **Replay on resume.** LangGraph reruns the node; OpenAI does not promise exactly-once. Key side effects by `(run_id, step)`, as the mini-framework's `call_id` does.
6. **Budget overshoot.** Claude checks spend after each response, so a run can pass `max_budget_usd` by one response plus running subagents' spend.

---

## 7. Framework or Thin Loop

Anthropic's "Building effective agents" advises starting with direct LLM API calls and, if you use a framework, understanding the code under it: "Incorrect assumptions about what's under the hood are a common source of customer error." Section 6 is a list of such assumptions.

| Question | Thin loop | Framework |
|---|---|---|
| Primitives needed | tools, a turn limit, stop reasons | durable interrupts, handoffs, sessions, tracing together |
| Debuggability | every prompt and observation is yours to print | read its traces; learn where it builds the prompt |
| Lock-in | none | agent definitions, state and trace formats are SDK-specific; a vendor SDK may tie you to its models or runtime |
| Upgrade churn | you change it when you choose | APIs move between versions: the OpenAI releases page showed a 1.0.0 pre-release while the docs track the 0.x line, so read the changelog before upgrading |

A defensible answer: **keep the hand-written loop for a small agent; adopt a framework when you need two or more of durable interrupts, handoffs and built-in tracing; then pin the version, convert its limits into your stop reasons, and keep tools as plain functions so the decorator is the only SDK-specific line.**

Visual (planned): the ai10 loop drawn once, with each SDK primitive pinned where it acts.

---

## 8. Pitfalls Checklist

1. Naming primitives without saying which line of the ai10 loop each replaces.
2. A safety check as an input guardrail on a non-first agent or an output guardrail on a non-last agent: it never runs.
3. Relying on a parallel input guardrail to stop side-effecting tool calls, or on a blocking approval callback as a workflow.
4. Side effects before `interrupt()`, or in a replayable step, with no idempotency key.
5. Letting a handoff filter decide what is logged, so the audit trail loses tool results.
6. Setting `max_turns` to the number of tool calls and forgetting the answer turn.
7. Handling `MaxTurnsExceeded`, `GraphRecursionError` and `error_max_turns` in three places instead of one set of stop reasons.
8. Loading serialized run state from untrusted storage, or saving a guardrail-tripped exchange into session memory.
9. Quoting an SDK API from memory; names change between versions.

---

## Drills

1. For handoff, input guardrail, session and approval, name the point in the ai10 loop where each acts.
2. An OpenAI-style chain runs triage, then billing, then refunds. Whose input guardrails run? Whose output guardrails?
3. A Claude agent needs four tool calls and an answer. What is the smallest `max_turns` that lets it finish, and what subtype do you get with one less?
4. Why is a parallel input guardrail a poor fit when the first tool call sends an email?
5. A LangGraph node writes a database row, then calls `interrupt()`. What happens on resume, and how do you fix it?
6. Compare an OpenAI handoff and a Claude subagent: who gives the final answer, what does the second agent see by default, and how do a fork and a background subagent change that?
7. Why does the mini-framework keep `messages` and `log` separate? What breaks if the filter is applied to both?
8. Give two reasons to keep a thin loop and two to adopt a framework, each tied to a primitive.

## Homework

1. Add a `max_cost` stop to the mini-framework (each scripted reply carries a cost). Write the assert first and watch it fail.
2. Add tool-level guardrails that run on every tool call whichever agent makes it. Show with a three-agent chain that the middle agent's input guardrail never runs and the tool-level one does.
3. In a scratch virtual environment, port your ai10 agent's tools to one real SDK. List every behaviour that differed from what you assumed, and check each against the docs for the version you installed.
4. Write a one-page decision record for a realistic agent: thin loop or framework, which primitives decided it, and how you contain lock-in and upgrades.

---

## Sources

Read on 2026-12-08. Code marked `sdk-not-run` is copied from these pages, with the omissions stated in the text.

- **OpenAI Agents SDK** docs (openai.github.io/openai-agents-python): home, Agents, Tools, Handoffs, Guardrails, Running agents, Sessions, Tracing, Human-in-the-loop. No version on the docs pages; the GitHub releases page listed v0.26.2 as latest stable (1 December 2026) and a v1.0.0-alpha.5 pre-release.
- **Claude Agent SDK** docs (code.claude.com/docs/en/agent-sdk): Overview, Quickstart, How the agent loop works, Custom tools, Subagents, Hooks, Handle approvals and user input, Structured outputs, Sessions. The claude-agent-sdk-python releases page listed v0.2.190 as latest (4 December).
- **LangGraph** docs (docs.langchain.com/oss/python/langgraph): Overview, Interrupts, Persistence, Graph API. The latest LangGraph release number was not checked.
- Anthropic, **"Building effective agents"** (anthropic.com/engineering, 19 December 2024): workflows versus agents, patterns, advice on frameworks.

Not read, so nothing above relies on them: OpenAI streaming, MCP and API reference; Claude permissions, MCP, session storage, cost and observability pages; LangGraph tools, prebuilt agents, streaming and LangSmith; LangChain agents and middleware.

## Further reading (not consulted)

Other agent frameworks (AWS Strands Agents, Google ADK, CrewAI, AutoGen, Pydantic AI); durable execution engines (Temporal, Restate) applied to agents.

*Last reviewed: 2026-12-08.*
