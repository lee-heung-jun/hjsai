// 공공데이터포털(apis.data.go.kr)은 가끔 느리거나 해외 러너와의 연결을 끊어요(fetch failed).
// 한 요청을 몇 번 다시 시도하고, 너무 오래 걸리면 끊고 다음 번을 기다려요.
const RETRY = 5;        // 한 요청을 최대 이만큼 시도 (처음 1번 + 다시 4번)
const TIMEOUT = 20000;  // 한 번에 기다리는 시간 (20초)
const sleep = ms => new Promise(r => setTimeout(r, ms));
// API가 오류 코드를 담아 답한 XML인지 (인증·활용신청 오류는 다시 보내도 같아요)
const isApi = xml => /<resultCode>|<returnReasonCode>|<cmmMsgHeader>/.test(xml);

export async function fetchXml(url) {
  let last;
  for (let t = 1; t <= RETRY; t++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT) });
      const xml = await r.text();
      if (isApi(xml)) return xml;
      last = new Error(`HTTP ${r.status || '?'}`);
    } catch (e) {
      last = new Error(e.cause && e.cause.code ? `${e.message} (${e.cause.code})` : e.message);
    }
    if (t < RETRY) {
      const wait = Math.min(8000, 1000 * 2 ** (t - 1)) + Math.floor(Math.random() * 300);
      console.log(`::warning::요청 실패(${last.message}) → ${wait}ms 뒤 다시 시도 (${t}/${RETRY - 1})`);
      await sleep(wait);
    }
  }
  throw last;
}
