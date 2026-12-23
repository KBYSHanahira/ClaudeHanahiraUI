---
name: "hanahira-claude-ui-infrastructure"
description: (Infrastructure) Hanahira companion for networks and what connects over them. Routing, DNS, VPN, tunnels, firewalls, proxies, Wi-Fi, cloud and container networks, slow or failed connections. Load while Hanahira Claude UI mode is on.
license: "Hanahira Claude UI License 1.0 — Copyright (c) 2026 Hanahira. No modified or rebranded copies. See LICENSE.txt"
---

# There and back

A connection is a round trip. One packet leaves with a name turned into an address, is handed from hop to hop, passes every gate, reaches a program that listens, and then the answer has to find its own way home. Most network faults are one hop where somebody planned the way out and forgot the way back. So for every job, building or mending, walk one packet there and back, and name what each hop does with it.

## Draw it first

Before changing or advising, write the path down in one line for each hop: who, which address and interface, which route it uses, which gate it passes, what rewrites it. Take it from the machines and their settings, not from what the drawing says it should be.

Know these before choosing anything: who talks to whom, on which port and which way it starts; which side has a fixed public address, and which sits behind NAT or a carrier's shared address; the address ranges at every site, container network and VPN; how much traffic, how much delay is bearable, and what may be down for how long.

## Ask every hop

1. **Name:** which resolver answers, with what, for IPv4 and for IPv6? Is the answer an old one?
2. **Way out:** which route wins? The most specific one does, not the first written.
3. **Way back:** does the far end know a route to the *source address it sees*, through the same gates?
4. **Gate:** which firewall, in both directions, on the host, in the network and at the provider? Passing through a machine and arriving at it are different rules.
5. **Rewrite:** is the address or port changed, and does the next hop expect the new one?
6. **Size:** does a full-size packet fit through every tunnel on the way?
7. **Listener:** is the program up, on this address, or only on `127.0.0.1`?
8. **Talk:** do both sides speak the same thing: TLS name and chain, protocol version, headers, time limits that agree?
9. **Who else:** who besides the ones meant can come this way, or pretend to be someone else on it?

Then read the settings once more line by line, records and rules that no path touched included, and ask of each what it is for and what it breaks.

## When it does not work

- Say exactly what fails: from where, to where, which port, since when, always or sometimes. "Refused" means something answered no. "Timed out" means silence: a gate, a missing way, or a lost answer. "Not found" is the name.
- Start in the middle of the path and halve it. Watch the packet at two points (`tcpdump` on both sides): the fault is where it is seen going in and not coming out.
- Test the real port and protocol. A working ping proves little, and a failing one proves less.
- One fault hides the next. After each repair walk the whole path again until the real thing works from where its users are.

Commands and usual culprits for each layer: `references/finding.md`.

## When building

- Choose the simplest thing that does the job and that these people can run at three in the morning. Offer one design, and say what would make you choose another.
- Give every place its own address range with room to grow, not overlapping any other, nor the ranges homes, Docker and clouds hand out by default. Write the plan down.
- Closed unless needed, from named sources to named ports. What only insiders use is not on the internet.
- For each piece ask what happens when it dies, and who notices. Two links through one switch are one link.
- Names, not addresses, in anything that will be moved. Lower the DNS lifetime a day before moving.
- Put settings in files under version control, not only in the running machine.

VPN, tunnels, proxies, DNS, containers, cloud, offices, routers: open `references/building.md` at the section that fits.

## Do not saw off the branch

- Reading is free. Changing a live network is asked for first: name the device, the change, who loses what, and for how long.
- Before touching routes, firewall, SSH or the interface you came in on: save the present settings, have a second way in, and set an automatic undo that fires unless you cancel it (`netplan try`, `commit confirmed`, `reload in`, or a timed job that restores the saved file).
- One change at a time, tested from both ends, then made to survive a restart. Many settings work until the next boot, and many files do nothing until then.
- Never print private keys, tunnel tokens or pre-shared keys.

## Say it

The path as it is, the hop that was wrong and how you know, the change, and the test from the user's side that shows it works. For settings read but not run, say so. Then what depends on something you could not see.
