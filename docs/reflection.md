# Reflection on building this with an AI assistant

Arman Nurmakhanbetov, KBTU, Software Engineering, TSIS #01.

I started this project with a plan that was not mine. A month earlier I had used
Bolt.new for two other coursework builds: it writes a React application, installs a
hundred packages, asks for a hosting account and hands back something I cannot read.
The brief said to use a vibe-coding tool, so that is what I reached for. I described
the metro idea into it, got a scaffold, and stopped. I stopped because I could not tell
whether the code was good, and the assignment asked me to argue that it was. That is the
honest centre of this reflection.

So the workflow became a conversation with Qoder Desktop, under one rule I set before
any code was written: plain files, no framework, no build step, no dependency I had not
chosen. That single constraint changed everything else. When the
site is ten HTML pages, one data file, eight modules and three dictionaries, I can open
any file and read it. When a change is wrong, I can see the wrong line. The assistant
did most of the typing, and I kept the part I was actually graded on: deciding what is
true.

The assistant was wrong often, and the pattern was consistent. It wrote confident
sentences about the project that were not in any file. In the first draft of the test
report it claimed defects that had never happened and invented key names to describe
them. In the diagrams it invented a function called `HomeModule.descent(progress)`,
which does not exist. It wrote a privacy page where both columns had the same heading
because it pointed two `<h2>` elements at the same dictionary key, and it wrote the
Kazakh fallback text as a paraphrase rather than the translation. Every one of those was
found by reading, not by running: the quality gate was green through all of them.

That is the thing I would tell the next student doing this assignment. A passing test
suite is not a description of the software, it is a description of the tests. The
duplicated `</html>` tail on two pages, the white box that was supposed to be a progress
bar, the heading printed twice: all three survived a green suite and were caught by
looking at a screenshot or at the file itself. After that I made the tool prove itself.
I injected five known faults into the repository and checked the gate went red on each
one, then ran the suite with the translation files emptied so I could watch it fail
rather than assume it could.

Two later rounds taught the same lesson twice more. When I said the site lagged, the
first answer was a set of rewrites and a comment stating a frame rate nobody had
measured, so I made it build the measurement tool instead; that tool then caught the
assistant's own fix for a readability bug running four times slower than the code it
replaced. When I asked for the page to stop looking generated, it wrote a guard against
the defect as it remembered it: the rule matched a literal dot, the file used an HTML
entity, and the guard was blind to the exact case it existed for. Neither of those shows
up as a red test, because both were green. They showed up when I ran the same command
against the previous commit and against the line as it had actually been written, which
is now the way I check any claim the assistant makes about its own work.

What I did myself: the concept and the six-line map of my own life, the factual content
in `bolt_prompts.md`, every decision about what not to build, the rejection of the
account system and the visitor counter because both would have made the privacy page a
liar, and the final judgement on every sentence a screen reader announces. What the
assistant did: the CSS tokens, the ride engine, the locale machinery, the two test
tools, and most of the documents in `docs/` in first draft.

Would I do it this way again? Yes, but I would reverse the order. I wrote the
requirements first and they were wrong in four places, and I corrected them after the
build proved it. Next time the first artefact would be the smallest thing that runs,
because the argument gets much easier when you can point at a working page instead of
describing one.
