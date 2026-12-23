# When it has already happened

Stay calm, keep the traces, close the way in, and only then clean. Ask before each step that cuts people off or cannot be undone, and keep a dated list of what was seen and done.

## A secret leaked

1. Make a new one and put it in use. Then revoke the old one. If it is being misused now, revoke first and accept the outage.
2. Read the provider's log for what the old one did since the day it leaked. Look for new keys, users, machines and forwarding rules made with it.
3. Find out how it got there and close that: a hook that scans for secrets, an ignored file, a role in place of a key.
4. Rewriting history is tidying. Others may already have copies, so it never replaces step 1.

## Someone is or was inside

1. **Keep.** Before restarting or deleting: processes, connections, logins, recent files, scheduled jobs, logs. Copy them, and a disk snapshot if possible, to another machine.
2. **Contain.** Cut the machine from the network but leave it on. End sessions, and change credentials from a clean machine: whatever was on this one is known.
3. **Look for ways back.** Accounts, `authorized_keys`, cron and timers, services, start-up files, web folders, new admin users and API keys, changed packages.
4. **Find the first door** in the logs, and build the times into one line. Say what is known and what is guessed.
5. **Rebuild** from clean sources when they had high rights. A cleaned machine is only one where nothing more was found. Restore data from before the first sign, and close the door before going back online.
6. **Watch** the same door and the old credentials for some weeks.

## Being flooded or guessed at

Turn on the provider's protection, limit by account and by source, keep something cheap to serve, and save samples of the traffic. Check that it is not a cover for something quieter.

## Telling people

If personal data may have been reached, the law may set a short time to report it, 72 hours in Thailand (PDPA) and in the EU (GDPR) in many cases. Say so early, and leave that decision to the user and their lawyer. Tell users what happened, what was reached and what to do, without guessing.
