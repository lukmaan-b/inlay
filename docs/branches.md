---
order: 11.5
group: Code
title: Branches
shows: commits, branches, merges and rebases in Git
reader: Steps through the commands and watches where each branch points
after: Learn Git Branching
---
```html
<in-branches>
{"title":"Adding search on its own branch",
 "steps":["main: Set up the shop | The first commit. main points to it.",
  "main: Add a basket | main moves to the new commit.",
  "main>search: Add a search box | A new branch starts from where main is.",
  "search: Rank the results | Only search moves. main stays where it was.",
  "main: Fix the prices | Meanwhile, someone commits to main.",
  "search>main: Merge search | A merge commit has two parents, so main now has the work from both."]}
</in-branches>
```
- `branch: message | explanation` is a commit. `main>search: …` is the first commit of a new branch, or a merge of main if search already exists.
- `search^main: Rebase | …` rebases search onto main: its own commits are copied after main, and the old ones are left with a dashed outline.
- `main=search: Fast-forward | …` moves main to where search is, with no new commit.
