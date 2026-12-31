// 날짜·유입 경로·행동별 횟수만 1씩 더한다. IP, 쿠키, 기기 정보, 고른 값은 받지도 저장하지도 않는다.
const SOURCES = ['blog', 'search', 'etc', 'none'];
const EVENTS = ['visit', 'open', 'use', 'tel', 'kakao', 'ask']; // visit: 그 브라우저의 그날 첫 방문, ask: 전화나 카톡 중 하나라도 누름
const TABLE = 'CREATE TABLE IF NOT EXISTS counts (day TEXT, source TEXT, event TEXT, n INTEGER NOT NULL, PRIMARY KEY (day, source, event))';
const ADD = 'INSERT INTO counts (day, source, event, n) VALUES (?, ?, ?, 1) ON CONFLICT (day, source, event) DO UPDATE SET n = n + 1';

export async function onRequestPost({request, env}){
  const done = new Response(null, {status: 204});
  if (!env.DB) return done;
  if (request.headers.get('Origin') !== new URL(request.url).origin) return new Response(null, {status: 403});
  if (Number(request.headers.get('Content-Length')) > 20) return new Response(null, {status: 400});
  const [source, event, extra] = (await request.text()).split('.');
  if (extra !== undefined || !SOURCES.includes(source) || !EVENTS.includes(event)) return new Response(null, {status: 400});
  const day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); // 한국 날짜
  const add = () => env.DB.prepare(ADD).bind(day, source, event).run();
  try { await add(); }
  catch { await env.DB.prepare(TABLE).run(); await add(); } // 첫 기록 때 표를 만든다
  return done;
}
