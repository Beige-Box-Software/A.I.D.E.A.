# Issue tracker

`AGENTS.md` wins over this page. The engineering skills look for it at this path, so don't move or rename it.

Bugs and work items are GitHub issues in this repository. Specs, plans, research notes and reports are not. Anyone can read an issue here, so put nothing private in one.

## When a skill publishes or fetches

- **A spec, a plan or a research note** (`/to-spec`, `/research`): open no issue for it, because issues here are public. Keep it out of git until the maintainer agrees to it. Then a spec goes in `design/` with a Status line, like the specs already there. A research note stays out of git.
- **Tickets** (`/to-tickets`, `/wayfinder`): open one issue each. Name the file in `design/` it comes from, when there is one.
- **Fetching a ticket or its spec** (`/implement`, `/code-review`): read the issue and its comments, then open the spec that the issue names.

**PRs as a request surface: no.** `/triage` reads this line. It works through issues only.

## Commands

Use `gh api`, inside a clone. It works on the Mac and in cloud sessions, and it fills in `{owner}/{repo}` by itself. Cloud sessions refuse `gh issue` and `gh pr`.

```bash
# open an issue
gh api repos/{owner}/{repo}/issues -f title='<title>' -F body=@<file> -f 'labels[]=<label>'
# read one, then its comments
gh api repos/{owner}/{repo}/issues/<n>
gh api repos/{owner}/{repo}/issues/<n>/comments
# list open issues with a label, without pull requests
gh api -X GET repos/{owner}/{repo}/issues -f state=open -f labels='<label>' -F per_page=100 --jq '.[] | select(.pull_request | not) | {number, title}'
# comment, add a label, remove a label, assign, close
gh api repos/{owner}/{repo}/issues/<n>/comments -F body=@<file>
gh api repos/{owner}/{repo}/issues/<n>/labels -f 'labels[]=<label>'
gh api -X DELETE repos/{owner}/{repo}/issues/<n>/labels/<label>
gh api repos/{owner}/{repo}/issues/<n>/assignees -f 'assignees[]=<login>'
gh api -X PATCH repos/{owner}/{repo}/issues/<n> -f state=closed
# read a pull request, then its diff
gh api repos/{owner}/{repo}/pulls/<n>
gh api repos/{owner}/{repo}/pulls/<n> -H 'Accept: application/vnd.github.diff'
```

## Maps for `/wayfinder`

- The map is one issue labelled `wayfinder:map`. It holds the notes, the decisions so far and what is still unclear.
- A ticket on the map is a sub-issue, labelled `wayfinder:<type>` (`research`, `prototype`, `grilling` or `task`). Link it with `gh api repos/{owner}/{repo}/issues/<map>/sub_issues -F sub_issue_id=<id>`.
- When one ticket blocks another, run `gh api repos/{owner}/{repo}/issues/<blocked>/dependencies/blocked_by -F issue_id=<id>`. Both commands take the issue's `id` from the read command, not its number.
- The next ticket is the first open one on the map that nobody is assigned to and nothing open blocks. Assign it before you start. When it is done, comment the answer, close it, and add a line with its link to the map's decisions.
