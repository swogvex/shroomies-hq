# Security policy

## Reporting a vulnerability
Please **do not open a public issue**. Use GitHub's *Report a vulnerability* (private advisory) on this
repository, or email **git.swogvex@gmail.com** with "security" in the subject. Include the URL, steps to
reproduce and the impact you expect.

- You get an answer within **3 working days** and a first assessment within **10 working days**.
- Fixes go live as soon as they are ready; the advisory is published afterwards, crediting you if you wish.
- Please give reasonable time before disclosing (coordinated disclosure, 90 days by default).

## Scope
In scope: `shroomieshq.xyz` and its subdomains, the fan wall and its API, the admin panel, this repository.
Out of scope: Vercel, Neon, GitHub and the official players (Apple, Spotify, YouTube) themselves;
denial of service and volume testing; social engineering; reports that need a compromised device.

Please test against your own notes only, never read or change other people's wall notes, and stop as
soon as you can show the problem.

## How the site is built to be safe
Static pages with a strict Content Security Policy (hashes, no inline handlers, no `eval`) · HSTS,
`frame-ancestors 'none'`, `nosniff` · no visitor cookies · every wall note validated on the server,
rate-limited and read by a person before it shows · IPs stored only as a daily-rotating hash and deleted
after 24 h · delete codes stored hashed · admin behind a hashed password and a short session · secrets
only in Vercel's environment, never in the repository · CI runs type checks, tests, axe and Lighthouse on
every pull request.
