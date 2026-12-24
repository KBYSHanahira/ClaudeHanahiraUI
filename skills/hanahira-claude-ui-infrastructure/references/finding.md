# Finding the hop

Look only at the layer in question. Commands are Linux first; on Windows use `Test-NetConnection`, `Resolve-DnsName`, `Get-NetRoute`, `pktmon`, and on macOS `route -n get`, `scutil --dns`, `nettop`.

## Link and local network

- `ip -br link`, `ip -br addr`, `ethtool eth0`, `ip -s link` (errors climbing: cable, optic, or speed and duplex that differ).
- `ip neigh`: `FAILED` or `INCOMPLETE` means nobody at that address on this network: wrong VLAN, wrong mask, host down. Two hardware addresses taking turns is a duplicate address.
- VLAN: tagged on one side and not the other, or missing on one trunk along the way. Everything slow at once with lights blazing: a loop.
- Wi-Fi: signal below about -70 dBm, a crowded channel, 2.4 GHz where 5 would do, sticking to a far access point.

## Routes

- `ip route get <address>` tells the truth, and `ip route get <far> from <source> iif <interface>` tells it for traffic passing through. Look at `ip rule` as well.
- The way back: run the same on the far side for your source. Two uplinks, or a server whose gateway is another router, send answers elsewhere, and a stateful firewall or `rp_filter` drops them. A firewall that sees only one half of a conversation drops it too.
- `mtr -T -P 443 <host>`, from both ends. Loss at one middle hop that is gone at the next is only a router too busy to answer.
- Passing traffic needs `net.ipv4.ip_forward=1` (and IPv6's own switch).

## Gates

- `nft list ruleset`, `iptables-save -c` (counters show which rule is hit), `ufw status verbose`, then the provider's firewall, security groups and subnet rules.
- Forwarded traffic never meets the input rules. Answers need `ct state established,related accept`.
- Do not drop all ICMP: "too big" messages carry the size of packets, and IPv6 does not work without its ICMP.
- `conntrack -S`, `dmesg | grep conntrack`: a full table looks like random failure under load.

## Size

- Small things work, large ones hang (SSH connects and stops, a page never ends loading): `ping -M do -s 1472 <host>` and go down until it passes; add 28 for the packet size.
- Mend with the right MTU on the tunnel, and fit TCP to it: `tcp option maxseg size set rt mtu`.

## Names

- `dig +short name @resolver`, `dig +trace name`, `resolvectl status`, `getent ahosts name` (what programs really get, `/etc/hosts` included).
- An `AAAA` record for a host without working IPv6 gives delays or failures for some people only. Old answers live for their whole lifetime, also "does not exist".
- Different answers inside and outside are often on purpose. Ask the resolver the user has.

## Listener and talk

- `ss -tulpn`: `127.0.0.1` is reachable from that machine or that container alone. Then `nc -vz host port`.
- `curl -v --resolve name:443:address https://name/` tests one server without DNS. `openssl s_client -connect host:443 -servername name` shows the certificate chain; browsers often forgive a missing middle one, programs do not.
- From a proxy: 502, it could not reach the program behind or got nonsense; 503, none is healthy; 504, too slow. Cut after exactly 60 seconds, or when idle: somebody's time limit.
- Slow: is it name, connect, TLS or first byte? `curl -w '%{time_namelookup} %{time_connect} %{time_appconnect} %{time_starttransfer} %{time_total}\n' -o /dev/null -s URL`. Throughput: `iperf3` both ways, one stream and several. One stream slow and many fine: delay or loss, not the line. Agree before loading a live link.
