# Welcome to AI Engineering: the map

## Hook

A user asks your assistant a question, and it answers with complete confidence. And it is wrong. Where did it go wrong? Maybe the right document was never found. Maybe it was found, but cut in the wrong place. Maybe the prompt buried it. Maybe the model made something up. Maybe a tool call went astray. Or maybe someone slipped an instruction into the data. This course is a map of every place an AI system can break, and how to check each one.

## How each lesson works

Every lesson has the same shape. First, the idea, in one sentence you could say out loud in an interview. Second, you build it by hand, in plain code, so nothing is hidden. Third, you measure it, because an answer without a number is only an opinion. And fourth, you see where it breaks. Frameworks come later, once you know what they do for you.

## Retrieval

Part one: retrieval. You start by building a complete retrieval system in a single short file: split the documents, turn the pieces into vectors, search them, and cite the source. Then you open up each part. Tokens and embeddings, to see what a vector really measures. Chunking, because cutting documents is where most systems quietly fail. Hybrid search and reranking, to combine keywords with meaning. Then how to evaluate it, and how to make it safe, so nobody reads a document they should not.

## Prompts and evals

Part two: controlling the model. Context engineering: what goes into the prompt, how much of it, and how to ask for structured output you can trust. The automated eval harness, so every change is scored before it ships, and a regression cannot slip through. And model behavior: how temperature and sampling really work, and why caching a shared prefix changes both the speed and the bill.

## Agents

Part three: agents. You build the agent loop from scratch: think, act, observe, repeat, with a step limit and recovery from errors. Then orchestration, which saves the agent's state so a long task can pause for a human approval and carry on. Then the Model Context Protocol, a standard way to give an agent tools. And multi-agent designs, with a clear answer to when more agents help, and when they only cost more.

## Safety and cost

Part four: safety and judgment. Prompt injection, and why filtering the input is never enough. Red-teaming: attacking your own system in a structured way. Observability and cost, with traces you can replay, and a router that sends easy questions to a cheaper model. Fine-tuning versus retrieval versus plain prompting, with a ladder for choosing between them. And the hardest skill of all: knowing when not to use a model.

## Interviews

Part five: the interview itself. A framework for the whole round, including why you talk about evaluation before you draw any architecture. Then three full case studies: retrieval across a huge document collection with strict permissions, an autonomous agent platform, and a gateway in front of many model providers. And one more design: a recommendation system built on two towers.

## Serving

Part six: running models in production. Serving: why a GPU sits idle while users wait, and how paged memory and batching fix it. Semantic caching and routing, so you never pay twice for the same answer. Constrained generation, which forces the output to match a grammar, so the structure is valid every time. And alignment: preference tuning, and building training data with the help of a stronger model.

## Under the hood

Part seven: under the hood. Gradients and optimizers, the real answer to how training works. A tiny language model built from scratch, and what to do when validation loss starts rising. Attention and the transformer block, explained so you could derive it. Pretraining data and scaling laws, to decide how big a model a budget buys. Reasoning models, and what the extra thinking costs. And dataset engineering: measuring how good your labels really are.

## Agents in depth

Part eight: agents, in depth. ReAct, planning and reflection: how an agent decides its next step, and how it recovers when it is wrong. Memory, short-term and long-term, and what to do when the history grows too long. Then the agent frameworks, and what each piece does in the loop you already built by hand. And finally the tools for evaluating and tracing agents, including what those tools decide for you.

## Recap

That is the map. Eight parts, from a first retrieval system to the inside of a transformer. If an interview is close, start with retrieval, the agent loop, and the interview framework. If you want to understand the machinery, go to the under the hood part. Either way, the habit is the same: build it, measure it, and know where it breaks. Next: RAG, from scratch.
