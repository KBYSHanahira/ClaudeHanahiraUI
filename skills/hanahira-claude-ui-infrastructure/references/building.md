# Building the way

Read the section that fits. Written in December 2026: check the product's own current documents for exact settings and limits.

## Joining places: VPN and tunnels

- **WireGuard:** `AllowedIPs` is two things: where packets for those addresses are sent, and which source addresses are accepted from that peer. List the networks behind the peer, and never the same range on two peers, as the last one takes it. A side behind NAT starts the connection and needs `PersistentKeepalive = 25`. MTU is 1420 over a 1500 line, less inside another tunnel or on PPPoE. No handshake: UDP port, keys, or endpoint. Handshake but no traffic: `AllowedIPs`, forwarding, or the way back.
- **The networks behind:** machines there need a route to the far range through the VPN box, unless it is their gateway. Add the route on their gateway; hide behind NAT only when you cannot.
- **Same range at both ends:** renumber one, or map each to a range of its own (1:1 NAT) and use names.
- **IPsec** with other firms' gear: both sides equal in version, ciphers, lifetimes and the exact networks; UDP 500 and 4500 and ESP (IP protocol 50) open.
- **No public address on either side** (carriers share `100.64.0.0/10`, so port forwarding cannot work): a small relay server, an overlay such as Tailscale, or an outgoing tunnel such as `cloudflared` for publishing a web service. A tunnel puts it on the internet: put a login before it.

## In front of programs: proxies and load balancers

- Pass on `Host`, the client's address and the scheme. Believe `X-Forwarded-For` only from the addresses of your own proxies.
- WebSocket needs HTTP/1.1 with `Upgrade` and `Connection` passed on, and a read limit longer than the quiet times. Uploads need the size limit raised at every proxy on the way.
- Serve the full certificate chain, renew by machine, and watch the end date.
- Request time limits grow outward: the program gives up first, the outermost last. A health check asks something that proves the program works.
- More than one server: where are the sessions? Drain before stopping one.

## Names

- One place is in charge of each zone. The bare domain cannot be a `CNAME`; `MX` and `NS` point to names with real addresses, never to a `CNAME`.
- Mail needs `MX`, `SPF`, `DKIM`, `DMARC` and a reverse name.
- Two resolvers that give the same answers. A second one that knows nothing of the inside names fails now and then.

## Containers and clusters

- In a container `localhost` is the container. Listen on `0.0.0.0` there, and call others by service name.
- Publish only what outsiders need, and bind the rest to `127.0.0.1:`. Docker writes its own firewall rules, so published ports can go around `ufw`, and a `flush ruleset` in your own file wipes them until Docker restarts: replace only your own table.
- Choose Docker's address pools yourself: its defaults and any `subnet:` must not overlap an office or a VPN.
- Kubernetes, from outside in: DNS, load balancer, ingress or gateway, service, endpoints (empty means labels or readiness), pod, network policy.

## Cloud

- Private subnets for everything but the load balancer. A subnet is public only through its route. Security groups remember connections, subnet ACLs do not: open the answer ports too.
- Ranges that do not overlap from the first day, as peered networks are hard to renumber later. Peering does not pass through a third network; use a hub.
- Traffic between zones, regions and out to the internet costs money. Say so in the design.

## Offices, homes and routers

- Split by trust: staff, guests, cameras and devices, servers, management. Guests reach only the internet. A VLAN without rules between it and the others separates nothing.
- Ports to people come up at once and refuse loops; trunks carry only the VLANs needed; the unused one is the native one.
- Bundled links carry one conversation on one link: two of 1 Gb do not make 2 for a single copy.
- Reaching your own public name from inside needs hairpin NAT or an inside DNS answer.
- **OSPF** neighbours stuck in ExStart: MTU differs. **BGP:** filter what you take and what you give, and set a limit on prefixes, before the session comes up.
- Two gateways: VRRP, and make it give way when its *uplink* dies, not only its own port. Try it by pulling the cable.

## IPv6

A `/64` for every network, firewall rules of its own, and ICMPv6 let through. Either make it work wholly or do not announce it. Half an IPv6 is worse than none.

## Watching

From outside, as the users do: name, connect, certificate days left, a real answer. From inside: link errors, use, loss and delay between sites, tunnel's last handshake. Alarm on what people feel. Keep clocks in step, or the logs cannot be compared.
