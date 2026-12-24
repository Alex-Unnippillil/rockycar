// An optional, test-only relay for isolated runners with a loopback interface.
// It changes ICE configuration, never the game's messages or data channels.
export async function testIce(page){
  const {TEST_TURN_URL:urls,TEST_TURN_USER:username,TEST_TURN_PASS:credential}=process.env
  if(!urls)return
  await page.addInitScript(ice=>{
    const Native=window.RTCPeerConnection
    window.RTCPeerConnection=class extends Native{
      constructor(cfg){super({...cfg,iceServers:[ice],iceTransportPolicy:'relay'})}
    }
  },{urls,username,credential})
}
export const testArgs=process.env.TEST_TURN_URL?['--allow-loopback-in-peer-connection','--disable-features=WebRtcHideLocalIpsWithMdns']:[]
