# Trio repository instructions

## Commit hours

- Use Australia/Melbourne local time, including daylight saving. Check it with `TZ=Australia/Melbourne date '+%a %Y-%m-%d %H:%M %Z'` before creating or rewriting commits.
- On Monday through Friday, do not create or rewrite commits from 9:00 am until 5:30 pm. This includes commits, amends, and operations that create replacement commits, such as rebasing or squashing. Commits may resume at 5:30 pm. Weekends are unrestricted.
- During the weekday window, continue editing, reviewing, and testing locally. Leave completed changes in the working tree for the next allowed commit window.
- Related changes may go into one commit. Keep unrelated changes separate when practical. Do not rewrite published history without explicit authorization.
- Keep `TODO.md` and the local animation lab out of commits.
