// 공식 홈페이지 공지 정적 사본 갱신(2026-12-07): 홈페이지 저장소의 GitHub Actions가 30분마다 실행 → notices.json(게시된 홈페이지 공지).
// 게임 서버 · Supabase가 멈춰도 마지막 사본은 그대로 보임. 공개 읽기 키(anon, 게임 앱에도 들어 있는 공개 키)만 씀 — 정책상 게시된 글만 읽힘.
// 사본은 매번 서버 결과로 통째로 바꿈(삭제 · 게시 종료 글 제거). 서버를 못 읽으면 예전 사본에서 기간이 끝난 글만 뺌. 규칙 = notice.js 의 HHNotice.sync.
// 쓰는 법: node tools/notices-sync.mjs notices.json  (환경 변수 HH_SUPABASE_URL · HH_SUPABASE_ANON 이 있으면 그것을, 없으면 빌드 때 넣은 값)
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), req = createRequire(import.meta.url);
const N = req([path.join(here, 'notice.js'), path.join(here, '..', 'notice.js')].find(fs.existsSync));   // 원본(src/) · 배포 저장소(tools/ → 위 폴더) 둘 다
const URL_ = (process.env.HH_SUPABASE_URL || 'https://hzgkianhiavvuztungcg.supabase.co').replace(/\/+$/, ''), KEY = process.env.HH_SUPABASE_ANON || 'sb_publishable_IF3xrBB89Adk3uedDZM2oA_D1_jS3Fz';
const out = process.argv[2] || 'notices.json';
const prev = (() => { try { return JSON.parse(fs.readFileSync(out, 'utf8')); } catch { return null; } })();
if (!/^https?:\/\//.test(URL_) || KEY.startsWith('__')) {
  console.log('공지 사본: 서버 주소 없음(서버 읽기 건너뜀)');
  // 주소가 없어도 예전 사본에서 기간 끝난 글은 뺌
  const r = await N.sync({ fetch: () => Promise.reject(new Error('주소 없음')), url: '', key: '', prev });
  if (r.snap) { fs.writeFileSync(out, JSON.stringify(r.snap, null, 1)); console.log(r.msg); }
  process.exit(0);
}
const r = await N.sync({ fetch, url: URL_, key: KEY, prev });
if (r.snap) fs.writeFileSync(out, JSON.stringify(r.snap, null, 1));
console.log(r.msg);
