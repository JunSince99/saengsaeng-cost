// 비밀번호(STATS_KEY)가 맞을 때만 최근 1년 횟수를 돌려준다.
const digest = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));

export async function onRequestPost({request, env}){
  const reply = (status, body) => Response.json(body, {status, headers: {'Cache-Control': 'no-store'}});
  if (!env.DB || !env.STATS_KEY) return reply(503, {error: '아직 저장 공간이나 비밀번호가 연결되지 않았습니다.'});
  const [a, b] = await Promise.all([digest(await request.text()), digest(env.STATS_KEY)]);
  if (a.reduce((d, x, i) => d | (x ^ b[i]), 0)) return reply(401, {error: '비밀번호가 맞지 않습니다.'});
  const from = new Date(Date.now() + 9 * 3600e3 - 365 * 864e5).toISOString().slice(0, 10);
  try {
    const {results} = await env.DB.prepare('SELECT day, source, event, n FROM counts WHERE day >= ? ORDER BY day DESC').bind(from).all();
    return reply(200, {rows: results});
  } catch (e) {
    if (/no such table/i.test(String(e))) return reply(200, {rows: []});
    return reply(500, {error: '기록을 불러오지 못했습니다.'});
  }
}
