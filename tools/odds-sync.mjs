// 공식 홈페이지 확률 정보 정적 사본 갱신(2026-12-07): 빌드 때 · GitHub Actions 30분마다 → odds.json.
// 공개(anon) 키로 RPC live_bundle() 의 gacha.data._odds(게임 안 확률 표와 같은 게시 버전)를 읽어 저장. gacha 키가 없으면 앱 기본값.
// 못 읽으면 예전 사본 유지, 바뀐 것 없으면 파일을 건드리지 않음(커밋 안 생김). 규칙 = odds.js 의 HHOdds.sync. service_role · 관리자 키는 쓰지 않음.
// 쓰는 법: node tools/odds-sync.mjs odds.json  (환경 변수 HH_SUPABASE_URL · HH_SUPABASE_ANON 이 있으면 그것을, 없으면 빌드 때 넣은 값)
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), req = createRequire(import.meta.url);
const O = req([path.join(here, 'odds.js'), path.join(here, '..', 'odds.js')].find(fs.existsSync));   // 원본(src/) · 배포 저장소(tools/ → 위 폴더) 둘 다
const URL_ = (process.env.HH_SUPABASE_URL || 'https://hzgkianhiavvuztungcg.supabase.co').replace(/\/+$/, ''), KEY = process.env.HH_SUPABASE_ANON || 'sb_publishable_IF3xrBB89Adk3uedDZM2oA_D1_jS3Fz';
const out = process.argv[2] || 'odds.json';
const prev = (() => { try { return JSON.parse(fs.readFileSync(out, 'utf8')); } catch { return null; } })();
if (!/^https?:\/\//.test(URL_) || KEY.startsWith('__')) { console.log('확률 사본: 서버 주소 없음(건너뜀)'); process.exit(0); }
const r = await O.sync({ fetch, url: URL_, key: KEY, prev });
if (r.snap) fs.writeFileSync(out, JSON.stringify(r.snap, null, 1));
console.log(r.msg);
