# Tor

## Documentation

- [Tor onion service guide](https://community.torproject.org/onion-services/) — the upstream guide to onion services and operator-grade configuration.

## What you get on StartOS

- A running Tor daemon with a **SOCKS5 proxy** on port 9050 that other StartOS services reach over the internal bridge to connect to `.onion` destinations.
- The ability to **add a `.onion` address to any interface of any other installed service**, optionally with your own vanity key.
- **Automatic recovery** when Tor gets stuck connecting, which you can turn off, plus a **Reset Tor Connection** action to fix it yourself.
- **Bridges** — obfs4, WebTunnel or Snowflake — to reach the Tor network where it is blocked.
- **Proof-of-work defense**, which you can turn on to help keep your `.onion` addresses reachable during floods of connection requests.

## Warnings

- **Uninstalling Tor permanently deletes all onion service keys and `.onion` addresses.** Any service reachable through one of those addresses will lose it. Make a backup first if you want to keep your addresses.
- **A `.onion` address outlives the service it belongs to.** Uninstalling a service leaves its addresses unused rather than deleting them, and installing it again brings them back. To get rid of one for good, use **Delete Unused Onion Addresses**.

## Getting set up

Install Tor, then **start the service**. Wait for the SOCKS Proxy health check to report that Tor is running.

## Using Tor

### Adding a .onion address to another service

Open the specific interface of the other service you want to expose over Tor. On that interface's page you'll find a **Tor** table; from there you can add or remove hidden services for that interface. When adding one you can supply a base64 ed25519 expanded private key for a vanity address, or leave that blank and StartOS will generate a fresh key. You can add an SSL or a non-SSL onion. The SSL toggle starts on for a service that is reachable only over SSL, and off for a web interface, since Tor already secures the connection and a certificate on a web interface's `.onion` only adds a browser warning. An interface that terminates its own TLS (SSL-only) can only take an SSL onion, since it has no plaintext endpoint to forward to.

A service can choose a fixed onion port for its peers; its existing and new native-protocol addresses use that port. If adding a second protocol would reuse a port already on the address, Tor refuses the addition and keeps the existing mapping. Choose a new address instead.

Your `.onion` addresses look after themselves once they exist. If a service's ports move, the address follows them without you doing anything, and the address itself never changes.

Tor publishes a `.onion` address only on ports that belong to one of the service's interfaces. If an update to a service removes the port or the interface an address was attached to, the address stops being published and is kept. Open the interface you want it on, add a `.onion` address, and pick the existing address from the list instead of creating a new one. An entirely unused address can move to another host of the same service; an address still in use stays on its existing host. This is an explicit choice, not an automatic host migration.

### Removing a .onion address

Removing an address from an interface's **Tor** table detaches it; its key is kept, so you can attach the same address again later.

To delete addresses for good, open Tor's **Actions** menu and run **Delete Unused Onion Addresses**. It lists every `.onion` address that no interface is using — ones you detached, and ones whose service was uninstalled, no longer has the port, or no longer offers an interface on it — with all of them selected. Untick any you want to keep. Deleting is permanent — the key goes with the address. If StartOS cannot check whether an address is in use, the action fails without deleting any keys; retry once that check is available.

### Restoring from a backup

Restore Tor and your other services in any order. Each address starts working again as soon as its service is back.

### Connecting through bridges

If your internet provider or country blocks Tor, or you don't want your provider to see that this server uses Tor, Tor can reach the Tor network through bridges.

1. Get bridges. For obfs4 or WebTunnel bridges, use [bridges.torproject.org](https://bridges.torproject.org/), message [@GetBridgesBot](https://t.me/GetBridgesBot) on Telegram, or email bridges@torproject.org from a Gmail or Riseup address. For Snowflake, copy the `snowflake` lines from [Tor Browser's bridge list](https://gitlab.torproject.org/tpo/applications/tor-browser-build/-/raw/main/projects/tor-expert-bundle/pt_config.json), without their quotes.
2. Open Tor's **Actions** menu, run **Connect via Bridges**, and paste the bridges, one per line.
3. Tor restarts and connects through them. This can take several minutes, and its health status shows how far it has got. If it stays stuck, the bridges may be blocked or down: get new ones and run the action again.

Everything Tor carries for this server then goes through your bridges, your `.onion` addresses included, so slow bridges make those slow too.

To connect directly again, run **Stop Using Bridges**. Tor forgets your bridges.

### Tor is stuck connecting

Sometimes Tor cannot connect, or connects but nothing loads, and **restarting it does not help**.

With **Automatic Recovery** on, which is the default, Tor repairs this by itself within the hour. Tor's health status tells you where it is while this happens.

To fix it yourself without waiting, open Tor's **Actions** menu and run **Reset Tor Connection**. Tor restarts and reconnects — give it a few minutes before it's usable again. Use it when Tor is stuck, not routinely.

Your `.onion` addresses are never affected, by either route.

If Tor still can't connect after a reset, its health status will say so, and the problem is almost certainly your server's internet connection, or your bridges if you use them, rather than Tor itself. If your network blocks Tor, connect through bridges instead.

### Choosing between staying reachable and staying hidden

**Automatic Recovery** is a trade-off, and the action that turns it on and off explains it each time you use it.

- **On (default):** your services stay reachable without your attention. The cost: someone able to repeatedly interrupt this server's internet connection, such as an internet provider, could use those repairs to eventually work out that your `.onion` addresses are hosted here.
- **Off (fail closed):** that is no longer possible. The cost: if Tor gets stuck, it stays offline, along with everything that depends on it, until you run **Reset Tor Connection**.

Leave it on unless hiding this server's location matters more to you than staying reachable.

### Protecting your .onion addresses from floods

Anyone can flood a `.onion` address with connection requests until real visitors can't get through. **Proof-of-work defense** is Tor's answer: during a flood, Tor asks each visitor's Tor to solve a small puzzle and lets those that did through first, so real visitors still connect. It is off by default. To turn it on, open Tor's **Actions** menu and run **Turn On Proof-of-Work Defense**. It covers every `.onion` address StartOS manages, but not ones you add yourself in `torrc`. **Turn Off Proof-of-Work Defense** goes back.

**Turn it on** if one of your `.onion` addresses is being flooded, or you expect it to be. Without it, a flood can keep every visitor out until it stops.

**Leave it off** if any of these fit your visitors:

- **Many use Tor older than version 0.4.8.** Their Tor can't solve the puzzle, so during a flood they wait behind everyone who can and may not get through at all.
- **Many connect from phones.** Solving the puzzle uses the visitor's processing power and battery.
- **An address gets a steady stream of more than 250 connection requests a second.** With the defense on, Tor handles no more than that on each address, flood or not. Short bursts above it are allowed.
- **You change your `.onion` addresses often.** While the defense is configured on an address, every change to Tor's configuration, such as adding an address, restarts Tor, briefly interrupting connections for every service that uses it.

Turning the defense on or off also restarts a running Tor if it changes the configuration for any served address. When there is no flood, nothing else changes for anyone.

### Adding your own Tor options

Tor's configuration file, `torrc`, has two parts. The top part is yours: options you add there are kept and Tor uses them. Everything below the marked line is written by StartOS and is replaced whenever your addresses change. If your configuration includes other files or uses line continuations, changes to `torrc` restart Tor instead of applying in place.

### Running a relay or bridge

Run a Tor relay or bridge separately from the server hosting your `.onion` addresses. A relay's IP address is public, and a server that both runs a relay and hosts `.onion` addresses can have the two linked. If you previously assigned custom domains to Tor's relay host, reattach them to a current service interface after updating; the update retires that host.
