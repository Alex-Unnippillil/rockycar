# Online multiplayer

[Play Canadian Rocky Racer](https://alex-unnippillil.github.io/rockycar/) · [Controls](../README.md#controls)

## Host a party

1. In free drive, press **O** or choose **Online** below the route name. **Pause → Online multiplayer** works on small screens.
2. Choose a nickname and select **Host party**. Leave the host tab open for the entire session.
3. Use **Copy link** to share the invite privately. **Invite QR** opens a scannable code and a selectable link. Drivers can also enter the 12-character code.
4. Review each nickname and car, then select **Admit** or **Decline**. Up to four drivers including the host can join.
5. Pick a mode, starting stage, light and weather. Each driver can change cars. Changing the course conditions clears guest readiness. Changing a guest car clears that driver's readiness.
6. When at least one guest joins and all guests are ready, choose **Start convoy** or **Start race**. You can hold the accelerator during the countdown.

![Host and join controls](screens/online/online.jpg)

## Join a friend

Open the invite link, enter your nickname and choose **Request to join**. You can also open **Online** and paste the link or type the code. The host must admit you. Select your car, press **Ready up**, and keep the tab visible. All six cars are available immediately. The local garage holds your paint and wheel choices.

## On the road

| Mode | What to expect |
| --- | --- |
| Convoy | Cruise together from any stage. The HUD shows your nearest partner's gap. Press **O → Regroup** to return behind a nearby driver. Regrouping preserves your nitro reserve. |
| Race to the finish | Race from the selected stage to Revelstoke. The final stage makes a 4 km race. The host starts the clock, checks incoming progress and records finish order. Cruise and regroup are disabled. |

Races use non-contact cars. All players can occupy the same stretch of road without a delayed update causing a collision. Guardrails, tire damage, repair and nitro remain active. Civilian traffic stays off for the group. A driver opening a menu pauses their own car while the race clock keeps running. Press **O** to see the standings and recorded times.

![Two live players on the road](screens/online/drive.jpg)

## Manage a group

The host can lock the lobby against new requests or press the **×** beside a guest to remove them. Removing a driver revokes that seat. A nickname is not a verified identity. Keep the lobby locked if you want to limit it to the current group.

For another run, the host selects **Return everyone to lobby**. The same invitation and roster carry over. Guests can leave individually. **End party** requires confirmation and returns everyone to solo play. Hosting ends when the host closes the tab. Leadership does not transfer automatically.

## Connection help

- If a guest drops, the host holds the seat for **45 seconds** after detecting the loss. Keep the tab open for automatic retries. Reopening the invite in the same tab can recover a reserved seat while its session ticket is valid.
- If the host has started a run or locked the party, new guests must wait for the host to reopen the lobby. Existing guests can reconnect while locked.
- If the invite service goes offline during a drive, established data channels can keep moving cars. New joins and reconnects need signaling. If WebRTC is unavailable on your network, solo play remains available.
- The public site uses PeerJS Cloud for signaling and the ICE servers configured by the installed PeerJS client. WebRTC may reveal network addresses to other participants. Share links with trusted friends. The game requests no camera or microphone access.
- The host browser coordinates the party. This is casual play with client-simulated physics. Finish times are host-local and can include network delay. There is no global ranked leaderboard.

## Running and testing

Run `npm ci` and `npm run build:pages`. Deploy the contents of `dist/` over HTTPS. The browser loads the networking module only when a driver chooses to host or join. The single-file edition is for offline solo driving. The older self-hosted two-seat API is separate from the Pages party system.

For a private signaling service, set `VITE_PARTY_SERVER` to the base URL of your own PeerServer before building. Use HTTPS for a published site. All party participants need the same signaling service. For local testing, set it to `http://127.0.0.1:9191` with a local PeerServer listening there. A signaling service introduces the peers. ICE negotiation determines the available data path.

| Check | Coverage |
| --- | --- |
| `node --test tests/party.test.js` | Permissions, validation, capacity, six models, duplicate selections, clocks, rejoining, stale frames and finish order |
| `npm run verify:party` | Four independent Chromium contexts, real data channels, dropping and recovering a connection, removal, lobby lock and disband |
| `npm run verify:party-ui` | Two WebGL clients using the built Pages menus and moving a remote car on screen |
| `npm run verify:light` | Captures the tire alert, checks repair and renders wet asphalt, mountain light and reflective bodywork |

Set `CHROME` to a Chromium executable if Playwright's browser is unavailable. An isolated test environment can supply a test TURN relay through `TEST_TURN_URL`, `TEST_TURN_USER` and `TEST_TURN_PASS`. Only the test runner reads these variables. They are never bundled into the client.
