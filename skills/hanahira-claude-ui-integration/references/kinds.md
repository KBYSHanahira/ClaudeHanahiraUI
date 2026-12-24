# Kinds of neighbour

Read the section that fits. Written in December 2026: the service's own current documents win over anything here.

## Payments

- The price comes from your server, never from the buyer's side. Use whole smallest units, and mind currencies without decimals, such as the yen.
- The buyer returning to your page proves nothing. Goods go out when the provider's message, checked, or your own question to it says "paid".
- Paid, refused, waiting, paid back in part, disputed: keep a state for each and allow only steps that make sense.
- Compare your list with theirs every day. The difference should be empty; a person looks at what is not.
- Never let card numbers touch your program: use the provider's own fields or page.

## Sign-in with others

- Use a well-known library. Code flow with PKCE, exact return addresses, `state` checked. Verify the token's signature, issuer, audience and end.
- Tie an account to the provider's own user id, not to the e-mail address, which changes hands. Join two accounts only after proving both.
- Renewing: only one renewal at a time, and save the new token before using it, as the old may already be dead. Being cut off is normal: ask the person to connect again.

## Webhooks

- Keep the raw body before anything parses it. Two secrets valid at once while changing them.
- For trying it at home use the provider's own tool that replays events, or saved real ones, not made-up shapes.
- **Sending them yourself:** an id, a time, a signature, retries over hours, a list the receiver can look at, and a way to send again. Do not call addresses inside your own network.

## Queues and workers

- Most deliver at least once: the work must bear being done twice. Say "done" only after it is.
- The time a worker may hold a message is longer than the longest work, or it is renewed. Otherwise two do it.
- What fails every time goes aside after a few tries, with its reason, and someone is told. One bad message must not hold up the rest.
- Order holds only within one key, if at all. Watch the age of the oldest message, not only the count.

## Timed jobs

- Two copies start at once, or the last run is still going: take a lock that ends by itself, renewed while the job runs.
- The machine was off at the hour: decide whether to catch up or skip. Work from "since the last success", not from "yesterday".
- Name the time zone. With summer time, an hour is missing one night a year and comes twice on another.
- Tell someone when it did *not* run. A job that fails loudly is the easy case.

## Keeping two systems the same

- One side leads for each field. If both may write, decide who wins and keep what lost.
- Ask for changes since a mark given by them, overlapping a little, and drop repeats. Save the mark after the work, not before.
- Deletions do not show up in "changed since": ask for them, or compare whole lists now and then.
- Do not send back what you have just received from there.

## Lists and pages

Go on until they say it is the end, not until a page is short. Things added while you read shift numbered pages: prefer a cursor, and expect repeats.

## Mail, text and push messages

Accepted is not delivered. Listen for bounces and complaints, and stop sending there. One message for one event, even after a retry. In trials every address is caught by a test box. People can say stop, and it is kept.

## Files from partners

Wait until the file is whole: a marker file, a rename, or a size that holds still. Check count and total against their trailer. Remember which files were done by contents, not by name. Set bad lines aside with a reason, and ask about encoding, separators and the decimal comma.

## Programs on the same machine, devices and hosts

- Another process, a serial line, a printer, a game server or a host application is a neighbour too: limits on waiting, half messages, unplugged in the middle.
- Read until a whole message is there, never "one read is one message". Give messages a length or an end, and a version.
- In a host with one main loop (games, desktop programs, editors) nothing waits there. Do the call elsewhere and hand the result back on its own turn; what it was for may be gone by then.

## Chat bots

Answer within the platform's few seconds, then follow up. Some platforms send again when they hear nothing, others just drop it. Respect limits for each room and each person. Never answer yourself.

## AI models

- Slow, sometimes busy, never twice the same. Stream or run it in the background, with a limit on time, tokens and money.
- Its answer is outside input: check the shape, try again a set number of times, and let a person confirm what cannot be undone.
- Name the exact model, and keep a few real cases to run again before changing it.

## Offering one yourself

- Write down the agreement first, with examples of refusals. Errors have a fixed code for programs and a sentence for people.
- Take a key from the caller, so that they may safely ask twice. Give lists a cursor and a largest page.
- Add, never change or take away. When it must be broken: a new version, a date, and a look at who still calls the old one.
- Limits from the first day, told in the answer itself.
