# ds28 — Recursion Fundamentals: video script

Pilot lesson video for AlgoArch. Source lesson: `data/new_lessons/ds28-recursion-fundamentals.md`. Every number below comes from that lesson's tested code (242,785 calls for `fib_naive(25)`, 49 for `fib_memo(25)`, 15 and 9 calls for `fib(5)`, 369,511 and 201 for the 10 by 10 grid, 128 subsets and 5,040 permutations at n = 7, depth about 17 for a balanced tree of 100,000 nodes).

Format: cold-open hook, then the AlgoArch intro (rendered once, reused), then the chapters, then the AlgoArch outro. Narration voice: Kokoro `af_bella` at speed 0.88. No domain or URL on screen; the brand is the name AlgoArch only.

Total narration: 1008 words, about 6.1 minutes at 165 words per minute.

## hook — Hook

**On screen:** Big counter: 242,785 calls rolls up, then collapses to 49; label fib of 25

**Narration:**

Here is a number that should bother you. To work out one Fibonacci number below a hundred thousand, a plain recursive function makes two hundred and forty-two thousand, seven hundred and eighty-five calls. Add a single line, and the same function makes forty-nine. Same answer. Same idea. The difference is the whole of recursion, and in the next few minutes you will see exactly where it comes from.

## queue — The queue

**On screen:** A row of people; the question travels forward as speech bubbles, the zero at the front, answers 1, 2, 3 travel back

**Narration:**

Imagine you are standing somewhere in a long queue, and you want to know how many people are in front of you. You cannot see the front. So you ask the person ahead of you. They cannot see the front either, so they ask the person ahead of them. And so on, until someone at the very front says: nobody is ahead of me. Zero. That answer travels back down the queue, and every person adds one. That is recursion. A question that asks a smaller version of itself, and one place where it simply stops.

## questions — Three questions

**On screen:** Three numbered cards appear in turn; a small code card shows f(n-1) with a green check and f(n) with a red cross

**Narration:**

To write a recursive function, do not start with code. Say, in one sentence, what the function returns. Then assume that sentence is true for every smaller input. You only have two jobs: answer the smallest case directly, and combine the smaller answers correctly. So before you type, ask three questions. What does the function return, including the edge case? What are the base cases, the inputs you answer without calling yourself? And does every call move strictly closer to a base case? A call to f of n minus one does. A call to f of n never stops.

## power — Power and Hanoi

**On screen:** Left: power(2,10) halving chain 10, 5, 2, 1, 0 with call cards; right: three pegs and three discs solved in seven moves

**Narration:**

Here is the habit in action. To compute x to the power n, notice that x to the n is half times half, where half is x to the n over two. So the function calls itself on half the problem. Ten becomes five, then two, then one, then zero, and zero is the base case: the answer is one. Five calls instead of ten. Now the towers of Hanoi. You never plan the whole sequence. You trust that the function can move n minus one discs anywhere. Move that pile out of the way, move the big disc across, bring the pile back on top. Three lines of code. The base case, zero discs, is simply do nothing. Forget it, or return the wrong value, and the function either never stops, or quietly gives the wrong answer. So always test the smallest input first.

## tree — The recursion tree

**On screen:** fib(5) call tree drawn in call order, 15 nodes; repeated subtrees shaded; sticky notes; memo version with 9 calls; counters 15 to 9 and 242,785 to 49

**Narration:**

Every call is a node, and every call it makes is a child. That picture is the recursion tree, and almost every question about recursion is really a question about this tree. How big is it, and how tall? Its size is the running time. Its height is the memory. Look at the tree for Fibonacci of five. It has fifteen calls. But look closely: Fibonacci of three appears twice, and Fibonacci of two appears three times. The same question, asked and answered again and again. Now do what you would do in real life. Write the answer on a sticky note the first time, and look at the note the next time. That is a cache, and in code it is one dictionary check. The tree collapses from fifteen calls to nine. For Fibonacci of twenty-five, from two hundred and forty-two thousand calls to forty-nine. The recurrence did not change. We only stopped repeating ourselves.

## cache — Dynamic programming

**On screen:** Two panels: calls versus distinct inputs; a 10 by 10 grid with a counter 369,511 to 201

**Narration:**

This is dynamic programming in one sentence: recursion where each distinct input is computed once. Count the distinct inputs against the number of calls. If they are far apart, a cache helps enormously. If every input appears once, like walking a tree, a cache buys you nothing. The same trick turns counting paths across a ten by ten grid from over three hundred and sixty-nine thousand calls into two hundred and one.

## stack — Stack depth

**On screen:** A stack of plates grows for sum_to(5) and shrinks; a gauge hits the limit with RecursionError; balanced tree 17 levels versus a straight line of 100,000

**Narration:**

Now the cost nobody mentions. Every call that has not finished sits on the call stack, like a pile of plates. Sum to n, written recursively, stacks n plates before it can add anything. Python typically allows about a thousand. Go past that, and you get a recursion error. A loop does the same job with no pile at all. So when your calls form a line, not a tree, write a loop. Depth is the length of the longest chain of calls. A balanced tree of a hundred thousand nodes is only about seventeen levels deep. The same nodes in a straight line are a hundred thousand deep.

## explicit — The explicit stack

**On screen:** Expression tree for 10 - (4 - 1); two columns work stack and values stepping through; final 7; a swapped order showing the wrong answer

**Narration:**

When depth is a real risk, you can build the stack yourself. A call frame is three things: the arguments, the local variables, and where to resume once a child finishes. Use a list as the stack. If the work happens before the children, you need nothing more. If it happens after, push the node back, marked ready to combine. Take ten minus, open bracket, four minus one. Push the node as ready, push the right child, then the left, so the left comes off first. Swap them and the answer is wrong. This two-phase trick is what you write when the interviewer says: now do it without recursion.

## enumerate — Enumeration

**On screen:** Subsets tree of a, b, c with 8 leaves; permutations count 3! = 6; big counters 128 and 5,040

**Narration:**

Recursion can also list things. For every subset of a list, each item is either in or out. Two choices per item, so two to the n leaves: seven items, one hundred and twenty-eight subsets. For every ordering, there are n choices for the first place, n minus one for the next, and so on: n factorial. Seven items, five thousand and forty. Each recursion tree has the answers at its leaves. The next lesson, backtracking, is this same tree, walked with one shared list and one extra rule: give up a branch early, the moment it cannot work.

## recap — Recap

**On screen:** Four icons with one-line reminders; next lesson card Backtracking; the AlgoArch outro follows

**Narration:**

So remember four things. Say what the function returns. Make the base case solid. Count the tree, and cache the repeats. And watch the depth. If the data is a tree, or the choices form a tree, use recursion. If the calls form a line, use a loop. Next up: backtracking. See you there.
