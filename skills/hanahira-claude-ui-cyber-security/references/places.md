# What goes wrong where

Read only the section for the job. Written in December 2026: for versions, known holes and exact settings, look up the current source and say when you could not.

## Web and APIs

- Fetching an address someone gave: compare the parsed host, never the start of the text (`shop.example.evil.net` begins well). Resolve it, refuse every address that is not public (loopback, private, link-local and the rest), connect to the address you checked, and check again after each redirect.
- Cookies: `HttpOnly`, `Secure`, `SameSite`. Changes made with a cookie also need a check of the origin or a token. New session at login, dead session at logout.
- CORS that reflects any origin and allows credentials gives the data to every site.
- Tokens: fix the algorithm on the server, check issuer, audience and expiry. Decoding is not verifying.
- Webhooks: the signature covers the raw body and the time, is compared in constant time, and is refused when missing.
- Passwords: Argon2id, scrypt or bcrypt. Login, reset and code entry are limited per account and per source, and answer alike whether the account exists. Reset links work once and briefly.
- Uploads: judge by content, choose the name yourself, keep them where nothing runs, serve them as downloads or from another host.
- Fill records only from named fields, or someone sends `role: admin`.
- Output is escaped for where it lands: HTML, attribute, script and URL are four different places.

## Phone and desktop apps

- Everything shipped can be read and changed: no secret in the app, and no decision only the app makes.
- Links and messages that open the app are outside input: check which app sent them and what they ask for.
- Tokens go in the system's keychain. Keep them out of backups, logs, clipboards and screenshots.
- Updates are signed and checked before they run. An installer or service with high rights loads nothing from a folder others can write to.
- Web views load only known pages, and the bridge to the system offers a few narrow calls that check their input.

## Commands, scripts and files

- Run programs with a list of arguments, not a shell line. A name beginning with `-` is an option: put `--` before it.
- Paths from outside are resolved first, then checked to lie inside the folder allowed. Links count.
- Unpacking an archive writes wherever its names say, so refuse absolute paths, `..` and links leading out, and cap the total size. For tar files in Python use `tarfile`'s `extractall(filter='data')`; `zipfile` has no such option.
- Temporary files come from the system's safe maker, not from a guessable name in a shared folder. Backups, logs and dumps are made readable by their owner alone (`umask 077`).
- Formats that can build any object (`pickle`, Java serialisation, YAML's full loader) never read outside data.
- Secrets on a command line show in the process list. Use a file only the owner can read, or standard input.

## Servers, networks and containers

- What listens: `ss -tulpn`, then ask of each why, and who may reach it. Databases, caches, dashboards and the Docker socket face nobody outside. Docker's published ports can go around `ufw`.
- SSH: keys only, no root login. Before changing SSH or the firewall keep a second session open and have a way back in.
- Security updates on, services running as their own user with only their own folders.
- Containers: not root, no `--privileged`, no mounted socket, images fixed by digest, no secrets in layers.
- Cloud: no public buckets by accident, no keys where a role would do, no `*` in a policy, alerts on new keys and new admins.
- Backups: one copy an intruder on the server cannot delete, and a restore that has really been tried.

## Packages and build

- Use the lock file and install exactly it. Check a new package's name letter by letter, its age and who keeps it.
- Run the ecosystem's audit, then ask whether the weak part is reached before raising alarm.
- Build jobs started by strangers' pull requests get no secrets. Actions are fixed to a commit. Text from a title or branch name never goes straight into a script.

## Programs with a model inside

- Whatever the model reads may try to give it orders: pages, mails, files, tool results. No wording stops that for sure, so limit what it can do.
- Its output is outside input: check it before it becomes a query, a command, a page or a payment.
- Never give it private data, outside text and a way to send things out all at once, or private data leaks; any two still need limits.
- Tools act with the rights of the person asking, and what cannot be undone waits for a person.

## Games and devices

- The player's machine lies. The server decides position, damage, prizes and purchases, and checks receipts with the shop.
- A device has its own key and no shared default password, takes only signed updates, and has debug ports shut.
