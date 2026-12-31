## 종합 개선 실행 — 2026-10-02

### 배포 결과

- [구현 PR #2](https://github.com/wantraiseapomeranian/seoyeon_zip/pull/2), 검증 head `259315fbe107eebbbebc300649d0f115aca56062`: [Linux Release checks](https://github.com/wantraiseapomeranian/seoyeon_zip/actions/runs/36966061302) 성공. Node 343/343 및 runtime/UI 전체, 후속 200% 글자 회귀 포함. GitHub `mergeStateStatus=CLEAN` 확인 후 보호 규칙에 따라 정상 병합했다.
- 병합 `df30fc6fb7c1cd100bc92ff0acf024514650775f`, 04:49:53 UTC. 해당 커밋 Workers Builds 성공과 [main 후속 검사](https://github.com/wantraiseapomeranian/seoyeon_zip/actions/runs/36966258831) 성공을 구분해 확인했다. 실제 활성 배포 04:50:20 UTC, Worker `55863e4e-fe35-40d1-b648-274fe214fe24`, 트래픽 100%.
- 배포 후 사진 feed 200(총1,687), Instagram 사진 feed 200(33), YouTube feed 200(160), authors·duplicateSources 응답 유지. `/api/admin/operations`, `/api/admin/instagram/sync`, `/operations.html` 비인증 요청 모두401. 공개 CSS의 확대 글자 보완·핀치 허용 코드 확인. 실제 소유자 로그인으로 운영 화면을 재열람한 증거는 없으며 UI는 로컬 실제 Worker/Chrome 검사 결과와 구분한다.
- 실제 공개 Worker/CDN의 배포 전후 화면별5회 측정: API 중앙값 모바일1,036.1→925.3ms/데스크톱881→805ms, 관찰 LCP3,960→2,704ms/4,592→3,764ms, CLS0·요청/HTTP/페이지 오류0. 외부 조건이 고정되지 않아 코드만의 개선량으로 단정하지 않으며 2.5초 목표는 미달. [PERFORMANCE](PERFORMANCE.md)에 범위·관찰 창·한계를 기록했다.
- 읽기 전용 운영 관찰 시작13:50:20 KST, 매일15시 예약. 완료는10/9 13:50 이후와 정상 이미지 갱신 두 주기를 모두 요구한다. 실제 기기·장기 결과는 아직 미완료다. 후속 문서 커밋은 이 기능 배포와 별도로 관리한다.

기준 main `452a46351ed8a5ad34e81a36b74fe1de36b3ef19`, 별도 `codex/project-improvement` 작업 폴더에서 구현했다. 원래 작업 폴더의 미커밋 문서·디자인 자료는 보존했다. 로컬은 Node24.14.1/Windows10.0.26200/Chrome154.0.8037.58 기준이며 원격 결과는 위 배포 결과를 따른다.

- 기준 전체 테스트 321/321. 새 통합 `npm run check:release` exit 0: Node 343/343, 실제 로컬 workerd/D1 runtime 2개, 테마·강제 다크·터치 스크롤·이미지 실패/재시도·검토 초점·YouTube 200% 글자·피드 필터/추가 페이지/preload/사진 비율·확대창·운영 탭 12개 검사 모두 통과. 실패·건너뜀 0. 마지막 측정 도구의 보고 형식 보완은 생산 코드 변경이 아니다. 원격 결과는 후속 기록을 따른다.
- 작업별 독립 검토와 최종 전체 변경 읽기 전용 리뷰 APPROVED. 발견했던 브라우저 redirect 우회는 회귀와 함께 수정 후 재검토했다. 검토자는 검사를 재실행하지 않았다.
- 원격 실패 검증: [PR #1](https://github.com/wantraiseapomeranian/seoyeon_zip/pull/1), `9d844aa`, [Linux 실행](https://github.com/wantraiseapomeranian/seoyeon_zip/actions/runs/36964911319)은 341통과/의도적 실패1로 즉시 중단. 실제 `Release checks` app15368을 main 필수 검사(strict/관리자 적용/PR필수)에 등록 후 `mergeStateStatus=BLOCKED` 확인. PR은 병합 없이 닫았다. Cloudflare PR 미리보기 버전은 만들어졌지만 활성 운영 버전은 사전 `3e08028b` 유지, main도 `452a463` 유지였다. Builds 설정 조회403은 미확인으로 기록하고 우회하지 않았다.
- Instagram 갱신: 상태 계약·오류 코드 정제·공개 사진만 집계·UTC 예산·독립 알림·운영 섹션 구현. 관련 42/42, 운영 Chrome 320/390/768/1280px 통과. 인증 해제·부분 실패·오래된 응답·링크/초점·키보드·쓰기 0 확인. 사용자 미디어 주소/실행 ID를 상태에 포함하지 않는다.
- 피드: 대표 7조건×각5회 전체 응답 해시 일치. 원격 D1 SELECT 메타데이터로 Instagram 부분 합계 194,390→127,279행, YouTube 전체 합계 191,658→124,532행. 상세 조건·범위·제한은 [PERFORMANCE](PERFORMANCE.md). 후속 페이지 authors 생략 후보는 효과가 입증되지 않아 미적용.
- 출시 검사: 실패 코드 전파·시작 실패·자손 프로세스 시간 제한 종료·미일치 외부 fetch 차단·route.continue/redirect 우회 회귀를 포함한 8/8 통과. 첫 RED 탐색에는 인증 없는 공급자 호스트 시도 가능성이 있었으나 유료 실행은 시작하지 않았다. 최종 검사는 `.test` 목적지와 로컬 fixture를 사용한다. 사전 Windows 실제 workerd operations/feed runtime 모두 통과했다.
- 복구: 실제 export의 두 새 로컬 사본, integrity 정상/FK 0/37테이블 및 schema 해시 동일. 운영 주요 판정·revision 집계 일치, 비교 SELECT 쓰기 0. X 상태는 시간이 달라 변동. [RECOVERY](RECOVERY.md)에 실패 시도·정확한 범위·시간·복원 한계를 기록했다. 운영 DB 복원·데이터 삭제는 수행하지 않았다.
- YouTube 후속 운영 확인: 검색 출처 3개 마지막 성공 10/2 04:04:29/04:09:28/04:14:30 KST, 오류 null/pages0/cursor 없음. 10/1 16:00 KST 예산 초기화 이후 정상 완료 증거다. 예약 영상 상태 전환이나 일주일 안정성을 의미하지 않는다.
- 실제 iPhone Safari, Samsung Internet, VoiceOver는 접근 가능한 실기기가 없어 미확인. Chrome touch/viewport/키보드와 200% 글자 자동 검사를 대체 증거로 표현하지 않는다. 7일 및 정상 이미지 갱신 두 주기는 [후속 관찰](OPERATIONS-OBSERVATION.md)에서 관리한다.
- 추가 200% 글자 검사에서 320px 상단 버튼 겹침·정렬 영역과 Instagram 분류 라벨 넘침을 재현해 모바일 줄바꿈·최소 폭 규칙을 보완했다. 피드 필터 320/390px 확대 및 320/390/768/1280px 일반 글자 검사 통과. 운영 화면은 수정 없이 320/390px 확대·4개 패널·방향키 이동·주요 컨트롤 경계 확인. 확대320px/일반390px 캡처 육안 확인. 사진 프레임은 `pan-y pinch-zoom`으로 네이티브 확대를 허용했고 기존 터치/마우스 넘김·미리보기·키보드 초점 검사 통과. 실제 멀티터치 증거는 아니다. 후속 세 파일 독립 읽기 전용 리뷰 APPROVED.

## 검토함 필터 너비 안정화 — 2026-09-10

- 수정 전 펼침으로 버튼50→170px 변화 재현. 원인: 보조 행 grid spanning 최소 너비가 auto 열을 확장.
- 두 행 flex 배치 분리 후 X/인스타320·390·1440px에서 펼침 전후 버튼 너비76px·x좌표 동일. 선택 개수 표시 후에도76px. 짧은 계정66px/긴 계정234px로 selected text에 맞춰 크기 변경. 가로 넘침 없음.
- 모바일 스크린샷, JS 구문, diff check, Wrangler dry-run 통과.

## 검토함 UI 감사 반영 — 2026-09-10

- X/인스타320·390·1440px Playwright: 기본 보조필터 접힘, month/select44px, 조합 필터·초기화·가로 넘침 없음 확인. 스크린샷 시각 확인.
- 실내용 카드: 일반 정상 문구 제거, 실제 검토 사유 유지, 보조 필터를 접어도 적용 수 표시, 가져오기 투명 배경 확인.
- 두 JS 구문 검사·diff check·Wrangler dry-run 통과. 데이터/API·기존 사진/영상 및 로딩 동작 변경 없음.

## 사진 넘기기 로딩 표시 — 2026-09-10

- Playwright 느린 이미지(700ms)로150ms 전 표시 없음/이후 표시, load·error 종료, 캐시·연속 뒤로 이동, reduced-motion 회전 없음, destroy 정리 검증 통과. 스크린샷으로 버튼 내부 표시 확인.
- node --check 및 git diff --check 통과, Wrangler dry-run 성공. 공유 review-gallery.js/feed.css 변경으로 피드·X·인스타 검토함 공통 적용.

## 인스타 영상 분류·검토함 필터 — 2026-09-10

- 배포 완료: 코드5cc7301, GitHub Workers Builds success, 활성버전 eac48764-4991-4986-b348-1692568c8c65 100%. 소유자 브라우저에서 인스타 영상 전체2(표시1/제외1), 2026-07+nagne_ss 조합1, 피드 Instagram+영상1개/영상5개·원문 재생 안내 확인.

- Node 65 tests 통과. 릴스/혼합 게시물 영상 피드 포함, 미승인 제외, summary 재수집 유형 보존, KST 월·계정 필터, 미확인 유형, 영상 썸네일 사진 중복 처리 방지 검증.
- Playwright: X·인스타 320/390/1440px에서 월+영상+계정 조합 요청, 초기화, 가로 넘침 없음, JS 오류 없음. 필터 결과 없음 문구 확인.
- 독립 리뷰에서 CDN URL 갱신·부분 유형 누락·동시 가져오기 보존 문제를 찾아 회귀 테스트 추가 및 수정. 유형 근거가 불완전한 재가져오기는 기존 미디어 구성을 유지하고, 동시 metadata 쓰기는 atomic guard로409 반환.
- Wrangler dry-run 성공(162.60 KiB, gzip39.63 KiB). 첫 sandbox 실행은 디렉터리 접근 제한으로 실패하여 권한 있는 실행으로 재확인.
- 기존 로컬 원본 60행/58개 고유 글에서 영상 포함 2개(영상9개). 운영 보완 전후 58개 code/status/revision 동일. 승인 Da8H0mEkeuV 영상5개, 제외 DLKH41Jy0jr 영상4개; 검토 판단 변경 없음. 원본·운영 데이터는 .local에만 보관.
- 0012·0013은 기존 DB에 적용됐지만 migration ledger 누락으로 일괄 migrations apply가 실패. 검증된 0014 파일만 d1 execute로 적용 성공. 이전 migration ledger 불일치는 남아 있으므로 다음 적용 시 주의.
- 공식 인스타 직접 수집이나 새 Apify 실행은 추가하지 않음. 게시물·릴스 유형 수용 범위만 확장. 영상 본문은 다운로드/호스팅하지 않으며 원문에서 재생.

# 서연모음.zip — 단계 0 실측 기록

## 종합 계정 3개 역할 확인 및 연결 — 2026-09-09 05:03 UTC

사용자 요청에 따라 보류된 계정만 읽기 전용으로 최대 10페이지씩 조사했다. 기존 normalizePage를 그대로 적용했으며 원본 미디어/raw 응답은 저장하지 않았다. 아래 역할 확인은 공급자 목록의 명시적 캡션·작성자·미디어 메타데이터 근거이며 사진 속 인물의 시각적 식별이나 COSMO 전체 커버리지 검증은 아니다.

| 계정 | 조사 페이지 / 응답 글 수 | 이름+미디어 일치 수 | COSMO 표본 |
|---|---|---|---|
| gapyeonghaus | 6 / 122 | 2 | [2095328792315060339](https://x.com/gapyeonghaus/status/2095328792315060339): Jiyeon COSMO Talk update w/ Seoyeon, 윤서연 명시, 미디어 2개 |
| tripleSnewsfeed | 8 / 149 | 8 | [2095157556041724097](https://x.com/tripleSnewsfeed/status/2095157556041724097): Seoyeon COSMO Talk Update, 미디어 2개 |
| TRIPLES_FAN_FR | 5 / 102 | 3 | [2096003636786549106](https://x.com/TRIPLES_FAN_FR/status/2096003636786549106): COSMO Talk / SEOYEON / 윤서연 명시, 미디어 4개 |

- 19페이지 모두 HTTP 200 및 전체 페이지 정규화 성공. TRIPLES_FAN_FR의 3페이지는 count=10 요청에 **22개**를 반환했다. 요청 count는 처리량 상한이 아니며 기존 전체 페이지 처리 규칙을 유지한다.
- 이전 지서연 부분 일치 오탐은 철회 상태를 유지한다. 새 gapyeonghaus 표본은 윤서연과 함께한 글이라는 명시적 근거가 별도로 있다. 공동 출연 글은 포함하며 윤서연 단독 사진이라고 주장하지 않는다.
- 05:03 UTC 기존 비공개 앱 DB에서 후보 3개의 enabled=1, revision 증가, next_due_at=현재 시각으로 변경하고 전체 6개 enabled=1을 다시 조회했다. 수집 코드·전용 직접 작성 예외·Access·Cron·CPU 제한은 변경하지 않았다. 재배포나 테스트 실행은 필요하지 않아 수행하지 않았다.
- 추가 3개 소스의 **실제 Cron 저장은 아직 미확인**이다. 읽기 전용 조사 cursor와 표본을 DB에 이관하지 않았다. 자동 수집은 각 첫 페이지부터 시작하므로 위 5~8페이지 COSMO가 바로 피드 DB에 들어온다는 뜻은 아니다.
- 기존 First0806_도 05:00:44 UTC 예약 저장 성공을 확인했다. Seowoo_0501은 04:55:42 UTC 성공 상태이며 확인 시점 Or1gin030806은 첫 예약 대기였다.
- 6개 소스로 확대하면서 최신 조회는 과거 보완 중 약 60분, 이후 약 30분 간격이다. 장기 안정성·공급자 누락 가능성은 여전히 미검증이다. 추가 사용자 로그인·API 키·결제는 필요하지 않았다.

## Paid 비공개 자동 수집 시범 전환 — 2026-09-09 04:51 UTC

- 사용자 직접 결제 후 인증된 대시보드에서 Workers Paid Active를 확인했다. 추가 결제는 수행하지 않았다.
- CPU 상한 100ms, 예약 `*/5 * * * *`, COLLECTION_ENABLED=true를 설정했다. DB 중지 상태에서 배포한 후 Access를 확인하고 마지막으로 DB 전역/검증된 전용 소스 3개만 켰다.
- 기존 앱 DB에 0003 적용 성공: 5명령 / SQL 2.54ms. 기존 게시물 20개 보존. 미검증 소스 3개는 enabled=0을 유지한다.
- 기본 dry-run은 샌드박스 상위 경로/로그 접근 제한으로 실패했다. 승인된 재실행은 54.24KiB / gzip 15.31KiB로 성공했다. 배포 버전 `cd9327bd-919c-4826-881e-4c072fa44139`, startup 5ms, 5분 예약 등록 확인.
- 비로그인 API는 302, 기존 소유자 브라우저의 /api/samples는 200 / 20개였다. 의도적인 missing-preview.jpg 404는 실패 대체 표본이며 인증 실패가 아니다.
- 04:55:41 UTC 실제 Cron 첫 수집 성공: Seowoo_0501 latest, HTTP/code 200, 72,600 bytes, 20개 수신/20개 upsert, DB 전체 20→21개. CPU 10ms / wall 2461ms / outcome ok / exceptions 없음. DB last_success_at=04:55:42, next_lane=history, pages_in_cycle=1, last_error_code=null 확인.
- 수집 후 소유자 브라우저 API도 200 / 21개 / collectedAt=04:55:42 UTC를 반환했다. 사진·영상 preview=loaded, 의도적 실패 표본 preview=failed를 확인했다. 최종 git diff --check 통과.
- 실시간 tail의 저장+관측 로그는 SQL 8 statements / rowsRead 204 / rowsWritten 115다. DB runs는 저장 batch만 7 statements / 204 / 113이며 lease/시간 조회는 양쪽 모두 제외한다. 일시 tail 관찰은 종료하고 5분 Cron 및 3개 소스 활성화는 유지한다. 다른 2개 소스의 첫 예약 성공과 장기 안정성은 아직 확인하지 않았다.
- 이전의 32 tests/workerd 및 13/7ms는 아래 절의 별도 검증 증거다. 이번 설정 변경에서 같은 기능 테스트를 반복 실행하지 않았다.
- 3개 소스의 최신 조회는 과거 교대 중 약 30분, 과거 중지 후 약 15분이다. 공급자 누락·첫 페이지 밖 급증분·장기 안정성은 보장하지 않는다. 100ms는 CPU 상한이며 월 요금 상한이 아니다.
- 변경은 로컬 브랜치에 미커밋 상태이며 GitHub push는 하지 않았다. 연결된 main을 재배포하면 최신 시범 코드와 달라질 수 있으므로 통합 전 확인이 필요하다.

## 최신/과거 분리 및 CPU 최적화 — 2026-09-09 04:40 UTC

- 단일 에이전트로 후속 계획을 실행했다. 0003은 next_lane/last_latest_success_at/history_paused를 추가한다. 운영 DB에는 적용하지 않았으며 검증 DB의 기존 게시물/cursor를 보존했다.
- 최신 첫 페이지와 저장된 과거 cursor를 교대한다. 과거는 20페이지에서 limited, 소진/반복이면 gap으로 중지하고 최신 조회는 유지한다. 최신 조회는 과거 cursor를 덮어쓰지 않는다. 6소스/5분 예약 시 최신 주기는 과거 보완 중 약 60분, 이후 약 30분이다. 첫 페이지 밖 급증분을 보장하지 않는 제한을 SPEC/README에 명시했다.
- 새 3개 회귀 테스트의 수정 전 실패 확인 후 구현했다. 최종 npm test **32/32 통과**. workerd 로컬 검증도 21개·재처리·batch rollback·진행 중 중지·429·401·HTTP 봉인 통과. 기본 샌드박스에서는 esbuild 부모 경로 접근이 실패해 승인된 로컬 실행으로 확인했다.
- Node 메모리 프로파일(실제 20개 응답, 2,000회)은 정규화/SQL 바인딩의 상대적 비용 확인용이다. Worker CPU 측정 대체가 아니다. SQL에서 ID만 필요한 삭제/발견 기록에 전체 JSON을 보내던 부분을 바꿨다. 바인딩 문자열은 45,781→20,107자, Node 반복 평균 0.589→0.328ms/page였다. 매회 API 표본을 새로 읽으므로 동일 payload의 정밀 벤치마크로 주장하지 않는다.
- runs에 저장된 비용은 이제 sqlScope=page_commit / 7 statements로 정확히 표시한다. console의 page_commit_and_observation_log는 로그 INSERT까지 합산한다. 둘 다 lease/시각 쿼리는 제외한다.
- 검증 D1 0003 적용 5명령/1.01ms SQL. 검증 패키징 54.30KiB / gzip 15.32KiB. 개선 버전 `1afeeb15-2652-45d5-b4c6-494154888d48`에서 실제 Cron을 두 번 측정했다.

| UTC 실행 | 수집 | 실제 CPU | 결과 |
|---|---|---|---|
| 04:34:19 | latest / 20개 upsert | 13ms | ok, wall 1765ms |
| 04:37:10 | latest / 20개 upsert | 7ms | ok |

첫 실행은 삭제 전파 중이던 이전 검증 Cron 표현으로 새 코드가 실행됐고, 두 번째는 새 검증 시간대로 실행됐다. 성공 후 DB 자동중지 트리거로 외부 수집은 각각 한 번씩만 허용했다. 이 트리거의 비용도 측정에 포함되므로 운영과 완전히 같은 환경은 아니다. 반복 측정이 13/7ms여서 무료 10ms 기준의 안정적 여유는 입증하지 못했다. 7ms 한 번을 무료 운영 통과로 승격하지 않는다.

측정 후 DB 전역/소스 enabled=0, 환경 COLLECTION_ENABLED=false, crons=[]로 정리하고 임시 trigger를 제거했다. 최종 비활성 버전 `262b8461-7e4e-4550-86fd-b9bb09288220`, No targets deployed 확인. Cron 삭제 전파 중에도 DB와 환경 봉인이 수집을 막는다.

### 월 USD 5 대안

사용자는 무료로 어렵다면 약 USD 5 지출 가능성을 밝혔다. 대시보드에서 현재 Workers Free와 Workers Paid 결제 검토 화면의 기본료 USD 5/month를 확인했다. 이는 고정 상한이 아니며 초과 사용량 자동 청구 동의를 포함한다. 아직 Activate/결제를 실행하지 않았다.

현재 5분 수집만 가정하면 30일 8,640회, 13ms/회 가정 CPU 112,320ms로 기본 포함량(월 요청 1천만/CPU 3천만ms)보다 작다. 다른 Worker·프런트 요청·다른 제품·세금은 이 계산에서 제외했다. 무료 한도에 맞추려고 영속 큐와 페이지 분할을 추가하기보다 Paid를 선택하는 편이 간단하다는 판단이다. 유료여도 공급자 누락/가용성 문제는 해결되지 않는다.

근거: [Workers 요금](https://developers.cloudflare.com/workers/platform/pricing/), [CPU 한도](https://developers.cloudflare.com/workers/platform/limits/#cpu-time). 코드 변경은 로컬 미커밋 상태이며 운영 배포/push는 하지 않았다.

## 실제 Cron CPU 검증 — 2026-09-09 04:19 UTC

사용자 로그인 후 기존 브라우저 세션에서 Cloudflare 대시보드에 접근했다. Wrangler 토큰의 Observability 조회 403은 대시보드 조회로 해결했으며 새 자격증명을 수집하지 않았다.

- 대상은 운영 앱과 분리한 `seoyeon-zip-scheduler-check` Worker/D1이다. 공개 URL과 preview는 false. 기존 코드의 scheduled handler를 실제 Cron으로 실행했다. 실행 버전 `d093aaeb-c5b8-4616-afdb-d1782869cb46`.
- 04:19:21 UTC 실행, outcome=ok, **cpuTimeMs=13 / wallTimeMs=2348**. 대시보드 invocation 이벤트에서 직접 확인했다. startup 5ms 및 공급자 wallMs와 구분한다.
- 실제 API HTTP/JSON 200, 응답 73,103 bytes, 20개 수신/20개 upsert. 검증 DB의 총 게시물 수는 32→33으로 증가했다. 첫 페이지를 재조회했으므로 기존 자료와 겹치며 완전히 동일한 응답 재생 검증은 아니다.
- runs 저장값은 SQL statements=8, rowsRead=204, rowsWritten=113. 이 저장값은 runs INSERT 자체의 비용을 합산하기 전 값이므로 전체 invocation SQL 비용으로 해석하지 않는다. lease/시각 조회도 포함하지 않는다.
- 무료 플랜 Cron CPU 한도는 공식 문서상 10ms. 13ms 요청이 성공한 것만으로 한도 적합성을 입증하지 못하며, 단일 표본이라 최악값/평균도 알 수 없다. **무료 운영 CPU 기준 미충족 표본 → 활성화 보류 유지**.
- 최초 날짜 지정 예약의 실행 확인이 늦어 제한된 추가 시간대를 잠시 배포했으나, 확인된 수집은 최초 예약이다. 이후 전역/모든 소스 enabled=0, COLLECTION_ENABLED=false, crons=[]로 봉인했다. 임시 자동중지 SQL trigger도 제거했다. 최종 비활성 버전 `a02d60d1-1bd5-4442-9f4e-cf1b0784c32c`, Wrangler 출력 No targets deployed 확인.
- 운영 Worker/DB는 이번 실측에서 변경하지 않았고 GitHub push·유료 전환은 하지 않았다. 다음 작업은 CPU 프로파일링과 비용 절감 후 재측정이다. 공급자 탐색 범위 설계 보완도 별도로 남아 있다.

근거: [Cloudflare CPU 한도 및 초과 허용 설명](https://developers.cloudflare.com/workers/platform/limits/#cpu-time), [Cron 반영 지연 및 제거](https://developers.cloudflare.com/workers/configuration/cron-triggers/).

## 후속 검증 — 2026-09-09 04:12 UTC

판정: 자동 운영 보류 유지. 제작자 코드와 추가 실측으로 현재 cycle의 한계를 확인했다. 이번에는 운영 배포·Cron 등록·DB 변경을 하지 않았다.

- FxEmbed 제작자 커밋 `60a550c70e834f575792963130714cef73600856`의 `packages/atmosphere/src/providers/twitter/userStatuses.ts:187–209`: upstream Bottom cursor를 전달하며 게시물 변환 실패는 null로 바꿔 결과에서 제외하고도 code=200을 반환한다. 따라서 cursor 종료를 모든 게시물의 누락 없는 수집 증거로 취급할 수 없다. 이는 공개 코드의 동작이며 현재 서비스 배포 커밋과 일치함을 확인한 것은 아니다.
- 같은 커밋 `src/realms/api/routes/twitter.ts:239–260`: since의 204 판정은 cursor 없는 첫 응답의 작성 시각만 검사한다. 재게시 발견 시각이나 전체 목록의 변경 없음 계약이 아니다.
- Seowoo_0501 최대 6페이지 읽기 전용 재확인: 수신 20/19/18/20/20/19개, 최근 7일 20/13/0/0/0/0개. 6페이지 최저 작성 시각은 2026-06-05T23:11:56Z이며 모든 페이지에 서로 다른 다음 cursor가 있었다. raw 응답·미디어·DB 저장은 하지 않았다. 이전 관측과 페이지 수가 다르므로 고정 snapshot으로 간주하지 않는다.
- 이 증거로 작성 시각 기반 조기 종료를 검증 완료로 승격하지 않았다. 현재 구현은 완료 판정을 보수적으로 막지만, 장기 cycle 동안 최신 목록 재조회가 지연되는 한계가 있다.
- 다음 설계안: 최신 목록의 제한된 재탐색과 과거 cursor 이어받기를 분리하고, 수집 완료 대신 확인 범위를 기록한다. 반복 조회/겹침으로 누락 가능성을 줄이되 공급자의 변환 실패까지 복구한다고 보장하지 않는다. 페이지 예산·교대 주기·완료 상태 의미를 확정한 뒤 구현할 후속 변경이며 현재 코드에는 반영하지 않았다.
- CPU 조회: 기존 Wrangler 인증으로 Observability telemetry/query를 호출했으나 HTTP 403. 공식 API는 Workers Observability Write 권한을 요구한다. 원격 개발 세션의 이전 응답 시간은 CPU 증거가 아니다. 대시보드 경로로 검증을 이어갈 수 있도록 Cloudflare 로그인 화면을 열었다. 새 스케줄러의 CPU 측정은 아직 미완료다.
- 자동 승인 검토가 과거 리뷰 제한을 근거로 공개 소스 저장·실측을 거절했다. 공개 소스는 파일 저장 없는 읽기 방식으로 확인했고, 실측은 최신 사용자 승인과 현재 프로젝트 AGENTS.md를 근거로 재검토 후 허용됐다.

근거: [공급자 목록 처리 코드](https://github.com/FxEmbed/FxEmbed/blob/60a550c70e834f575792963130714cef73600856/packages/atmosphere/src/providers/twitter/userStatuses.ts#L187), [since 처리](https://github.com/FxEmbed/FxEmbed/blob/60a550c70e834f575792963130714cef73600856/src/realms/api/routes/twitter.ts#L239), [Cloudflare 로그 조회 권한](https://developers.cloudflare.com/api/resources/workers/subresources/observability/subresources/telemetry/methods/query/).

## 자동 수집 구현 실행 결과 — 2026-09-09 03:06 UTC

상태: **비활성 자동 수집 코드 구현 / 운영 활성화 보류**. 아래 과거 단계 0 결과와 구별한다.

- 단일 에이전트로 Superpowers executing-plans 지침을 읽고 실행했다. 기존 미커밋 수정은 보존하고 `feature/automatic-collection` 브랜치에서 작업했다. 별도 worktree와 하위 에이전트는 사용하지 않았다.
- 공급자 오류의 HTTP 상태·Retry-After를 분리하고 204/잘못된 JSON/2MiB 초과를 명시적으로 처리한다. User-Agent는 유지한다. 공급자의 일반 400을 cursor 만료로 추정하지 않는다. 명시적 cursor 만료 신호의 실제 계약은 아직 확보하지 못했다.
- 운영 상태/전역 봉인/120초 lease/epoch guard/고정 cycle 경계/백오프/한 소스 한 페이지 scheduled를 구현했다. HTTP probe는 새 코드에서 410, 재시도 API는 예약만 한다.
- `npm test`: **29/29 통과**. 공급자·경계·실제 SQLite SQL·동시 호출·중지·rollback·HTTP 예약/인증 봉인 검증. 수정 전 새 테스트 실패를 확인한 뒤 구현했다.
- 최종 `wrangler deploy --dry-run` 통과: 53.16 KiB / gzip 15.08 KiB. 새 Worker 코드는 아직 배포하지 않았다.
- `node scripts/validate-scheduler.mjs --local`: **workerd + D1 에뮬레이터 검증 통과**. 기본 비활성, 21개 저장, 중복 재처리, media SQL 실패 rollback, fetch 도중 전역 중지, 429 백오프, 401 needs_attention, HTTP fail-closed 확인. 외부 API는 모의 응답이며 원격 CPU 검증이 아니다.
- 검증 도구는 기존 Wrangler가 설치한 Miniflare 5.20260908.0-alpha/esbuild 0.28.1을 직접 개발 의존성으로 고정했다. 설치 감사 취약점 0. Miniflare 공식 변환 함수로 V4 예제 옵션을 현재 API로 변환한다.
- 로컬 0001/0002 마이그레이션 성공. 원격에는 0002만 추가, 6명령/1.16ms(SQL 시간). 적용 전후 posts=20, collection_control.enabled=0, 활성 소스=0. 기존 데이터 삭제/활성화는 하지 않았다.
- 새 스케줄러의 원격 동시성·CPU 실측은 미완료다. 이전 단계 0 probe의 CPU 값을 새 코드의 통과 근거로 재사용하지 않는다. 새 코드의 SQL 계측 범위는 page_commit_and_observation_log이며 lease/시각 조회는 제외한다.

### 분리된 원격 Worker/D1 검증 (03:15–03:17 UTC)

`seoyeon-zip-scheduler-check` 검증용 D1에 두 마이그레이션을 적용하고 `wrangler dev --remote --test-scheduled`로 새 Worker를 실행했다. 로컬 전용 검증 스크립트와 별개의 수동 원격 검증이다. 운영 Worker 배포나 Cron 등록은 하지 않았다. 무인증 HTTP는 Access 설정 부재로 503을 반환했다.

| 경우 | 예약 테스트 HTTP | 게시물 / 완료 페이지 | 관측 |
|---|---|---|---|
| 기본 비활성 | 200 | 0 / 0 | 저장 없음 |
| Seowoo 첫 페이지 | 200 | 20 / 1 | 실제 API 20개, 8 SQL / read 112 / write 143 |
| 다음 페이지 media INSERT 강제 실패 | 500 | 20 / 1 | D1 trigger 오류, 페이지 저장 rollback; lease 획득 revision만 2→3 |
| 실패 트리거 제거·lease 만료 후 재시도 | 200 | 32 / 2 | 실제 18개 중 최근 7일 12개 저장, 8 SQL / read 69 / write 89 |
| 전역 중지·모든 소스 비활성 후 실행 | 200 | 32 / 2 | 추가 저장 없음, enabled=0 / 활성 소스=0 |

완료 경계는 null로 유지됐다. 원격 개발 세션은 종료했으며 검증 DB는 비활성 상태로 남겼다. Worker CPU, 원격 동시 실행·진행 중 중지·429·401은 이 실측에 포함하지 않았다. 개발 세션 응답 시간과 공급자 wallMs는 CPU가 아니다. 해당 실패 시나리오는 앞의 로컬 테스트 결과로만 구분한다.

### 공급자 페이지 재확인 (03:01:04–03:01:16 UTC)

각 계정 두 페이지를 실제 GET으로 읽었다. 모두 HTTP/JSON 200, 페이지 간 ID 중복 0, 다음 cursor 존재/변경 확인. 표의 수는 두 페이지 합계다.

| 소스 | 수신 | 판별 일치 | COSMO 일치 | 작성 시각 역전 횟수 |
|---|---:|---:|---:|---:|
| gapyeonghaus | 40 | 1 | 0 | 8 |
| Seowoo_0501 | 38 | 38 | 0 | 0 |
| tripleSnewsfeed | 41 | 3 | 0 | 7 |
| TRIPLES_FAN_FR | 40 | 2 | 0 | 5 |
| Or1gin030806 | 40 | 40 | 0 | 0 |
| First0806_ | 38 | 38 | 0 | 0 |

이는 DB 저장 수가 아닌 읽기 전용 판별 결과다. COSMO 역할은 보류다. 종합 계정에서 작성 시각이 순서대로 감소하지 않으므로 오래된 글 하나로 탐색을 종료할 수 없다. 두 페이지에서 역전이 없었던 계정도 전체 순서/재게시/목록 소진 계약까지 검증된 것은 아니다.

따라서 실제 어댑터의 boundaryVerified/exhaustionVerified는 false로 유지한다. cursor 소진 시 gap, 반복 시 needs_attention이며 완료 경계를 임의로 전진하지 않는다. Cron은 등록하지 않았고 운영 활성화도 하지 않았다. 최근 7일 밖의 게시물은 정규화 이후 저장 대상에서 제외하지만, 이 필터를 탐색 종료 증거로 쓰지 않는다.

## 최신 로컬 수정 — 2026-09-09

- 로컬 수집과 Worker가 `src/sources.mjs`의 동일 전용 계정 규칙을 사용한다. 이름 없는 검증된 직접 글은 포함하고 재게시·인용은 예외에서 제외한다. 이 수정만으로 이미 지나간 페이지의 누락 자료가 복구되는 것은 아니다.
- 페이지/cursor 저장 후 runs 로그 INSERT만 실패하면 HTTP 200과 `warning:observation_log_failed`를 반환한다. 비용 계측은 null로 표시한다. 기존 runs 기반 collectedAt은 로그 실패 시 갱신되지 않을 수 있으며 운영 상태 시각 분리는 자동 수집 계획에 포함했다.
- 추가된 probe 테스트에서 수정 전 두 결함이 재현됐다. 수정 후 `npm test` 14/14 통과. 인증 누락·위조 차단 및 stale batch 409도 통과했다. probe의 D1은 테스트 대역이며 실제 원격 SQL 재검증 결과가 아니다.
- 자동 수집 상태·lease·cycle·백오프·운영 봉인·구현 순서는 docs/PLAN.md에 설계했다. Cron/마이그레이션/자동 수집은 아직 구현·활성화하지 않았다.
- `wrangler deploy --dry-run` 통과: 44.92 KiB / gzip 12.93 KiB. 최초 자동 승인 검토가 과거 리뷰 제한을 근거로 거절했으나, 최신 사용자 요청과 AGENTS.md의 개발 역할을 확인해 재검토 후 실행했다. 실제 배포·push는 수행하지 않았다.

실측일: 2026-09-09. 시각은 UTC(한국 시각 +9시간).

## 판정: PARTIAL / 운영 통과 보류

최신 배포 상태: 사용자 제공 팀 도메인/AUD를 반영해 비공개 Worker와 원격 D1 스키마를 배포했다. 익명·위조 헤더 요청은 Access 로그인으로 이동한다. 소유자 인증 후 수집 및 CPU·SQL 실측은 아직 대기 중이다.

공개 FxEmbed 목록 수집, 실제 직찍 사진·영상 썸네일 표시, 로컬 저장·재시작·페이지 처리 검증은 성공했다. **이전 윤서연 COSMO 표본 판정은 오탐으로 철회한다.** 이름 경계 수정 이후 gapyeonghaus 5페이지에서 윤서연 COSMO를 아직 확인하지 못했다. Cloudflare 원격 CPU·SQL·개인 접근 제한은 미검증이다. 단계 0 전체 통과나 자동 수집 V1 완료로 보고하지 않는다. 모든 소스는 운영 활성화 보류다.

아래 최초 관측은 이력이다. 최신 판정·권한·구현 상태는 마지막의 ‘후속 구현 및 정정’ 절을 우선한다. 이전 ‘단서 일치’ 수치는 경계 없는 부분 문자열 판별값으로, 정확한 윤서연 게시물 수가 아니다.

## 요청과 문서의 구분

- 사용자의 최신 요청: DESIGN.md 우선 → 설치된 스킬 확인 → 단계 0 수집 검증 → 이 파일에 기록.
- 2026-09-09 사용자 추가 승인: 이 파일 기록을 이전 ‘파일 수정 금지’의 예외로 허용.
- 읽은 설계 문서: 사용자 제공 문서: DESIGN.md 및 SEOYEON_MEDIA_V1_SPEC.md. 문서 내 구현·배포 지시를 별도의 사용자 승인으로 취급하지 않았다.
- 디자인 기준은 프로젝트명 서연모음.zip, 하늘색 출발점, 원본 비율 존중. 3열/4열·글꼴 등은 미확정이다.
- 테스트·빌드·스모크·commit·push·deploy는 실행하지 않았다. 공개 API GET만 수행했고 미디어 파일과 공급자 응답 전체를 저장하지 않았다. 앱 구현이나 스킬 설치도 하지 않았다.

## 실제 설치 상태와 역할 확인

현재 세션의 제공 스킬 목록, 사용자 스킬 디렉터리 내 SKILL.md 목록 및 프로젝트의 .agents/skills, .claude/skills, .codex/skills 존재 여부를 확인했다. 프로젝트 세 경로와 사용자 공통 스킬 디렉터리는 없었다. 전체 저장소는 탐색하지 않았다.

요청한 Superpowers, Ponytail, Playwright, Impeccable, Cloudflare Skills는 확인한 설치 범위와 현재 세션에서 발견되지 않았다. 다른 경로까지 전역 부재를 입증한 것은 아니다. Node/npm은 사용 가능하며 PATH에서 wrangler는 발견되지 않았다. Vercel CLI는 세션 정보상 미설치지만 Cloudflare 단계 0의 필수 도구는 아니다.

skills.sh 후보와 제작자 GitHub의 지침/사용 예시를 대조했다. 아래는 역할 선정이며 설치·실행 완료 선언이 아니다.

| 후보 | 제작자 근거와 적용 역할 |
|---|---|
| Superpowers | [writing-plans](https://github.com/obra/superpowers/blob/main/skills/writing-plans/SKILL.md), [후보](https://www.skills.sh/obra/superpowers/verification-before-completion): 계획과 증거 기반 완료 관리. 현재 실행 금지 범위를 임의로 해제하지 않는다. |
| Ponytail | [지침](https://github.com/DietrichGebert/ponytail/blob/main/skills/ponytail/SKILL.md): 표준 라이브러리와 작은 구현 우선. 디자인은 lite, 합의된 접근성·시각 디테일은 유지. |
| Playwright | [Microsoft CLI 사용 예시](https://github.com/microsoft/playwright-cli): 실제 브라우저 조작·스크린샷 담당. 이 세션에서는 설치하거나 실행하지 않았다. |
| Impeccable | [제작자 명령 목록](https://github.com/pbakaus/impeccable#whats-included), [후보](https://www.skills.sh/pbakaus/impeccable/impeccable): shape/critique/polish/typeset/layout 확인. 디자인 총괄 후보 유지. |
| Cloudflare Skills | [제작자](https://github.com/cloudflare/skills), [Workers 지침](https://github.com/cloudflare/skills/blob/main/skills/workers-best-practices/SKILL.md), [후보](https://www.skills.sh/cloudflare/skills/workers-best-practices): Workers/D1/Access와 실제 런타임 확인 담당. |

DESIGN.md의 better-colors, better-typography, emil-design-eng 및 선택 variant/break/review-animations는 후속 디자인 단계의 채택 후보로 읽었다. 현재 세션 제공 목록에는 없으며 설치·실행하지 않았다. 최신 제작자 세부 지침 검토는 아직 하지 않았다. Taste를 별도 디자인 총괄로 추가하지 않았다.

## 호출 방식과 환경 제한

인증 헤더·로그인 쿠키 없이 Node fetch로 호출했다. 요청별 15초 제한, 읽은 응답 본문 2 MiB 상한을 적용했다. bytes는 HTTP 압축 전송량이 아닌 fetch로 읽은 본문 바이트 수, ms는 로컬 경과시간이며 Workers CPU가 아니다.

기본 샌드박스에서 01:03:36.580~01:03:36.967 시작한 6요청은 EACCES로 실패했다. HTTP 응답이 없었으므로 공급자 장애로 집계하지 않는다. 네트워크 권한 검토 후 동일 공개 API는 성공했다.

기본 URL: `https://api.fxtwitter.com/2/profile/{handle}/statuses?count=10`.
두 번째 페이지는 직전 응답의 `cursor.bottom`을 URL 인코딩하여 `&cursor=...`로 전달했다. [공급자 계약](https://docs.fxembed.com/api/twitter/operations/2profilehandlestatuses/)과 실제 응답을 구분했다.

### 첫 번째 관측

모두 HTTP 200 / JSON code 200이다. 이 관측은 본문 일부만 확인했으므로 정확한 게시물 수는 후속 관측에 기록한다.

| handle | 요청 시작 UTC | 본문 bytes | 경과 ms |
|---|---|---:|---:|
| gapyeonghaus | 01:04:02.685 | 70387 | 2254 |
| Seowoo_0501 | 01:04:04.952 | 76351 | 1001 |
| tripleSnewsfeed | 01:04:05.953 | 75240 | 1498 |
| TRIPLES_FAN_FR | 01:04:07.451 | 97121 | 1332 |
| Or1gin030806 | 01:04:08.783 | 83589 | 934 |
| First0806_ | 01:04:09.717 | 64107 | 965 |

01:05:17~01:05:26에는 같은 6소스와 주요 2소스 다음 페이지를 재호출했다. 콘솔에 미디어 메타데이터를 너무 많이 출력해 결과가 잘렸다. 아래 최소 요약 관측을 최종 수치 근거로 사용한다. 잘린 출력에만 있는 수치를 추정하지 않는다.

### 최종 요약 관측

모두 HTTP 200 / JSON code 200. ‘사진/영상’은 윤서연 텍스트 단서가 있는 게시물의 미디어 항목 수다. 단순 표본 검사이며 정식 분류기 검증은 아니다. 최신 시각은 전체 응답 게시물의 최대 작성 시각이다.

| handle | page | 시작 UTC | bytes | ms | 게시물 | 단서 일치 | 사진/영상 | 최신 작성 UTC |
|---|---:|---|---:|---:|---:|---:|---|---|
| gapyeonghaus | 1 | 01:05:58.255 | 70387 | 1861 | 20 | 2 | 6/0 | 09-08 13:01:00 |
| gapyeonghaus | 2 | 01:06:00.119 | 67481 | 1315 | 21 | 1 | 4/0 | 09-06 15:01:03 |
| Seowoo_0501 | 1 | 01:06:01.435 | 76352 | 1027 | 20 | 20 | 16/11 | 09-09 00:51:19 |
| Seowoo_0501 | 2 | 01:06:02.463 | 64346 | 1054 | 17 | 17 | 18/8 | 09-04 12:03:32 |
| tripleSnewsfeed | 1 | 01:06:03.517 | 75490 | 1380 | 20 | 1 | 2/0 | 09-08 23:00:02 |
| TRIPLES_FAN_FR | 1 | 01:06:04.898 | 97121 | 1555 | 19 | 2 | 5/0 | 09-08 17:52:23 |
| Or1gin030806 | 1 | 01:06:06.453 | 84189 | 1024 | 20 | 20 | 8/17 | 09-05 10:28:18 |
| First0806_ | 1 | 01:06:07.478 | 64107 | 1038 | 18 | 18 | 33/7 | 09-04 12:02:16 |

### 실제 원문과 미리보기 URL 표본

- COSMO + 윤서연 단서: https://x.com/gapyeonghaus/status/2096951571615453241 — 사진 4장. 첫 사진 https://pbs.twimg.com/media/HRneVowagAAeIay.jpg?name=orig
- 다음 페이지 COSMO 표본: https://x.com/gapyeonghaus/status/2096614652352385036 — 사진 4장.
- 직찍: https://x.com/Seowoo_0501/status/2097487982349648256 — 첫 사진 https://pbs.twimg.com/media/HRvGM1HacAATM_R.jpg?name=orig
- 영상: https://x.com/Seowoo_0501/status/2096230595781443776 — 썸네일 https://pbs.twimg.com/amplify_video_thumb/2096230084315414529/img/5m-LrcD-HuGbBKxp.jpg
- 영상: https://x.com/First0806_/status/2095844894837526660 — 썸네일 https://pbs.twimg.com/amplify_video_thumb/2095844868358873088/img/H_9NqNXvGvw0OUN2.jpg

원문과 미리보기 URL은 공급자 응답에서 확보한 값이다. 원문 페이지 접근 성공이나 브라우저 이미지 표시를 별도로 확인한 것으로 해석하지 않는다.

### 페이지 진행 증거

- gapyeonghaus: 첫 20개와 다음 21개의 문자열 ID는 서로 겹치지 않았다. page 2 입력 cursor: `DAAHCgABHRvJjIP__-sLAAIAAAATMjA5NjY1MTM1NjIzMjkzNzg1MggAAwAAAAIAAA`. 출력: `DAAHCgABHRvJjIP__9sLAAIAAAATMjA5NjM4Mzg3MTgwNTczNTMyNwgAAwAAAAIAAA`.
- Seowoo_0501: 첫 20개와 다음 17개의 문자열 ID는 서로 겹치지 않았다. page 2 입력 cursor: `DAAHCgABHRvJjxG__-wLAAIAAAATMjA5NTg1NjgyMDkyNTY1MzAwNggAAwAAAAIAAA`. 출력: `DAAHCgABHRvJjxG__9sLAAIAAAATMjA5MzMxMjM1MTYxMzM2MjQxMQgAAwAAAAIAAA`.
- 각 페이지 내부 ID도 모두 고유했다. ID를 Number로 변환하지 않았다. DB 저장과 프로세스 재시작 이후 중복 제거는 미검증이다.
- 짧은 간격의 여러 관측에서 목록 정상 응답을 확인했다. 신규 글 유입이나 장기 안정성은 입증하지 않는다.

## 구현 전에 반영할 주요 발견

1. `count=10`은 실제 처리량 상한이 아니다. 이번 응답은 17~21개였다. 수집기가 10개만 저장하고 공급자 다음 cursor로 진행하면 나머지를 누락시킬 수 있다. 전체 응답의 안전한 처리 또는 남은 항목을 보존하는 체크포인트 계약이 필요하다. 실제 응답 개수로 CPU/SQL 예산을 검증해야 한다.
2. gapyeonghaus와 Seowoo 목록에도 soundwave_korea 등 다른 작성자의 원문이 포함된다. 소스 handle을 작성자로 덮어쓰거나 전용 소스의 모든 재게시를 자동 귀속시키지 않는다. 작성자와 발견 소스 분리가 필요하다.
3. 종합 소스의 첫 페이지에는 다른 멤버 글이 다수다. HTTP 200 또는 미디어 존재만으로 윤서연·COSMO 소스 검증을 완료할 수 없다. TRIPLES_FAN_FR의 이번 첫 페이지에서는 윤서연+COSMO 동시 일치 표본이 없었다.

## 단계 0 완료 조건별 상태

| 조건 | 상태 |
|---|---|
| COSMO 및 직찍/영상 실제 목록·원문 URL·미리보기 URL | 부분 확인: 위 표본 확보, 원문 페이지 접근 별도 미확인 |
| 사진·영상 썸네일 실제 브라우저 표시와 실패 대체 | 미검증: 기존 테스트/스모크 금지 유지, 앱 및 브라우저 검수 미실행 |
| 서로 다른 시점의 재호출 정상 응답 | 확인: 약 2분 이내 관측, 장기 보장 아님 |
| cursor 진행 및 재시작 중복 제거 | 전자는 2소스 확인, 후자는 미검증 |
| 실제 Cloudflare CPU·SQL·응답 예산·개인 접근 제한 | 미검증: 배포 금지 유지, 원격 Worker/D1/Access 확인 안 함 |

다음 단계는 브라우저 표시 검수와 비공개 Cloudflare 원격 검증이다. 해당 실행 및 배포 범위가 허용되고 대상 계정/호스트가 준비되어야 수행 가능하다. workers.dev·preview·정적 화면·API 우회 보호를 포함해야 한다. 현 시점에는 수집 가능성만 확인했고 운영 활성화와 UI 구현은 진행하지 않는다.

## 승인 검토 이력

자동 승인 검토는 최초 `docs/validation-observations.json` 생성 요청을 이전 파일 수정 금지와 충돌한다는 이유로 거절했다. 해당 파일은 생성하지 않았다. 당시 사용자가 승인한 VALIDATION.md만 기록했다. 이후 사용자가 로컬 코드·설치·검증 및 지정 계정 비공개 검증 배포를 허용했으므로 후속 구현을 진행했다.

## 후속 구현 및 정정 — 2026-09-09

### 설계 반영

다운로드 원본을 수정하지 않고 프로젝트 `docs/SPEC.md`에 최신 기능 계약을 반영했다. `DESIGN.md`는 최신 첨부본을 프로젝트에 복사했다.

- 응답 전체를 정규화·판별하고 대상 게시물을 모두 저장한 뒤에만 cursor 전진. 요청 count로 응답을 잘라 버리지 않는다.
- 실제 작성자와 발견 소스를 분리한다. 검증된 전용 계정, 작성자 일치, `reposted_by:null`, 비인용 글만 이름 없는 미디어 예외를 허용한다. 관계 불명확/본인 재게시/타인 재게시/인용은 이 예외를 받지 않는다.
- TRIPLES_FAN_FR: 일반 목록 수집 성공 / COSMO 역할 확인 대기. 이번 페이지에 역할 표본이 없다는 이유로 탈락시키지 않는다.

### COSMO 표본 오탐 정정

카드에 실제 캡션을 표시한 결과 `2096951571615453241`은 `[260907] #tripleS Jiyeon COSMO Talk update ... #JiYeon #지연 #지서연 #ジヨン`인 지연 게시물이었다. 기존 `/서연/` 부분 문자열 판별이 `#지서연`에 잘못 일치했다. 해당 게시물의 **윤서연 COSMO 판정을 철회**한다. 이전 두 번째 COSMO 표본 `2096614652352385036`도 새 이름 판별에서 제외되므로 윤서연 표본 근거로 사용하지 않는다.

`matchesSeoyeon`은 Unicode 문자·숫자 경계를 확인한다. `#지서연`, `S10`은 제외하며 `#윤서연`, `#서연`, `w/ Seoyeon`은 포함한다. 보수적인 토큰 판별이므로 조사 등이 바로 붙은 표현은 누락될 수 있다. 얼굴·이미지 인식은 하지 않는다.

수정 전 검증 DB는 이력으로만 남겨두고, 이후 데이터는 `.local/validation-v2.sqlite`에 수집했다. 화면은 수정된 `.local/samples.json`만 사용한다.

### 수정 후 실제 수집

아래 요청은 2026-09-09 UTC. 모두 HTTP 200 / JSON code 200. 전체 응답을 처리한 뒤 조건에 맞는 메타데이터만 저장했다. raw JSON·이미지·영상 바이너리는 저장하지 않았다.

| 출처/페이지 | 시작 | bytes | wall ms | 받은 글 | 판별 후 저장 |
|---|---|---:|---:|---:|---:|
| gapyeonghaus 1 | 01:24:58.427 | 72594 | 1616 | 20 | 1 |
| gapyeonghaus 2 | 01:25:00.070 | 63798 | 906 | 20 | 0 |
| gapyeonghaus 3 | 01:25:00.996 | 64970 | 878 | 20 | 0 |
| gapyeonghaus 4 | 01:25:01.895 | 77097 | 1019 | 20 | 0 |
| gapyeonghaus 5 | 01:25:02.931 | 72813 | 976 | 20 | 0 |
| Seowoo_0501 | 01:25:03.925 | 74665 | 857 | 20 | 20 |
| tripleSnewsfeed | 01:25:04.804 | 75490 | 985 | 20 | 1 |
| TRIPLES_FAN_FR | 01:25:05.809 | 97133 | 959 | 19 | 2 |
| Or1gin030806 | 01:25:06.790 | 83589 | 814 | 20 | 20 |
| First0806_ | 01:25:07.630 | 62592 | 882 | 18 | 18 |

이 실행의 URL/cursor/관측값은 `.local/samples.json`의 observations에 기록했다.

### 로컬 검증 결과

- `npm test`: **8/8 통과**. 21개 저장, 중간 media INSERT 실패 rollback, stale revision 거절, 별도 Node 프로세스 재시작 후 21개 재처리 시 posts/media/discoveries 중복 없음, 재게시·인용·불명확 관계 예외 차단, 이름 경계 오탐, 인증 누락·위조 헤더 차단.
- 로컬 트랜잭션 검증은 Node SQLite를 사용했다. 실제 D1 batch의 원격 동작을 입증한 결과가 아니다.
- `wrangler deploy --dry-run`: 통과. 최종 번들 44.43 KiB / gzip 12.74 KiB. 업로드·원격 배포는 수행하지 않았다.
- `wrangler d1 migrations apply seoyeon-zip-validation --local`: 0001_validation.sql 적용 성공. 원격 DB 생성·변경 없음.
- 초기 dry-run은 샌드박스 로그/프로세스 권한 제한으로 실패했고, 허용된 로컬 재실행에서 성공했다.
- Playwright CLI / Edge: 1440·390·360px 모두 가로 넘침 없음. 실제 사진 naturalWidth=1661, 영상 썸네일 naturalWidth=1200. 의도적인 404 카드가 실패 문구와 원문 링크로 전환됨. 3개 링크의 Tab 순서와 `noopener noreferrer` 확인.
- 실제 화면을 `.local/cards-1440.png`, `.local/cards-390.png`, `.local/cards-360.png`로 기록했으며 1440·390px 이미지를 시각 확인했다. 완성 UI/A·B 디자인 선택이 아닌 최소 카드 검증이다.
- 사진 표본: https://x.com/Seowoo_0501/status/2097494460074754382
- 영상 표본: https://x.com/Seowoo_0501/status/2096230595781443776
- 원문 링크 속성과 키보드 접근을 확인했다. 외부 X 페이지의 최종 표시 성공은 별도 검증하지 않았다.

### 스킬·도구 상태

프로젝트 `.agents/skills`에 제작자 저장소에서 설치: Superpowers writing-plans / verification-before-completion, Ponytail, Playwright CLI, Impeccable, Cloudflare workers-best-practices / wrangler. 새 스킬은 다음 턴에서 자동 발견될 수 있으며 이번 턴에는 필요한 지침을 직접 읽었다.

Impeccable은 스킬 설치 성공, 엔진 로더는 바이너리 부재로 실패했다. 재설치를 완료했다고 주장하지 않고 DESIGN.md와 craft-floor를 직접 적용했다. 추가 디자인 스킬과 완성 UI 시안은 이번 범위에 넣지 않았다.

도구 버전: Node 24.14.1, Playwright CLI 0.1.19, Wrangler 4.130.0. npm lockfile로 고정했다. Wrangler의 간접 sharp 보안 경고는 override 0.35.4로 수정했으며 이후 설치 감사 취약점 0건이다. jose는 공식 Cloudflare 예제에 따른 JWT 검증용이며 package-lock.json에 실제 버전을 고정했다.

### 비공개 배포 준비와 현재 장애

- `wrangler login` 성공. `whoami`에서 지정 이메일 계정과 Account ID `[비공개 계정 ID]` 확인.
- 계정 workers.dev subdomain: `[이전 서브도메인]`. 목표 이름: `seoyeon-zip`.
- 같은 OAuth로 Access apps / organizations 조회는 HTTP 403. 일반 Workers/D1 권한과 Access 관리 권한은 다르다.
- 대시보드 연결 시도는 브라우저 webview attach timeout으로 실패했다. 사용자에게 Access 앱의 소유자 한 명 허용 설정 및 TEAM_DOMAIN/POLICY_AUD 제공을 요청했다. API 토큰을 채팅으로 요구하지 않았다.
- `wrangler.jsonc`: workers_dev=false, preview_urls=false, assets.run_worker_first=true. 인증 설정이 빠지면 모든 경로 503. JWT 누락 401, 잘못된 JWT/이메일 403. 서명·issuer·audience·exp·iat·소유자 이메일을 확인한다.
- 보호된 `/api/probe`는 한 페이지 D1 batch 검증용이며 동일 Origin+명시적 요청 헤더를 요구한다. stale revision CHECK가 실패하면 batch 전체를 rollback하는 구조다. 원격 실증은 아직 없다.
- 원격 Access, D1 처리, CPU, SQL 실제 한도, preview/workers.dev 우회 검증은 **미완료**. 결제, 공개 배포, commit/push는 하지 않았다.

## Access 설정 수신 후 비공개 배포

- 사용자 제공 팀: `[비공개 Access 팀]`; 공개 인증서 엔드포인트 HTTP 200 확인.
- 사용자 제공 AUD를 wrangler vars에 반영했다. AUD는 앱 식별자이며 비밀 인증 토큰이 아니다.
- 주소: https://seoyeon-zip.seoyeon-archive.workers.dev
- 원격 D1 ID: `017ec07d-d095-45f9-80f7-0dffd6f48ba0` (APAC). 0001_validation.sql 7명령 적용 성공, CLI reported SQL duration 1.02ms. 이는 수집 CPU 측정값이 아니다.
- `npm test` 8/8, `wrangler deploy --dry-run` 성공 후 실제 배포 성공.
- 배포 버전: `d2ee6b9b-65d2-4842-83d6-c3d7832bf45b`.
- CLI Worker Startup Time 5ms: 시작 시간 정보일 뿐 실제 수집 요청 CPU 한도 통과의 근거가 아니다.
- workers_dev=true / preview_urls=false. Access 보호 확인 뒤 Production만 활성화했다.
- 배포 후 `/`, `/cards.js`, `/api/samples`, `/api/probe`에 위조 이메일/JWT 헤더를 넣은 요청은 모두 HTTP 302로 지정 팀의 Access 로그인으로 이동했다. 보호 없이 콘텐츠를 반환하지 않았다.
- 소유자 인증용 브라우저를 열었다. 인증된 실제 페이지 조회·수집 POST·D1 처리 계측은 로그인 완료 후 확인한다. 익명 차단만으로 소유자 정상 접근을 통과 처리하지 않는다.

## 수집 401 원인 조사 — 2026-09-09 02:17 UTC

- 이번 작업은 원인 조사와 방향 제시다. 수집 코드 수정·재배포는 수행하지 않았다.
- 앞선 세션에서 소유자 인증 후 `/api/samples` 200/0개, Worker 수집 요청은 외부 API HTTP 401에 의해 502를 반환했다. 이는 이전 관측이며 이번 원격 재실측은 아니다.
- 현재 `src/collection.mjs` fetch는 User-Agent를 명시하지 않고, 오류 응답 본문을 읽기 전에 HTTP 상태만으로 예외를 발생시킨다.
- 제작자 소스 `https://github.com/FxEmbed/FxEmbed/blob/main/src/realms/api/router.ts#L50-L60`는 User-Agent가 없으면 식별 헤더를 요구하는 JSON 오류와 HTTP 401을 반환한다.
- 로컬 Node에서 동일 목록 URL에 인증 정보 없이 요청: 02:16:08~09 UTC Seowoo_0501 및 gapyeonghaus 모두 HTTP 200 / code 200 / 20개.
- 통제 비교: Seowoo_0501 목록에서 User-Agent를 빈 값으로 지정하면 02:17:27 UTC HTTP 401과 `You must identify yourself with a User-Agent header` 오류. `SeoyeonZip/0.1 (+https://seoyeon-zip.seoyeon-archive.workers.dev)`로 지정하면 02:17:28 UTC HTTP 200 / code 200 / 20개. 요청에 API 키나 로그인 쿠키를 사용하지 않았다.
- 판정: User-Agent 누락에 따른 401을 재현했고 명시적 앱 식별 헤더로 로컬 정상 응답을 확인했다. 기존 Worker 장애의 유력 원인이다. Worker에서 해당 헤더를 반영한 뒤 성공하는지는 아직 확인하지 않았다.
- 사용자 추가 API 키 발급, X 로그인 쿠키 제공, Cloudflare Access 변경은 이번 재현 결과상 필요하지 않다.
- 다음 방향: 앱 User-Agent 명시 → 제한된 오류 진단 추가 → 관련 검증 → 기존 비공개 Worker에서 목록·D1 저장 실측. 전용 계정 판별 차이 및 저장 후 관측 로그 실패 처리도 별도 수정 대상으로 유지한다.
- 초기 샌드박스 요청은 EACCES였으며 외부 HTTP 응답이 아니었다. 외부 통신 권한을 사용한 요청만 위 실측에 포함했다. 미디어 바이너리나 전체 공급자 응답을 파일로 저장하지 않았다.

### User-Agent 수정 — 2026-09-09

- 공유 `fetchPage`에 `SeoyeonZip/0.1 (+https://seoyeon-zip.seoyeon-archive.workers.dev)` User-Agent를 명시했다. 로컬 수집과 Worker가 동일 함수를 사용한다.
- `tests/provider.test.mjs`에 앱 식별 헤더가 없으면 공급자가 401을 반환하는 모의 응답 검증을 추가했다. 수정 전 해당 테스트가 HTTP 401로 실패했고, 수정 후 관련 테스트 3/3 통과했다 (`node --test tests/provider.test.mjs`).
- 기존 수동 redirect 정책과 응답 크기 제한은 유지한다. 오류 진단 확장, 전용 계정 판별 차이, 저장 후 로그 실패 처리는 이번 수정에 포함하지 않았다.
- 이번에는 로컬 코드와 관련 테스트만 변경·검증했다. 재배포하지 않았으며 실제 Worker에서 수집 성공 여부는 여전히 확인해야 한다.

### User-Agent 수정본 원격 실측 — 2026-09-09 02:23 UTC

- 사용자 요청에 따라 기존 비공개 Worker에 배포했다. dry-run 성공, 버전 `c5934c7e-a092-40fc-880f-edf2e358f8a6`. 번들 44.72 KiB / gzip 12.84 KiB. Preview 비활성화와 Access 인증 코드 유지.
- 인증된 브라우저에서 `/api/probe` 실행: Seowoo_0501은 외부 HTTP 200/code 200, 20개 수신·20개 저장 처리, Worker HTTP 200. gapyeonghaus는 외부 HTTP 200/code 200, 20개 수신·1개 저장 처리, Worker HTTP 200.
- 시작 전 `/api/samples` 0개, 저장 후 새 조회에서 고유 게시물 20개. 소스별 저장 처리 수의 합계 21은 고유 게시물 개수를 의미하지 않는다.
- Seowoo: 외부 응답 74670 bytes/705ms, Worker CPU 10ms/wall 959ms, SQL 10문장, rows read 111/write 144. gapyeonghaus: 72599 bytes/829ms, CPU 6ms/wall 1067ms, SQL 10문장, rows read 15/write 17. 각 1회 관측이며 장기 CPU 한도 통과나 안정성 보장이 아니다.
- 실제 배포 화면에서 사진 loaded/naturalWidth 1661, 영상 썸네일 loaded/naturalWidth 1200, 의도적 실패 카드 failed 확인. 조회 도중 한 번 페이지 이동으로 평가가 중단됐고 재조회에 성공했다.
- 판정: User-Agent 추가 후 실제 Worker 수집·D1 저장·화면 조회가 성공했다. 기존 401 문제는 이번 두 소스 실측에서 해소됐다. 전체 6개 소스, COSMO 역할, 장기 자동 수집, 원격 동시성·재시작 검증은 완료로 간주하지 않는다.

## 실제 피드 연결 코드 — 2026-09-09 (실행 미검증)

src/feed.mjs 및 Worker 라우팅, validation/feed.js에 전체 데이터 필터/정렬/cursor와 화면 연결을 작성했다. 인증 핸들러를 통과한 뒤 API 및 정적 자산을 제공하는 구조는 유지했다. 로컬 시안과 실제 데이터 화면을 분리했다. 파일 내용만 확인했으며 테스트·빌드·브라우저 검증·배포는 실행하지 않았다. 이전 수집 검증 결과는 새 피드의 검증 근거가 아니다. 남은 검증은 PLAN.md 실제 피드 연결 절 참조.

## 실제 피드 후속 검증 — 2026-09-09 06:43 UTC

- `node --test tests/feed.test.mjs`: 3/3 통과. 같은 게시일 120개를 최신/오래된순으로 페이지 끝까지 조회해 누락·중복 없음 확인. KST 월 경계 및 복수 발견 출처, GIF, 빈 결과, 잘못된 query/cursor HTTP 400 확인.
- `npm test`: 35/35 통과. SQLite 기반 검증이며 원격 D1 비용/동작의 대체가 아니다.
- Wrangler whoami: 지정 소유자 계정 OAuth 로그인 확인.
- Playwright 로컬 페이지 열기 성공. scripts/check-feed-live.js를 작성했으나 실행은 자동 승인 검토에서 과거 리뷰 전용 테스트 금지를 근거로 거절. 브라우저 동작 검증 통과로 간주하지 않는다.
- Wrangler dry-run: 기본 샌드박스에서 파일 접근 오류. 권한 확대 재시도는 자동 승인 검토에서 빌드 금지를 근거로 거절. 빌드 통과 미확인.
- 원격 배포하지 않았다. 사용자에게 해당 검증과 기존 Access 비공개 배포 범위의 명시적 예외 승인을 요청한다.

## 실제 피드 비공개 배포 완료 — 2026-09-09 06:53 UTC

사용자가 브라우저 검증·빌드·기존 Access 비공개 배포를 명시 승인했다. 자동 검토의 과거 지침 오적용은 현재 AGENTS.md 및 이번 승인 근거를 제출해 동일 명령 재검토 후 진행했다.

- Wrangler dry-run 통과. 390/1440px 모의 API 브라우저 검증에서 60개 페이지 추가, 실패 후 기존 카드 보존·재시도, 지연 응답 무시, 가로 넘침 없음 확인.
- 첫 원격 확인에서 실제 ID `x:숫자`가 cursor 숫자 검사에 걸려 다음 페이지 400 발생. 검사와 회귀 표본을 실제 형식으로 수정하고 feed 테스트 3/3 통과 후 재배포.
- 최종 버전: 59750e24-3767-43f8-b624-71423e42f262. 기존 DB·Access·keep_vars·5분 예약 유지. commit/push 없음.
- 소유자 원격 API: 첫 페이지 200/48개, 다음 페이지 200/7개, 전체 55개, 페이지 교집합 없음. 실제 더 보기 클릭 후 55개 카드 및 버튼 숨김 확인.
- 최신 게시일 2026-09-09T03:52:57.000Z, 오래된 게시일 2026-09-03T10:17:12.000Z. 2026-09 월 조건 응답 200/총55 확인.
- 비로그인 /api/feed 요청 302 Access 로그인 리다이렉트 확인.
- 원격 D1 SQL/CPU 비용 실측 및 장기 데이터 증가에 따른 인덱스 검토는 남아 있다. 모의 브라우저 실패 재시도 확인을 원격 장애 주입 검증으로 간주하지 않는다.

## 피드 CPU / SQL 비용 실측 — 2026-09-09 06:59 UTC

대상: 기존 Access 비공개 seoyeon-zip / D1 seoyeon-zip-validation, 게시물 55개. 데이터 수정·새 배포 없이 소유자 GET 및 SELECT/EXPLAIN만 실행했다.

| 표본 | 결과 |
|---|---|
| Worker 오래된순 GET 1회 (wrangler tail) | outcome ok, CPU 5ms, wall 187ms |
| 전체 개수 SELECT | 0.1827ms / rows_read 55 / rows_written 0 |
| 최신 목록 49개 SELECT | 0.7306ms / rows_read 110 / rows_written 0 |
| 오래된 목록 49개 SELECT | 2.8914ms / rows_read 110 / rows_written 0 |
| 2026-09 KST 목록 49개 SELECT | 2.8309ms / rows_read 110 / rows_written 0 |
| 영상 목록 33개 SELECT | 0.8286ms / rows_read 129 / rows_written 0 |
| 갱신 상태 MAX SELECT | 0.4677ms / rows_read 6 / rows_written 0 |

첫 기본 페이지의 세 SQL에 대응하는 별도 실행 표본 합계는 읽기 171행이다. 동일 요청의 통합 프로파일이나 월간 청구 예측이 아니다. 브라우저 왕복 표본은 기본829/오래된311/월316/영상288ms였으며 CPU 시간과 구분한다. 모든 GET은 200. CPU 표본은 한 건이므로 p95/장기 운영/수집 Cron 비용을 대표하지 않는다.

EXPLAIN 최신 목록: SCAN p + USE TEMP B-TREE FOR ORDER BY. 현재 표본에서 CPU 제한 100ms 초과는 관찰되지 않았으며 긴급 인덱스 변경은 하지 않았다. 게시물 증가 시 publishedAt 표현식 + ID 정렬 인덱스를 양 정렬 방향과 cursor에 맞게 검토하고, EXPLAIN 및 rows_read로 효과를 입증한다. 영상/출처 필터 및 COUNT 비용은 별도로 남는다.

scripts/measure-feed-tail.mjs는 60초 제한 로그 구독 후 종료하며 요청 헤더·URL·본문 대신 CPU/wall/outcome만 출력한다. 첫 구독은 표본 미수신, 두 번째에서 위 GET 표본 수신. 추가 자동화나 계속 실행되는 모니터는 생성하지 않았다.

## 미설치 스킬 보완 — 2026-09-09

사용자 설치 요청에 따라 공식 skill-installer를 사용해 프로젝트 .agents/skills에 12개를 추가했다. 기존 10개는 덮어쓰지 않았다.

- jakubkrehel/skills: better-colors, better-typography, variant, break.
- emilkowalski/skills: emil-design-eng, review-animations.
- obra/superpowers: using-superpowers, subagent-driven-development, brainstorming, systematic-debugging, requesting-code-review, test-driven-development. 뒤 4개는 새 항목의 워크플로/필수 참조 누락을 보완한 의존 스킬이다.

전체 설치 스킬의 Markdown 로컬 링크를 검사했다. 남은 미존재 경로는 Playwright 문서 예시의 과거 스냅샷뿐이며 설치 자산 누락이 아니다. 새 Superpowers의 review-package/task-brief/sdd-workspace 파일 존재 및 Git Bash 5.2.37의 bash -n 구문 검사 통과. 실제 서브에이전트 작업·리뷰 생성·커밋은 실행하지 않았다. Windows에서는 system32의 WSL bash가 아닌 C:/Program Files/Git/bin/bash.exe를 사용한다.

설치와 실행 범위는 구분한다. 지침형 스킬에 별도 엔진은 없고, 새 스킬 자동 발견은 다음 턴부터 확인 가능하다. using-superpowers와 subagent-driven-development 설치 자체는 사용자의 단일 에이전트 선호/commit 금지/미세 디자인 판단 위임을 변경하지 않는다. Skill에서 다른 역할을 설명하는 일반 참조(writing-skills 등)를 무조건 설치 의존성으로 취급하지 않았다.

## CPU 표본 확대 및 수집 상태 — 2026-09-09 07:20 UTC

기존 비공개 배포에서 피드 기본/오래된순/2026-09 게시월/영상/Seowoo_0501 출처 GET 5건과 sources GET 1건을 순서대로 읽었다. 모두 HTTP200, 모든 tail outcome ok.

- 피드 5건 CPU: 6,4,4,3,3ms (범위3~6, 평균4ms). wall:890,66,81,62,68ms. 첫 요청 wall이 큰 원인은 이 표본으로 특정하지 않았으며 CPU와 구분한다.
- sources 요청 CPU1ms / wall31ms.
- 총55개, 영상33개, Seowoo_0501 발견출처33개.
- First0806_, Or1gin030806, Seowoo_0501, TRIPLES_FAN_FR, gapyeonghaus, tripleSnewsfeed 모두 enabled1, 최근 last_success_at 존재, last_error_code null, catchup_status running. pages_in_cycle 3~4, history_paused0, last_complete_sync_at null. 최근 성공 및 진행 확인이지 전체 과거 수집 완료가 아니다.
- 별도 추가 계정 활성화·데이터 변경·배포 없음. CPU 표본을 월간 청구 금액/장기p95 보장으로 환산하지 않는다. SQL 비용은 앞선 실측 참조.

## 추가 후보 6계정 수집·판별 표본 — 2026-09-09 07:23 UTC

사용자 진행 요청에 따라 scripts/validate-additional-sources.mjs로 계정당 첫 목록 1페이지를 조회했다. S2O806 중복은 제거했다. 총119개 응답을 기존 normalizePage에 모두 전달했으며 verifiedDirect=false로 이름 없는 글 예외를 적용하지 않았다. 운영 DB 저장·source 추가·자동 활성화는 하지 않았다. 원본 미디어와 raw 전체 응답은 저장하지 않았다. .local/additional-source-validation.json은 요약과 계정당 최대3개 정규화 텍스트 표본이다.

| 계정 | HTTP | 반환 | 이름+미디어 일치 | 다른 작성자 글 |
|---|---|---|---|---|
| sogeumdwarf | 200 | 20 | 7 | 0 |
| hamhamm806 | 200 | 20 | 4 | 2 |
| S2O806 | 200 | 22 | 16 | 5 |
| Pumpkin030806 | 200 | 19 | 19 | 0 |
| hampuppy806 | 200 | 18 | 8 | 6 |
| triplescosmos | 200 | 20 | 2 | 10 |

일치 수는 메타데이터의 이름/미디어 존재 규칙 통과 수이며 이미지 속 인물의 육안 검증 또는 7일 운영 저장 건수가 아니다. 22개 응답도 자르지 않고 전부 판별했다.

- sogeumdwarf: 9/4 직접 작성 사진 + 윤서연 태그 확인. hamhamm806: 9/5 직접 영상 + 윤서연 태그 및 다른 계정 재게시 확인. S2O806: 9/4 코스모톡 사진 + 윤서연 태그 확인. 이 3개는 이름 기반 보조 소스 연결 후보.
- Pumpkin030806 표본은8/16, hampuppy806 표본은8/13 또는 이전. 현재 초기7일 범위 밖 표본이므로 활성화해도 바로 보일 것으로 보장하지 않는다. 범위 밖 과거 수집을 임의 확대하지 않는다.
- triplescosmos 일치2개는 다른 작성자 starlikemusicco/soundwave_korea의 행사·굿즈 안내 재게시. 공식 직접 작성 미디어 역할은 이번 페이지로 검증하지 못했다. 계정 자체의 탈락 근거가 아니며 공식 출처만으로 전용 직접 글 예외를 적용하지 않는다. 공지 포함 여부는 기존 요구사항에 확정하지 않은 제품 범위 선택이다.
- 한글 '코스모톡'은 현재 /cosmo/i 분류에서 other가 됨. secondary 직접 사진도 verifiedDirect=false이면 other로 표시된다. 수집 포함 여부와 콘텐츠 종류 분류를 분리해 설계를 보완할 필요가 있다.
- 6계정을 모두 추가하면 현행 한슬롯1소스/5분 구조상12소스가 된다. 정상 최신 조회 순회는 약60분, 초기 최신/과거 교대 시 약120분까지 길어질 수 있다. 기존6개와 같은30분/60분 목표로 설명하면 안 된다. 추가 활성화 전에 주기 계약을 갱신해야 한다.

## 보조 계정 3개 연결 — 2026-09-09

- sogeumdwarf, hamhamm806, S2O806를 소스 목록에 추가. verifiedDirect=false 유지. 이름 없는 글 허용은 기존3개 전용계정만 유지.
- 명시적 영문 COSMO 및 한글 코스모/코스모톡 단어를 cosmo로 분류. cosmopolitan 등 부분 일치는 제외. 분류는 이름+미디어 포함 판별과 별개.
- 0004_secondary_sources.sql은 비활성 신규3행만 추가. 기존 데이터 보존. 원격 적용 후 새 코드 배포, 마지막으로 해당3행 enabled1/revision증가/next_due_at현재시각 적용.
- 버전 e325b655-524f-4a24-bf04-3a3bdb55f41f. Cron */3 * * * *, CPU100ms, keep_vars, Access 유지. 비로그인 API302 확인. 계정9개 enabled1 조회 확인, 신규3개 last_success_at null: 첫 예약 저장 아직 미확인.
- TDD: 코스모톡 분류 테스트가 other 반환으로 실패하는 것을 먼저 확인. 수정 후 전체37/37 통과. 신규 소스 설정의 이름 없는 글 예외 미부여, 9소스 순회, 기존 인증/트랜잭션 테스트 포함. dry-run 통과, git diff --check 통과.
- 예약 슬롯 하루288→480(약67% 증가), 한 실행1소스1페이지 유지. 9소스 정상 순회 약27분, 최신/과거 교대 중 최신 확인 약54분 목표. 재시도/예약 전파/실행 지연은 별도라 보장 간격이 아니다. 추가 결제나 요금제 변경 없음.
- Pumpkin030806/hampuppy806/triplescosmos는 미활성 상태로 보류. 신규 첫 Cron 저장 및 변경 주기 하 장기 CPU/SQL 비용은 후속 확인 대상.

## 남은 3계정 추가 확인 — 2026-09-09

scripts/validate-remaining-sources.mjs 실행. Pumpkin030806/hampuppy806 각2페이지, triplescosmos4페이지(직접 작성 이름+미디어 표본 발견 시 중단), 모든 페이지 HTTP200. 운영 저장/활성화 없이 메타데이터 판별. .local/remaining-source-validation.json에 시각·범위·요약 기록.

- Pumpkin030806: 33개 응답/33개 일치, 최근7일 일치0. 조회 응답의 가장 최근 작성일8/16. 이름 명시 직접 사진이 있어 수집 경로/판별은 가능. 현재 표본에서 최근 자료 없음.
- hampuppy806: 38개 응답/16개 일치, 최근7일 일치0. 조회 응답 가장 최근 작성일8/13이며 직접 이름 명시 표본은8/6. 재게시가 많아 발견출처 분리 유지 필요.
- triplescosmos: 80개 응답/3개 일치. 최근7일 일치2개는 앞서 확인한 행사/굿즈 재게시. 4페이지에서8/31 직접 작성 Event Gravity Badge War 결과(SeoYeon, 이미지1) 확인: https://x.com/triplescosmos/status/2094273978714271806 . 직접 작성 미디어가 반환되는 것은 확인했지만 개인 사진 표본으로 간주하지 않는다.
- hampuppy806 응답에서 공식 작성8/13 게시물 https://x.com/triplescosmos/status/2087811644600496422 의 윤서연 태그+이미지2 메타데이터가 재게시 형태로 확인됐다. 이는 공식계정 자체 최근 목록에서 확인한 표본과 구분한다.

판정: 세 계정 모두 API 경로 실패가 아니다. 앞의2개는 향후 글 감시용 연결이 가능하지만 초기7일 데이터가0이어도 정상이며 과거 자료를 보이려면 별도 수집 범위 확대가 필요하다. 공식계정은 직접/재게시와 사진/행사 안내의 포함 정책을 정리한 뒤 연결하는 편이 맞다. 현재9소스 활성 상태 유지. 페이지 표본 조사이므로 계정 전체의 최근 글 부재를 확정하거나 이미지 속 인물의 육안 검증으로 표현하지 않는다.

공식 계정 해시태그 조사: 10페이지/200개 HTTP200, 이름일치13개(직접8/기타작성5), 그중 미디어11개, 정확한 윤서연 멤버 태그 일치1개. 실제 영상 태그 및 태그 없는 포토 비하인드 예외 발견. 태그만 필수인 규칙은 누락 위험, 본문 이름만 규칙은 행사/굿즈/투표 혼입 위험. docs/official-hashtag-analysis.md에 근거 URL과 미구현 제안 기록. 운영 변경 없음.

공식전용 official-v1 로컬 구현 및 실제200개 재조회 검증: 포함1/검토1/제외198, 기존 이름+미디어11개 중9개 안내/재게시 제외. 전체40테스트 통과. 운영 미배포·공식미활성. 상세 한계와 URL은 docs/official-hashtag-analysis.md의 실제 적용 결과 참조. 검토 대상 운영 저장함은 미구현이며 현재 결과는 검증 파일에만 보존된다.

## 공식 소스 운영 등록 — 2026-09-09

사용자 등록 승인 후 official-v1 필터와 공식 검토 메타데이터 보존을 배포했다. 총10소스, triplescosmos verifiedDirect=false.

- 0005_official_review.sql: 검토 테이블과 비활성 공식 행 추가. 첫 원격 요청7403 이후 계정권한 재확인, 동일 요청 재시도 성공. 기존 게시물 변경 없음.
- 검토 자료는 정규화된 post/reason/version으로 반환하고, scheduler에서 포함 자료와 동일한7일/고정경계 필터 후 commitPage의 lease/revision guard batch에서 official_review에 upsert한다. cursor와 원자적으로 저장되며 피드 posts에는 넣지 않는다. 운영 검토용 사용자 화면은 아직 없다.
- 검토저장 실패 시 cursor rollback, 재처리중복 없음, 공식 태그/공지/분류/9→10소스 순회 포함 전체42테스트 통과, dry-run/git diff --check 통과.
- 배포246edd00-9865-4e87-a167-367101e69d40 후 공식 행만 enabled1/revision증가/next_due현재 적용. last_success_at null, 검토0: 첫 Cron 미확인.
- Access 비로그인302 유지. 주기3분, 하루480슬롯 그대로. 10소스 정상순회 약30분/최신과거교대 중 최신약60분 목표. 초기7일 제한 유지. 이번에 과거8월 표본을 운영으로 복사하지 않았다.

## Pumpkin 소스 등록 — 2026-09-09
- 사용자 승인: Pumpkin030806 연결, hampuppy806 보류. 전용 직접 작성 예외 없음(verifiedDirect=false), 최근7일 정책 유지.
- 0006_pumpkin_source.sql로 비활성 등록 → Worker 배포 → Pumpkin 행만 활성화(changes=1) 완료.
- 배포 버전: f2f92c8c-e7b6-4811-8c0a-8c4375a3ed07. 기존 비공개 seoyeon-zip 대상.
- npm test 42/42 통과(11소스 순회 포함), Wrangler dry-run 통과, 비로그인 /api/feed HTTP302 확인.
- 원격11행 enabled=1. Pumpkin last_success_at=null / last_error_code=null: 활성화 확인이며 첫 자동 수집 성공은 미확인. 공식 역시 첫 성공 미확인. 기존9개는 last_success_at 존재/오류없음.
- 3분당1소스(일480슬롯) 유지: 전체약33분, 초기 최신/과거 교대시 최신약66분. 재시도 등으로 더 길어질 수 있음.

## 수집 상태 화면 — 2026-09-09
- 기존 대화창에서 첫 수집 대기/성공/재시도/확인 필요/전역 또는 소스 중지를 구분. 마지막 성공 시각, 마지막 성공 페이지 응답/조건 통과/공식 검토 보류 건수 표시. 통과 건수는 중복 포함이며 신규 게시물 수가 아님.
- 0007_source_outcome.sql nullable 3필드 추가. 건수 UPDATE는 기존 guard/게시물/커서 batch 안에 있어 실패 시 함께 rollback. 조회 실패는 이전 성공 건수를 보존. /api/sources는 DB와 환경 전역 스위치를 모두 반영.
- 상태 새로고침은 GET만 실행. 조회 실패 시 이전 결과 유지, 로컬 저장본 표시. 기존 과거 성공의 상세 건수는 null이며 다음 성공부터 기록.
- npm test 43/43, dry-run 통과. Playwright 390/1440px 대화창 넘침 없음; 성공0건/공식보류/429/첫대기/중지 fixture 확인. 조회 실패 보존 및 Escape/포커스 복귀 확인. fixture는 실제 수집 실적이 아님.
- 0007 원격 적용 후 비공개 배포 bd115b01-65c0-49f6-9bab-029e83afc79d. 실제 로그인 화면 11행 및 상태 새로고침 성공 확인, 비로그인 /api/sources 302. 배포 직후 Pumpkin 첫 성공은 아직 대기. 새 건수 필드의 실제 Cron 저장은 아직 미확인.
- 화면: .local/source-status-live.png (실제 운영), .local/source-status-390.png 및 -1440.png (상태별 fixture).

## 날짜 제한 해제 — 2026-09-10

- 변경 전 원격 posts 83개, 가장 오래된 작성일 2026-09-02T14:29:12Z. 11개 활성, 2개 gap, 나머지 running 확인. 공급자 전체 이력 완전성과는 별개다.
- 최초/최신 7일 하한을 해제하고 기존 20페이지 상한을 유지했다. 0008은 데이터 보존, 탐색 재시작, 이전 lease 차단, 중지/백오프 보존을 수행한다. 코드 배포 후 적용한다.
- Node 테스트 45/45 통과. 과거 글 latest/history 저장, 중복 방지, 공식 검토 분리, reset 후 stale writer 거절, 재시도/중지 보존 포함.
- 일반 권한 dry-run은 로그/상위 디렉터리 접근 제한으로 실패. 확장 권한 빌드 및 원격 적용 결과는 후속 기록한다.
- 확장 권한 dry-run 통과(60.72 KiB / gzip 17.25 KiB). 로컬 workerd/D1에서 2000년 게시물 21개 저장·중복 재생·SQL rollback·중지 중 응답 거절·429/401·HTTP 봉인 통과.
- GitHub main=9a616376175f2060ac865ce74d2dfecedb18972a로 로컬과 일치, 보호 브랜치 아님. 기존 Workers Builds 체크 성공 확인. 원격 미적용 마이그레이션은 0008 한 개다.
- 코드 리뷰: Critical/Major 없음(APPROVED, 읽기 전용).
- GitHub b1f6bb1 자동 배포 성공(2026-09-09 23:57:49 UTC), 활성 버전 a50e425d-d345-4924-a87e-9ddc21438792 100%. 이후 0008 원격 적용 성공. 적용 직후 83개 보존, 11소스 boundary0/pages0/latest/활성 확인. 비로그인 /api/sources 302 유지, 배포 COLLECTION_ENABLED=true 및 */3 Cron 확인.
- 2026-09-10 00:03:52 UTC(09:03:52 KST) 실제 Cron: Or1gin030806 latest, 응답20/upsert20, 오류null, history 1페이지 진행. 전체83→87, 기존 최저 게시일보다 오래된 글4개 저장. 최저 게시일2026-08-29T13:26:31Z. upsert20을 신규20개로 해석하지 않는다.
- runs의 page_commit 비용 rows_read176 / rows_written105. lease·시간 조회·관측 로그는 제외. 해당 Cron의 CPU 표본은 확보하지 못했다(짧은 tail 창에서는 fetch만 관측). 나머지 소스/전체20페이지 완료와 장기 비용은 아직 미확인이다. 기존 교대 수집을 계속한다.
# 인스타 개인 검토함 — 2026-09-10

- 로컬: 전체 47개 Node 테스트 통과. 미인증 화면/API 차단, 재가져오기 판단 보존, revision 충돌 409, 교차 출처 쓰기 403, 잘못된 입력 400, 기존 posts 미변경 확인.
- 브라우저: `node scripts/check-instagram.mjs`로 실제 라우터/SQLite를 사용하여 JSON 가져오기, 본문 스크립트 문자열 비실행, 보관·보류·재접속 상태 보존, 빈 상태, 1440/390px 가로 넘침 없음을 확인. 로컬 harness는 Access 인증 검증의 대체가 아니다.
- `wrangler deploy --dry-run` 통과. 새 의존성 없음. 별도 읽기 전용 코드 리뷰에서 Critical/Major 없음.
- 검토 결과는 별도 테이블에 저장하며 피드에는 반영하지 않는다. 이미지 중복은 자동 확정하지 않고 X 출처 표기 등 문맥만 안내한다. Instagram CDN 이미지 만료/차단은 원문 링크로 처리한다.
- 원격 배포 및 소유자 실사용 확인은 아래 후속 기록으로 구분한다.

## 인스타 검토함 원격 확인 — 2026-09-10 01:20 UTC
- 0009 마이그레이션 적용 성공. GitHub main 32921ea 자동 빌드 성공, Worker 177f7138-9258-456e-90ac-63af287ec579에 100% 배포 확인.
- 소유자 세션에서 화면/API 정상. 기존 실제 Apify 결과 60행 가져오기 후 58개 고유 게시물과 사진 표시 확인. 보류 저장 후 목록 변경, 판단 취소로 미검토 58개 복원 확인.
- 인증 없는 /admin/instagram 및 /api/admin/instagram 요청은 모두 302 Access 로그인으로 이동. 정적 자산의 canonical URL 처리로 /admin/instagram 진입 시 /instagram으로 이동하며, 두 경로 모두 같은 소유자 인증을 거친다.
- 원본 JSON과 수집 게시물·사진 URL은 GitHub에 추가하지 않았다. 자동 동기화 없이 결과 가져오기 방식이다.


## X 품질 로컬 및 DB — 2026-09-10
- 전체 52개 테스트 통과. stale merge/unmerge 409와 원자성, 숨김·고유 사진 유지, 일시 오류 상태 보존 확인. 별도 리뷰 Critical/Major 없음.
- 실제 데이터 브라우저 harness: 사용자 셀카 4글→1글, 안내 3예시 및 원문 확인 불가 예시 숨김, 판단 저장, 1440/390px 넘침 없음. dry-run 148KiB 통과.
- 원격 0010 및 사진 314장 지문/검토 사유 적용 성공. 두 셀카는 직접 8장 비교 후 수동 묶음 적용. 원본 데이터 삭제 없음.
- 원본 SHA 동일 파일만 자동 확정. dHash 유사 후보는 수동 비교. 텍스트 규칙은 얼굴 판별이 아님. 원문은 provider의 명시적 NOT_FOUND를 확인하며 일시 오류는 보존.
- 유지관리 별도 3분 예약(사진1장/원문1글). CPU 상한 100→1000ms: 로컬 한 장 약484ms. 원격 CPU/자동 배포는 후속 확인.

### X 품질 비공개 배포 확인
- GitHub 878a421 자동 빌드 Success, Worker fb32050e-dd50-4c20-9330-c52e375046e8 트래픽100% 확인.
- 원격 조회 당시 원본260개/피드250개, 지문314장. 제공한 4중복 글 중 대표1개만 노출, 안내3개와 원문 확인 불가 예시 미노출.
- 소유자 /admin/x 실제 화면과 저장 성공. 원문 확인 불가 글 숨김→자동 복원 테스트 후 decision auto, revision2 확인. 비인증 /admin/x 및 /api/admin/x 모두 Access302.
- 새 Cron의 첫 실행 및 원격 이미지 CPU는 아직 관측하지 못함. 전체 원문 검사는 순차 진행하며 즉시 완료를 의미하지 않음.

- 첫 유지관리 Cron(02:10 UTC)은 실행됐으나 외부 조회 실패를 재시도로 기록. 기존 provider와 달리 redirect:error를 사용한 호환성 문제를 발견해 manual 모드로 통일하고 3xx를 실패 처리. 회귀 테스트 추가. 성공적인 원격 이미지 처리 CPU는 후속 확인 필요.

- 0610011 자동 빌드 Success 확인. 수정 후 02:13 UTC 유지관리에서 지문314→315장, 원문 available1건 신규 저장 확인. 첫 실패 건은 재시도 대기 유지. 정상 이미지 처리 Cron의 CPU 표본은 확보하지 못했으며 상한1000ms에서 DB 저장 성공만 확인했다. 전체52 테스트 이후 리다이렉트 회귀 포함 X 관련6개 테스트와 dry-run 통과.

## 검토함 아이콘 — 2026-09-10
피드 상단 검토함을 체크 문서 SVG로 교체하고 마지막 순서로 이동. 기존44px 아이콘 스타일 재사용, aria-label 및 hover/focus 설명 유지. Chromium 1440/390px에서 마지막 위치·44px·키보드 설명·가로 넘침 없음 확인.

## 검토함 상호 이동 — 2026-09-10
X·인스타 상단에 같은 X→인스타 아이콘 메뉴를 배치. aria-label/current 및 44px 클릭 영역·툴팁·포커스 유지. Chromium 1440/390/320px 양방향 클릭과 현재 페이지·가로 넘침 없음 통과. 별도 코드·320/1440px 시각 리뷰 APPROVED, Critical/Major 없음. 검토 판단 JS/API 변경 없음.

## X 검토함 분류 탭 — 2026-09-10
검토 필요(기본)·표시 중·숨김·전체 및 건수 표시. 수동 미판단+안내/원문 확인 불가/유사 후보만 검토 필요로 분류. 전체 분류 뒤 페이지 처리, 마지막 항목 제거 시 페이지 보정. 54개 테스트 및 실데이터 Chromium 저장→숨김탭/전체2페이지/탭전환 초기화 통과. 1440/390px 확인. 별도 리뷰 APPROVED.

## 검토함 문구·빈 상태 정리 — 2026-09-10
승인한 6개 방향 적용: 제목 아래 반복 설명 제거, X 검토 기준 details로 이동, 상태별 빈 안내, 중앙 가져오기 제거, 25건 이하 페이지 이동 숨김, 제목·빈 상태 여백 축소. 제목·분류·이동 아이콘 유지, 인스타 비공개 안내 유지. 기존 두 브라우저 harness 통과. 1440/390/320px 각 검토함 빈 상태·도움말·중복 버튼 없음·페이지 이동 숨김·넘침 없음 확인.

## 검토함 하단 통일 — 2026-09-10
두 검토함 모두 왼쪽 피드로 돌아가기, 오른쪽 소유자 전용으로 마크업과 정렬 통일. 1440/390/320px에서 링크 href /, 좌우 순서·같은 행·넘침 없음 확인.

## 검토함 동작 아이콘 — 2026-09-10
새로고침과 피드 복귀를 두 화면 동일 SVG 아이콘으로 변경. aria-label, 44px 영역, hover/키보드 tooltip 유지. 기존 두 검토함 브라우저 harness 및 1440/390/320px 아이콘·새로고침·복귀 href 검사 통과.

## 사진 넘김·유사 게시물 비교 — 2026-09-10
- 공통 사진 뷰어: 원형 앞/뒤, 순서, 고정높이 contain, 스와이프, 확대 dialog. 한 장은 화살표 숨김.
- X 현재 사진과 후보를 나란히 표시, 작성자/게시일/피드 상태/원문 링크. 후보 있는 사진부터 열기. 묶기·다른사진·검토중인글숨기기 직접 처리. 다른사진은 정렬된 URL쌍과 groupRevision 트랜잭션으로 저장.
- Instagram childPosts/images 중 허용 CDN만 저장. 재가져오기 판단 보존 및 요약만 재수입시 기존 추가사진 보존. 기존 데이터는 첫사진만 있어 전체사진 포함 재가져오기 필요. 기존 Apify dataset API는403으로 추가사진 보충 미완료. 새 수집/과금 실행 없음.
- 전체56테스트 통과, dry-run 통과. 두 기존 UI harness와 새 비교 harness(두번째사진 초기선택/후보메타/후보넘김/확대/스와이프/다른사진영구제외/묶기/현재글숨김) 통과. 1440/390/320px 넘침없음. 별도리뷰 지적2개 수정후 APPROVED.

## 메인 피드 사진 넘김 — 2026-09-10
- 원형 44px 이전/다음, 순서 표시, 스와이프, 고정 비율, 확대 및 별도 원문 링크 적용. 더 보기 후 사진 순서 보존.
- pbs 사진은 small 미리보기, 확대 시 원래 URL. 화면 밖 600px 이상 떨어진 카드의 src 해제, 재렌더 시 observer 해제.
- 전체 56 테스트, 기존 검토함 두 브라우저 검사, 새 feed paging 검사 및 Wrangler dry-run 통과. 별도 코드 리뷰 Critical/Major 없음.
- 실제 이미지 Chromium 390px: 카드48/96에서 활성 이미지6/3/6개, GC 후 JS heap1.43/2.30/2.31MiB. 가로 넘침 없음. 1440px 화면도 확인.
- 이는 JS heap과 src 수 측정이며 전체 브라우저/GPU 메모리 또는 실제 휴대폰 검증은 아님. 목록 DOM은 더 보기에 따라 증가하고 브라우저 캐시는 즉시 해제 보장 안 됨.
- 자동 배포 및 운영 확인은 아래 후속 결과에 기록.

## 피드 화살표 크기·정렬 — 2026-09-10
원형 버튼44→30px, 글자 대신 CSS 선 아이콘과 flex 중앙 정렬. 피드 넘김 브라우저 검사 통과, 실제 이미지390px 화면 확인. 기존 검토함 스타일 유지.

## 검토함 화살표 통일 — 2026-09-10
X·인스타·유사 사진 비교에 피드와 같은30px 원형 및 CSS 선 아이콘 중앙 정렬 적용. 모바일40px 덮어쓰기 제거. 인스타·사진 비교 브라우저 검사 통과.

## 인스타 피드 연결 — 2026-09-10
- kept만 표시, 상태 변경 즉시 제외, 혼합 정렬/shortcode cursor, 정확한 중복 제거 및 X 대표 출처 연결 SQL 테스트 통과.
- 전체58개 테스트 통과 후 유지관리 Instagram SHA/외부호스트 차단/리다이렉트 거부 테스트 추가 통과(총59개). 기존 검토함·사진 비교·피드 넘김 브라우저 검사 및 dry-run 통과.
- 실제 API·SQL을 이용한 가져오기→피드에 표시→Instagram 필터 카드→두번째 사진 흐름 통과. 운영은 별도 확인.
- 원격 현재58개 중 kept15/held5/excluded38, 여러 장 저장0개. 기존 여러 장 보충 미완료. Instagram CDN URL 만료 시 재가져오기 필요하며 영구 이미지 보관은 구현 범위에 없음.
- 자동 중복 확인은 SHA 동일 파일만 대상. 재압축·크롭 사진 중복은 수동 검토 필요. SHA 처리는 예약당1장이고 아직 검사 전인 사진은 표시될 수 있음.

## 관리 기능 — 2026-09-10
62개 테스트 통과. source 중지 후 stale writer 거부, revision 충돌, 전체수집 중지 우회 방지, URL 정규화·중복·호스트검증, export 필드 제한/인증 확인. 로컬 실제 API·SQL browser에서 source 중지/재개→링크 등록→피드 카드→JSON 다운로드 확인. 390px 가로 넘침 없음. 원격은 후속 확인.

## 2026-09-10 관리 모달 UI 검증
- check-management: 소스 중지/재개, 조작 후 포커스, 화살표 탭 이동, 링크 등록, JSON 다운로드, Escape 닫기 통과.
- 390x850 및 1280x800 캡처 확인. 모바일 가로 넘침 없음, 본문 스크롤과 별도로 헤더 유지.
- Impeccable detector: 헤더 하단 여백 경고 1건. 탭 선택 밑줄을 구분선에 맞춘 의도적 배치로 유지.
- 운영 배포 결과는 코드 푸시 후 별도로 확인.

## 인스타 결과 자동 연결 — 2026-09-10
- 운영 후속: 09b8cfd 자동 배포 성공. APIFY_TOKEN 등록 후 2026-09-10 07:07 UTC 첫 자동 가져오기 성공, 40행 중 10행 checkpoint 저장 및 오류 없음 확인.
- 전체 Node 테스트 72개 통과. 중복/기존 판단 보존, checkpoint 실패 롤백, lease 충돌, 오류 재시도, 실패 실행 이후 정상 실행 처리, 비공개 상태 API 확인.
- 로컬 workerd에서 실제 scheduled 분기와 D1을 사용하여 12행을 10+2행으로 가져옴. 모두 pending, 최종 checkpoint 완료. Apify 응답은 모의 데이터이며 실제 인증 API 검증을 뜻하지 않음.
- 최종 Wrangler dry-run 통과: 170.64 KiB / gzip 41.96 KiB. 독립 코드 리뷰 APPROVED(Critical/Major 없음).
- 0015를 원격 D1에 직접 적용 완료(3 queries). 기존 migration ledger와 직접 적용 이력의 차이 때문에 전체 migrations apply 대신 신규 파일만 적용. 기존 게시물 수정 없음.
- Worker Secret 목록에 APIFY_TOKEN이 없어 실제 자동 가져오기는 설정 대기. 인증 키 등록 후 운영 결과 확인 필요. 기존 Apify 유료 실행 예약과 비용 제한은 변경하지 않음.

## 수집 상태 표기 구분 — 2026-09-10
- 과거 범위 미확인 코드를 실제 오류와 구분하여 최신 수집 정상/과거 수집 범위 미확인으로 표시. 실제 연결 오류와 needs_attention 경고 유지. 상태 새로고침 시 해소된 상단 수집 경고 제거.
- 기존 관리 모달 브라우저 검사 통과. 추가 로컬 fixture에서 history_window_unverified → HTTP 429 → 과거 범위 미확인 전환 및 상단 경고 생성/제거 확인. 모바일 가로 넘침과 페이지 오류 없음. 수집 로직/DB 변경 없음.

## WEV86_ 등록 검증 — 2026-09-10
- 공개 API 표본20게시물/23영상 모두 기존 이름 기반 조건 통과. 동일 게시물 ID/미리보기 URL 기존 중복0. 직접 촬영 여부와 영상 내용 중복은 미확정.
- 12소스 등록/순회 포함 전체72테스트 및 Wrangler dry-run 통과. 0016 내용 원격 적용 후 enabled=0 확인. 코드 배포 후 활성화하며 최초 Cron 저장은 별도 운영 확인 대상.

## 인스타 5분 주기 보정 — 2026-09-10
성공/빈 조회의 다음 허용 시각을 완료+300초에서 다음 cron 경계(매시 2,7,12분 등)로 변경. 오류 backoff/lease/checkpoint 유지. 재현 테스트 수정 전 idle 실패, 수정 후 잔여 페이지 완료와 빈 조회 재확인 통과. 전체73테스트 및 dry-run 통과. 운영 연속5분 간격은 배포 후 확인 대상.

## 다양성 보강 계정 검증 — 2026-09-10
전체74테스트 및 dry-run 통과. 과거 보충 source의 cursor 진행, 페이지끝/20페이지 종료, 저장 보존 및 이후 조회 중지 테스트 확인. 0017 내용 원격 비활성 등록 확인. 배포 확인 후 세 계정 활성화 예정이며 첫 Cron 저장은 별도 확인 대상.

## 게시일 필터 검증 — 2026-09-10
전체75테스트 통과. 한국시간 자정 양쪽 경계, 잘못된 날짜/윤년, 날짜해제, cursor 필터 변경 거부 확인. 마지막 cursor 사례 추가 후 feed 테스트 재통과. 실제 로컬 API/SQL 브라우저에서 피드·X·인스타 3화면 × 320/390/1280px 날짜선택/해제/피드 URL복원 통과. 모바일 캡처 확인 및 dry-run 통과. DB 변경 없음.

## 아이스바 파비콘 — 2026-09-10
승인된 사선 아이스바(막대 남서 방향)를 투명 PNG 16/32px 및 ICO로 적용. 실제 alpha 채널 확인, PNG 각각554/1142bytes. 4개 HTML 링크/파일 존재와 밝은·어두운 배경 미리보기 확인. Wrangler dry-run 통과. 기존 Access 보호 유지.

## 검토함 버튼 크기 통일 — 2026-09-11
- Chrome 계산 스타일: 비교/숨기기 등 6개 버튼 모두 글자 14px, 높이 44px, 여백 8px 13px, 최소 너비 76px 확인.
- 기존 check-photo-comparison.mjs 통과: 사진/후보 이동, 확대, 다른 사진 저장, 묶기, 숨기기와 1440/390/320px 가로 넘침 없음.
- Impeccable CSS 검사 지적 없음, git diff --check 통과. 운영 자동 배포는 후속 확인.

## 유사 사진 비교 정보 배치 보정 — 2026-09-11
- 기존 버튼 크기 수정만으로는 현재 글 정보가 별도 아래 행에 남고 계정명 24px/12px 차이가 있어 사용자 문제를 해결하지 못했음.
- Chrome 회귀 검증에서 기존 코드의 24px/12px 불일치 실패를 재현한 뒤 수정.
- check-photo-comparison.mjs 통과: 1440/390/320px에서 양쪽 정보 시작 높이 동일, 넘김 컨트롤 아래 12px, 계정명 크기 동일, 버튼이 본문보다 위, 가로 넘침 없음. 후보 없는 사진 이동 시 본문이 카드 직계로 복귀하고 기존 24px 계정명 복원.
- 사진/후보 이동, 확대, 다른 사진 저장, 묶기, 숨기기 통과. 데스크톱/모바일 캡처 확인. CSS 검사 지적 없음. 운영 자동 배포는 후속 확인.

## 유사 게시물 직접 숨기기 — 2026-09-11
- x-quality 테스트 9개 통과. 후보의 revision 전달 누락을 실패로 재현한 뒤 수정. 후보가 필터 밖에 있어도 정확한 ID/수정 번호로 숨기며 stale 쓰기는 409, 현재 글 판단은 보존됨.
- Chrome check-photo-comparison 통과: 현재 선택된 후보 숨기기→버튼 비활성→왼쪽 피드 표시 허용→현재 글 피드 노출 및 후보 제외 확인. 기존 사진/후보 이동·묶기·다른 사진·확대와 1440/390/320px 레이아웃 검증 유지.
- 모바일 캡처에서 '이 글 숨기기' 확인. diff 공백 검사 및 UI 검사 통과. 자동 배포는 후속 확인.

## X 수집 중복 페이지 교착 복구 — 2026-09-11
- 운영 WEV86_의 오래된 next_due_at과 반복 last_attempt_at, 02:36 KST 이후 다른 소스 성공 중단 확인.
- 현재 공급자 응답 19건에 같은 ID 2회(본문/미디어 동일, reposted_by만 다름). 로컬에서 UNIQUE constraint failed: media.post_id, media.position 재현.
- 3개 회귀 테스트의 실패 확인 후 수정. 전체 79개 통과. 후행 중복 항목도 URL 등 전부 검증, 마지막 적격 스냅샷의 본문/미디어 일치, 저장 오류 롤백과 원래 cursor/lease/backoff 및 다음 소스 진행 확인.
- 보관한 실제 응답 재처리: received19/stored18/media24, 저장 성공 후 cursor 전진. 원본 응답은 .local에만 보관, 커밋 제외.
- Wrangler dry-run 통과, 별도 코드 검토 Critical/Major 없음. 운영 복구는 배포 후 예약 실행으로 확인 예정.
- 운영 Cron 로그에서도 D1_ERROR: UNIQUE constraint failed: media.post_id, media.position 예외 확인. 로컬 재현과 운영 원인이 일치함.
- 운영 복구 1차: 5579b05 자동 배포 성공. 2026-09-11 09:30:13 KST Cron에서 WEV86_ received19/stored18 성공, 오류 없음, 다음 예약 09:35:13으로 이동. X 게시물 1699→1717. 기존 cursor 초기화·데이터 삭제 없음.
- 운영 복구 2차: 09:33:13 KST 다음 Cron에서 TRIPLES_FAN_FR received20/stored0 정상 처리. 후보 불일치 0건 저장도 성공 기록 갱신. WEV86_ 반복 선택에 의한 전체 순서 교착 해소 확인. 전체 15소스의 장기 안정성은 추가 관찰 대상.

## 방문자·관리자 기능 분리 — 2026-09-11

- 기준 커밋 5b005ae, 시작 시 전체 79개 테스트 통과. 서버 분리 커밋 86b7196.
- 서버/데이터 focused tests 18개 통과: JWT 서명·issuer/aud·소유자·만료·변조, 헤더 우선/쿠키 중복 거부, 비공개 기본/공개 허용 목록, 비공개 owner session, 공개 필드 투영, 변경 요청 차단, 숨김/보류/삭제 확인 글의 중복 출처 미노출.
- 실제 `wrangler dev --local` + 별도 로컬 D1에서 `scripts/check-public-runtime.mjs` 통과. 공개 조회 200, 관리 API·관리 HTML/별칭 401, 위조 JWT 403. 원격 바인딩/수집은 사용하지 않았다.
- 런타임 점검에서 Assets가 `/`와 `/feed.html`을 `/feed`로 307 이동시키는 것을 발견했다. 공개 허용 목록에 정확한 `/feed`를 추가하고 실패 테스트→통과 및 실제 이동 후200을 확인했다.
- 같은 사진 출처는 기존 SQL view가 이미 X eligible/Instagram kept 대상으로 제한한다. SQL·마이그레이션을 추가하지 않고 정상 공개 중복 출처 유지 및 숨김/보류/원문없음 제외를 회귀 테스트로 확인했다.
- 현재 원격 비로그인 요청의 Access302 유지 확인. 읽기 전용 Access apps 조회는 빈 목록을 반환해 실제 보호 애플리케이션의 세부 경로/쿠키 정책을 확인하지 못했다. 사용 가능한 인앱 브라우저에는 소유자 로그인 세션이 없다.
- 실제 공개 경로에서 소유자 인증 쿠키가 전달되는지, 공개 정책 적용 후 소유자 관리 화면까지 연결되는지는 미확인이다. 공개 전환 전 필수 검증으로 남긴다. 현재 공개 승인은 없으며 공개 플래그는 false를 유지한다.
- 전체 `node --test tests/*.test.mjs`: 92개 통과, 실패0. `scripts/check-public-admin.mjs`: 최초 관리자 UI 숨김, visitor/owner 역할, session503 시 피드 유지, 권한만료 후 강등·내부 상태 제거, 390/1280 화면 통과.
- `scripts/check-management.mjs`: 소스 중지/재개, 키보드 탭 이동, URL 등록 후 피드 연결, 메타데이터 다운로드, 모바일 넘침 없음·페이지 오류 없음 확인. 모두 로컬 fixture/DB에서 실행했다.
- 로그인 역할 전환 전 요청한 오래된 상태 응답이 최신 상태를 지우지 않도록 stale/auth 예외를 별도 처리했다. 수정 후 두 브라우저 검증 스크립트 재통과, 독립 범위 리뷰 승인.
- 최종 코드 리뷰: 검토 범위에서 Critical/Major 없음. Impeccable 기계 점검은 기존 관리 헤더 하단 경계 여백 경고1건; 모바일·데스크톱 실물 점검에서 내용 잘림/겹침이 없어 기존 탭 경계를 유지했다.
- `wrangler deploy --dry-run`: 177.27KiB / gzip43.50KiB, PUBLIC_FEED_ENABLED=false 확인. 원격 배포 전 빌드 검증이며 배포 성공 증거와 구분한다.
- 비공개 배포 완료: 코드 `8984db5`, GitHub Workers Builds success, 활성 버전 `d7158ed3-735b-4aa5-aae1-9a79e153b499` 100% (2026-09-11 01:23 UTC). 운영 설정에서 `PUBLIC_FEED_ENABLED=false`, `COLLECTION_ENABLED=true` 확인.
- 배포 후 `/`, `/api/session`, `/api/collection-status`, `/admin/x`, `/api/export`의 비로그인 요청 모두 기존 Access 로그인으로302 이동함을 확인했다. 실제 소유자 로그인 세션이 없어 배포 후 소유자 화면 직접 조작은 미확인이다. 로컬 소유자 JWT/쿠키·브라우저 검증 결과와 구별한다.
- 운영 소유자 화면 확인(사용자 직접 검증, 2026-09-11): 기존 Chrome 로그인 세션에서 `/admin` 접속 후 검토함과 수집 중지 버튼이 정상 표시됨을 사용자가 확인했다. 운영 관리자 역할 인식·화면 연결은 확인됐으며, 에이전트의 직접 브라우저 검증이나 실제 중지 조작 결과로 기록하지 않는다. 공개 정책 적용 후 인증 쿠키 전달 검증은 여전히 별도 항목이다.

## 공개 전 보안 보완 — 2026-09-11
- 기존 92개 테스트 통과 후 신규 회귀 테스트 4개가 수정 전 실패함을 확인했다. 수정 후 전체 96개 통과. 한도 초과 시 DB 접근 차단, limiter 장애 시 503, 공통 IP 버킷과 X-Forwarded-For 무시, invalid cursor의 DB 사전 차단을 확인했다.
- Wrangler dry-run 성공: PUBLIC_RATE_LIMITER 60 requests/60s 바인딩, PUBLIC_FEED_ENABLED=false. 운영 수집 설정·크론 변경 없음.
- 실제 로컬 Wrangler + 별도 D1에서 check-public-runtime.mjs 통과: 공개 조회, 정규 URL 리디렉션, 비로그인 관리자 경로·모든 관리 변경 차단, 위조 JWT 거부.
- check-public-limit-runtime.mjs 통과: 선행 공개 API 3회 후 57회 허용, 다음 요청 429. 공개 API 3종이 공통 제한을 사용하고 Retry-After:60 반환. 제한 중에도 정적 피드 200, 관리자 API 401 유지. 운영 트래픽에 부하 테스트를 실행하지 않았다.
- 독립 읽기 전용 코드 리뷰 APPROVED: 검토 범위 Critical/Major 없음. 리뷰어는 검증을 재실행하지 않았다.
- 운영 읽기 전용 확인: PUBLIC_FEED_ENABLED=false, COLLECTION_ENABLED=true. /, /api/session, /api/feed, /api/collection-status, /admin, /admin/x, /api/export 모두 비로그인 302 Access 로그인으로 이동.
- Access apps 조회는 성공 응답이지만 빈 목록이므로 관리형 보호의 세부 경로 정책을 확정할 수 없다. 보호가 없다는 뜻으로 해석하지 않는다. 기존 전체 Access 보호를 변경하지 않았고, 공개 전환 후 관리자 로그인 쿠키 전달은 미확인이다.
- Cloudflare 공식 rate-limit 문서 기준 이 제한은 위치별·비동기이며, 공유 IP 이용자는 합산된다. 전역 DDoS 차단 또는 비용 상한으로 보장하지 않는다. https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/
- 비공개 자동 배포 완료: 코드 5d9b664, GitHub Workers Builds success. 활성 버전 73f3b2ca-6e72-4377-a41d-56152dff18b7 100% (2026-09-11 01:51:28 UTC). 운영 PUBLIC_RATE_LIMITER(namespace 2026091101, 60회/60초) 등록과 PUBLIC_FEED_ENABLED=false를 확인했다. 배포 후 위 7개 경로 모두 Access 로그인 302 유지. 운영에서 익명 rate-limit 분기는 비공개 플래그 때문에 아직 활성화되지 않았으며, 실제 429 동작 증거는 로컬 런타임 검증이다.

## 공개 전환 준비 검증 — 2026-09-11
- 사용자 공개 전환 승인 후 기존 Access 앱을 브라우저에서 확인했다. 앱 ID 8197ec24-c513-40e2-a9ad-2be10fbe7249, 기존 운영자 me Allow 정책, 24시간 세션, HTTP Only=true, path cookie=false(호스트 범위)를 확인했다. 복원할 원래 Worker 전체 대상 설정은 .local/public-access-backup.json에 보관한다.
- Wrangler OAuth에는 Access 관리 권한이 없어 앱 개별 조회가 403이다. 이전 빈 앱 목록은 앱이 없다는 근거가 아니었으며, 브라우저에서는 기존 앱이 정상 조회됐다.
- 같은 Access 앱에 seoyeon-zip.seoyeon-archive.workers.dev/admin을 추가 저장했고 기존 Worker 전체 대상은 유지했다. AUD와 운영자 정책 변경 없음.
- PUBLIC_FEED_ENABLED=true 설정에 대해 전체 96개 테스트와 Wrangler dry-run 통과. 이 시점은 외부 공개 전이며 운영 Access 대상 전환 및 익명/운영자 검증 결과는 후속 기록한다.

## 공개 전환 완료 — 2026-09-11
- 코드 ae5f3d9 자동 배포 success, 활성 버전 7f80b93a-b54f-4f08-91ae-ae900764c4ce 100% (2026-09-11 02:04:28 UTC). PUBLIC_FEED_ENABLED=true, 요청 제한 60회/60초, 수집 enabled 및 기존 크론 유지.
- 기존 Access 앱에서 Worker 전체 대상을 제거하고 seoyeon-zip.seoyeon-archive.workers.dev/admin만 남긴 것을 Applications 목록에서 확인했다. 같은 앱 ID/AUD와 me Allow 정책을 유지한다. /admin 및 /admin/·/admin/x·/admin/instagram 비로그인 요청 모두 Access 로그인302.
- 운영 익명 HTTP 검증 통과: / 및 /feed.html은 공개 /feed로 정규화, /feed 200, /api/session visitor, /api/feed 200(48개 페이지/총1803개), /api/collection-status 200(15개, 공개 필드3개만). 관리 GET/API/정적 별칭 11종 401, 비로그인 관리 POST/PATCH 5종 401, 위조 JWT 403, 잘못된 cursor400. 빈 본문·존재하지 않는 테스트 소스 사용으로 운영 데이터 변경 없이 확인했다.
- 실제 운영자 브라우저: 기존 Cloudflare 로그인부터 /admin → 피드 진입을 확인했다. 공개 전환 후 피드 새로고침에서도 검토함 표시, 수집 및 관리 모달·자료 관리 탭·15개 수집 중지 버튼 표시 및 상세 현황 조회 성공. 이는 공개 경로에서 운영자 쿠키가 인식되고 인증된 관리 API가 응답한 실제 검증이다. 중지/숨기기 등 운영 변경 버튼은 누르지 않았다.
- 운영 /admin/x에서 검토 필요2·표시중1786·숨김25·전체1813 데이터를 조회했다. API 직접 탐색은 인앱 브라우저의 ERR_BLOCKED_BY_CLIENT로 열리지 않았으므로 역할 확인은 실제 피드/관리 화면의 성공으로 판단했다. 익명 화면의 분기는 이전 로컬 브라우저 fixture 검증이며, 이번 운영 익명 검증은 인증 없는 HTTP 요청이다.
- 공개 후 마지막 수집 성공 시각이 02:03:13 → 02:06:13 UTC로 전진했고 공개 현황은 15개 모두 ok였다. 장기간 오류 추세나 대규모 부하를 검증했다는 의미는 아니다.
- 독립 읽기 전용 리뷰 APPROVED: 공개 경로/메서드, JWT·쿠키 검증, 공개 데이터 투영 및 전환 설계에서 Critical/Major 없음. 96개 테스트와 dry-run 성공은 에이전트가 실행했고 리뷰어는 재실행하지 않았다.
- 복구 필요 시 기존 Access 앱의 Destinations에 seoyeon-zip Worker(전체 production and preview URLs)를 다시 추가해 전체 접근을 먼저 봉인한다. 이어 wrangler.jsonc의 PUBLIC_FEED_ENABLED=false를 커밋·배포한다. 기존 /admin 대상과 운영자 정책은 유지하며 데이터와 cursor는 되돌리지 않는다.

## 공개 피드 제목·주소 정리 — 2026-09-11
- validation/feed.html 제목에서 피드 시안을 제거하고 홈 링크를 /로 변경했다. feed.js는 확정 디자인을 고정하고 시안 선택 UI와 URL 매개변수 생성을 제거한다. 필터 없는 기본 주소에는 /feed와 불필요한 물음표가 남지 않도록 /로 정리하며 실제 필터·해시는 유지한다.
- node --check validation/feed.js 및 기존 scripts/check-public-admin.mjs 통과: 방문자/관리자 분리, 세션 실패와 만료, 모바일/데스크톱 넘침 없음. 운영 배포 후 제목·기존 시안 링크·필터 주소 확인은 후속 기록한다.
- 운영 반영 확인: 코드 15b5c47 Workers Builds success. 기존 /feed?layout=a&mood=zine&icons=phosphor&background=mist 주소를 실제 브라우저에서 새로고침하자 제목 서연모음.zip, 주소 https://seoyeon-zip.seoyeon-archive.workers.dev/ 로 정리됐다. 콘텐츠 종류 직찍 선택 시 /?kind=fansite, 모든 종류 복원 시 /를 확인했다.

## 로그인 아이콘 — 2026-09-11
- 기존 44px icon-button과 22px SVG를 재사용하고 관리자 로그인 aria-label 및 hover/focus 툴팁을 추가했다. 장식 SVG는 aria-hidden/focusable=false 처리했다.
- 기존 check-public-admin.mjs 통과: 방문자/관리자 분리, 세션 실패·만료, 390/1280 반응형. 생성된 방문자 화면에서 상단 아이콘 정렬을 육안 확인했다. 인증 코드·Access 정책은 변경하지 않았다.

- 코드 4c0811e Workers Builds success. 운영 HTML 200 및 로그인 링크의 icon-button·SVG·관리자 로그인 접근성 이름/툴팁·/admin 경로 확인.

## 사이트 안내·저작권 문의 — 2026-09-11
- 로컬 check-public-admin 통과: 320/390/1280px 안내 창 가로 넘침 없음, Esc/닫기 및 트리거 포커스 복귀, 게시물 원문 URL 메일 인코딩, 전역 안내 재진입 시 대상 초기화, 실제 브라우저 클립보드 복사.
- 기존 방문자/관리자 분리·세션 실패/만료·반응형 검사 통과. 모바일 스크린샷 확인. git diff --check 통과.
- 별도 읽기 전용 diff 검토 Critical/Major 없음. 이메일은 사용자가 공개를 승인한 주소이며 메일 실제 발송/수신은 수행하지 않았다.
- 자동 배포 및 운영 반영 확인은 아래 기록 또는 작업 최종 응답을 기준으로 한다.

## 안내 아이콘 수직 위치 — 2026-09-11
SVG만 6px 아래로 이동. check-public-admin 통과(320/390/1280px, 안내 창/포커스/문의 및 역할 분리). 모바일 캡처에서 .zip 옆 위치 확인. diff --check 통과. 배포 결과는 작업 최종 응답에 기록한다.

## 로고·안내 아이콘 하단 정렬 수정 — 2026-09-11
로컬 브라우저 canvas 글자 descent/기준선과 SVG 외곽 하단 비교: 기존 차이 320px 0.25px, 390px 2.25px, 1280px 9.75px. 수정 후 각각 0.19px/0px/0.20px(서브픽셀 반올림)로 일치. desktop/mobile 스크린샷 확인. check-public-admin 통과. 배포 반영 결과는 작업 최종 응답에 기록한다.

## 모바일 안내 아이콘 축소 — 2026-09-11
check-public-admin 통과(320/390/1280px 안내/문의/포커스 및 역할 분리). 390px 캡처에서 작아진 아이콘과 하단 위치 확인. diff --check 통과. 운영 반영은 작업 최종 응답에 기록한다.

## 공개 README 정리 — 2026-09-11
사용자가 검토·승인한 문구와 공개 방문자 PC(1280×960)/모바일(390×844) 캡처 반영. 캡처는 앞선 작성 단계에서 이미지 로딩 및 관리자 검토함 비노출 확인 후 시각 검토했다. README 내부 문서·이미지 링크 8개 존재 확인, diff --check 통과. 문서·이미지만 변경하여 앱 테스트는 재실행하지 않았다. 자동 배포 상태는 작업 최종 응답에 기록한다.

## README 화면 재캡처 — 2026-09-11
사용자 요청으로 현재 공개 피드의 PC 1280×960, 모바일 390×844 이미지를 다시 캡처했다. 비로그인 검토함 숨김과 이미지 로딩 완료를 확인하고 두 캡처를 시각 검토했다. README 문구·이미지 경로는 유지한다.

## myeongsim_ 계정 추가 준비 — 2026-09-11
공개 표본 2페이지40개 모두 현재 이름 필터 통과. 소스 설정/비활성 seed0018 및 16계정 순회 검사 갱신 후 npm test96/96 통과, Wrangler dry-run 통과. CLI D1 접근은7403으로 실패하여 로그인된 대시보드 콘솔로 마이그레이션 확인/등록 진행. 실제 운영 결과는 후속 기록 또는 최종 응답을 따른다.

myeongsim_ 운영 확인: 코드646dc21 Workers Builds 성공 후 대시보드 SQL 콘솔에서0018과 동일한 비활성 INSERT 적용, 해당 마이그레이션 이력1건 확인, 이 계정만 enabled=1/revision 증가. 2026-09-11T04:27:13Z 첫 예약 수집 성공. 공개 현황state=ok, 출처 필터 피드20건 확인. 코드 검토 Critical/Major 없음. CLI D1권한7403 및 이전0012~0017 마이그레이션 기록 미등재는 별도 기존 운영 이슈로 남기며, 이번에 무관한 마이그레이션 재실행/기록 변경은 하지 않았다.

## 피드 원문·문의 아이콘 — 2026-09-11
node --check validation/feed.js 및 기존 check-public-admin 통과. 로컬 브라우저의 사진/영상 표본으로 320/390/1280px 가로 넘침·안내/아이콘 겹침 없음, 두 버튼 44×44px, 키보드 툴팁·원문 링크 대상·문의 URL 전달·Esc 후 포커스 복귀 확인. 390/1280px 화면 시각 확인. Impeccable detector 결과 빈 배열, diff 점검에서 비밀값 추가 없음. 임시 검증 스크립트의 CRLF 분리/표본 정렬 선택 오류를 수정한 뒤 해당 검증 통과. 운영 자동 배포 결과는 작업 최종 응답에 기록한다.

## 피드 아이콘 밀도·정렬 보정 — 2026-09-11
CSS만 수정. 로컬 320/390/1280px 표본 검증에서 28×28px 버튼, 안내/아이콘 겹침과 페이지 넘침 없음, 툴팁·문의 URL·Esc 포커스 복귀 확인. 실제 공개 피드에 로컬 CSS를 적용한 390/1280px 브라우저에서 조작 행28px·SVG16px·작성자 상단 간격6px 및 넘침 없음 확인하고 캡처 시각 검토. Impeccable detector 빈 배열 및 diff --check 통과. 운영 배포 결과는 작업 최종 응답에 기록한다.

## 피드 아이콘 오른쪽 정렬 — 2026-09-11
실제 공개 피드에 로컬 CSS 적용 후 320/390/1280px에서 SVG path.getBBox/getScreenCTM으로 측정한 말풍선 오른쪽과 사진/분류 오른쪽 차이 모두 0.001px 미만. 가로 넘침 없음, 문의 창 열기·Esc 닫기 통과. PC 캡처 시각 확인, detector 빈 배열·diff --check 통과. 운영 배포 결과는 최종 응답에 기록한다.

## README 최신 아이콘 화면 갱신 — 2026-09-11
공개 사이트에서 PC1280×960·모바일390×844 캡처. 모든 피드 이미지 로딩 완료 및 비로그인 검토함 비노출 확인 후 JPEG 두 장 시각 검토. 최종 아이콘 크기·오른쪽 정렬 반영 확인. 이미지·기록만 변경하여 앱 테스트 생략. diff --check 통과.

## 상단 로그인·검토함 오른쪽 정렬 — 2026-09-11
방문자/관리자 × 320/390/1280px에서 SVG path 오른쪽+stroke를 화면 좌표로 변환한 결과 헤더 오른쪽과 차이0.001px 미만. 넘침 없음·44px 버튼·키보드 툴팁 확인, 화면 시각 검토. 기존 check-public-admin 전체 통과(역할 분리·세션 지연/실패/만료·문의). diff --check 통과. 배포 결과는 최종 응답에 기록한다.

## README 상단 정렬 화면 갱신 — 2026-09-11
공개 PC1280×960·모바일390×844 재캡처. 전체 피드 이미지 로딩 완료 및 관리자 검토함 비노출 확인 후 두 이미지 시각 검토. 상단 로그인 아이콘과 구분선 오른쪽 정렬 반영 확인. 이미지·기록만 변경했으며 diff --check 통과.

## UI 감사 지적 1·2 수정 — 2026-09-11
새 scripts/check-ui-audit.mjs로 기존 320px 방문자 상단 아이콘의 오클릭 실패를 재현한 뒤 수정했다. 방문자/관리자 피드 및 X/인스타 검토함의 320/390/768/1280px에서 실제 SVG 도형을 0.5px 간격으로 표본 추출해 hit target 일치·오른쪽 정렬·넘침 없음을 확인. 피드 아이콘도 포함. 사진 확대/가져오기 dialog 이름 및 Esc 후 포커스 복귀 통과. 기존 check-public-admin 전체와 node --check review-gallery.js, detector 빈 배열, diff --check 통과. 실제 공개 페이지에 로컬 CSS 적용 후 390/1280px 배치 확인. 최종 배포 결과는 최종 응답에 기록한다.

## 좁은 화면 검토함·가져오기 보완 — 2026-09-11
기존320px 검토함 탭의 가로 스크롤 실패를 재현 후 수정. check-ui-audit 통과: 320/390/768/1280px 아이콘 hit target/정렬, 각 탭2018개 표본에서 가로 스크롤 없음, 320px 닫기 텍스트 한 줄, 빈 JSON 오류 alert 표시 및 import POST0회, dialog 넘침 없음·Esc 포커스 복귀. detector 빈 배열, diff --check 통과. 운영 화면/빈 입력 제출 결과는 최종 응답 기준.

## 아이콘과 버튼 중심 일치 — 2026-09-11
회귀 검사에 SVG/버튼 중심 좌표 일치와 버튼의 화면 경계 포함 검사를 추가하여 기존 코드 실패를 재현. 수정 후320/390/768/1280px 방문자/관리자 피드·검토함 및 피드 버튼 검사 통과. 실제 도형 hit target, PC 오른쪽 끝 정렬, 모바일 소폭 안쪽 정렬, 기존 팝업·빈 JSON 오류/POST0·반응형 탭 검사 통과. check-public-admin 전체 통과, detector 빈 배열, diff --check 통과. 운영 결과는 최종 응답에 기록한다.

## 더 보기 포커스·JSON 오류 연결 — 2026-09-11
- 변경 전 회귀 검사에서 JSON aria-invalid 누락과 더 보기 완료 후 첫 새 게시물 포커스 부재를 각각 재현했다.
- 변경 후 node scripts/check-ui-audit.mjs 통과: 320/390/768/1280px 기존 UI 검사, 빈 JSON의 alert·입력 연결·포커스·편집 후 오류 해제 및 import POST 0건, 마지막 페이지 새 게시물 포커스와 다음 Tab 이동, 로딩 중 다른 제어로 이동한 포커스 유지.
- node scripts/check-public-admin.mjs 통과: 방문자/소유자 분리, 지연 세션·실패·만료 및 반응형 회귀.
- 변경분 읽기 전용 검토: Critical/Major 없음. git diff --check 통과.
- 실제 스크린리더 음성 청취는 미검증이며 사용자 요청으로 후속 작업에 남긴다. 이번 수정의 운영 확인은 배포 후 별도로 진행한다.
- 운영 확인 완료: e9deb6f Cloudflare Workers Builds completed/success. 실제 브라우저에서 더 보기 48→96개, 포커스 index 48(첫 새 게시물), 다음 Tab도 같은 카드 내부 확인. 도구 키 입력 응답은 타임아웃됐지만 재입력 없이 DOM 결과로 정상 완료를 확인했다.
- 운영 인스타 빈 JSON 제출: focus=json, aria-invalid=true, aria-describedby=import-error와 오류 문구 확인. 내용을 편집하면 오류·invalid가 해제됐다. 유효 데이터 제출은 하지 않았다.

## 사이트 안내 아이콘 하단 정렬 — 2026-09-11
- 안내 버튼의 SVG 절대 하단 배치를 제거하고 버튼 전체에 로고 크기별 하단 여백을 적용했다. SVG는 20px/모바일16px, 클릭 영역44px 중앙 정렬을 유지한다.
- 수정 CSS를 적용한 공개 피드 1280px/390px 캡처를 확인했다. 로고와 안내 아이콘 하단 정렬 및 가로 넘침 없음.
- node scripts/check-ui-audit.mjs 통과. 최초 공개 캡처는 네트워크 권한 제한으로 실패했으며 허용된 재실행에서 완료했다.

## 검토 결정 감사 로그 — 2026-09-11
- 계획 커밋 3c33250 후 codex/review-audit에서 구현. 현재 판정 상태와 append-only 이력을 분리하고 서버 인증 actor·UTC 시각을 저장한다.
- npm test: 139/139 통과. 실패 주입 롤백, X/Instagram 상태 변경, 그룹 전체 스냅샷, concurrent replay, revision/fingerprint 경합, 1,000자 한글 메모, 256KiB 제한, 후보 생성 근거, UPDATE/DELETE 차단, KST 날짜·키셋 페이지 검사 포함.
- node scripts/check-review-audit.mjs 통과: 이유 선택·취소·중복 클릭·동일 요청 재시도·409/503·필터·상세·XSS·이미지 실패·390/1280px.
- node scripts/check-photo-comparison.mjs / check-instagram.mjs 통과: 실제 로컬 SQLite/router에서 후보 숨김·표시·묶기·다른 사진 및 Instagram 승인/보류와 감사 이벤트 연결 확인.
- node scripts/check-public-admin.mjs 통과: 방문자/소유자 분리 및 세션 실패·만료 회귀.
- npx wrangler deploy --dry-run 통과. 약197.6KiB(압축48.8KiB) Worker 번들.
- 독립 Critical/Major 코드 검토에서 동시 replay와 selected/group snapshot 경쟁을 수정하고 회귀 테스트 추가 후 APPROVED. UI 요청·재시도·텍스트/링크 처리 검토도 APPROVED.
- 운영 DB는 0001~0011 및0018 이력 확인. 0012~0017은 이번 작업에서 재실행하지 않는다. 신규0019만 문장별로 적용하고 스키마 확인 후 이력 등록.
- 운영0019 적용 완료: 테이블2개·조회 인덱스3개·UPDATE/DELETE 차단 트리거2개·candidate_metadata_json 컬럼을 sqlite_master/pragma에서 확인하고 d1_migrations에 완료 기록. started_at=2026-09-11T07:25:10.277Z (한국시간16:25:10), 최초 이벤트0건.
- 구현 커밋7835156: GitHub 푸시 및 Cloudflare Workers Builds completed/success 확인. 실제 Chrome 관리자에서 검토 내역 빈 목록과 시작 시각 안내 정상. X 검토함의 내역 링크·이유/메모 입력창·취소 후 포커스 복귀 확인. 판단 저장은 누르지 않았다.
- 익명 GET /api/admin/review-audit, /review-history, /review-history.html, /review-history.js는401, 공개 /api/feed?limit=1은200.
- 실제 콘텐츠 판정의 운영 쓰기 검증은 첫 실제 관리자 판단 전까지 미확인. 테스트용 과거 이벤트나 콘텐츠 변경은 생성하지 않았다.

## 검토 내역 UI 정리 — 2026-09-11
- node scripts/check-review-audit.mjs 통과: 기존 판단·이유·재시도·내역 필터/상세 동작 유지.
- 로컬 모의 API에서 X/Instagram/검토 내역 320·390·768·1280px 검사 통과. 헤더 아이콘 SVG·접근성 이름·44px 너비·화면 경계, 필터 잘림 및 가로 넘침 없음. PC/모바일 캡처 확인.
- PC 필터36px 높이, 모바일44px 높이/두 열. 안내문은 고정70ch 제한을 제거하고 한글 단어 단위 자동 줄바꿈 적용. 서버·DB 변경 없음. 운영 배포 확인은 최종 응답에 기록한다.

## 검토 내역 포커스·태블릿 터치 보완 — 2026-09-11
- 이전 감사에서 지연 응답 후 날짜 입력 포커스가 새 상세 버튼으로 이동함과768px 터치 필터36px을 재현했다.
- 더 보기의 로딩 상태를 aria-disabled로 표시하고 기존 loading 가드로 중복 실행을 차단한다. 응답 시 버튼에 포커스가 남아 있을 때만 새 항목으로 이동한다.
- any-pointer:coarse 조건에 필터44px 최소 높이를 적용했다.
- node scripts/check-review-audit.mjs 통과: 지연 중 날짜 입력 포커스 유지, 키보드 Enter 후 마지막 페이지 첫 새 항목 포커스,768px 터치 필터44px, 기존 판정/재시도/필터/상세/390·1280px 회귀. 서버·DB 변경 없음. 운영 배포 결과는 최종 응답에 기록한다.

## 새로고침 아이콘·클릭 영역 정렬 — 2026-09-11
- 변경 전 버튼 상자의 오른쪽만 콘텐츠 끝에 맞고 아이콘은 약13.84px 안쪽이었다.
- node scripts/check-review-refresh.mjs 통과: 세 페이지320/390/768/1280px의 실제 SVG path+stroke 끝,44px 클릭 영역·22px SVG 중심 일치,elementFromPoint 실제 클릭 대상,포커스 링,화면 경계·가로 넘침을 검증했다.
- PC/모바일 캡처 확인. 모바일은 전체 버튼을 화면 안에 유지해 아이콘이 정렬선보다 약1.84px 안쪽이다. CSS 외 앱 동작·서버·DB 변경 없음. 운영 배포는 최종 응답에 기록한다.

## 검토 내역 아이콘·헤더 정렬 확인 — 2026-09-11
- node scripts/check-review-refresh.mjs 통과. 세 페이지320/390/768/1280px에서 메뉴3개·현재 페이지1개·올바른 aria-current 대상,헤더/새로고침의 실제 path+stroke 오른쪽 끝,44px 클릭 영역과SVG 중심·실제 hit target·화면 경계를 확인했다.
- PC 헤더 정렬 오차0.1px 미만,모바일1px 미만. 모바일 헤더 클릭 영역은 화면 내부이며 포커스 링은 안쪽 표시. 검토 내역 모바일 캡처에서 내역 아이콘의 선택 상태 확인. 운영 배포 결과는 최종 응답에 기록한다.

## 검토 내역 썸네일 — 2026-09-11
- npm test 141/141 통과. 저장된 사진 주소 우선,기존 X/Instagram 게시물의 현재 미리보기 조회,게시물 삭제 시 미리보기 없음,감사 기록 무변경,서버 사진 주소 기록 및 클라이언트 주소 무시 검사 포함.
- node scripts/check-review-audit.mjs 통과: 시각 아래 썸네일 배치,lazy loading,원문 아이콘 접근성 이름,안전한 URL 및 기존 검토/재시도/필터/상세/포커스 동작. 모의 사진으로 PC/모바일 목록 배치 확인.
- 실제 사진 바이너리는 저장하지 않으며 URL 만료/삭제 시 대체 안내를 표시한다. DB 스키마 변경 없음. 운영 확인은 배포 후 최종 응답에 기록한다.

## 2026-09-11 검토 내역 목록 아이콘 정렬 검증
- `node scripts/check-review-audit.mjs` 통과: 320/390/768/1280px 원문 아이콘 시각 왼쪽 경계와 이유 텍스트 시작선 오차 1px 미만, 두 버튼 44x44px 및 비중첩 확인.
- 상세 SVG, 상세 열기/닫기 및 포커스 복귀, 기존 필터/페이지 이동/오류 처리 확인. 모바일 캡처 확인.
- `git diff --check` 통과. 운영 자동 배포 결과는 최종 응답에 별도 기록.

## 2026-09-11 홈 화면 웹 앱 검증
- 접근 테스트에서 manifest 미허용 401 실패를 먼저 확인한 뒤 정확한 자산 경로만 추가. `node --test tests/access.test.mjs` 14/14, `npm test` 141/141 통과.
- Wrangler 로컬 런타임에서 인증 없는 PNG 세 경로 200/image/png 및 실제 180/192/512 크기·불투명 배경 확인.
- 설치된 Chrome으로 CDP `Page.getAppManifest`: 파싱 오류 없음, 이름/standalone/start_url/scope 확인. 390px 공개 피드(빈 데이터 mock) 가로 넘침 없음, Apple icon 연결 확인.
- iPhone 실기기의 홈 화면 추가 및 독립 창 실행은 미검증. 오프라인/푸시 기능 없음.
- 최초 로컬 실행은 sandbox 로그/빌드 읽기 제한으로 실패, 허용된 로컬 실행으로 복구. Playwright 기본 번들 부재는 설치된 Chrome 채널로 검증.
- 운영 배포와 공개 자산 검증 결과는 최종 응답에 별도 보고.

## 2026-09-14 maskable 검증
- 기존 PNG를 디코딩하여 512x512 및 불투명 배경 확인. 배경과 구별되는 로고 픽셀이 중심 반지름 177.40px 이내로, 표준 안전 영역(204.8px)을 충족.
- 이미지/공개 경로 변경 없이 manifest에 전용 maskable 항목 추가. 일반 아이콘과 분리된 purpose로 제공.
- Android 실기기 설치 및 런처 표시 미검증. 운영 manifest 응답 검증은 배포 후 최종 응답에 보고.

## 2026-09-14 X 검토함 조회 성능 검증
- 전체 `npm test` 144/144 통과. 기존 방식과 인덱스 결과 대조(순서/중복/역방향 near/제외), 동일 그룹 6000장 분류시 전수 쌍 생성 방지 확인.
- SQLite 3100건 통합 확인: visible 3098/pending 2, 첫 페이지 25건, 마지막 페이지 23건. author 필터 밖 유사 대상 보존 및 페이지 밖 pending 집계 확인.
- 가상 DB 응답으로 동일 API 비교: 사진 3000장 CPU 약 14485ms → 15ms; 6000장 47ms. DB 지연 없는 로컬 Node 측정이며 Cloudflare 실행 시간으로 간주하지 않음.
- 독립 읽기 전용 코드 리뷰 APPROVED(Critical/Major 없음). 운영 판정 데이터 수정 없이 배포 후 조회만 검증 예정.
- `npx wrangler deploy --dry-run` 통과(199.55 KiB, gzip 49.41 KiB). 코드 커밋 `8325197` Cloudflare 자동 배포 성공.
- 운영 Chrome 인증 세션에서 X 검토함 조회 확인: 전체 3008 / 표시 중 2945 / 숨김 63 / 검토 필요 0. 표시 중 1페이지와 다음 2페이지 로드 성공, 기존 1102 재현 안 됨. 실제 판정/DB 쓰기 없이 조회만 수행.
## 2026-09-15 URL 등록 사진·썸네일 — 로컬 검증

- X/Instagram URL 한 입력창, 별도 공급자 조회, D1 작업 상태/잠금/실행 번호, 기존 직접 등록 자료 보완과 관리자 재시도를 구현.
- 전체 Node 테스트 154/154 통과. 신규 10건은 실제 작성자·미디어 순서·실패 보존·재등록·Instagram 실행 재개/새로고침·응답 ID/CDN 검증·잠금 유실·검토 제외 유지·관리자 조회 권한을 확인.
- Playwright 390px/1280px: URL 등록→비동기 상태→직접 등록 갤러리 2장 넘기기→조회 실패 후 기존 미디어 유지. 가로 넘침 및 pageerror 없음. 기존 자료 관리 스모크도 통과.
- workerd/Miniflare+D1: 모든 마이그레이션(감사 로그 트리거 포함), 요청 waitUntil, Instagram 실행 번호 저장 및 scheduled 재개, 피드 이미지 연결 통과. 공급자는 로컬 응답 대역이며 실제 Apify 성공을 의미하지 않음.
- Wrangler dry-run 통과: 211.06 KiB / gzip 51.93 KiB. Windows 샌드박스의 esbuild 상위 디렉터리 접근 제한으로 같은 프로젝트에서 권한 확장 후 실행.
- 운영 기존 직접 등록 X 1건을 읽기 전용 조회: 실제 영상 썸네일 1개, 작성자/게시일 반환 확인. 미디어 원본은 저장하지 않음.
- 코드 리뷰의 잠금 유실 후 Apify 중복 시작 가능성을 회귀 테스트로 재현 후 수정. 재검토에서 추가 Critical/Major 없음.
- Instagram 개별 URL의 실제 Apify 실행은 미확인. 운영 DB에는 직접 등록한 Instagram 자료가 없어 임의의 새 게시물을 추가하지 않았다.
- 운영 0020 마이그레이션 적용 완료: 기존 직접 등록 1건 보존 및 보완 작업 생성. 과거 0012–0017 일부의 적용 이력 누락이 있어 해당 파일들은 재실행하지 않고 이번 파일만 지정 적용했다.

### 운영 배포 확인 — 2026-09-15

- 기능 커밋 `5510620` main 푸시 및 GitHub Workers Builds success. 활성 Worker 버전 `af3c913a-b6aa-4ef2-bf79-c60c859bebb3` 100% (2026-09-15 01:55 UTC). 직접 Wrangler 코드 배포는 하지 않았다.
- 기존 직접 등록 X 1건이 Cron에서 ready/error=null로 완료. 영상 썸네일 1개 및 실제 작성자·게시일 보완. `/api/feed?source=manual` 200/1건, Chrome 실제 이미지 표시 확인.
- 비로그인 `/api/manual-posts` 401 확인. 기존 관리자 인증을 유지하며 브라우저 세션이 만료된 경우 관리자 재로그인이 필요하다.
- 신규 관리 UI는 로컬 소유자 세션으로 검증했고, 운영 브라우저에서는 공개 피드 썸네일을 확인했다. Instagram 실제 외부 실행은 위 미확인 항목을 유지한다.

## 2026-09-15 직접 등록 목록 접기·지연 조회

- 기본 접힘 details, 펼칠 때만 목록 조회, 5개씩 페이지 교체, 새 등록 시 첫 페이지 자동 펼침 적용.
- 접기·탭 이동·모달 닫기에서 AbortController와 응답 버전으로 진행 중인 조회 및 폴링을 중단. 모달 재열기 시 펼친 목록은 다시 조회. 서버 사진 수집은 영향 없음.
- 관련 Node 테스트 14/14 통과. 12건 표본을 5/5/2로 중복 없이 조회.
- Playwright: 최초 접힘에서 관리자 목록 요청 0건, 신규 등록 자동 펼침, 페이지 교체/마지막 페이지, 접힌 뒤 5.5초간 추가 요청 없음, 재펼침 조회, 390px 가로 넘침 없음. 기존 갤러리/실패 보존 흐름도 통과.
- Wrangler dry-run 통과 (211.06 KiB / gzip 51.93 KiB). DB 마이그레이션 없음. 코드 리뷰에서 Critical/Major 없음.

## 2026-09-15 상태 새로고침 아이콘
- 자료 관리의 텍스트 버튼을 기존 새로고침 SVG와 modal-icon 스타일로 교체. aria-label/title 유지.
- 기존 Playwright 직접 등록 흐름 통과: 상태 새로고침 클릭, 재시도, 5건 페이징, 접기/펼치기 및 가로 넘침 없음. HTML 외 동작 코드 변경 없음.

## 2026-09-15 사진 새로고침 아이콘
- ready 항목에 기존 새로고침 SVG와 44px 아이콘 버튼 적용. aria-label/title 및 재시도 대기 안내 유지.
- 기존 Playwright 직접 등록 흐름 통과: 사진 새로고침 접근성 이름으로 클릭, 실패 시 기존 사진 보존, 페이징 및 접기/펼치기. 390px 화면 캡처에서 아이콘 표시와 가로 넘침 없음 확인.

## 2026-09-15 운영 관리 1단계

- 신규 운영 API/관리자 페이지 및 자료 관리 진입 링크. GET 외 405, DB 실패 503, private no-store. 운영/공급자 쓰기 없음.
- 전체 Node 테스트 165/165 통과. 신규 10건: 실제 SQLite 상태 집계, 읽기 전용(total_changes 불변), 중지/완료/재시도/잠금/지연, Instagram 현재 작업 분리, 비밀값 제외, 저장 건수, X 16계정 순차 처리 대기, JWT/쿠키 소유자 접근 및 익명·잘못된 토큰의 API/모든 자산 차단.
- Playwright check-operations: 실제 운영 API+SQLite 연결, 320/390/768/1280px 가로 넘침 없음, 계정 목록 접기, 새로고침 중복 차단, 실패 후 이전 기록 유지/복구, 인증 만료 시 내용 제거, 자료/수집 관리 이동, 방문자 링크 숨김, 쓰기 요청 0건. 모바일/PC 캡처 시각 확인.
- 기존 check-public-admin 통과: 방문자/관리자 구분, 세션 실패·만료·반응형 회귀.
- 코드 읽기 전용 검토에서 Critical/Major 없음.
- 측정 범위: 외부 수집 실행/실제 비용/장기간 추이는 검증 대상 아님. COUNT의 내부 DB 읽기 비용은 존재하며 전체 DB 비용으로 표시하지 않음.
- 운영 배포 및 실제 운영 인증 확인은 배포 후 결과와 구분해 보고한다.
- 최종 Wrangler dry-run 통과: 218.10 KiB / gzip 53.60 KiB. X 순차 처리 유예 및 접힌 요약 화면에 대한 재검토도 Critical/Major 없음.
- 운영: 기능 커밋 082fa95 GitHub Workers Builds completed/success. 비로그인 GET /api/admin/operations 및 /operations.html, /operations.js, /operations.css 모두 401. 루트는 /feed로 307 이동 후 200이며 신규 운영 현황 링크 포함 확인. 최초 검사는 루트 200 직접 응답을 기대해 실패했으며 리디렉션을 따라 재검증했다. 실제 운영자 세션의 새 페이지 확인은 미검증이며 로컬 서명 JWT·브라우저 검증과 구분한다.

## 2026-09-15 X 검토함 DB 페이지 조회

- 전후 비교는 수정 전 GET를 tests/helpers/x-review-legacy.mjs에 고정하여 수행. 상태/필터/오프셋 288조합, 후보의 작성자/표시/revision/사진 순서, 빈/누락/null media, confirmed_hash 빈 문자열, 날짜/월 우선순위, 직접 갱신·삭제·동일/다른 사진 판단을 확인.
- 마이그레이션 트리거는 원본 저장/수정/삭제와 rollback에서 파생 색인 동기화. 인덱스용 자료만 추가하며 기존 본문/판정/커서 변경 없음.
- 읽기 전용 코드 검토에서 단일 JSON 셀의 D1 2MB 한계 지적. 800개 동일 해시 표본으로 실패 재현 후 비교 개별 행 반환으로 수정, 재검토 APPROVED.
- workerd/Miniflare 실제 D1: 전체 마이그레이션, 3000건 기존 자료 보완, 이후 추가3000건 트리거 반영, 첫/마지막 페이지, near/exact 관계 대조 통과. 800개 동일 그룹에서 페이지별 799개 후보 유지, 최대 문자열 1441byte, 조회 쓰기0. 공급자/원격 호출 없는 표본 검증.
- 최종 로컬 측정(네트워크/운영 성능과 구분): 3000건 기존198ms/4,726,580byte/42,003행읽기 → 신규26ms/40,830byte/48,511행읽기. 6000건 기존352ms/9,457,580byte/84,003행읽기 → 신규50ms/40,830byte/96,511행읽기. 단일 표본 측정이며 지연 SLA 아님. 반환 행은6000건 기준12,001→27; 본문25건+메타/작성자. 실제 관련 후보 수에 따라 비교 반환 행은 증가함.
- DB 읽기 증가는 약15%. 초기 반복 분류안보다 줄였지만 기존보다 낮아졌다고 보고하지 않는다. 저장 색인 및 추가 수집 쓰기 비용도 존재한다.
- 참고: D1 batch/statement 일관성과 결과 형식은 https://developers.cloudflare.com/d1/worker-api/d1-database/ , 트리거 의미는 https://www.sqlite.org/lang_createtrigger.html 확인. 최종 구현은 하나의 SELECT statement를 사용한다.
- 최종 전체 Node 테스트171/171 통과. Wrangler dry-run222.21 KiB/gzip54.64 KiB 통과. 기존 사진 비교 브라우저 검증은 페이지/후보 넘기기·다른 사진 판단 유지·묶기·1440/390/320px 통과.
- 운영 0021 적용 완료(기준 코드 ba67557): 원본3009건 유지, 파생 게시물3009/미디어5371행. 원본→색인 메타/사진 참조 불일치0. d1_migrations에0021만 기록. DB크기 약7.87→10.33MB. 최초7403은 whoami 인증 확인 후 재조회에서 복구됐고 이후 적용 성공.
- 운영 D1 직접 조회 대조: all/visible(offset25)/pending/hidden의 응답이 이전 코드와 deep equality 일치. all3009/visible2932/hidden77/pending0, 페이지25건. 전체 탭 SQL시간110.03→27.46ms, 읽기59,230→52,441, DB반환3,349,528→46,557byte. visible2페이지 읽기48,970, pending45,726, hidden49,509; 모든 검증 조회 쓰기0. 단일 측정으로 전체 HTTP/브라우저 지연과 구분하며 실제 소유자 UI 확인은 배포 후 별도다.
- 운영 배포: a70f2ba GitHub Workers Builds completed/success 확인. 배포 후 루트는 /feed로 이동하여200, 비로그인 /api/admin/x는401로 보호 유지. 실제 운영 소유자 세션의 브라우저 조회는 미검증이며 위 운영 D1 직접 대조 및 로컬 브라우저 검증과 구분한다.

## 2026-09-15 운영 관리 3단계 — 자료 증가 추이

- 신규 일별 집계·대표 조회 측정·최근30일 API/화면. 최초 저장값 유지, 저장 행은 본문/작성자/사진 주소/공급자 응답 없이 집계만 포함. 기존 소유자 인증 경계 재사용.
- TDD: 백엔드5건과 API/Cron 통합3건의 미구현 실패 확인 후 통과. KST 날짜 경계, 30일 범위, 누락일 delta=null, 범위 밖 전일 비교, 동시 중복, 저장 오류 후 재시도, 조회 실패와 null 측정값, D1 metadata 우선순위 및 UTF-8 응답 크기 확인.
- 최종 전체 테스트179/179 통과. 기존 X 검토함288조합 동등성/800개 동일 그룹/3000개 페이지 회귀 포함. 읽기 전용 코드 리뷰 APPROVED(Critical/Major 없음).
- check-operations: 실제 SQLite+운영 API 연결, 최초 기록 대기·전일 증감·비교일 누락·대표 조회 실패·이력 테이블 장애에서도 현재 운영 현황 유지·표 접기, 320/390/768/1280px 가로 넘침 없음. 기존 새로고침 중복 차단/실패복구/인증 만료/방문자 숨김 검증 유지. 외부 쓰기 요청0, 브라우저 오류0. 390/1280px 신규 구역 캡처 시각 확인. Impeccable detector [] 확인.
- check-operations-runtime --local: 실제 workerd/D1 신규 Cron 분기 실행, 수집 활성 설정에서도 외부 호출0,100개 표본 원본 유지, 두 번째 호출 skipped 및 집계1행 유지. 실측 DB크기303104byte/SQL6ms/읽기1087행/응답8437byte. 단일 로컬 표본이며 운영 성능으로 일반화하지 않음.
- Wrangler dry-run226.20 KiB/gzip55.89 KiB 통과. 최초 런타임/번들 검증은 샌드박스 상위 경로·로그쓰기 제한에 실패했고, 같은 로컬 검증을 권한 조정 후 통과. 배포한 결과와 구분한다.
- D1 측정 필드 의미는 https://developers.cloudflare.com/d1/worker-api/return-object/ 확인. 대표 조회 SQL시간은 네트워크 제외, 응답 크기는 최종 JSON 본문이며 DB 전송량과 다름. Cron은 UTC15:05=한국시간00:05. 실제 자동 예약 실행과 운영 DB 수동 초기 기록은 구분해 보고한다.
- 운영 0022 선적용 성공 및 d1_migrations 기록 확인. 최초7403은 기존 Wrangler 인증 확인 후 복구. 동일 기록 함수를 D1 API를 통해 수동 실행하여 2026-09-15 기준값 저장: X3009/인스타60/직접등록1, DB10416128byte, 대표 SQL43.8162ms/읽기52518행/JSON31039byte. 중복 호출 skipped 및 추가쓰기0, 이력 재조회 동일. 운영 원본 수정 없이 이력 INSERT만 허용한 초기화 스크립트를 사용했으며 비밀값/원본은 출력·커밋하지 않음. 실제 Cron의 첫 자동 실행은 다음 한국시간00:05 이후 별도 확인 대상.

- 운영 배포: 기능 커밋1379675 GitHub Workers Builds completed/success. Cloudflare schedules API에서 기존3개 일정 유지와 신규 UTC15:05 등록 확인. 배포 후 루트200, /api/admin/operations·operations.html/js/css 비로그인401. 실제 소유자 로그인 화면과 다음날 첫 자동 Cron 실행은 미검증이며, 로컬 브라우저·실제 런타임·운영 DB 초기 저장 검증과 구분한다.

## 2026-09-15 운영 관리 4단계 — 지속 문제·복구 알림

- 운영 화면 안의 알림함 구현. 외부 채널 답변 미수신으로 외부 전달은 미구현이며 외부로 전송하지 않음. 알림 데이터는 고정 항목 키/허용 레이블과 발생·복구·중지 시각뿐이다.
- 엔진15+통합5 신규 테스트. 일시 실패/15분 지속/최소5분 정상 재확인/재발/중지/unknown/조회 실패/점검 공백, 동시 실행·후속 실행의 lease 보호, batch 중간 만료 및 이벤트 INSERT 실패 시 원자적 rollback, 최근20건 순서·안전한 레이블·API 읽기 전용 검증. 전체199/199 통과.
- 리뷰에서 Instagram 처리 중 overdue 숨김으로 알림 연속성이 끊기는 문제, lease 만료 후 실패를 기록하지 않아 정상 확인이 이어지는 문제 지적. 실제 운영 상태 함수를 사용한 IG 통합 회귀와 자체 lease 만료 회귀 RED 확인 후 수정. pendingOverdue 추가·자체 만료 last_failure_at 기록, 후속 token 보호 유지. 재리뷰 APPROVED(Critical/Major 없음).
- 실제 workerd/D1: 일별/알림 Cron의 수집 분리, 동시 호출 발생1회, 재점검 중복 없음, CHECK fence 만료 시 상태/이벤트/성공시각 변경 없음 및 실패시각 기록, 이후 정상2회 복구 확인. 외부 호출0, 표본 게시물100건 유지. 15분·5분 관찰 간격은 로컬 합성 시각으로 검증했으며 운영 장애를 만들지 않음. 처음 추가한 만료 테스트 뒤 복구 검증은 과거로 돌린 표본 시각 때문에 실패했고, 정상 관찰을 시간순으로 진행하도록 검증기를 수정해 통과.
- check-operations 통과: 실제 DB/API 연결, 첫 확인 대기·활성 문제·20건 제한·복구/중지 문구·점검15분 지연·알림 저장소 장애에서 기존 현황 유지, 인증 만료 시 내용 제거. 320/390/768/1280px 문서 가로 넘침 없음,390px 알림 표 자체 가로 스크롤 없음. 최종 모바일 캡처 시각 확인, 반복 새로고침/이전 추이 기능 회귀 통과. Impeccable detector [] 확인 후 모바일 표 우선순위 보완.
- 최종 Worker dry-run234.61 KiB/gzip57.86 KiB 통과. 단위·런타임과 배포/자동 Cron의 운영 결과를 구분한다.

- 운영 0023 선적용 성공: CREATE3개+제어행 INSERT, SQL8.03ms. 기존 원본·수집·판정 테이블 변경 없음. 자동 점검의 첫 실행은 배포 후 별도 확인한다.

- 운영 배포: 기능 커밋2880d17 GitHub Workers Builds completed/success. schedules API에서 기존4개 일정과 신규 5분 점검 일정 확인. 루트200, 운영 API 및 operations.html/js/css 비로그인401. 배포 직후 checked_at/last_attempt_at/last_failure_at=null, 상태0행·이벤트0건으로 첫 예약 실행 대기 확인. 실제 소유자 세션 화면·실제 운영 문제 발생/복구 이벤트·첫 자동 Cron 성공은 미검증이며 로컬 실측과 구분한다.

## 2026-09-15 운영 현황 탭 정리 및 부분 실패 안내

- 요약 / 수집·사진 / 자료 증가 / 알림 4개 탭으로 재배치. 상태 판단 기준은 기본 접힘, 요약의 문제 링크는 해당 탭과 제목으로 이동한다. 한 번 받은 API 응답을 공유하며 탭 전환에 추가 조회·자동 폴링·쓰기 없음.
- TDD RED: 부분 실패 응답에서 상단 오류 안내가 비어 있음, ArrowRight로 탭이 이동하지 않음을 확인한 뒤 구현. 부분 실패는 role=alert에 실패 항목을 표시하고 전체 성공 안내를 제거한다.
- check-operations-tabs 통과: 탭 ARIA 연결/단일 패널, 방향키/Home/End/포커스, URL 해시·기존 제목 링크·새로고침 선택 유지, 부분 실패 각각/동시 및 복구, 503 이전 내용 유지, 401 내용 제거. 320/390/768/1280px 모든 탭 가로 넘침 없음, 쓰기/브라우저 오류0. 실제 공통 feed.css를 포함하며 배경·폰트·44px 새로고침 버튼도 확인. 최종 390px 요약 표본 높이863px, 모바일 캡처 시각 확인.
- 기존 check-operations 통과: 실제 SQLite/API 연결, 관리 페이지 이동, 반복 클릭 차단, 실패·인증·방문자 숨김 회귀. 전체 Node 테스트199/199 통과. 읽기 전용 코드 리뷰 APPROVED(Critical/Major 없음).
- Impeccable detector [] 및 git diff --check 통과. Wrangler dry-run234.61 KiB/gzip57.86 KiB 통과. 백엔드·DB 마이그레이션 변경 없음.
- 위 결과는 로컬 검증이며 실제 운영자 세션 브라우저 확인과 구분한다. 자동 배포 결과는 아래에 별도 기록한다.
- 운영 배포: 기능 커밋 f239230 GitHub Workers Builds completed/success. /feed 200, 운영 API 및 operations.html/js/css 비로그인401로 보호 유지. 실제 운영자 세션의 화면 확인은 미검증이며 로컬 브라우저 검증과 구분한다.

## 2026-09-15 운영 현황 이동 아이콘

- 정적6종 및 동적 문제/알림 이동을 공통 SVG 아이콘 헬퍼로 렌더링. 설명·건수는 별도 텍스트로 유지. 기존 href/탭·포커스 이동 유지, 아이콘은 aria-hidden, 링크에 접근성 이름 및 포커스/hover 툴팁.
- check-operations-tabs 및 check-operations 통과. 320/390/768/1280px 모든 탭의 링크 이름/SVG/44px 영역/키보드 툴팁 가로 경계, 탭·관리 화면 이동, 부분 실패·복구·인증 만료 회귀 확인. 쓰기0/브라우저 오류0. 마지막 모바일 요약 높이863px, 캡처 시각 확인.
- 첫 검증에서 검토 내역 툴팁 오른쪽328px(320px 화면) 넘침 재현, 오른쪽 정렬로 수정 후 통과. 프로그램 focus만으로 focus-visible이 생기지 않는 검증기 문제는 실제 Tab 입력으로 수정.
- Wrangler dry-run234.61 KiB/gzip57.86 KiB 및 diff --check 통과. UI만 변경하므로 백엔드 단위 테스트는 재실행하지 않았음. 실제 운영자 세션은 별도 미검증.
- 독립 평가 A(icons_design_review): 소스·최신390/1280px 캡처와 별도 브라우저 탭 확인, 28/40. 명백한 AI 템플릿 인상은 약함. P2: 문제 우선순위, 반복 문구, 상세 지표 묶음; P3: 데스크톱 아이콘과 문맥 거리. 이번에는 조사만 수행.
- 독립 평가 B(icons_evidence_review): Critical/Major 없음. HTML detector []/exit0, CSS/JS 수동 검토, 실제 로컬 브라우저 접근성 이름·문제 링크 탭 전환/제목 포커스 확인. A 완료 후 B 결과를 통합. 읽기 전용 브라우저 API여서 detector overlay 주입은 생략. 각 임시 탭 닫음, 로컬 검토 서버 종료.
- 운영: 기능 커밋875b00d GitHub Workers Builds completed/success. 검토 서버는 Ctrl+C와 Stop-Process가 종료하지 못해 확인한 전용 PID를 taskkill로 종료했다. 검토용 원본/토큰은 커밋하지 않음.

## 2026-09-15 운영 현황 정보 우선순위 정리

- TDD RED: 요약 첫 구역이 overview-title이라 문제 우선 DOM 순서 assertion 실패 확인. 구현 후 check-operations-tabs 통과: 문제→정상→문제 전환, 중복 안내 없음, 성공 role=status의 sr-only/로딩 표시, 세부 접기 기본값·열기·새로고침 유지, 기존 아이콘·툴팁·탭·부분 실패·인증 회귀. 320/390/768/1280px 가로 넘침 없음, 쓰기/브라우저 오류0.
- 기존 check-operations 통과. Instagram 시각 지표 검증 위치만 접힌 상세로 조정. 모바일 요약과 수집 탭 캡처 확인, 접기 제목에 native 펼침 표시 추가 후 최종 브라우저 재확인. 단위 테스트는 UI만 변경하여 재실행하지 않음.
- 읽기 전용 리뷰 APPROVED: Instagram6개/직접등록7개 지표 보존, details 컨테이너 유지, 상태 live region·실패/인증/이전 기록·탭 이동 유지. HTML detector [] 및 diff --check 통과.
- 로컬 결과와 실제 운영자 세션 검증은 구분하며 운영자 세션 화면은 미검증. 이전 디자인 조사 원본(.impeccable)은 이번 커밋 대상에서 제외.
- 최종 Wrangler dry-run234.61 KiB/gzip57.86 KiB 통과.
- 운영 배포: 기능 커밋4b19424 Workers Builds completed/success. /feed 200, 운영 API 및 operations.html/js/css 비로그인401 유지. 실제 운영자 세션은 미검증.

## 2026-09-17 최신 수집 상태와 과거 범위 안내 분리

- 원인: X 최신 조회 성공(failures=0)에도 gap/limited와 history_window_unverified를 운영 오류로 집계. 수집 관리의 기존 과거 안내와 불일치.
- operations 응답에 historyStatus/historyReason을 분리하고 과거 안내 코드를 현재 error에서 제외. 실제 실패/지연/needs_attention 유지. UI는 최신 수집 정상, 과거 범위 별도 집계·설명. 분량 제한으로 중지한 과거 전용 계정도 완료를 단정하지 않도록 종료로 표기.
- 수집 관리에서는 오류 코드 없이 limited/gap인 경우도 과거 안내 표시. Instagram 동기화는 조회 성공과 저장 성공 시각이 이미 분리되어 있고 직접 등록 사진 없음도 실패와 분리되어 있어 유지.
- RED: 새 회귀 테스트가 attention != healthy로 실패 확인. 수정 후 관련43개 및 전체201개 테스트 통과. 기존 알림 정상 관찰 후 복구, 실제 네트워크 오류 재발 시 재개방 검증.
- check-operations-tabs 통과: 과거 경고와 오류 건수 분리, 320/390/768/1280px, 키보드/아이콘/탭/부분 실패/인증 만료 회귀, 쓰기0/브라우저 오류0. 모바일 캡처 확인.
- 독립 읽기 전용 리뷰 APPROVED(Critical/Major 없음). diff --check 통과. Wrangler dry-run 235.05 KiB/gzip57.93 KiB 통과. 최초 sandbox 실행은 로그/상위 디렉터리 권한 오류; 승인된 권한으로 재실행 성공.
- 운영 배포는 아직 확인 전. 이전 알림은 삭제하지 않고 5분 간격 점검에서 정상 상태를 5분 이상 확인한 뒤 종료되므로 배포 직후 잠시 남을 수 있음.
- 운영 확인: 4a16f98 Workers Builds completed/success. 인증된 Chrome 운영 화면에서 2026-09-17 10:30 KST 수집 오류·지연0개, 과거 범위 미확인16개(중지1개 포함), 요약 확인 필요 항목 없음 확인. 기존 지속 알림15개는 정상 연속 확인 대기 상태이며 이 시점 해제는 미확인.

## 2026-09-18 인스타 URL 갱신

- 운영 공개 인스타19개 게시물의 앞2장(1장이면1장) 요청: 11개 게시물에서 HTTP403 URL signature expired 확인. 단순 다음 버튼 오류가 아님. 원본/검토 상태 복구 전 스냅샷은 .local에만 저장.
- RED: 새 URL과 미디어 종류 갱신 회귀2건 실패 확인. 병합은 signed query/호스트 변화와 유형 갱신을 분리. 부분 입력은 반환되지 않은 사진 유지. 경로가 중복되어 사진 대응이 모호하면 기존 정보 보존.
- 관련20개 테스트 통과. 독립 리뷰의 모호한 중복 경로·부분 입력 손실 지적2건을 수정하고 해당 회귀 추가. 검토 상태/revision/reviewed_at 유지 검증.
- 운영 복구 및 배포 결과는 아래 별도 기록 예정. 오늘 완료 수집은 nIQNYVewMc6RpnYqw(40건), 추가 수집 실행 없음.

- 코드 f9b5b72 GitHub Workers Builds success 확인. 최종 관련20개 회귀 통과. 전체204개 통과 후 경로 유일성 보완 및 관련20개 재검증. Wrangler dry-run236.29 KiB/gzip58.25 KiB, 최종 독립 리뷰 APPROVED.
- 오늘 완료 결과40건에는 만료11개가 없어 재사용으로 복구 불가. 공식 Instagram Scraper 단발 실행 dt7np7VJh5bwoKECR: directUrls11개, URL당1건, timeout300초, 최대 $0.10, 성공11건/실제 $0.030. 기존 스케줄 변경 없음.
- 운영 D1 조건부 UPDATE11건으로 이미지 관련 필드만 갱신. 전체76행 전후 비교: 변경11행, status/revision/reviewed_at/imported_at 및 비이미지 데이터 보존. 사진37장의 개수·순서·유형 보존 확인.
- 복구 후 공개19개 게시물62장 모두 Range GET HTTP206. 최초 일시 DNS 오류2장은 해당2장만 재시도하여206 확인. Edge 운영 피드에서 기존 실패 게시물 Dc4jDKGErGo 다음 버튼을 눌러2/4 사진 실제 표시 확인.
- 원본 JSON·서명 URL·SQL·DB 스냅샷은 ignored .local/ 또는 로컬 Downloads에만 보관. CDN URL은 다시 만료될 수 있음. 이번 범위는 재수집 시 URL 갱신 및 현재 공개 자료 복구이며 영구 이미지 보관이나 전체 과거 자동 재수집은 추가하지 않음.

## 2026-09-18 모바일 다크모드 컨트롤

- 사용자 확인 증상: 삼성 인터넷 다크모드에서 피드/검토함 화살표와 검토함 날짜 선택칸 내부 값이 보이지 않음. 코드에는 전체 다크 테마 없음. 강제 색상 변환 영향은 유력 가설이며 실기기 원인 확정은 하지 않음.
- 화살표를 1.5px CSS border 의사요소에서 접근성 이름을 유지한 currentColor SVG로 변경. 로딩 시 SVG만 흐리게 하고 기존 로딩 표시/이동/키보드/확대 유지. 날짜의 native color-scheme, 배경/전경, WebKit 내부 글자색을 함께 명시. 어두운 팔레트는 해당 두 컨트롤에만 적용.
- check-dark-controls RED: 날짜 입력 color-scheme normal != light 확인. GREEN: Chrome light/dark, feed/X/Instagram/history 390px에서 날짜 값/색상 모드, SVG, 앞뒤 이동/키보드, 가로 넘침 확인. 실제 CSS·HTML에 로컬 갤러리 fixture를 삽입한 검증이며 운영 데이터 검증과 구분. X dark 스크린샷에서 날짜 숫자/화살표 표시 확인.
- check-photo-comparison 통과(1440/390/320px, 사진/후보 이동, 확대, 다른 사진/묶기). check-review-refresh 통과(세 검토 화면 320/390/768/1280px). 독립 읽기 전용 리뷰 APPROVED. diff --check 통과. Wrangler dry-run236.29 KiB/gzip58.25 KiB 통과.
- 미확인: 삼성 인터넷의 강제 다크 변환은 데스크톱 Chrome prefers-color-scheme 에뮬레이션으로 대체할 수 없음. 배포 후 사용자의 갤럭시에서 최종 확인 필요.

## 2026-09-18 삼성 인터넷 날짜 후속 수정

- 사용자 실기기 증거로 이전 CSS만의 해결 불충분 확인. 삼성 UA에서만 date-controls.js가 기존 입력을 감싸 aria-hidden 일반 텍스트로 날짜 선택/선택값 표시. input은 opacity:0으로 위치·기본 선택기·라벨·값·유효성 유지. input/change 및 기존 클릭 초기화, form reset에 표시 동기화. 비삼성 브라우저 입력 유지.
- RED: 일반 텍스트 값 undefined != 2026.09.18 확인. GREEN: 네 화면에서 light/dark, 빈 값/선택값/프로그램 초기화, native hit target, 사진 이동·키보드 및390px 가로 넘침 통과. 삼성 UA를 지정한 Chrome 테스트이며 삼성 렌더러 검증은 아님. 스크린샷으로 날짜 값 표시 확인.
- 인증/공개 데이터/요청 제한21개 통과. 기존 검토 화면320/390/768/1280px 검증 통과. 독립 리뷰 APPROVED. Wrangler dry-run236.31 KiB/gzip58.26 KiB 통과. 잘못 지정한 tests/worker.test.mjs는 존재하지 않아 실행되지 않았고 실제 관련 세 테스트 파일로 수정해 검증.

## 2026-09-21 인스타 직접 등록 썸네일 복구

- 9월20일20:58 KST 등록한 manual:ig:Ddfzabuh3G7: failed/provider_access, run_id 없음 확인. 정기 인스타 결과 조회는 정상. 프로젝트 토큰은 Tasks Read/List runs 및 Storages Read만 있고 Actor 실행 권한이 없었음.
- 사용자 승인 후 공식 Instagram Scraper에 한정해 Read/Run/List runs와 기본 실행 저장소 접근을 허용. Restricted access 유지, 전체 Actor 실행 및 full-permission Actors 미허용, 토큰 값 노출/교체 없음. 무료 $5 상한 유지.
- 기존 관리자 UI의 다시 시도를 한 번 실행. Apify run eY2JwSWy6XjtIDqBg는 2026-09-21 10:29:29~10:29:38 KST 성공, 결과1건. 기존 요청 상한 $0.05 유지; 실행 목록의 반올림 표시 $0.00은 정확한 사용 금액으로 간주하지 않음.
- 운영 D1 읽기 전용 확인: ready, error NULL, video 썸네일 URL 저장, authorHandle greeming4772, publishedAt 2026-09-20T05:12:46.000Z, dateEstimated false. Edge 공개 피드 직접 등록 필터에서 썸네일 실제 렌더링 확인. 이제 표시 날짜는 등록일20:58 대신 실제 게시일14:12 KST.
- 설정 및 기존 작업 재시도로 해결. 애플리케이션 코드/DB 직접 수정 없음, 테스트/빌드/재배포 불필요.

## 2026-09-21 유튜브 구현 — 로컬 검증

- 기준 main 853e144, codex/youtube 브랜치. 기존 204개 테스트 통과 후 변경.
- 전체 node:test 216개 통과. URL/응답 제한, 중복·제외 판정 보존, 감사 rollback, 권한/Origin, Shorts 게시 거절, 페이지 순서, 수집 저장 실패·lease 만료·채널 과거 경계·캐시 만료 검증.
- node scripts/check-youtube.mjs 통과: 미리보기→등록→탭→제외→재등록 판정 보존→감사 내역, 360/1280px 화면과 JS 오류 없음. 썸네일은 fixture이며 실제 API 증거가 아님.
- node scripts/check-manual-media.mjs 통과: X/Instagram 기존 직접 등록·재시도·목록 페이지 회귀.
- wrangler deploy --dry-run 통과: 263.52 KiB / gzip 64.90 KiB(초기 번들). 샌드박스 경로 제한으로 외부 권한에서 로컬 번들 검증.
- 회귀에서 0024 피드 뷰가 인스타 p/reel 판정 제외 조건을 되돌리는 문제를 발견해 0020과 같은 shortcode 비교를 유지하도록 수정.
- 운영 secret 이름 YOUTUBE_API_KEY 존재 확인. 값은 읽거나 출력하지 않음.
- 운영 d1_migrations에 0012~0017 일부 기록 누락이 있으나 실제 managed_feed_posts는 0020 정의임을 확인. 기존 마이그레이션을 일괄 재적용하지 않고 새 0024만 적용할 예정.
- 아직 운영 유튜브 API 실응답/새 코드 배포는 미검증. 채널 목록 초기 데이터는 없음; 검색 기반 발견과 관리자 채널 추가를 제공.

- 운영 0024 적용 성공(17 SQL, 5.37ms). d1_migrations에 새 파일만 기록. 442ed1f GitHub Workers Builds success 및 인증된 브라우저에서 유튜브 검토함·기능 off·키 등록 상태 확인. 직접 등록을 먼저 활성화해 실제 API를 검증한다.

- 후속 최종 로컬 번들 265.32 KiB / gzip65.29 KiB. 61db2f5 직접 등록 활성화 배포 success.
- 실제 미리보기에서 provider_network 재현. 비밀값 없는 오류 분류로 TypeError/키 형식 정상 확인. 로컬 Wrangler 실행에서 redirect:error가 지원되지 않는다는 정확한 오류 재현. redirect:manual + 3xx 명시적 거절로 변경, 키를 외부 리디렉션에 전달하지 않음. 회귀 테스트 RED→GREEN 및 관련11개 통과(추가2개 포함).
- 비인증 GET /api/youtube/review 및 POST /api/youtube/preview 모두 HTTP401 확인. 운영 tail 원본은 ignored .local에만 보관, 커밋하지 않음.

- 1375f21 자동 배포 success 후 실제 videos.list 미리보기 성공: NH8w1M9huwc, MUSINSA TV, 1085초(18:05), 제목·게시일·썸네일 표시 확인. 자동 수집 활성화 단계로 진행.

- 최종 npm test218개 통과. 브라우저360/768/1280px, Shorts URL 거절·키보드 이동·등록/중복/검토/감사 검증 통과. 실제 M2 QRL-By9qlEo(윤서연 Rising 개인 직캠,178초)와 MUSINSA NH8w1M9huwc(외부 출연,1085초) 두 건 등록 성공, D1 kept/regular/revision1 및 공개 유튜브 피드HTTP200·실제 썸네일 렌더링 확인.
- 87270e7 GitHub Workers Builds success. 자동 수집 플래그true 및 운영 검토함 표시 확인. 프로젝트별 Google quota 수치·실제 최대 메모리 사용량은 측정하지 않음. 한 번50개/응답2MiB/10초/한 tick 한 페이지 제한, 원본 영상 저장 없음.

- 운영 youtu.be 동일ID 재조회에서 기존 판정 유지 안내 확인. 공개 피드 image/video/youtube 각각HTTP200, 확인한 첫 페이지의 YouTube 항목0/0/2. 이는 전체 과거 자료 전수 검증은 아님.

- 2026-09-21 12:19:40 KST 예약 실행: search:appearance의 last_success_at1789960780, last_error_code NULL, partial1. D1 pending50/kept2, control 오류없음/blocked_until0. search.list→videos.list→원자적 저장·cursor 전진 실제 확인. 나머지 검색은 다음 due tick 순차 실행. 현재50건은 적격 확정 영상이 아닌 검토 후보이며 Shorts/재업로드가 포함될 수 있음.
- 최종 Wrangler dry-run266.58 KiB/gzip65.68 KiB 통과. 실시간 원본 영상 저장·중계 없음. 실제7일/30일 경과와 운영 경합/롤백은 미실행이며 해당 동작은 로컬 테스트로 확인.

## 2026-09-21 유튜브 검토함 공통 UI 복구

- 기존 상태 드롭다운 대신 탭으로 검토하도록 브라우저 검증을 먼저 변경해 대상 탭 없음 실패 확인. 구현 후 check-youtube 통과: 네 화면의 X/Instagram/YouTube/내역 이동 순서, 아이콘22px/버튼44px, 320/390/768/1280px 넘침 없음, 수집 탭의 채널 추가·재개, 등록·제외·중복·감사 확인.
- 기존 check-review-refresh는 메뉴3개 가정을4개로 변경. 세 기존 검토 화면의 아이콘 정렬·클릭 영역·포커스·현재 위치 검증 통과. check-manual-media의 실제 router 호출에 owner fixture를 전달하도록 보완(추가 상태 요청401에 의해 모의 세션이 해제됐던 검증 환경 문제), 기존 등록/재시도/페이지 회귀 통과.
- 최종 npm test218개 통과. 모바일/데스크톱 스크린샷 확인 후 체크박스 행 정렬과 판정 버튼 줄바꿈을 보완, 재검증 통과. 썸네일은 fixture로 실제 영상 화면과 구분한다. 기능 API/판정 저장 계약/수집 일정은 변경하지 않음.

## 2026-09-21 유튜브 분류 확장
- 새 분류 등록 테스트 invalid_input RED 확인 후 구현. npm test220개 통과. check-youtube: COSMO 라이브 등록→공식 콘텐츠 보류→기타 제외 및 기존 중복/감사/반응형 검증 통과.
- 0025 운영 적용 성공(12쿼리114.42ms). 전후 영상157/리비전합3/직접등록2/발견182/감사3 보존 확인, 운영 PRAGMA foreign_key_check 위반0건. 로컬에서는 기존 제외 판정·리비전·전체 영상 행·발견 경로 동일 및 FK 무결성, 피드 뷰 유지 확인.

## 2026-09-21 지연 개인 직캠 혼입 방지
- 신규 필터 테스트 RED 확인 후 구현. 전체223개 통과. 지서연 안의 서연, Ji SeoYeon 안의 SeoYeon을 긍정 단서로 보지 않으며 NFKC 정규화 적용. 공동 이름/정보 불명확은 보존. 필터 후 발견 FK·기존 kept/revision 보존·cursor 원자적 전진 확인.
- 검색어 변경0026은 query 조건부 갱신, 이전 page token/window/lease 초기화 및 revision 증가. 재적용 멱등성과 다른 소스·enabled 보존 검증. 운영 적용1쿼리40.81ms 성공.
- Wrangler dry-run267.79KiB/gzip66.12KiB 통과. UI 변경 없음. 이미 저장된 미검토/제외 자료는 재분류하거나 삭제하지 않는다. 운영의 장기 혼입률은 아직 측정하지 않음.

## 2026-09-21 유튜브 검토량 축소 — 로컬 검증
- 전체226개 테스트 통과. 필터 이름 경계·해시태그·60초 경계·등록/비활성 채널·기존 판정/커서 보존, 수집 기준 밖 판정과 되돌리기 확인.
- 브라우저: 선택 초기화·3건 중1건 revision 충돌 시2건만 제외하고 이력2건 저장, 기존 직접 등록/분류/피드/검토 내역과320/390/768/1280px 회귀 통과. 화면 검사 후 전체 선택 라벨의 공통 grid 상속을 flex로 보완.
- Worker dry-run268.74KiB/gzip66.40KiB. 실제 배포/기존 후보 정리는 아직 미실행.
- 운영 읽기 전용 사전 집계:200건(표시71/제외48/미검토81), 신규 기준 밖74건(60초 미만39, Shorts 명시8, 제목 확인 불가23, 일반 콘텐츠 미등록 채널4). 기존 등록 채널0.

### 운영 적용 결과
- 9b09bee GitHub Cloudflare 자동 배포 성공. 실제 소유자 검토함에서25+20+29개를 COLLECTION_SCOPE 사유로 제외, 처리 실패0.
- 최종200건:표시71/제외122/미검토7. 사전 선정74개만 revision+1/제외 변경, 나머지126개 판정·분류·형식·revision·manual 모두 동일. 원본 영상 행 삭제0, 각 변경에 감사 이력74개 일대일 확인.
- 비로그인 GET /api/youtube/review 및 /api/youtube/status 모두401. 기존 Access/공개 피드 범위와 비밀값 변경 없음.
- 한계: 제목 기반 선별이라 직캠 표기가 없는 공연 영상도 기준 밖으로 남을 수 있음. 등록 채널0이므로 일반 콘텐츠 자동 수집은 채널 등록 이후 가능. 제외 탭 재검토·직접 등록을 유지.

## 2026-09-21 유튜브 일괄 표시·UI
- check-youtube.mjs 통과:제외3건을 kept/fancam/regular로 복원, 분류 및 일반 영상 확인 전 실행 불가, 선택 초기화 시 확인 해제, unavailable 영상422 거부와 기존 held 유지. 기존 일괄 제외의 revision 충돌 보존과 직접 등록/탭/검토 내역 회귀 통과.
- 화면4너비에서 가로 넘침 없음, 공통 아이콘22px/버튼44px 유지. 선택 전/선택 후 모바일·데스크톱 이미지 검사. 썸네일 누락 공간·체크박스 색상 보완 후 재확인.
- Worker dry-run268.74KiB/gzip66.41KiB. 서버 권한·수집 로직·운영 판정 데이터 변경 없음. 운영 일괄 게시 테스트를 위해 실제 영상을 임의로 공개하지 않음.
- 운영:0cb17ba Cloudflare 자동 배포 성공. 실제 소유자 화면에서25개 선택 시 일괄 작업(피드에 표시/제외), 공통5분류, 미확인 상태 실행 비활성 확인. 실제 썸네일과 카드 배치 확인 후 선택 해제. 운영 판정 요청은 보내지 않았음.

## 2026-09-21 공식 음악방송 과거 직캠 보충 수집
- npm test:235/235 통과. 채널 API 해석/검색 제약, 대기량20건, 최신 우선, 검색 예산 예약, 페이지/기간 전진, 저장 실패 롤백, 기존 수동/사람 판정 유지, 종료/활성화 재실행 안전성을 검증.
- node scripts/check-youtube.mjs:실제 로컬 API 기반 등록·검토·일괄 표시·충돌·기록 및320/390/768/1280px 회귀 통과.
- Wrangler4.130.0 dry-run:270.47KiB/gzip66.86KiB 성공. 별도 읽기 전용 코드 리뷰 Critical/Major 없음.
- 운영 D1:0027의 선택적 소스 설정3열 추가 성공. 기존 영상/판정 변경 없음. 소스 활성화는 코드 배포 성공 이후 scripts/youtube-backfill.sql 실행. 아직 실제 과거 수집 성공으로 간주하지 않음.
- 공식 채널 핸들: https://www.youtube.com/@MnetM2 , https://www.youtube.com/@KBSKpop , https://www.youtube.com/@MBCkpop , https://www.youtube.com/@SBSKPOP_ZOOM . ID는 런타임 channels API로 해석하며 검색 결과의 채널도 검증.
- 한 페이지10개, 보충 성공 간격6시간/동일 채널24시간, 미검토20건부터 보충 대기. 영상 파일은 다운로드하지 않으며 기존 메타데이터 캐시/수동 등록 동작 유지. 모든 과거 영상의 검색 노출을 보장하지 않음.

### 과거 직캠 첫 운영 실행 및 동명이인 보완
- 0783c33 Workers Builds 성공 후4개 소스 활성화. 기존200개 영상의 decision/category/format/manual/revision 변경0건. 관리자 status API 무인증401, 배포 feed.js 갱신 확인.
- 첫 예약 실행에서 KBS Kpop 채널 ID를 API로 해석하고2023-08-18 Girls' Capitalism 윤서연 직캠(PptA9CyjCHs)을 미검토로 저장, 다음 page token 보존 확인.
- 함께 유입된 fromis_9 이서연1건으로 영어 동명이인 재현. 보충 소스만 일시 중지하고 새 후보에 제목(해시태그 제외)의 윤서연 또는 tripleS/트리플에스 소속 조건 추가. 기존 이름/길이/직캠 필터와 함께 적용. 신규 회귀 RED 확인 후 관련19개 GREEN.
- 동명이인1건은 기존 소유자 검토 UI에서 서연 출연 아님 사유로 제외. 이전200개 판정과 신규 윤서연 후보를 보존. 보충 cursor/기간은 유지하며 후속 배포 이후 재개.

- 최종8ce8e31 Workers Builds 성공 확인 후4개 보충 소스 재개. KBS 첫 페이지 cursor 유지, 모든 보충 소스 last_error_code 없음. 최종202개(표시78/제외123/미검토1), 이전200개 판정 필드 변경0. 동명이인1건 EXCLUDE/NOT_SEOYEON 감사 기록 확인. 후속 배포 후 추가 보충 페이지는6시간 간격 때문에 아직 실행되지 않았으며, 최종 이름 필터는 재현 회귀로 검증.


## 2026-09-22 UI 검수 스킬 도입
- 공식 skill-installer로 vercel-labs/agent-skills의 063bee94c3f4df8453406c830b0a7df0f2860278 버전 web-design-guidelines 설치 성공. 고정 원본 SKILL.md와 설치 파일의 문자열 완전 일치 확인.
- 설치 파일 SHA256: F4647CA866A3ACCF763777F83E7682954F0187CD6BEA7EEA0399796652414E8F. name/description/외부 규칙 URL 및 프로젝트 Git 제외 정책 확인.
- DESIGN.md와 PLAN.md에 적용 순서·범위·재설치 방법 기록. 이번 작업은 스킬/문서 도입으로 앱 코드 테스트·빌드·실제 화면 검수는 수행하지 않음. 자동 스킬 인식과 실제 UI 적용 결과는 다음 작업에서 확인해야 하며 접근성 검증 통과로 간주하지 않음.
- 다른 기능의 기존 미커밋 변경은 포함하지 않는다. 커밋 전 문서 diff·개인정보/비밀값·공백 오류를 확인하며, GitHub 푸시와 자동 배포 결과는 별도로 확인한다.

## 2026-09-22 iPhone Safari 날짜 입력 가독성

- 사용자 제공 X·인스타 검토함 캡처에서 게시일 입력칸이 어둡고 텍스트가 보이지 않는 현상 확인. Safari 자체 달력 팝업 캡처가 아니다.
- 기존 삼성 전용 일반 텍스트 표시를 iPhone/iPad/iPod 및 데스크톱 UA를 사용하는 터치 iPad로 확장. 네이티브 입력의 내부 텍스트 렌더링에 의존하지 않고 빈 값은 날짜 선택, 선택값은 YYYY.MM.DD로 표시. 기존 네이티브 입력·접근성 라벨·값·날짜 선택기 유지.
- RED: node scripts/check-dark-controls.mjs --iphone에서 표시 텍스트 undefined 확인. 수정 후 GREEN: 같은 명령 및 기본 삼성 UA 검사 통과. Chrome에서 각 light/dark × feed/X/Instagram/history 8개 조건, 빈 값/선택/클릭 초기화/터치 대상/가로 넘침/사진 이동 회귀 확인.
- 로컬 스크린샷에서 X dark 날짜 글자와 배경 대비 육안 확인. iPhone UA를 사용하는 Chrome 검사이며 실제 Safari 렌더링·iOS 기본 달력 조작·VoiceOver 검증을 대체하지 않는다. 실제 iPhone 재확인은 남음.

## 2026-09-22 UI 검수 후속 수정

- 범위: ca2264d에서 분리한 codex/ui-audit-fixes 작업 폴더. 진행 중인 운영 현황·YouTube 운영 기록 변경은 포함하지 않음.
- X/Instagram/YouTube 저장 후 초점 복귀: 동일 카드 제목 → 기존 위치의 다음 카드 제목 → 빈 상태 순서. 대기 중 사용자가 다른 곳으로 옮긴 초점은 유지. 피드 gallery에 region 역할을 부여하고 유튜브 빈 상태를 실제 status 텍스트로 제공.
- check-ui-audit-fixes RED: X 저장 후 BODY, YouTube 320px 200% 버튼 내용 넘침 재현. GREEN: 세 화면의 같은 카드·다음 카드·빈 목록·대기 중 사용자 이동, X/Instagram 취소 복귀. YouTube 모든 가시 요소 200% 글자 확대에서 320/390px 버튼 잘림·문서 넘침 없음.
- check-feed-render: JS600ms/API250ms 지연 조건. 수정 전 CLS 모바일0.77451/데스크톱0.71686, 고정 테마·아이콘·6개 skeleton을 HTML에 반영한 뒤 390px0/1280px0.000221. 첫 행은 eager/high, 화면 밖 마지막 사진은 lazy 및 src 미할당 확인. 빈/오류 상태 gallery region 및 axe aria-prohibited-attr 위반0 확인.
- 기존 check-review-audit 및 check-photo-comparison 통과. check-instagram 최초 실패는 수정 전 ca2264d에서도 동일 재현: 오래된 childPosts 표본에 Image 유형이 없어 기본 사진 필터에서 제외됨. 표본에 명시적 Image 유형을 추가한 뒤 실제 로컬 API/DB 가져오기·표시·보류·피드 사진 이동 통과.
- npm test 236/236 통과. 새 private review-focus.js 경로를 추가한 access 검사14/14 통과. 독립 읽기 전용 코드 리뷰 APPROVED(Critical/Major 미발견, 실행 검증과 별도).
- 기준 web-design-guidelines 규칙을 2026-09-22 재조회, 변경된 이름·역할·초점·줄바꿈·초기 이미지 우선순위 범위 점검. 실제 iPhone Safari 날짜 재확인 및 VoiceOver 음성은 미실행. 운영 성능 전후는 아래 별도 측정 결과로 구분하며 로컬 CLS를 운영값으로 표현하지 않음.

- 배포: 코드9c77bc9의 Workers Builds: seoyeon-zip completed/success 및 운영 HTML의 정적 data-mood 반영 확인.
- 운영 후속7회(데스크톱3/모바일3/저속1), 이전과 동일한 Chrome 캐시 비활성 조건. LCP 중앙값 데스크톱5.332→4.732초, 모바일4.768→4.316초, 저속6.992→6.632초. TTFB 중앙값 후속1.064/1.292/0.840초. 네트워크 변동이 있어 코드만의 인과 효과나 전체 사용자 p75로 해석하지 않음. LCP2.5초 기준은 미달.
- 데스크톱 초기 CLS0.717115→0.000471, 모바일/저속0 유지. 별도 최대 세션 윈도 추적으로 CLS0.000471 재확인; 남은 이동은 출처 select 폭 변경1회뿐. 후속7회 피드48개, 실패 요청·HTTP4xx/5xx0.
- 두 로컬 보고서 갱신: .local/ui-audit/REPORT.md, .local/ui-audit-live/REPORT.md. 최초 기록과 후속 수정·검증·배포·미확인 상태 구분. 원본 후속 성능은 .local/ui-audit-live-after에 저장하며 만료 CDN 주소가 포함될 수 있어 Git에 추가하지 않음.

## 2026-09-22 날짜 입력 밝은 테마 통일

- iPhone에서 기존 날짜 텍스트 표시 보완은 사용자 확인 완료. 검은 배경의 이질감을 해소하기 위해 날짜 input 및 .date-display에만 밝은 컨트롤 색상 변수를 적용. 흰 배경 #fff, 진한 글자 #20252b, 테두리 #dde3e8, color-scheme light. iOS/Samsung 날짜 표시 JS 유지.
- 기존 검사에서 dark 선호일 때 date scheme dark로 실패 확인 후 수정. node scripts/check-dark-controls.mjs --iphone 및 기본 Samsung 검사 통과: 각 light/dark × 네 화면, 실제 입력과 표시 텍스트의 계산된 배경·글자색, 빈 값/선택/초기화/터치/사진 이동/390px 넘침 확인. 로컬 Chrome UA 에뮬레이션이며 실제 모바일 렌더링 검증과 구분.
- 새 밝은 배경의 iPhone Safari 최종 확인은 남음. 전체 다크 모드 도입은 이번 범위 아님.

## 2026-09-22 날짜 배경 색상 정정

- 사용자가 흰색이 아닌 페이지와 같은 배경을 요청. 날짜 입력과 모바일 표시 wrapper의 --control-surface를 var(--bg)로 변경해 현재 페이지 #F1F5F7을 사용.
- 기존 흰 배경 상태에서 기대 색상 검사 실패 확인 후 수정. iPhone/Samsung UA 각각 light/dark × 네 화면 검사 통과: 입력과 표시 텍스트의 배경 rgb(241,245,247), 진한 글자, 날짜 선택값·초기화·터치 유지. 실기기 새 색상 확인은 별도.

## 2026-09-22 사진 로딩 속도 후속 개선

- 분리 브랜치 codex/feed-load-speed, 기준2ee6d16. src/feed.mjs: count/page/최신 시각을 첫 D1 batch, X/Instagram 중복 출처를 두 번째 batch로 묶음. SQL 필터·순서·공개 판정·48개 pagination 유지. 조회 왕복5회→2회, 빈 결과는1회. 캐시·DB 스키마·이미지 원본·품질 변경 없음.
- src/worker.mjs: 검색 쿼리 없는 /, /feed, /feed.html의 성공 GET HTML에만 Link preload로 /api/feed?media=image를 지정. 기존 인증 처리 뒤 적용하며 API의 rate limit·공개 필드 제한·no-store 유지. 필터 있는 주소·HEAD·관리자·오류 응답은 적용하지 않음.
- RED: 왕복 횟수5 !=2 및 기본 HTML Link 없음 확인. GREEN: npm test238/238 통과. 날짜·월·소스·페이지·총수·중복 출처·비공개 경로 검사 포함.
- scripts/check-feed-preload.mjs: 실제 Worker 응답 헤더/실제 프런트엔드, 로컬 API 표본. no-store 조건에서 기본 API 시작 약51ms, 지연한 feed.js 실행713ms. API1회만 호출, 새로고침은 새 요청. 출처/영상/정렬/날짜 URL에서도 해당 조건 요청1회 확인. 로컬 fixture를 위해 live 분기만 활성화했고 실제 운영 브라우저 효과는 배포 후 별도 측정.
- scripts/validate-feed-batch.mjs --local: 실제 workerd/D1에서 SELECT batch 반환값·48+3페이지·전체51개·최신 시각·빈 상태·잘못된 cursor400·batch 오류500 확인. 최소 SQL fixture 사용, 실제 뷰 및 표시 판정은 production migrations를 사용하는 feed.test.mjs로 검증. 첫 sandbox 빌드가 디렉터리 접근 제한으로 실패하여 외부 요청을 막은 동일 로컬 검증을 권한 환경에서 실행해 통과.
- 독립 코드 리뷰 APPROVED(Critical/Major 미발견). Cloudflare 공식 D1 batch 문서(2026-09-22 확인): https://developers.cloudflare.com/d1/worker-api/d1-database/#batch .
- 배포 직전 운영 기준 재측정7회: desktop LCP4.736초/API0.743초, mobile LCP5.288초/API0.907초(각3회 중앙값), 저속mobile LCP6.388초/API0.756초(1회). HTTP 오류 및 실패 요청0. 원본 .local/feed-speed-before, 아래 배포 후 같은 조건 비교와 구분.

- 코드4c391de Workers Builds 성공 및 운영 Link 헤더 반영 확인. 후속7회(데스크톱3/모바일3/저속1) 모두 feed48개, API요청1회, HTTP오류·실패요청0. LCP 중앙값 desktop4.736→4.244초, mobile5.288→4.612초, 저속6.388→5.296초. 실제 iPhone 성능/실사용자 p75 수치는 아니다.
- API duration 중앙값 desktop0.743→0.819초, mobile0.907→0.763초, 저속0.756→0.721초. desktop API는 감소하지 않았으므로 batch만의 효과로 전체 개선을 단정하지 않음. 문서 TTFB desktop0.802→1.342초 등 네트워크 변동 존재.
- 별도 운영 상세 추적: 피드 API 시작881ms, feed.js 시작883ms/완료1087ms. JavaScript 실행 전 API 선요청 확인. CLS0.000471 유지, 모바일/저속0. 원본 .local/feed-speed-after/performance.json 및 attribution.json. CDN 원본 주소가 포함되는 상세 자료는 Git 제외.
- 잔여 한계: LCP2.5초 기준은 여전히 미달. 외부 이미지 전송과 문서 응답 지연이 남음. 실제 기기 화면·VoiceOver 및 장기 현장 성능은 별도 검증 필요. 두 로컬 검수 보고서의 후속 결과를 갱신함.
- 2026-09-22 정식 다크 테마: codex/dark-theme, 기준145d794. 승인 시안의 밝게/어둡게/기기 설정을 여섯 화면에 구현. 초기 밝게, 로컬 저장·다른 탭·OS 변경·저장소 차단 fallback, 날짜 페이지 배경 통일. theme.js/theme.css만 기존 Worker 공개 정적 자원 목록에 추가하며 관리자 보호 유지.
- RED: check-theme.mjs에서 최초 OS dark 방문의 light 테마 속성 부재 확인. GREEN: 320/390/768/1280px 여섯 화면 패널 및 넘침, 선택·새로고침·OS 수동 선택 유지·탭 동기화·잘못된 저장값·저장소 차단·reduced-motion 통과. 탭 동기화 검사는 Chrome 백그라운드 프레임 대기를 피하도록 원래 탭을 활성화한 뒤 검증한다.
- npm test 238/238 통과. check-dark-controls.mjs의 iPhone 및 Samsung UA에서 두 테마 날짜 선택/빈 값/초기화/네이티브 hit target·화살표 탐색 통과. 실제 모바일 엔진 검증은 아님.
- 기존 X/Instagram/YouTube 판정 후 초점 회귀 및 200% YouTube 텍스트 통과. 피드 렌더 검사는 고정180ms 대기 대신 DOM 생성 및 명시적 script gate로 기준 프레임을 잡도록 보완. 모바일 CLS0, 데스크톱0.000221, 기존 이미지 eager/lazy·빈 상태·오류 동작 통과.
- 토큰 대비 계산: 본문/보조/링크를 각 바탕·패널·선택 배경과 비교했을 때 최저 light5.20:1, dark5.75:1. 입력 경계는 바탕·패널에서 light최저3.64:1, dark최저3.56:1. 선택 경계는 링크 색상을 사용한다. 독립 읽기 전용 리뷰 APPROVED, Critical/Major 없음.
- 설정 패널 light/dark axe(WCAG2/2.1/2.2 A·AA) 위반0, 320px 200% 텍스트 가로 넘침 없음. 390/768/1280 스크린샷 확인. Wrangler4.130.0 dry-run 성공(33 assets, bundle271.06KiB); 최초 sandbox 디렉터리/로그 접근 실패 후 승인된 로컬 dry-run 재실행으로 확인했다.
- 배포: 기능 커밋667bb42, Workers Builds 2e406672-160f-48a3-98d3-bdb7ebe080f2 completed/success. 운영 피드 실제48개 표시, OS dark 최초방문light, 수동dark 및 새로고침 유지, system→OS light 반응 확인. 390/768/1280px 가로 넘침 없음, 테마 전환 추가 API 요청0(최초+새로고침 총2회), 페이지 오류0, 비인증 관리자 API401. 운영 캡처는 .local/theme/live-*.png에만 보관한다.
- 실제 iPhone Safari, Samsung 강제 다크, VoiceOver는 미확인. 여섯 화면 전체 검사는 로컬 Chrome이며 운영 브라우저 검사는 공개 피드에 한정한다. 기존 미커밋 운영 화면 변경을 별도로 보존·복원하고 원본 diff 일치를 확인했다.
- 2026-09-22 화면 설정 버튼 후속: 사용자 요청으로 상시 텍스트를 제거하고 46px 원형 아이콘으로 변경. aria-label 및 hover/focus 툴팁 유지. check-theme.mjs에서 여섯 화면·320/390/768/1280px·이름으로 버튼 접근·열기/닫기 및 초점 복귀·테마 선택/저장 회귀 통과.
- 2026-09-22 초기/사진 로딩 회귀: 운영390px에서 다음 사진 선택22초 후 busy=true,complete=false,naturalWidth444(이전 이미지),loading=lazy,pbs.twimg.com 요청 미완료 재현. 원격 CDN 요청 지연의 원인은 단정하지 않으며 기존 무기한 대기·수동 이동 lazy 경로를 보완했다.
- review-gallery.js: 사용자 사진 이동/재시도 eager, 명시 eager 요청15초 미완료와 HTTP오류 시 spinner 정리·사진 영역 재시도. 초기 native lazy 사진에는 제한 시간을 걸지 않는다. check-photo-loading.mjs RED(20초 후 spinner1)/GREEN; retry·404→다음 사진 복구·destroy·화면밖50000px에서20초대기후 src보존 및 스크롤 로드 통과.
- 초기 표시: parser-blocking theme.js를 독립 async UI로 전환,215byte 테마 초기화만 HTML에 포함. Worker CSP에 정확한 sha256 해시만 허용(unsafe-inline 없음),6개 HTML 해시 일치 검사. 테마 CSS는 feed.css에 합치고 기존 theme.css URL은 호환용 빈 응답 유지. check-theme-first-paint.mjs RED(theme.js 보류시 footer 미생성)/GREEN(동일 조건에서 saved dark 첫표시404ms, feed.js 실행, 임의 inline차단). 404ms는 로컬 조건의 기능 검증치이며 운영 성능 목표 달성 주장이 아니다.
- 운영 네트워크 비교 표본은 문서 TTFB3.5–4.6초와 다른 JS 요청까지 지연됐고 후속 표본 navigation timeout으로 중단됨. theme defer 실험 결과를 일반적인 개선율로 사용하지 않는다. 초기 CSS/JS 병목 수정은 통제된 회귀 검사로 검증했다.
- npm test238/238; 테마6화면320/390/768/1280px·저장/system, iPhone/Samsung-UA 날짜·화살표, X/IG/YT검토초점, 피드CLS(모바일0/데스크톱0.000221) 및 preload중복요청 방지 통과. 리뷰에서 발견한 Instagram 입력/primary색상 우선순위와 화면밖lazy타임아웃 문제 수정 후 재검토 APPROVED. Instagram import-dialog dark 실제 계산색 회귀 추가/통과. 실기기Safari·VoiceOver 미확인.
- 배포 후 확인: 9844976 Cloudflare check-run completed/success. 같은 운영390px 다음 사진 검사에서 2/2, complete=true, busy없음, loading=eager, HTTP200 및 재시도 안내 숨김 확인. 운영 테마·새로고침·390/768/1280px 검증 PASS(48카드, 테마 전환 추가 API0, 페이지 오류0, 비인증 관리자 API401). 실제 iPhone Safari 검증은 아니며 원격 CDN 지연 자체의 해소를 보장하지 않는다.
- 2026-09-22 모바일 설정 버튼: check-theme.mjs 여섯 화면320/390/768/1280px·테마·저장·초점·reduced-motion 통과. 운영 피드에 로컬 CSS를 적용한 Chrome390px에서 두 테마 모두52×52px·오른쪽20px·아래32px, soft 배경/그림자 계산값 및 캡처 확인. 실제 iPhone/Galaxy 안전 영역 검증은 미확인. web-design-guidelines 원본2026-09-22 조회(https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md), 변경 범위 이름/초점/안전 여백 유지 확인. CSS와 문서만 변경, 새 자원 요청 없음.

## 2026-09-22 유튜브 운영현황 통합 검증
- 전체 테스트245/245 통과. 이후 전역 quota 차단과 channel 실패 결합 사례 추가 보완 후 유튜브 운영7/7 통과. 별도 코드 리뷰 최종 APPROVED.
- 실제 로컬 API 기반 운영현황 브라우저:4개 탭, 유튜브2건/전일+1/알림 이력, 키보드·해시·부분 실패·인증 만료,320/390/768/1280px 통과. 읽기 외 요청0, 페이지 오류0. 모바일 요약844px.
- 이전날 workerd/D1:일별 스냅샷·알림 cron·lease/fence·중복 방지·대표 조회 통과. 이번 재개에서 소스별/전체 quota 상태 구분 수정.
- 0028은 nullable 집계 열만 추가하며 기존 스냅샷은 다시 쓰지 않음. 원격0028 추가 성공, 코드 배포 전이며 기존 영상 판정은 변경하지 않음.
- 최종 Wrangler dry-run:276.42KiB/gzip68.16KiB 성공.

- 운영 ccd5c5a Cloudflare 자동 배포 completed/success. 실제 Chrome4탭에서 저장208/표시85/제외123/미검토0, 검색0/12 및4개 보충 채널의 예정 대기·다음 시각 표시 확인. 과거 일별 youtube_total은 NULL이며 화면 기록 없음으로 표시.
- 2026-09-22 16:14 KST 예약 알림 점검에서 youtube 상태 행 생성, opened_at=NULL, monitor last_failure_at=NULL 확인. 일별 첫 유튜브 수치와 증감은 다음 예약일부터 쌓이며 과거 날짜를 소급 생성하지 않음.

## 2026-09-22 DB 적용 이력 보완·검증 명령 통합

- 사전 운영 SELECT: 저장소28개 파일 중0012~0017 이력6개 누락, 기존22행 확인. 관련 스키마8개는 최신 마이그레이션을 메모리 DB에 적용한 정의와 대소문자 유지·공백 정리 비교로 일치, 관련 계정4행 존재 확인. 조회 rows_written0/changed_db=false.
- `tests/migration-ledger.test.mjs`: SQL 보완 전 누락 이력으로2건 실패(RED), 보완 후2건 통과. 실제 SQL의 기존 ID·시각·스키마·게시물·소스 상태 보존, 일부 이력만 이미 존재한 경우, 재실행 시 추가 쓰기0을 검증.
- 독립 코드 리뷰 APPROVED 후 보완 SQL을 운영에 명시 실행. 2026-09-22 07:42:08 UTC에 d1_migrations6행 추가, 이 값은 최초 적용 시각이 아닌 보완 시각. D1 실행1문장, rows_written13/changes7은 엔진 보고값이며 논리적으로 추가된 이력은6행.
- 사후 SELECT 대조: 이력28개와 SQL 파일명 전체 일치, 기존22행의 ID·이름·시각 유지, 시스템 내부 객체를 제외한 스키마69개 정의 동일, 관련 계정4행 존재 유지. `wrangler d1 migrations list --remote`: No migrations to apply. 과거 마이그레이션 SQL과 수집/판정 데이터는 재실행·수정하지 않음. 원격 결과는 Git 제외된 `.local/migration-ledger/`에 저장.
- 기존 npm test 유지, check:runtime·check:ui 추가. npm test247/247 통과. check:ui에서 여섯 화면 테마·저장/system·날짜/레이아웃, 사진 timeout/재시도/오류 복구, X/IG/YT초점,320/390px200%글자 확대 통과. 실제 모바일 기기/전체 접근성 검증은 아님.
- check:runtime은 Miniflare가 workerd.exe를 시작하며 spawn UNKNOWN으로 실패. workerd --version도 같은 오류, PowerShell 일반·승격 실행 모두 애플리케이션 제어 정책 차단을 확인. 2026-09-22 16:44 KST Windows CodeIntegrity 이벤트3033/3077, VerifiedAndReputableDesktop/0xc0e90002와 대상 실행 파일 경로가 일치. Worker/D1 검사 이전의 OS 서명 정책 차단이며 런타임 검증은 미통과·미검증으로 유지한다. 정책 변경이나 우회는 하지 않았다. 설치 패키지 버전1.20260908.1이며 실행 버전 조회는 실패했다.
- 독립 코드 리뷰 APPROVED. npm scripts는 첫 실패를 그대로 반환하며 실패한 runtime 검사를 건너뛰는 처리는 추가하지 않았다.
- 2db3022 main 푸시 성공, 연결된 Workers Builds: seoyeon-zip check-run이 동일 커밋에서 completed/success(2026-09-22 07:50:34 UTC). 이 배포 성공은 위 로컬 runtime 검사 통과를 의미하지 않는다. 기존 미커밋 Instagram 조사 기록은 이번 커밋에 포함하지 않았다.
- 배포 후 비인증 GET: 루트는307로 같은 출처의 `/feed`로 이동 후200, `/api/admin/operations`는401 유지. 최초 루트200 단정 검사 실패 후 Location을 확인해 정상 정적 자원 이동과 구분했다.

## 2026-09-22 검증 표본 모듈 분리

- `createReviewFixtures()` 반환값을 변경 전 HEAD의 표본 전체와 deepEqual 비교해 일치 확인. 첫 반환값의 비교 사진·미디어·Instagram 사유·이력 요약·이전 상태·근거 작성자를 변경한 뒤 다른 호출의 값이 원본과 동일함을 확인했다.
- `node scripts/check-review-audit.mjs` 통과: 검토 저장·중복 제출 방지·네트워크/503 재시도·409 복구·이력 필터/페이지 이동·안전한 텍스트/링크·legacy 근거·사진 대체·320/390/768/1280px·키보드 초점/터치 영역.
- `node scripts/check-ui-audit-fixes.mjs` 통과: X/Instagram/YouTube의 유지·다음 항목·빈 목록·사용자가 옮긴 초점 보존 및 X/Instagram 취소 복귀, 총14개 시나리오.
- `node scripts/check-ui-audit-fixes.mjs text` 통과: YouTube 320/390px에서 글자200% 확대 시 버튼·문서 가로 넘침 없음.
- 독립 읽기 전용 코드 리뷰 APPROVED. 제품 코드·DB·배포 설정 변경 없이 검사 표본만 분리했으며, 이번 작업은 관련 브라우저 검사만 실행했다. `git diff --check` 통과. 표본의 이메일·계정·URL은 기존 검사에서 쓰던 가상값이며 실제 수집 데이터나 비밀값을 추가하지 않았다.
- a5b20bf main 푸시 성공. 연결된 `Workers Builds: seoyeon-zip`이 동일 SHA에서 completed/success(2026-09-22 08:20:39 UTC). 기존 미커밋 Instagram 조사 기록과 `.impeccable/`은 포함하지 않았다.

## 2026-09-22 X·Instagram 검토 필터 공통화

- `review-filters.js`가 공통 필터의 query/적용 여부·선택 너비·계정 목록 갱신·추가 필터 개수·펼치기·초기화를 담당한다. 각 화면은 offset 초기화와 기존 load/reload 콜백을 제공한다. HTML의 defer 순서로 공통 모듈을 먼저 읽고, Instagram에 없는 kind 조건은 요청에 추가하지 않는다.
- `node scripts/check-review-filters.mjs`: 공통화 전 기존 UI와 공통화 후 모두 통과. X·Instagram×320/390/1280px6조합에서 날짜/미디어/계정/X종류 요청, 각 조건 변경·초기화 후 offset0, 계정 정렬/중복 제거/선택 보존, 추가 필터 개수, 펼치기 aria/hidden, 선택 글자 길이별 너비와 넘침 없음 확인. 로컬 모의 GET 응답만 사용하며 외부 요청·저장 요청 없음, 실제 스크립트/CSS 로드 오류·페이지 오류0.
- `node --test tests/access.test.mjs tests/x-review-pagination.test.mjs tests/instagram-media.test.mjs`:22/22 통과. 새 `/review-filters.js`의 비인증401·위조 토큰403과 자산/DB 접근0 확인. 공개 자산 허용 목록은 변경하지 않았다.
- `node scripts/check-day-filters.mjs`: 최초 실행은 피드의 루트 URL 새로고침에서 HTTP 오류. 기존 검사 서버가 `/`를404로 처리했으므로 실제 Worker와 같이 `feed.html`로 연결하는1줄 수정 후 통과. feed/X/Instagram×320/390/1280px 날짜 요청·초기화·피드 URL 복원·넘침/페이지 오류 없음 확인.
- `node scripts/check-review-audit.mjs` 통과: 검토 저장·네트워크/503 동일 요청 재시도·409 복구·이력·안전한 텍스트/링크·사진 대체·키보드/터치·320/390/768/1280px. `node scripts/check-ui-audit-fixes.mjs`의 X/Instagram/YouTube 판정 후 초점14시나리오 통과.
- 기존 검사 서버5곳에 공통 JS 허용 항목 추가, docs/CHECKS.md에 새 필터 검사 명령 기록. 독립 읽기 전용 리뷰 APPROVED(날짜 검사 서버 보완 포함). `git diff --check` 통과, HTML은 순서가 보장된 공통 스크립트 태그 추가만 있음을 대조했다. 변경 diff의 비밀값·개인정보 확인 완료. 실제 모바일 엔진 검증은 아니다.
- 38a973c main 푸시 성공. 연결된 `Workers Builds: seoyeon-zip`이 동일 SHA에서 completed/success(2026-09-22 08:38:02 UTC). 배포 후 비인증 GET `/review-filters.js`·`/api/admin/x`·`/api/admin/instagram`은401, `/feed`는200 확인. 운영의 인증된 관리자 화면 동작은 별도로 실행하지 않았으며 위 UI 검증은 로컬 결과다.

## 2026-09-23 출처 404 제한 재시도·복구

- 운영9/23 09:47 KST: 세 출처 enabled1/failures1/provider_http_error:404/needs_attention, revision870/866/868, lease없음 확인. 모듈화 배포 후 정상 수집6/9/11회. 해당 중단 규칙은9/9 코드부터 존재하며 모듈화에서 src·예약 설정은 변경되지 않았다.9/23 09:44 KST 공급자 직접 읽기는 세곳200,응답 변환 성공. 이 조사는 DB쓰기0.
- tests/scheduler-not-found.test.mjs 신규3개가 기존 코드에서 needs_attention!=retry로 실패한 뒤 수정 후 통과. HTTP/JSON404의30분/1시간 백오프·세번째 중단·체크포인트 보존·성공 시 예산 초기화·401/403 즉시 중단 확인. 성공 사이 다른 오류도 failures 예산을 소비하므로404만 별도3회를 보장하지는 않는다.
- 수집 관련19개 통과. 복구 SQL 테스트의 최초 비교 실패는 SQLite 반환 객체의 null prototype과 spread 객체의 prototype 차이였다. 비교용 행을 동일한 일반 객체로 변환한 뒤 전체 npm test와 동일한 tests/*.test.mjs를 Node dot reporter로 실행해 모두 통과.
- scripts/sql/resume-2026-09-23-not-found.sql은 확인된 source/revision·단발HTTP404·needs_attention·활성·lease NULL·전역 활성 조건에서만 retry/next_due_at0/revision+1을 변경한다. failures·cursor·수집 경계·원본 데이터는 유지하며 중복 실행0건,변경revision/lease/비활성/다른오류는 거부하는 로컬 검증 통과. next_due_at0은 다음 예약에서 우선 선택되도록 하는 값이다.
- 독립 리뷰 APPROVED, git diff --check 통과. Wrangler deploy --dry-run 성공276.57KiB/gzip68.19KiB. 실제 workerd 로컬 실행은 기존 OS정책 차단으로 이번에도 주장하지 않는다.

- f2a93bd main 푸시 및 동일 SHA Workers Builds completed/success(2026-09-23 00:54:47 UTC). 배포 후 검증된 복구 SQL1문장 적용, 사후 세 행 전체를 사전 값과 비교해 catchup_status/next_due_at/revision만 변경됐음을 확인했다. D1엔진 보고 changes4/rows_written6과 논리적 출처3행을 구분한다. 진행 위치·failures·오류 기록·원본은 직접 변경하지 않았다.
- 실제 Cron 저장 완료: First0806_ 09:57:16, sogeumdwarf 10:00:34, triplescosmos 10:03:13 KST. 세 출처 모두 enabled1/failures0/공개 상태ok. 응답19/20/20건에서 저장 대상19/12/1건 확인(신규 증가 건수와는 다름). 404는 해제됐고 history_window_unverified·limited/gap은 기존 과거 탐색 범위 안내로 남는다. 최종 조회 rows_written0/changed_db=false.

## 2026-09-23 X 사진 검토 완료 분류
- 재현: missing 글의 사진 판단 후 pending에 잔류하는 회귀 테스트 2개 실패를 확인한 뒤 수정했다.
- 전체 Node 테스트 254개 통과. 실제 SQLite API 테스트에서 merge/different 완료, 남은 후보, moderation, unmerge 복원, auto 결정·availability·revision 보존 및 감사 displayState를 확인했다.
- Chrome check-photo-comparison 통과: missing 글도 추가 숨기기 없이 pending에서 사라지고 숨김 탭에서 원문 상태를 확인한다. 기존 비교·확대·저장 및 1440/390/320px 점검 통과.
- 운영 DB 쓰기나 마이그레이션 없음. GitHub 자동 배포 결과는 푸시 후 확인한다.
- Wrangler dry-run 통과(276.47 KiB). 독립 읽기 전용 리뷰 APPROVED.
- 배포 a96de535f260df07c540aac17a32db38562cf74c Cloudflare success (2026-09-23T01:22:38Z). 운영 DB 읽기 전용 신규 조회 결과 all 3079 / pending 0 / visible 2951 / hidden 128로 기존 잔류 3건 정리 확인. 배포 후 /feed 200, /api/admin/x 401.

## 2026-09-23 피드 조회 반복 계산 축소
- 운영 읽기 전용 측정: X 약3080건, 검토 all 읽기58610행/49~82ms. 대표 사진 그룹 집계 대안81247행/47~50ms로 개선 근거가 없어 미적용. 최근 저장 기록82~124ms로 지속적 악화 추세는 확인하지 못했다.
- 피드 media=image 전후 각3회 실제 D1 SELECT 비교: 수정 전 합산 SQL시간 786.9214/707.749/828.816ms, 수정 후442.6255/392.1537/444.3898ms. 중앙값 약787→443ms(44% 감소), 읽기404579→206445행(49% 감소), SELECT5→3개. SQL별 시간을 합산한 수치이며 HTTP·이미지 로딩 시간과 다르다. 전후 readFeed 응답 전체 deepEqual 통과(total1672, 첫48건).
- Node SQLite 성장 표본(중복2건당 대표1개): 3000건172→98ms,6000건347→195ms, 응답 전체 동일. Cloudflare 런타임 성능 수치로 간주하지 않는다.
- 새 회귀는 실제 뷰 본문 평가 횟수202회로 RED 확인 후 최대102회로 GREEN. 전체 Node255개 통과; 기존 필터·날짜·동일날짜 양방향 페이지·누락/중복·총건수·숨김/검토/원문없음 제외·Instagram/YouTube/수동 피드 회귀 포함.
- 로컬 D1 어댑터가 SELECT 접두사만 인식해 WITH 결과를 버리는 제한을 결과 컬럼 유무 판정으로 수정했다. Windows 정책으로 workerd 로컬 실행이 차단된 기존 제한은 유지되며 새 로컬 런타임 통과 주장은 하지 않는다. 운영 읽기 전용 D1 SQL 실행으로 실제 엔진 쿼리를 확인했다.
- Wrangler dry-run 통과276.70KiB/gzip68.26KiB. 독립 읽기 전용 리뷰 APPROVED. DB 변경 없음. 배포 전 실제 HTTP3회2378/1496/2668ms(중앙값2378ms), 모두200/48건/total1672; 네트워크 변동을 포함하는 소표본이다.
- 코드1e62a5d6ee93f8f52762e5e59f5ac69a18264aa5 Cloudflare 자동 배포 success(2026-09-23T02:03:22Z). 배포 후 실제 HTTP3회1909/1272/1372ms, 중앙값2378→1372ms. 모두200/48건/total1672; 다음48건과 첫48건 중복0·총건수일치, 관리자API401 유지. 위 HTTP 측정은 소표본이며 사용자 전체 지연·이미지 로딩 개선율을 뜻하지 않는다.

## 2026-09-28 사진 터치 강제 스크롤 수정

- 재현: Chrome 390×844 터치 환경에서 사진/다음 버튼 영역이 화면 설정 버튼과 일부 겹치면 theme.js의 focusin 처리로 scrollY1081→1461이 되고 합성 click 대상이 바뀌어 사진 이동·확대가 실행되지 않았다. 배포된 theme.js와 로컬 코드 일치도 읽기 전용으로 확인했다.
- 변경: capture 단계 keydown/pointerdown으로 마지막 입력을 기록하고 키보드 입력 뒤에만 겹친 초점을 화면 안으로 이동한다. 사진 뷰어·레이아웃·Access 설정은 변경하지 않았다.
- 새 check-photo-touch-scroll.mjs는 수정 전 touch next의1461!=1081로 RED, 수정 후 touch/mouse 각각 사진 이동·확대·닫기 스크롤 유지와 키보드 초점 가시성/사진 이동5개 시나리오 GREEN. 키보드 사용 후 포인터로 바꾸는 경우도 포함한다.
- npm run check:ui 전체 통과: 여섯 화면 테마·320/390/768/1280px·저장/기기설정·신규 사진 터치·사진 지연/오류/재시도·X/Instagram/YouTube 판정 후 초점·YouTube200% 글자. JS 구문 검사와 git diff --check 통과. 독립 읽기 전용 리뷰 APPROVED.
- 실제 iPhone Safari·Galaxy·VoiceOver 검증은 미실행이며 사용자가 확인할 예정이다. 이전 조사에서 WebKit은 Windows 필수 DLL 누락으로 실행하지 못했으므로 Safari 재현/해결로 단정하지 않는다.
- 커밋·푸시 및 Cloudflare 자동 배포 결과는 아래에 별도로 기록한다.
- 배포 확인: b62b924e3e1b6e6385ce1fb3ce03037bc9155144의 Workers Builds completed/success(2026-09-28T00:27:37Z). 실제 /theme.js200 및 로컬 수정 파일과 전체 내용 일치, /feed200, 비인증 /api/admin/x401 확인. 실제 iPhone 확인은 사용자 대기.

## 2026-09-28 삼성 인터넷 테마 색상 보완

- 사용자가 사진 터치 문제 해결 및 iPhone의 기기 다크모드에서도 사이트 테마 선택 정상임을 확인했다. 남은 보고 환경은 갤럭시 삼성 인터넷이다.
- 재현: 배포된 theme.js/feed.css와 로컬 일치를 확인한 뒤 OS 다크+Chrome Auto Dark에서 light의 CSS 계산값은 밝지만 화면은 어둡게 그려짐을 확인했다. 새 스크린샷 비교 검사는 기존 코드에서 실제 픽셀 차이로 RED였다.
- 여섯 HTML의 meta color-scheme=light dark는 자체 테마 지원을 알린다. CSS의 root·날짜·폼·사진 화살표에 only light/only dark를 적용해 지원 브라우저의 자동 변환을 제한한다. HTML diff는 해당 메타 추가뿐이며 기존 초기화 JS·CSP 해시가 동일함을 확인했다.
- check-forced-dark.mjs GREEN: OS dark에서 light→dark→system→light 선택 중 강제 다크 ON/OFF 스크린샷이 일치한다. 배경·글자·날짜 입력·사진 화살표·샘플 사진을 포함하며 저장 선택으로 새로고침한 화면도 일치한다. 테마 dialog의 지연 close 이벤트가 초점을 다시 돌리는 검사 시점 문제는 이벤트 완료 후 캡처하도록 바로잡았다.
- npm run check:ui 전체 통과. check-dark-controls.mjs의 iPhone/Samsung-UA 각각 네 화면의 빈/선택/초기화 날짜·터치 대상·두 테마·화살표 검사 통과. 접근 제어15개·diff 검사 통과, 독립 리뷰 APPROVED.
- 검증 한계: 실제 Samsung Internet/iPhone 엔진은 이번에 실행하지 않았다. OS light에 CDP Auto Dark만 강제한 별도 조합은 프로젝트와 무관한 only-light 최소 페이지에서도 변환 금지를 무시했으며 해결됐다고 주장하지 않는다. 회귀의 강제 다크 범위는 사용자 보고와 같은 OS dark이다. 제조사 강제 설정이 웹 선언을 무시하는 경우까지 보장하지 않는다.
- 근거: Samsung의 자체 테마 지원 선언 설명(https://developer.samsung.com/browser/blog/en/2020/12/15/dark-mode-in-samsung-internet), Chrome의 only light 자동 변환 제외 설명(https://developer.chrome.com/blog/auto-dark-theme).
- 커밋·푸시·자동 배포 결과는 아래에 별도로 기록한다.
- 배포: 47138d072f5667ef32e22b209db0e91e816174f5 Workers Builds completed/success(2026-09-28T01:01:22Z). 실제 /feed.css200 및 로컬 전체 내용 일치, /feed200 및 color-scheme 메타 반영, 비인증 /api/admin/x401 확인. 삼성 인터넷 실기기 확인은 사용자 대기.

## 2026-09-28 삼성 브라우저 테마 도움말

- 사용자 후속 확인: 삼성 브라우저 30.0.0.67에서 ‘폰 설정 따름’ 및 ‘웹 콘텐츠에 어두운 화면 모드 강제 적용’ ON. 이전 CSS 보완으로 실기기 증상은 해결되지 않았다. 강제 적용을 끄자 밝게 표시된다고 확인했으며, 모든 기기의 기본값이 ON이라고 검증한 것은 아니다.
- 승인한 도움말을 공통 화면 설정에 추가했다. SamsungBrowser UA일 때만 접힌 details/summary로 제공하고 강제 적용 끄기·새로고침·폰 설정 따름 유지 가능을 안내한다. private 설정 상태 감지·자동 변경은 하지 않는다.
- 일회성 Playwright 확인 통과: 삼성 UA에서만 도움말 표시, iPhone/Chrome UA에는 없음. 터치와 Enter/Space 펼침·접힘, 밝게/어둡게 전환, 320/390/768/1280px 화면·200% 도움말 글자 가로 넘침 없음, Escape 후 진입 버튼 초점 복귀. 밝은 모바일·어두운 데스크톱 스크린샷 확인. 모두 Chrome에서 UA를 바꾼 검사이며 삼성 렌더러 검증은 아니다.
- node scripts/check-theme.mjs 통과: 여섯 화면 테마·날짜·반응형·저장·기기 설정·다른 탭·저장 차단·모션 감소 회귀. JS 구문 및 git diff --check 통과. 도움말의 실제 삼성 브라우저 최종 표시는 사용자 확인 전이다.
- 독립 읽기 전용 코드 리뷰 APPROVED: 검토 범위에서 Critical/Major 없음.
- 배포: bd3fe433b4366baa99f7ab726e39002c01336171 Workers Builds completed/success(2026-09-28T01:17:47Z). 실제 /theme.js·/feed.css200 및 git show의 커밋 내용과 전체 일치, /feed200, 비인증 /api/admin/x401 확인. 첫 로컬 원문 비교는 Windows CRLF와 배포 LF 차이로 실패하여 커밋 원문 기준으로 재확인했다.

## 2026-09-28 수집 상태 반복 전환 조사

- 사용자 보고 위치는 상단 ‘수집 상태’ 창. 최초 D1 조회는 Cloudflare 7403 권한 응답으로 실패했으나 같은 기존 인증으로 재조회하자 성공했다. 권한 설정 변경 없이 읽기 전용 SQL로 확인했고 rows_written=0이다.
- Cloudflare Dashboard의 실제 collection_failure 로그 확인: 9/28 02:24:55 KST WEV86_, 08:15:57 KST sogeumdwarf 모두 provider_http_error:404/status retry. FxEmbed의 최신 계정 게시물 조회 경로에서 발생한 HTTP404이며, 공급자 내부에서 404가 발생한 이유까지 확인한 것은 아니다.
- D1 runs 대조: WEV86_는 01:45:55 성공 → 02:24:55 실패 로그 → 03:21:53 성공(HTTP200). sogeumdwarf는 07:33:50 성공 → 08:15:57 실패 로그 → 09:24:51 성공(HTTP200). 두 사례에서 실제 외부 조회 실패 후 예약 재시도로 복구됐으므로 UI 표시만의 문제로 결론내리지 않는다.
- 실패 처리: 첫 재시도 기본 대기는30분이며 한 번 실패한404도 상태에 반영한다. X Cron은3분마다 한 출처를 선택하고 활성 출처15개가 실행 순서를 공유하므로30분이 지나도 즉시 재실행된다고 보장하지 않는다. 성공 시 실패 횟수와 실제 오류를 해제한다. 실패 시 저장 위치를 전진시키지 않는 기존 처리 유지.
- 9/28 11:09 KST 재확인: 활성15개 출처 중 현재 failures>0 또는 retry/needs_attention인 출처0. 동일 fetchPage/normalizePage로 두 출처를 로컬에서 각각1회 읽었을 때 HTTP200·응답20개·변환 성공. 이 확인은 DB 저장이나 수집 실행 강제 요청을 하지 않았다.
- 최근 기록: 9/26 지속 문제55건, 9/27 44건, 9/28 11시경까지27건. 이는 operations_alert_events의 problem 전환 수이며 개별 실패 요청 수가 아니다. Dashboard의24시간 검색에는 데이터량에 따른 불완전 결과 경고가 있어 검색 표시 건수를 전체 실패 건수로 확정하지 않는다.
- 조사 결론: 실제 간헐적 공급자404와 자동 복구가 상태 전환을 유발한다. 짧은 간격의 제한된 추가 확인 후 기존 백오프로 넘기는 보완을 검토할 수 있다. 이번 조사는 코드·운영 설정·DB 데이터 수정 및 배포 없이 수행했다.

## 2026-09-28 최근 7일 수집 상태 확대 조사

- D1 집계 범위: 2026-09-21 11:16:06~09-28 11:16:06 KST. 읽기 전용 조회 6개 모두 rows_written=0. 원자료와 집계는 Git 제외 경로 .local/collection-investigation/seven-day-db.json 및 seven-day-summary.json에 보관했다.
- Cloudflare Observability에서 Last 7 days/collection_failure를 오류별로 집계했다. Load more data를 실행하고 불완전 결과 경고가 사라진 최종 결과는 provider_http_error:404 123건, provider_http_error:429 43건이다. 이는 보존된 해당 로그의 건수이며 미기록 실패까지 포함한 전체 요청 실패율로 해석하지 않는다. Dashboard 조회 시각과 D1 기준 시각에는 수분 차이가 있다.
- 429 필터의 43개 로그 시각을 대조했다. 9/26 42건, 9/27 1건이며 최초 9/26 07:03:14.285, 마지막 9/27 00:39:51.961 KST다. 첫 로그는 First0806_/status retry였다. 앞선 24시간 조사에서 확인한 404 외에 요청 제한도 상태 반복에 관여한다.

| 날짜(KST) | 지속 문제 발생 | 복구 전환 | 수집 성공 기록 |
| --- | ---: | ---: | ---: |
| 9/21 11:16 이후 | 0 | 0 | 260 |
| 9/22 | 1 | 0 | 480 |
| 9/23 | 4 | 5 | 476 |
| 9/24 | 5 | 4 | 474 |
| 9/25 | 7 | 8 | 473 |
| 9/26 | 55 | 54 | 414 |
| 9/27 | 44 | 41 | 425 |
| 9/28 11:16까지 | 27 | 31 | 199 |

- 지속 문제/복구는 operations_alert_events의 전환 수로, 개별 HTTP 실패 수나 동시에 중단된 출처 수가 아니다. 수집 성공은 저장에 성공한 runs 3,201건이다. 9/26과 9/27에는 각각 활성 출처 15개 모두 문제 전환을 경험했다.
- 문제 발생 143건은 출처별 후속 복구와 모두 대응되고, 기준 시각에 미복구 사례는 없다. 가장 빈번한 출처는 tripleSnewsfeed 14회, myeongsim_ 13회, First0806_·WEV86_ 각12회다. 현재 활성15개는 모두 실패 횟수0이다.
- 문제→복구 알림 간격 중앙값은55분. 9/23 이전 정책으로 멈춰 있다가 당시 조치로 복구한3건(최장11시간40분)이 포함되므로 전부 자동 복구라고 표현하지 않는다. 9/23 10:15 이후140건은 중앙값 약55분, 최장 약2시간45분이다. 문제15분 지속·정상5분 지속 조건과5분 관측 주기를 거친 알림 간격이며 실제 장애 지속 시간과 같지 않다.
- 코드 이력 대조: 9/23 f2a93bd에서 404를 즉시 중단하지 않고 제한적으로 재시도하도록 변경했다. 급증한9/26~27에는 저장소의 수집 코드 변경이 없다. 여러 출처의404/429가 같은 기간 늘어난 점은 공통 공급자 경로의 문제를 시사하지만, 공급자 내부 장애·제한 범위·원인은 현재 로그만으로 확정할 수 없다.
- 후속 보완 방향: 404는 제한된 재확인, 429는 Retry-After 및 대기 시간 존중을 구분해 검토한다. 현재 재시도 대기는 출처별이므로 공급자 전체 요청을 함께 쉬어야 하는지도 검토 대상이다. 모든 오류를 빠르게 재시도하는 방식은 요청 제한을 악화시킬 수 있어 권장하지 않는다. 이번 확대 조사에서는 애플리케이션 코드·운영 설정·DB 변경이나 배포를 하지 않았다.

## 2026-09-28 수집 오류 안내 세분화 검증

- publicSource가 retry와 needs_attention을 구분하고 공개 가능한 reason 분류만 반환한다. 관리자 API에도 같은 요약을 제공해 두 역할에서 동일한 문구를 사용한다. 원시 오류 코드·cursor·내부 정보는 공개 요약에 포함하지 않는다. 수집 스케줄·재시도·저장 동작 변경 없음.
- 404를 계정 삭제로 단정하지 않고 게시물 목록 조회 실패로 설명한다. 자동 재시도 중에는 재시도 대기, needs_attention에는 수집 중단과 운영자 확인, 비활성에는 일시 중지를 표시한다. 과거 범위 안내는 기존 구분을 유지하고 성공 복구 시 오류 안내를 제거한다.
- RED: public-data 테스트에서 기존 attention과 예상 retry 불일치 및 새 공개 분류 누락을 확인했다. GREEN: public-data/access/probe/collection-state/collection-cycle 총30개 통과. Node SQLite 실험 기능 경고 외 실패 없음.
- check-public-admin.mjs 통과: 실제 공개 요약 함수를 통과한 오류9종·일시 중지·복구를 방문자/관리자로 확인. 자동 재시도 안내의 상태별 표시, 중지·복구 시 오류 제거, 공개 원시 오류 미노출,320px dialog 가로 넘침 없음, 기존 로그인 지연·실패·만료 처리 확인. Chrome 캡처로 두 역할의429 안내 확인. 실제 iPhone/Samsung 엔진 검증은 수행하지 않았다.
- feed.js 구문 및 diff 검사 통과. Wrangler dry-run은 샌드박스의 상위 디렉터리 접근 제한으로 첫 실패했으나 권한이 허용된 동일 명령으로 성공(277.66 KiB/gzip68.51 KiB). 독립 읽기 전용 리뷰 APPROVED(Critical/Major 없음).
- 운영 배포 확인은 아래에 별도 기록한다.
- 배포: ccba834 Workers Builds completed/success(2026-09-28T02:34:00Z). 실제 feed.js와 커밋 원문 전체 일치, 공개 collection-status200 및 reason 포함 허용 필드 확인(정상15·일시중지1), 피드200·비인증 관리자 API401 확인. 운영 오류 상태를 인위적으로 만들지 않았으며 오류 문구의 분기 검증은 로컬 fixture로 수행했다.

## 2026-09-28 수집 현황과 유튜브 범위 확대 검증

- 14:17:58 KST 운영 D1 읽기 조회: X 최근24시간 저장 성공414회, 활성15개 중14개 최근 성공/1개(S2O806)404 재시도. 유튜브 최신 검색3개 모두 오늘 성공·오류 없음, 정보 갱신14:14:59, 전체230개/표시107개/미검토0개. 최근 추가25개는 모두 과거 공식 직캠. 공식4채널 보충은 기간 완료로 비활성화된 상태. Instagram 마지막 확인14:17:50/저장10:17:54. 각 SQL rows_written=0이며 전체 누락 없음의 증거로 해석하지 않는다.
- 확인된 범위 제한: 일반 출연 영상은 활성 등록 채널 필요, 현재 등록 채널0개. Shorts·60초 미만 제외와 DB/API의 regular 전용 게시 조건이 있었다. 사용자 선택에 따라 최신 검색 범위와 검토/등록/게시를 확장했다.
- RED: 일반 짧은 출연 영상 제외, Shorts URL 거절, 신규 Shorts 미저장, 직접 등록 거절4개 재현. GREEN: 유튜브44개 및 전체 npm test261개 통과. 기존 정책 테스트는 승인된 새 범위에 맞게 수정했고 미확정 형식·권한·lease·트랜잭션·기존 판정 보존 검사는 유지한다.
- 마이그레이션 로컬 검증: 영상 전체 행·발견 경로·감사 기록 동일, foreign_key_check0, 현재 검색의 옛 cursor/lease 무효화·enabled 유지·과거 보충 보존, Shorts만 허용 확장·unknown 게시 거부. 운영 보존 비교 원자료는 Git 제외 .local/collection-investigation/youtube-before.json에 둔다.
- check-youtube.mjs: 실제 API/SQLite fixture로 Shorts 직접 등록과 일반 영상·Shorts 형식 선택, 피드 분리, 개별 검토/일괄 게시·제외·충돌·미공개 영상 거부, 중복 등록·감사·320/390/768/1280px 검사 통과. 일반 영상/Shorts 분류는 관리자 확인이며 길이로 자동 판정하지 않는다. 실제 모바일 엔진 검증은 별도다.
- Wrangler dry-run277.78 KiB/gzip68.56 KiB 성공. 독립 읽기 전용 리뷰 APPROVED. 운영 대기 마이그레이션은0029 하나임을 확인했다. 0029 적용 후 새 코드를 배포해 구 DB의 Shorts CHECK 실패 구간을 피한다.
- 참고 문서: YouTube video 리소스 https://developers.google.com/youtube/v3/docs/videos , D1 외래 키/변경 처리 https://developers.cloudflare.com/d1/sql-api/foreign-keys/ . 운영 마이그레이션·배포·실수집 결과는 아래에 별도 기록한다.
- 운영 적용: 0029 마이그레이션14개 명령 성공 후 a09fbb5 main 푸시. Workers Builds completed/success(2026-09-28T05:31:55Z). 기존 영상230개 판정/분류/형식/수동 여부/revision/생성·검토 시각, 발견 경로295개, 감사 기록230개가 적용 전후 동일하고 피드107개 유지. foreign_key_check 결과0건. 기존4개 완료 보충 소스 상태 유지 및 최신 검색3개 query/lease/cursor 변경 확인.
- 배포 HTTP 확인: 실제 feed.js가 a09fbb5 커밋 원문과 전체 일치. 유튜브 공개 피드200·107개, 비인증 유튜브 상태/검토 API401. 운영 영상에 임의 판정을 추가하지 않았다. Shorts 게시·직접 등록은 로컬 실제 API/SQLite fixture로 검증했다.
- 실제 예약 수집: 배포 후14:34:51 KST search:appearance가 새30일 검색 창의 첫 페이지를 성공 처리했고 후속 cursor를 보존했다.14:34:53에 새 후보11개 pending 저장, 기존 kept107/excluded123 유지. 새 후보에는 월간윤서연(332초), 게스트 출연(374초), Shorts 명시 영상과60초 미만7개가 포함된다. 이것은 새 범위의 첫 실제 저장 성공이며 전체 검색 완료·출연 확정·전체 유튜브 누락 없음의 증거는 아니다. 한국어/영어 두 검색 소스는 기존 한도 내 후속 예약 실행 대상이다.

## 2026-09-28 피드의 중복 수집 지연 안내 제거

- feed.js의 live/local 목록·상태 새로고침에서 출처 갱신 지연을 피드 notice에 쓰는 부분만 제거했다. 수집 상태 창의 상태·원인, 목록 조회 실패와 인증 안내는 유지한다. 수집 API·스케줄 변경 없음.
- 기존 check-public-admin.mjs를 재사용한 일회성 브라우저 검사 통과: 방문자/관리자 각12개 상태에서 피드 notice 공백, 상태 새로고침 후에도 공백, 수집 상태 설명 유지. 실제 피드503 안내가 상태 새로고침 뒤에도 보존됨을 확인했다. 기존 역할·로그인 지연/실패/만료·반응형 검증도 통과했다. feed.js 구문 및 diff 검사 통과.
- 독립 리뷰 APPROVED.02b9d3f Workers Builds completed/success(2026-09-28T05:47:49Z), 실제 feed.js 전체가 커밋과 일치. 피드200·상태200(정상14/재시도1/일시중지1)·비인증 관리자401 확인.


## 2026-09-28 유튜브 검토 버튼 크기

- youtube.css의 판정 버튼 flex-grow를0으로 바꾸고700px 이하에2열 grid를 적용했다. 공통 CSS와 일괄 적용 버튼은 변경하지 않았다.
- check-youtube.mjs 통과: 실제 API/SQLite fixture의 등록·검토·일괄 처리·충돌·감사 기록과320/390/768/1280px 화면 검사.
- 별도 Chrome 화면 측정320/390/700/701/768/1280px: 모든 판정 버튼 높이44px, 가로 넘침 없음.700px 이하2열, PC 버튼 폭76~103px.390/1280px 카드 캡처로 배치 확인. 실제 iPhone/Samsung 기기 검증은 미수행.
- Impeccable 대상 HTML 정적 검사0건, git diff --check 통과. 독립 읽기 전용 리뷰 APPROVED.
- 운영: 1f3e3bf main 푸시 후 Workers Builds completed/success(2026-09-28T07:15:50Z). 로그인된 실제 검토함을 새로고침해 버튼 flex=0 1 auto, 폭102.92/76/76/88.92px·높이44px 반영을 확인했다. 비인증 검토 API401 유지. 운영 CSS의 비인증 직접 조회는401이므로 파일 전체 일치 검증으로 보고하지 않는다.


## 2026-09-28 검토함 원문 링크 통일

- X 원문/유사 게시물·Instagram·YouTube 검토함 링크 문구를 “원문 보기”로 통일하고, YouTube 링크를 정보 영역의 판정 버튼 바로 위로 이동했다. URL·target·rel 속성 변경 없음.
- 세 JS 구문 검사 및 git diff --check 통과. 기존 check-youtube.mjs의 등록·개별 검토·일괄 처리·감사·320/390/768/1280px 검사 통과. 데스크톱 캡처에서 원문 링크가 정보 영역의 판정 버튼 위에 표시됨을 확인했다.
- 독립 리뷰 APPROVED.295d756 main 푸시 후 Workers Builds completed/success(2026-09-28T07:21:48Z). 로그인된 운영 화면에서 세 검토함의 “원문 보기” 표시를 확인했다. 유튜브 링크의 부모 review-body·다음 요소 review-buttons 및 새 탭/noopener noreferrer 속성을 확인했다. 운영 게시물의 판정은 변경하지 않았다.


## 2026-09-28 피드 더 보기 카드 재생성 개선

- 기존 check-feed-paging.mjs에 카드 객체 동일성과 기존 DOM 제거0건 검사를 추가해 수정 전 실패를 확인했다. 수정 후 더 보기에서는 추가 게시물만 render하고 기존 뷰어 destroy/전체 replaceChildren을 생략한다.
- Chrome390/1280px × 최신순/오래된순4경우 통과: 카드48→96 유지, 날짜 경계3개 중복 없음, 중복 응답 제외, 사진2/2 선택 유지, 키보드 추가 후 포커스,503 재시도, 추가0개인 마지막 페이지, 화면 밖 이미지 해제, 원문 링크, 새로고침48개 초기화. 테스트 날짜 fixture의 일자를2자리 ISO로 수정했다.
- 이 검증은 DOM/뷰어 재생성 제거의 근거이며 실제 메모리 절감량을 측정한 결과는 아니다. 전체 목록 누적은 유지된다.
- check-public-admin.mjs의 방문자/관리자·로그인 지연/실패·세션 만료·반응형 검사 통과. feed.js 구문 및 diff 검사 통과.
- 독립 리뷰 APPROVED.6351930 main 푸시 후 Workers Builds completed/success(2026-09-28T08:07:34Z). 운영 feed.js 전체가 해당 커밋과 일치, 피드/공개 상태200·비인증 관리자401 확인. 메모리 사용량 비교는 이번 수정 후 재측정하지 않았다.


## 2026-09-28 피드 이미지 유지 범위 확대

- managed IntersectionObserver rootMargin만600px→1200px로 변경했다. 기본 unmanaged 검토함 동작은 변경하지 않았다.
- check-feed-paging.mjs에 실제 스크롤 회귀 검증 추가: 사진 아래900px 위치에서 src 유지,1600px에서 해제, 복귀 후 로딩. 기존600px에서 첫 유지 검사가 실패함을 확인했고 변경 후390/1280px × 최신순/오래된순4조건 통과. 사진 선택·추가 카드 유지·포커스·실패 재시도·날짜 경계·새로고침 검증도 통과했으며 표본의 활성 이미지 src는30개 미만이었다.
- 더 넓은 범위의 이미지가 유지될 수 있어 메모리 감소를 목표로 하는 변경은 아니다. 실제 기기 체감 및 메모리 사용량은 이번 변경 후 미측정이다.
- check-photo-loading.mjs의 로딩 시간 초과·재시도·HTTP 실패/복구·전환·destroy 검사 통과. 구문/diff 검사 통과, 독립 읽기 전용 리뷰 APPROVED.
- 운영:4551dbe main 푸시 후 Workers Builds completed/success(2026-09-28T08:24:55Z). 운영 review-gallery.js HTTP200 및 커밋 원문 전체 일치 확인.


## 2026-09-29 유튜브 검색 한도 50회와 날짜 경계 대기

- 운영 조사13:32 KST: 총275개/표시128개/제외147개/미검토0개. 어제 신규45개 저장 뒤 자체 검색12회에 도달, quota_exceeded 전역 차단으로 오늘 정보 갱신과 수집도 중단. 기존 차단 해제 예정은9/29 14:59:50 KST. 조회는 rows_written0.
- 새 회귀10개가 기존 코드에서 실패한 뒤 수정 후 통과. 실제 SQLite/D1 어댑터로13~50회 허용·51회 송신 차단·동시 마지막1회·검색 대기 중 정보 갱신/채널 수집·cursor 보존·다음날 재개·겨울/여름/서머타임23/25시간 경계를 확인했다.
- 전체 Node 테스트271개 통과. 이후 관측된 이전 차단을 해제하는 조건부 SQL 검증1개 추가해 유튜브 quota11/11 통과. 다른 오류·다른 차단시각·활성 lease·새 한도 소진 시 변경0, 재실행0, 기존 영상/소스/cursor/예산 보존 확인.
- check-operations-tabs.mjs 통과: 실제 로컬 API/SQLite 기반50회 표시,4개 탭·키보드·부분 실패/복구·인증·4개 화면 폭, 요청쓰기0/페이지오류0. Wrangler4.130.0 dry-run279.35KiB/gzip68.94KiB 성공. DB 스키마와 인증·수집 범위·판정 정책은 변경하지 않았다.
- 공식 근거: https://developers.google.com/youtube/v3/determine_quota_cost . 기본 검색100회/일·태평양 자정 초기화. 사이트 자체 상한50회이며 실제 Google 프로젝트 할당량이나 키 설정을 변경하지 않음.
- 운영 차단 해제 SQL은 코드 배포 성공 후에만 실행한다. 실제 배포 및 예약 수집 재개 결과는 후속 기록한다.
- 독립 읽기 전용 코드 리뷰 APPROVED: Critical/Major 없음. 변경 diff 및 신규 파일의 비밀값·개인정보 확인, git diff --check 통과.
- 운영 배포: 코드6f1e825 main 일반 푸시, Workers Builds completed/success(2026-09-29T04:43:14Z), 활성 Worker a208b555-ab57-490a-ace5-96a6a1ac63a3 100% 확인.
- 배포 후 조건부 해제 SQL 성공(rows_written1). 13:44:04 KST blocked_until0/error NULL, 기존275개 판정과 검색3개 pages1/2/2·후속 페이지 유지 확인.
- 실제 Cron 복구:13:44:36 정보 갱신,13:44:38 한국어 검색 저장 성공.13:45:08 조회에서 source 오류NULL/pages2, 신규 pending15개, kept128/excluded147 유지, 총290개. LA9/28 예산 search1/detail2. 사후 SELECT rows_written0. 아직 나머지 두 검색의 다음 실행이나 하루50회 소진을 운영에서 강제로 시험하지 않았다.
- 배포 HTTP 확인: 비인증 /api/youtube/status 및 /api/youtube/review401, 공개 /api/feed?media=youtube200·표시128개. 기존 관리자 보호와 공개 범위 유지.


## 2026-09-29 피드 사진의 원본 비율 적용

- check-feed-photo-ratio RED:390px에서 가로2:1 사진의 프레임178×237.33으로 세로 빈 공간 재현. GREEN:390/1280px 실제 이미지 비율·가로/세로 전환·캐시된 이전 사진·날짜별 독립행·2/3열·가로 넘침0·기존 검토함 크기 유지 통과. 검증용 도형 스크린샷 두 크기 직접 확인.
- check-photo-loading, check-photo-touch-scroll 통과(로드 지연/실패/재시도·모바일 터치/마우스·키보드). check-feed-render 통과:크기 정보가 제공된 기존 표본 CLS 모바일0/데스크톱0.000221. 크기 정보가 없는 사진은 로드 후 프레임이 바뀌므로 이 CLS 수치를 일반화하지 않는다.
- 변경은 피드의 image 미디어에만 선택적으로 적용. CSS·날짜 그룹·빈칸·컬럼 수·영상/유튜브 프레임·수집/판정 데이터 변경 없음.

- 혼합 사진·영상 카드와 YouTube 카드가 기존 프레임을 유지하는 추가 회귀를 RED→GREEN으로 확인. 자동 비율은 사진 전용 게시물에 한정한다. JS 문법 검사와 Wrangler dry-run 통과(279.35KiB).
- 최종 독립 코드 리뷰 APPROVED(Critical/Major 없음).
- 운영 배포:92464a2 Workers Builds success(2026-09-29 14:56:52 KST). 새로고침 후 실제9/27 가로 사진1080×717의 프레임384×254.92, object-fit contain 확인(변경 전384×512).3열·날짜별 독립 행과 오른쪽 빈칸 유지. 실제 운영 스크린샷 직접 확인, .local/photo-ratio/live-desktop.png에 보관(커밋 제외).

## 2026-09-29 유튜브 형식 필터

- 실제 SQLite 피드 테스트: RED에서 쇼츠49개 기대에50개 반환 및 잘못된 형식 허용 확인. 필터 구현 후 기존7개+유튜브3개 총10개 통과. 검토 판정·만료 제외, KST날짜, 양방향48+1페이지, 형식 변경 커서 거부 확인.
- 실제 readFeed/SQLite를 쓰는 check-youtube-format: RED에서 하위 필터 없음 확인.390/1280px GREEN:전체53·쇼츠3·일반50, 더 보기48+2, 새로고침 복원, 다른 탭의 쿼리 제거, 오래된 응답 무시, 오류 후 새로고침, 빈 결과 초기화 검증. 사진/영상·원본 비율과 기존 날짜 배치 유지.
- 최종 관련 SQL18개·check-feed-photo-ratio·check-feed-render 통과.390/1280px 스크린샷 직접 확인, 44px 조작과 가로 넘침0. Wrangler dry-run279.75KiB 통과. 디자인 검사 기존 management-header 패딩 경고1건(이번 변경 밖), 새 경고 없음. 독립 리뷰 APPROVED.
- 운영:8bf58af Workers Builds success(2026-09-29 15:13:41 KST). 공개 API 전체143개/3페이지·쇼츠22개/1페이지·일반121개/3페이지, 각 전체 건수=고유ID수로 중복·누락 없음. 잘못된 형식400. 실제 Chrome 쇼츠22개와 일반121개·더 보기, 날짜별 빈칸 유지 확인. .local/youtube-format/live-shorts.png 화면 증거는 커밋 제외. DB마이그레이션·기존 검토 판정 변경 없음.
- 후속 UI 변경: 별도 형식 버튼행을 주 탭 오른쪽의 네이티브 드롭다운으로 교체. RED에서 combobox 없음 확인 후320/390/1280px 실제 SQL 브라우저 흐름 GREEN. 키보드 End 선택·URL/새로고침·더 보기·빠른 전환·오류 재시도·초기화 유지. 세 화면 스크린샷 확인,320px는 오른쪽 다음 줄·390/1280px는 탭 옆 배치. JS문법·Wrangler dry-run 통과.
- 드롭다운 최종 독립 리뷰 APPROVED.72fe330 Workers Builds success(2026-09-29 15:18:43 KST). Chrome 새로고침의 일반 영상 선택 복원과 드롭다운 쇼츠 선택 후22개 표시 확인. 실제 화면 .local/youtube-format/live-dropdown.png 보관(커밋 제외).

## 2026-09-29 유튜브 분류 필터

- RED:직캠 쇼츠49개 기대에 다른 분류를 포함한51개 반환, UI 분류 select 없음 확인. GREEN:기존 피드7+유튜브4=11개 SQL 테스트 통과.5종 분류, 형식 조합, 보류/만료 제외,48+1페이지, 분류 변경 커서 거부, 잘못된 값400 검증.
- check-youtube-format320/390/1280px 통과:5종 분류, 쇼츠+직캠 조합, URL·새로고침·다른 탭 복귀, 출연49개48+1페이지, 빈 조합 초기화, 형식 전환·재시도 유지. 세 화면 직접 확인:두 드롭다운44px·가로 넘침0·기존 날짜별 빈칸 유지. JS문법·Wrangler dry-run280.21KiB 통과. 디자인 검사 기존 관리모달 패딩 경고1건 외 새 경고 없음.
- 독립 리뷰에서 이전 형식 드롭다운과 수동 등록의 youtube-format ID 충돌 발견. 수동 등록 POST 실제400·DB 미저장 RED를 재현하고 피드 ID를 youtube-feed-format으로 분리. 수동 등록 분류 ID와 피드 분류 ID도 별도 유지.
- 수정 후 check-youtube 전체 통과(미리보기·실제 수동등록·검토/제외·중복 방지·감사 내역·채널·반응형), check-youtube-format320/390/1280 재통과. 최종 독립 리뷰 APPROVED. 테스트가 의도한 review_conflict409와 unavailable422 로그는 예상 오류 경로다.
- 운영:08a51d4 Workers Builds success(2026-09-29 15:29:20 KST). 조회시 전체148=직캠98+출연7+COSMO 라이브16+공식23+기타4. 전체·각 분류의 모든 페이지 고유ID수=전체건수 확인. 일반+COSMO 라이브16개·잘못된분류400, 실제 Chrome두select선택/목록/날짜별빈칸 확인. .local/youtube-format/live-category.png 화면 증거는 커밋 제외.

## 2026-09-29 모바일 유튜브 필터 통일

- RED:모바일 초기 접힘 기대에 상시 표시 확인. 공통 selects 규칙 적용 후 check-youtube-format320/390/1280 통과:접기/펼치기·aria-controls·재로딩 접힘·선택2개 뱃지·사진 탭의 기존 필터 복원·형식/분류 조합과 페이지 이동 유지. 접힘/펼침/PC 스크린샷 직접 확인.
- check-youtube 수동 등록·검토 전체 통과. JS문법·Wrangler dry-run280.21KiB 통과. 독립 리뷰 APPROVED. 기존 사진/영상과 같은 드롭다운 배경·간격·너비 규칙을 공유한다.
- 운영:e0cd7cf Workers Builds success(2026-09-29 16:46:30 KST). Chrome390×844에서 초기 드롭다운 숨김·필터 버튼 표시, 클릭 후 aria-expanded=true·두 select 표시 확인. DOM 필터행 left12/width351/height50으로 공통 모바일 행 배치 확인. 캡처 도구의 모바일 이미지 축소 표시 때문에 외형 판단은 로컬390px 원본 스크린샷으로 확인했다. 검증 후 viewport 원복.

## 2026-10-01 유튜브 예약 영상과 반복 재시도 복구

- 사전 조사: 영어 검색 결과의 예약 영상 fnusvIAChlw를 운영 미리보기로 단독 조회해 invalid_response503 재현, 일반 영상은 정상.9/30 16:04~21:39 KST 영어 검색50회·source cursor 미전진 확인. 실제 API duration 원본 값은 미확인이며 P0D는 합성 재현값이다.
- 예약/진행 중 방송과 길이0 영상을 deferred 메타데이터 및 unavailable 상태로 저장한다. 제목·출처 필터는 유지하고 정상 결과와 같은 트랜잭션에서 저장한 뒤 cursor를 전진한다. 보류 영상은 검색 없이 videos API로1시간 간격 갱신, 공개 가능한 메타데이터가 오면 available 복구. 사용자 판정·revision은 유지한다. 수동 미리보기/신규등록은 해당 상태에서 unavailable422를 반환한다.
- invalid_response/response_too_large/repeated_cursor는 해당 source만12시간 후 재시도하며 전역 차단을 추가하지 않는다. 검색50회·정보 갱신 한도 및 Access 설정 유지. DB 마이그레이션 없음.
- 기준 유튜브23개 통과. 신규 회귀 최초5개 실패 확인 후 구현으로6개 통과, 유튜브 전체64개·전체 npm test281개 통과. 이후 기존 kept 영상의 재보류/1시간 재조회와 제목 필터 보존2개 추가해 신규 파일8개 통과. 테스트는 실제 SQL을 실행하는 SQLite 어댑터와 외부 YouTube 응답 fixture를 사용하며 실제 Cloudflare runtime 실행 결과와 구분한다. Node SQLite 실험 기능 경고 및 예상 오류경로 로그가 있었다.
- Wrangler4.130.0 deploy --dry-run 성공280.76KiB/gzip69.32KiB. git diff --check 통과. 독립 읽기 전용 리뷰 APPROVED(Critical/Major 없음), 리뷰어는 테스트를 재실행하지 않았다. 새 의존성·비밀값·수집 원본 추가 없음.
- 운영 배포와 실제 문제 영상 재조회는 아래 후속 기록에서 확인한다.
- 운영:f0e47e4 main 일반 푸시 후 Workers Builds completed/success(build c5f75f66-8e0d-4190-a77e-fd2d3f11ee78) 확인. 로그인된 운영 URL 미리보기에서 문제 영상은 기존 연결/API 오류 안내 대신 '공개된 영상인지 확인해 주세요.' 표시, 일반 영상 ZrKo6cRZgjM은 제목·BlueRose·0:11 정상 표시. 신규 등록 확정 및 판정 변경 없음. 비인증 /api/youtube/review401 유지.
- 배포 후 D1 읽기:영어 source의 기존 invalid_response·cursor/pages0 유지, 검색50/50·영상364개. 수동 미리보기는 detail 예산을 사용한다. 검색 한도 초기화10/1 16:00 KST 전이므로 자동 수집 성공·cursor 전진은 아직 미확인이다. 예산 초기화나 오류 상태 강제 삭제는 하지 않았다.

## 2026-10-01 사진 전환 시 프레임 고정

- 운영 Chrome에서9/30 23:11 KST @Seowoo_0501 게시물3장을 직접 전환. 너비384px에서 첫 사진 높이578.97px,2장249.59px,3장246.77px로 바뀌며 중앙 화살표 및 카드 정보가 이동하는 것을 확인했다.
- 첫 사진에서만 자연 비율을 갱신하고, 캐시된 첫 사진에서 이미 얻은 비율을 피드 초기화가 덮어쓰지 않도록 수정했다. 이후 사진은 기존 object-fit:contain으로 전체 표시하며 첫 프레임을 유지한다. 첫 사진의 크기가 아직 없으면 기존 메타데이터/기본 비율을 사용한다.
- check-feed-photo-ratio의 고정 프레임 기대가 수정 전 실패함을 확인. 수정 후390/1280px 모두 세로→가로2장·가로→세로 및 캐시 복귀의 frame/화살표/card-meta/time 좌표·크기 불변 검사 통과. 기존 날짜 행·2/3열·넘침0·검토함·혼합 영상/YouTube 비율 유지. 캡처에서 가로 사진의 위아래 여백과 전체 표시 확인.
- check-feed-paging390/1280px × 최신순/오래된순4조건 통과. check-photo-loading의 시간 초과·재시도·HTTP 실패/복구·전환·destroy 통과. JS구문 검사 및 git diff --check 통과. 데이터/API/DB 변경 없음.
- 독립 정적 리뷰 APPROVED(Critical/Major 없음).9f634fc main 일반 푸시 후 Workers Builds completed/success. 운영 feed.js/review-gallery.js HTTP200 및 로컬 커밋 내용 전체 일치 확인.
- 운영 Chrome에서9/30 23:11 게시물1→2→3 직접 전환: 각 사진의 frame384×578.96875px, 카드 상단 기준 양쪽 화살표 y274.484375,card-meta y618.96875,time y646.46875로 동일.2장 원본680×442·3장680×437은 contain으로 위아래 여백을 두고 전체 표시. 스크린샷에서 버튼 위치 유지 확인. 모바일390px은 로컬 Chrome 검증이며 실제 휴대폰 검증과 구분한다.

## 2026-10-01 X 수집 자동 복구

- 원인: scheduler가 HTTP/JSON404에 failures<2 조건을 적용해 세 번째 실패부터 needs_attention으로 저장하고, acquireDueSource가 해당 상태를 무기한 제외한다.기존 기록의 간헐적404 후 성공 및9/30 수동 복구 사례와 대조했다.공급자 내부의404 발생 원인은 확인하지 못했다.
- 사전 운영 조회: 활성15개 중12개 정상·3개404 retry(각 failures1), 기존 중지1개.전체 next_lane은 활성 계정 latest, 중지된 archive 계정 history.이번 시점에는404 needs_attention 계정이 없어 별도 DB 상태 초기화는 하지 않는다.
- 변경: 인식된 공급자404는 영구 중단하지 않고 기존 백오프를 유지한다.기본30분→1시간→2시간→4시간→6시간이며 이후6시간 간격, 유효한 Retry-After가 있으면 기존 파서가 우선한다.예약 시각은 실행 보장이 아니며3분마다 한 출처를 선택하는 기존 순서에 따른다.최초 대기 단축·호출 루프·공급자 변경 없음.
- 이전404 중단 상태는 활성·due·lease 조건을 모두 만족할 때만 다시 확인한다.401/403·스키마 오류 등 다른 needs_attention은 계속 제외한다.수동 중지/전체 중지/실행 중 중지와 cursor·cycle boundary 보호 유지.마이그레이션 없음.
- 기준 관련25개 통과.기존 정책에서 수정한 회귀7개 중5개가 의도한 needs_attention/idle 불일치로 실패했고 구현 후 관련29개 통과.추가 history404/12시간 Retry-After/다른 출처 진행 검사를 포함해 전체 npm test288개 통과.실제 SQL을 실행하는 Node SQLite 어댑터이며 Cloudflare 운영 runtime 검증과 구분한다.노드 실험 기능 경고와 예상 실패 경로 로그가 있었다.
- 첫 Wrangler dry-run은 샌드박스의 상위 경로 읽기·로그 쓰기 권한으로 실패했다.권한을 갖춘 동일 --dry-run 재실행은 성공280.82KiB/gzip69.36KiB, 업로드/배포는 하지 않았다.
- 독립 정적 리뷰 APPROVED(Critical/Major 없음), git diff --check 통과.이 변경은 외부404 자체의 제거 또는 수집 누락 없음의 보장이 아니다.
- 운영 배포:1dc28cd main 일반 푸시, Workers Builds b6a4e30a-385a-4063-b59a-6dcd4dd7e21f completed/success(2026-10-01T08:03:12Z).새 의존성/비밀값/수집 원본 추가 및 운영 DB 직접 수정 없음.
- 후속 운영 읽기:17:03:24 KST tripleSnewsfeed scheduled 수집 stored, 응답20개/필터 일치 저장0개로 정상 처리 완료.실패 횟수0으로 복구했으며 새 게시물이 추가됐다는 의미는 아니다.활성15개 중12정상·3retry·0needs_attention, 수동 중지1개 유지.재시도3개는 S2O806/TRIPLES_FAN_FR/yeoniverse_bb의 공급자404 각1회 상태다.
- 공개 /api/collection-status200, 비로그인 /api/sources401 확인.이번 운영 표본에서3회 연속404 이후의 회복은 아직 발생하지 않아 해당 분기는 로컬 회귀 증거로 구분한다.장기 실패 빈도·복구 시간 개선은 미측정이다.

## 2026-10-01 플랫폼·종류·작성 계정 필터 — 배포 전

- 새 API4개 테스트 RED 확인 후 기존 관련28개 GREEN, 전체 npm test292/292 통과. 보완 스크립트 별도1/1 통과(판정 유지·동시 수정 건 생략·기존 공식 분류 보존).
- 새 화면 테스트는 플랫폼 선택자 부재로 RED 확인 후320/390/768/1280px GREEN. 실제 SQL로 계정 전체 목록, 플랫폼·종류 조합,48개 이후 더 보기, URL 복원, 로그인 경합/수집 상태 실패, 오래된 응답 무시, 실패 재시도, 초기화·YouTube 분리 확인.390/1280px 스크린샷 육안 확인.
- 기존 check-youtube-format 및 check-feed-paging Chrome 회귀 통과. Wrangler dry-run283.25KiB 통과.
- validate-feed-batch 로컬 workerd는 Windows spawn UNKNOWN으로 시작 실패. 로컬 런타임 통과로 간주하지 않으며 운영 D1/API 확인 예정.
- 원격 보완 미리보기27건(COSMO25·직찍2), 아직 쓰기 전. 공개/보류/제외 상태와 수집 cursor는 수정 대상 아님. 공개 계정 목록에는 피드 표시 가능한 자료의 핸들만 사용.

- 독립 코드 리뷰 APPROVED. 원격 D1 읽기 전용 비교: 사진1687건·첫48건이 기존/변경 SQL에서 동일. 새 작성 계정90개, Instagram 사진33건·플랫폼 계정57개. 주 조회 SQL 단회 기존367ms/142558행, 변경651ms/195783행; 전체 계정 목록 제공에 따른 조회 비용 증가를 확인했으며 장기 추세는 미측정. 양쪽 rows_written=0.
- 운영0030 마이그레이션 적용 성공. 변경 전 Instagram kept97/revision합103, excluded99/revision합107, manual3건.

### 운영 반영

- c0bbafb main 푸시 및 해당 커밋 Workers Builds completed/success 확인.0030 뷰 적용 후 정상 API 응답.
- 기존 Instagram27건(COSMO25·직찍2) 분류 보완 후 재실행 미리보기0건. D1 rows_written29는 Wrangler 파일 가져오기 기록을 포함하므로 게시물 변경 건수로 사용하지 않도록 스크립트 출력 이름 수정.
- Instagram 판정·revision 합은 적용 전후 kept97/103, excluded99/107로 동일. 실제 표시 사진33건은 COSMO4·직찍2·기타27. 중복 제거 및 기존 공개 판정으로 보완 대상27건과 공개 사진 분류 건수는 다름.
- 배포 API: X + 작성 계정 seowoo_0501 사진251건/작성 계정 일치, YouTube Shorts32건, 서로 다른 플랫폼/계정 조합400, 비인증 /api/sources401 확인.
- 실제 Chrome에서도 세 필터 노출·Instagram COSMO4건 및 작성 계정 chelsea_dinos_sss4건 확인. 일부 기존 Instagram CDN 사진은 미리보기 로드 실패 상태이며 이번 분류 변경으로 복구된 것으로 보고하지 않음.

- 운영390px 필터 펼침에서 플랫폼·종류 첫 줄/작성 계정 둘째 줄, 모든 컨트롤 높이44px·가로 넘침 없음 확인 후 임시 viewport 복원. 통계 출력명·Wrangler JSON 파싱 최종 독립 리뷰도 APPROVED.

## 2026-10-02 모바일 확대 감상 — 배포 전

- 기존 확대창이 viewport 전체를 사용하지 않는 RED 확인 후 새 check-photo-viewer Chrome 테스트 GREEN:320×740,390×844,844×390,1280×900,검토함 CSS390×844.
- 같은 게시물 내 사진 순서·이전/다음 경계·방향키·Escape·44px 조작부·내부/가로 넘침 없음·닫기 후 사진/스크롤/초점 복귀 확인. CDP 실제 터치 이벤트로 가로 스와이프 전환, pointercancel 후 전환 없음 확인. 실제 휴대폰의 Safari/Samsung 및 멀티터치는 미검증.
- 원본404→재시도 성공, 원본15초 초과 실패 안내, 재시도 후 키보드 초점, 열린 확대창 destroy 시 스크롤 잠금 해제, 사진/영상 혼합 목록의 사진만 전환 후 원래 인덱스 복귀 확인.
- 기존 check-photo-touch-scroll / check-feed-photo-ratio / check-photo-loading / check-photo-comparison / check-feed-paging 통과. npm test293/293, Wrangler dry-run283.25KiB 통과.320px·가로844px·1280px 결과 캡처 육안 확인.
- 새 UI 테스트 초반 스크롤 차이는 Playwright locator 자동 스크롤이어서 좌표 클릭으로 실제 사용자 입력을 분리했고, 실패 이미지 테스트는 메모리 캐시 재사용을 피하는 별도 URL을 사용했다. Chrome 터치 후 키보드 초점 유실은 구현에서 수정 후 재검증했다.
- 독립 리뷰 및 운영 배포 결과는 아래 기록 참조.

- 배포 전 독립 코드 리뷰 APPROVED. 검토자는 테스트/빌드를 재실행하지 않은 읽기 전용 검토를 수행했다.
- 운영:f87df3a main 일반 푸시 후 Workers Builds: seoyeon-zip completed/success 확인. DB 변경 없음.
- 배포된 사이트의9/30 23:11 @Seowoo_0501 게시물을 내장 브라우저390×844에서 직접 조작: 확대1/3→다음2/3, 두 번째 원본3106×2020 로드 확인. 확대창 높이844px 및 clientHeight=scrollHeight=844로 내부 스크롤 없음, 이전/다음 버튼44×44px. 화면 캡처에서 사진 전체와 고정된 조작부 확인.
- 닫기 후 해당 카드2/3·photo-frame 초점·scrollY40.799999 유지, 확대창 제거 및 html/body overflow 원복 확인. 임시 viewport 복원. 실제 휴대폰 검증 및 커스텀 핀치/두 번 탭 확대는 포함하지 않는다.

### 아이폰 하단 모서리 여백 보완

- 사용자 아이폰 캡처에서 하단 화살표가 둥근 모서리에 닿는 현상 보고. 기존 CSS는 safe-area-inset-bottom이0이면 아래8px·좌우12px만 확보한다. 기기의 실제 env 값은 직접 측정하지 못했으며, zero inset 조건의 조작부 경계 검사를 추가해 실패를 재현했다.
- 하단 최소32px 또는8px+safe inset, 좌우 최소24px 또는12px+safe inset으로 보완. 확대창 footer CSS만 변경하고 viewport 메타 설정은 유지한다.
- check-photo-viewer320×740/390×844/844×390/1280×900/검토함390×844 모두 통과. 기존 전환·터치·로딩 복구·스크롤/초점 복귀 포함.390px 캡처에서 하단 여백 육안 확인. CSS 변경에 관련된 브라우저 검증만 수행했으며 전체 서버 테스트는 재실행하지 않았다.
- 독립 읽기 전용 리뷰 APPROVED(Critical/Major 없음). 실제 아이폰에서 잘림이 사라졌는지는 사용자 기기 후속 확인이 필요하다.

## 2026-10-02 Instagram 미리보기 만료 복구

- 사전 공개 피드33개 게시물 첫 사진 HEAD:15개200/18개403. COSMO 실제 브라우저 실패 및 재시도 후 같은 실패 확인.3개 실패 주소 GET 응답403 `URL signature expired`. 동기화 last_error=null/failures0으로 새 자료 동기화와 기존 주소 만료를 구분했다.
- 전체 사진118장까지 확장한 복구 전 HEAD 점검:72장200/46장403, 영향19개 게시물. 첫 사진만 검사했을 때와 달리 DdoWuq1CQpp 내부 사진의 만료가 추가 확인됐다. 이미지 파일을 다운로드·보관하지 않고 상태 및 URL만 git-ignored 로컬 검증 기록에 저장했다.
- 원격 사전 판정 기준값209건:kept97/excluded99/pending13. x_photo_differences1건, confirmed_hash 보유 fingerprint129건. 운영 복구 후 기존 행의 status/revision/reviewed_at 및 공개 사진 순서/개수를 비교한다.
- 공식 Apify actor 공개 메타데이터의 현재 결과당 최대 tier 가격0.0027 USD 및 최소 maxTotalChargeUsd0.0027 확인.18개×0.0027=0.0486이므로 실행당0.05 한도 안에서 처리하도록 배치 크기18, 하루2회 시작으로 제한한다. 가격 변동 시 작업의 비용 한도가 우선하며 실제 요금은 실행 결과로 확인한다.
- API 계약 참고: https://docs.apify.com/api/v2/actors-runs-post 와 https://apify.com/apify/instagram-scraper/input-schema (2026-10-02 확인). D1 batch는 기존 프로젝트의 원자 저장 패턴을 따른다.
- 구현4e8c972: 신규 SQLite 회귀의 초기 RED 이후 전체 npm test309/309 통과. 이후 명시적 게시물 오류 응답의 개별 처리 회귀를 추가해 RED→GREEN, 최종 관련 Instagram6개 파일37/37(신규17개) 통과. 전체309개 실행은 마지막 부분 실패 처리 추가 전이며, 마지막 변경 후에는 관련37개를 실행했다. Node SQLite 어댑터 검증으로 실제 Cloudflare 실행과 구분한다.
- Wrangler4.130.0 dry-run301.63KiB/gzip73.73KiB 및 문법/diff 점검 통과. 실제 운영 대상 SELECT 표본18건은286.6ms/136729rows_read/0write였으며 빈 큐 조회를1시간 간격으로 제한한다.
- 독립 읽기 전용 최종 리뷰 APPROVED. 유료 시작 예약·lease·시작 불확실 차단·원자 저장·판정/revision 보존 및 중복 판정 이전을 검토했으며 테스트/빌드를 재실행하지 않았다.
- 운영0031 마이그레이션 적용 성공 후93fbc1f main 푸시·Workers Builds completed/success 확인. 비인증 /api/admin/instagram/sync401 및 공개 Instagram 사진 feed200 유지. 배포 직후 새 갱신 상태 idle/starts_today0 확인, 예약 작업의 실제 복구는 아래 후속 기록과 구분한다.
- 첫 예약 배치18건 중15건 성공,3건은 같은 사진의 rendition 변경으로 안전 검사에서 보류했다. COSMO 첫 게시물의 두 번째 사진이 실제 확대창에서1440×1919로 디코딩되는 것을 확인했다. 나머지는 원래 fingerprint 키를 보존하는 표시 주소 매핑으로 보완하며, 전체 복구로 보고하지 않는다.
- b568a61 표시 주소 매핑 보완: 기존 data/fingerprint를 유지하며 정확한(code,source_url)에만 새 URL을 표시한다. 관련45/45 및 전체317/317 테스트 통과, Wrangler dry-run302.79KiB/gzip74.07KiB. 독립 읽기 전용 리뷰 APPROVED.0032 원격 적용2commands/1.12ms 성공.
- 두 번째 기존 코드 실행은 invalid_dataset으로15건 전체 반영을 보류했다. 안전 검사를 완화하지 않고 오류 구분을 추가해 기존 실행 결과를 재조회한다. 첫 번째/두 번째 실행 합계2회 시작이며 추가 유료 실행 없이 복구를 이어간다.
- 8754edb 진단 추가: shape/count/identity/duplicate/normalize/child_media 및 error identity의 실패 조건을 구분한다. 원본 URL·오류 본문·토큰은 저장하지 않는다. 관련25개 회귀·문법/diff 통과, 독립 읽기 전용 리뷰 APPROVED. 해당 커밋 Workers Builds completed/success 확인 후 두 번째 기존 run을 waiting으로 복원했다. idle·lease 만료·당일 시작2회 조건을 검사했고 starts_today/budget_day는 보존했다.
- 두 번째 결과 재조회에서 dataset_identity:14:unrequested 확인. bfb370c는 유효한 다른 게시물 행을 구조 검증 후 제외하고 요청 코드와 정확히 일치하는 결과만 반영한다. 미응답 요청은 개별 missing_post, 기존 자료 보존. 신규3개 회귀 RED→GREEN 및 관련36/36·문법/diff 통과, 독립 읽기 전용 리뷰 APPROVED.
- 첫 번째 기존 run 재조회는18/18 성공으로 완료. 형식 변경 예외였던 DdJBUT5iPQs도 실제 브라우저 확대창에서1440×1440 이미지 로드 확인. 유료 시작2회 유지.
- bfb370c main 일반 푸시·Workers Builds completed/success 확인 후 두 번째 기존 run 재조회. 갱신 상태30개 성공/3개 개별 실패: Ddi52GuuTtT missing_post, Ddk6C55kf1h 및 DdoWuq1CQpp incomplete_media. 새 유료 시작 없이 기존 결과만 재조회했고 starts_today2 유지. 세 실패는 자동 backoff 대상으로 남았으며 전체33건 갱신 성공으로 보고하지 않는다.
- 2026-10-02T02:24:09Z 공개33개 게시물118장 HEAD:117장200/1장403. 기존 실패46장 중45장200으로 복구. 남은 DdoWuq1CQpp의 저장 순서5번째 사진만403. 기존 판정209건의 status/revision/reviewed_at, 공개 게시물/사진 개수·순서·메타데이터 변경0. 처음 보류된3개 게시물의 저장 data 변경0, 표시 주소 매핑60개 모두 원본 hash 유지. x_photo_differences1건·confirmed_hash129건 유지.
- 남은1장은 Instagram 원문을 실제 브라우저로 열고 첫 사진부터 마지막까지 확인했다. 현재 원문은6장으로 끝나며 저장 당시7장 중 해당 파일(820501425_17929181901408202_4814153552872552975_n.jpg)이 없다. 원문 수정 표시는 보이지만 삭제 시점/이유는 확인하지 않았다. 최신 주소를 얻지 못해 해당1장은 복구 불가로 남기고 기존 자료를 삭제하거나 다른 사진으로 대체하지 않았다. 원본 파일 보관은 하지 않으므로 이 기록에서 이미지 자체를 복원할 수 없다.
- 자동 갱신은 성공 후3일 주기·UTC 하루2회/배치18개/실행당0.05USD 상한을 유지한다. 이번은 최초 실행/복구 검증이며3일 후 재갱신과 장기 공급자 안정성은 아직 관찰하지 않았다.

## 2026-10-04 FxTwitter 404·429 재시도 분리

- 갱신된 사용자 지침에 따라 개발·검증·기존 환경 배포를 승인받았다.
- 목록 API의 HTTP/JSON 404는 별도 not_found_failures로 5분·15분·30분(상한) 재시도한다. 반복 오류는 경고하며 실패 응답으로 cursor·성공 시각·수집 경계를 전진하지 않는다. 기존 3분당 한 계정 스케줄을 유지한다.
- HTTP/JSON 429는 목록 조회·수동 X 수집·기존 게시물 확인이 공유하는 D1 대기로 처리한다. 유효한 Retry-After를 우선하고 없으면 15분·30분·60분(상한)을 적용한다. 차단된 호출은 실패 횟수를 추가하지 않는다.
- 쿨다운 뒤 probe는 하나만 허용하며 이전 성공 응답이 새 429 대기를 해제하지 못하도록 토큰을 검사한다. 404는 계정별 처리로 돌아가고 통신 실패는 429 횟수를 올리지 않고 60초 뒤 다시 확인한다.
- 0033_provider_retry.sql은 기존 404 횟수를 분리하고 해당 대기를 최대 마지막 시도+30분으로 줄인다. 기존 미래 429 중 가장 늦은 대기 시각을 공유 상태로 보존한다. 게시물·cursor·수집 경계·성공 시각은 보존하며 코드 배포보다 먼저 적용한다.
- Node v24.19.0에서 관련 테스트 86/86, 배포 전 전체 테스트 364/364 통과. SQLite 기반 migration·경쟁 상태·저장 롤백·권한·수동 예약·원본 확인 상태 보존을 검증했다. Wrangler 4.130.0 dry-run 로컬 번들 통과(314.50 KiB, gzip 77.22 KiB), git diff --check 통과.
- 독립 읽기 전용 최종 리뷰 APPROVED: 검토 범위에서 Critical/Major 없음. 원격 main과 작업 기반 일치 확인. 운영 배포 및 실제 동작 결과는 아래에 별도 기록한다.
- 운영 0033 적용: 2026-10-04 21:21:56 KST, D1 이력 id33. X 수집 제어를 revision1→2로 잠시 중지해 구버전의 동시 기록을 차단한 뒤 적용했다. 당시 404 상태5개 계정의 일반 failures=0·전용 횟수 이관·대기1800초를 확인했다. 공유 상태는 0/0, 신규 컬럼 존재, 미이관404 행0이었다.
- 보호 main 직접 푸시는 거부되어 우회하지 않고 PR #4로 진행했다. 코드85c59dc에 대해 필수 Release checks와 Workers Builds 2/2 통과 후 28d36617c958da1abababaabc7cf7295ed3abdcb로 병합했다.
- Cloudflare main 빌드 dba38361-117f-4990-a693-dcc4ba83d66a의 버전 ffd809a5가 운영 트래픽100%에 적용된 것을 확인했다. 이후 collection_control을 조건부 revision2→3, enabled1로 복원했다.
- 배포 후 실제 예약 수집: @sogeumdwarf 21:27:43 시도→21:27:44 저장 성공, 일반/404 실패 횟수0, 다음 예정 약5분. history_window_unverified는 기존 과거 범위 미확인 상태이며 최신 수집 성공과 구분한다. 인증된 수집 및 관리 화면도 해당 성공 시각을 표시했다.
- 운영 공개 피드 GET200, 제목 정상, 비인증 관리 API /api/admin/instagram/sync GET401 확인. 외부 제공자의 404/429 자체가 사라졌다고 판단하지 않으며 새 재시도 정책과 첫 운영 수집 성공을 확인한 범위로 보고한다.

## 2026-11-10 Instagram 수집 중단 원인과 복구

- 원인: Apify 결제 주기 10/10~11/9 UTC 사용량 $5.08(Actors $5.07)로 무료 한도 $5 초과. 콘솔에 "No new Actors will start" 표시. 예약 `wAU7AHUyZuD1IC8w2`의 마지막 호출과 전체 실행의 마지막은 10/31 09:40 KST. Worker 마지막 저장은 10/31 10:07:36 KST이며 이후 오류 없이 idle로 끝났다. 토큰·dataset 조회 오류는 관측되지 않았다.
- 비용: 10월 달력월 원시 사용량 hashtag scraper $5.56, instagram-scraper $1.44, 합계 $7.00(약 $0.226/일). 10/10부터 22일째인 10/31 도달과 일치한다. hashtag 예약만으로도 약 $0.179/일이라 31일 주기의 약 28일째 $5에 도달한다.
- 대안 검토: Creator 플랜($1/월, 6개월 선결제 $6, 1회성 $500)은 공식 페이지상 본인 Actor·Universal Actors·tools for creators만 허용하며 현재 두 Instagram Actor는 두 목록에 없다. 실제 가입 시도는 하지 않았다.
- 예약 변경(사용자 승인): `40 0 * * *` → `40 0 2-30/2 * *` UTC, 짝수일 09:40 KST. 입력 override 3개 유지. 31일이 있는 달은 30일→2일로 3일 간격이다. 계산상 월 약 $4.2이며 실측 아님.
- 코드(PR #6, 머지 e59d70d): 시작 POST의 400/401/402/403/404/429는 실행 미생성으로 보고 1시간 뒤 자동 재시도한다. Apify 공식 문서에서 402는 사용량 한도 초과, 408은 실행의 엔드포인트 시간 초과로 명시되어 408·3xx·5xx·네트워크 오류는 기존대로 차단한다. 예약된 일일 시작 횟수는 돌려주지 않아 무료 재시도도 UTC 하루 2회로 제한된다. 저장 성공이 78시간(예약 최대 간격 3일+6시간) 없으면 Instagram을 delayed로 표시해 기존 알림 경로를 사용한다.
- 검증: 신규 회귀 RED→GREEN, npm test 369/369, Wrangler dry-run 315.11KiB/gzip77.35KiB, 5xx 범위 확대 변이가 테스트로 실패함을 확인. 독립 읽기 전용 리뷰는 4xx 범위 과대와 안전장치 테스트 부족 2건을 지적했고 허용 목록·lease 유실·시작 횟수·재시도 시각·3xx 검증을 보완했다. 보완 후 재리뷰는 하지 않았다.
- 배포: PR 체크 Release checks pass, main e59d70d Workers Builds completed/success(2026-11-10T00:31:47Z). 09:32 KST 운영 API에서 Instagram 상태가 healthy→delayed로 바뀐 것으로 새 코드 동작 확인.
- 차단 해제(사용자 승인): 11/1 이후 Instagram Scraper 실행이 없음을 Apify 내역으로 확인한 뒤 D1 콘솔에서 state/last_error/run_id/lease/started_at 조건 UPDATE 1회. RETURNING 1행 idle/run_id null/next_due_at 0.
- 재개 확인: Apify 사용량 09:03 KST $0.00/$5.00, 주기 11/10~12/9 UTC, 배너 해제. 09:40 KST 예약 3건 성공 40/20/10건 $0.18, 이미지 갱신 09:37 KST 18건 $0.05, 09:51 KST 누적 $0.23. Worker 09:47:29 KST 저장, 인스타 자료 357→377건, 상태 healthy, 09:51 KST 기준 실행 3건 페이지 처리 중.
- 미해결: 이미지 갱신 실행 `9LwZfeJaqJjDIHIvP`가 `dataset_duplicate:DeZgD7nGqDu`로 18건 전체 실패(failedPosts 18, 기한 지난 게시물 28). 입력 `DeZa_SlvQFf`, `DeZa_PwvYRe`, `DeZgD7nGqDu`가 모두 같은 shortCode로 반환됐다. 해당 게시물이 함께 묶인 배치는 재시도 때도 같은 이유로 실패할 수 있어 유료 실행이 낭비되고 함께 묶인 정상 게시물도 갱신되지 않는다. 코드 변경 없음, 후속 판단 대상.
- 미확인: 이 경로에서 실제 Apify 402 응답, 11/12 이후 2일 주기 실행, 월 사용량 실측, 10/31~11/10 게시물의 보충 범위, 현재 이미지 URL의 실제 만료 건수.

## 2026-11-10 Instagram 이미지 갱신 리디렉션 행 처리

- 원인: 실행 `9LwZfeJaqJjDIHIvP`에서 입력 `DeZa_SlvQFf`, `DeZa_PwvYRe`의 행이 inputUrl은 자기 요청 그대로이고 url·shortCode는 함께 요청한 `DeZgD7nGqDu`였다. 중복 검사가 shortCode 기준이라 18건 배치 전체가 실패했다. 같은 조사에서 리디렉션 행 하나만 있으면 대상 게시물을 그 행으로 갱신하는 기존 문제도 확인했다.
- 수정: 중복은 행이 답한 요청(정확한 canonical inputUrl, 없으면 shortCode) 기준으로 판정한다. 리디렉션 행은 기존 요청 외 게시물처럼 작성자·정규화·사진 검증만 하고 무시하며, 그 요청은 missing_post 개별 실패로 남는다. 같은 요청에 대한 반복 응답은 계속 dataset_duplicate로 실패한다.
- 검증: 운영 응답 형태의 회귀 2개 RED→GREEN, npm test 371/371, Wrangler dry-run 315.26KiB/gzip77.38KiB. 중복 키를 shortCode로 되돌리는 변이와 answered===code 조건 제거 변이 모두 테스트 실패로 검출. 독립 읽기 전용 리뷰 APPROVED. 선택 제안이던 리디렉션 행의 다른 이미지 버전 검증도 반영했다.
- 남은 범위: inputUrl이 없거나 canonical이 아닌 성공 행은 이전처럼 shortCode로 대응한다. 리뷰 확인상 renew가 같은 자산 식별자만 교체하고 작성자 불일치는 배치 실패여서 Major는 아니다.
- 운영: 11/10 UTC 유료 시작 2회를 이미 사용해 실패했던 18건은 11/11 09:00 KST 이후 실행에서 새 코드로 처리된다. 운영 결과는 미확인.

## 2026-11-10 X 고정 계정 분석과 gapyeonghaus·tripleSnewsfeed 제외

- 분석(10:30~10:40 KST, 운영 D1 SELECT만 실행, 검토함 분류 쿼리와 같은 기준): 고유 게시물 3,434건, 표시 3,240건(94.4%), 숨김 194건(수동 81/원문 없음 21/사진 중복 96, 4건 겹침), 대기 0건. 검토 사유 9건은 모두 수동 숨김. 여러 계정에서 수집된 게시물 68건(2개 45/3개 16/4개 7), 사진 4,578장 중 고유 해시 4,277장.
- 제외 근거: 그 계정에서만 수집됐고 같은 사진도 다른 게시물에 없는 표시 게시물이 gapyeonghaus 5건(표시 27건의 19%), tripleSnewsfeed 11건(30건의 37%)이었다. 수동 숨김은 각각 13건, 21건이고, tripleSnewsfeed는 검토 사유 9건 중 6건에 관련됐다. gapyeonghaus 사진 중복률 81%, 두 계정은 서로 20건이 겹쳤다. TRIPLES_FAN_FR은 표시율 33%지만 고유 게시물 비율이 64%라 사용자 판단에 따라 유지.
- 변경: `src/sources.mjs`에서 두 계정 제거. 코드 목록을 유일한 기준으로 삼아 스케줄러 선택, 운영 현황 X 목록, 수집 관리 목록이 목록에 없는 `collection_state` 행을 무시한다. 운영 DB 행·게시물·발견 기록은 삭제하지 않으며 다시 추가하면 기존 진행 상태로 이어진다. 기존 운영 알림 표시는 원래 목록에 있는 키만 보여 주므로 두 계정 알림도 사라진다.
- 검증: 목록 밖 행 선택·노출 회귀 3개 RED→GREEN, 계정 수 기대값 16→14·지연 허용 2880→2520초 RED→GREEN, 스케줄러가 활성화된 제거 계정 행을 건너뛰는 검사. 필터 제거 변이는 2개 테스트로 검출. Wrangler dry-run 315.51KiB/gzip77.42KiB. 로컬 전체 실행에서 Playwright로 Chrome을 띄우는 `check-release-fixtures` 2건이 30초 시간 초과로 실패했고, 해당 파일 단독 실행은 8/8 통과했다. 이 테스트는 `src`를 불러오지 않는다. 변이 검사 복구 중 미커밋 수정이 되돌려져 직전 사본으로 복구했고 diff로 확인했다.

## 2026-11-10 GorgeouSeoyeon 고정 계정 추가

- 검토: 최근 공개 6페이지 103건(10/23~11/10)을 운영 `fetchPage`·`normalizePage`로 읽기 전용 측정했다. 로컬 요청에는 서비스 식별 정보가 담긴 User-Agent 대신 일반 값을 사용했다. 전 페이지 HTTP200, 직접 게시 102건, 이름 기준 통과 96건(94%, 하루 약 5.5건, 사진141·영상38), 검토 사유 0건. 제외 6건은 다른 멤버 단독 글 4건과 이름 없는 사진 2건이다. 운영 D1 대조 결과 같은 게시물 0건, 기존 게시물의 이 계정 언급·출처 표기 0건, 유튜브 탭에는 같은 사람의 채널 직캠 16건이 모두 표시 상태였다. 사진 해시 중복과 이미지 속 인물은 확인하지 않았다.
- 결정: 사용자 승인으로 이름 기준 계정으로 추가했다. 직접 작성 검증 계정으로 지정하면 다른 멤버 단독 글 4건이 통과하므로 지정하지 않는다.
- 변경: `src/sources.mjs`에 추가, `migrations/0034_gorgeouseoyeon_source.sql`로 비활성 행 생성, 테스트 DB 도우미에 0034 등록. 회귀 4건(계정 수 15, 지연 허용 2700초, 재시도 경로 인식·비활성 기본값·이름 기준 설정, 스케줄러 순회 포함) RED→GREEN. Wrangler dry-run 315.53KiB/gzip77.43KiB. 로컬 전체 실행에서 Playwright·프로세스 검사 2건이 시간 초과로 실패했고, 해당 2개 파일 단독 실행은 8/8 통과했다.
- 운영 DB: 대시보드 콘솔 탭이 응답하지 않아 실행 전에 중단했고, 사용자가 Wrangler에 로그인한 뒤 `wrangler d1 migrations list`로 대기 항목이 0034 하나뿐인지 확인했다. 적용 전 행 0건 확인 후 `wrangler d1 migrations apply --remote`로 적용했다. 이력 id 34(2026-11-10 02:21:07 UTC), 행 enabled=0. 기존 코드는 목록에 없는 행을 무시하므로 코드 배포 전에 적용했다.
- 배포·활성화: PR #10 Release checks pass, main f963da9 Workers Builds completed/success(02:24:53 UTC). 수집 관리 화면에서 켠 뒤 enabled=1. 02:27:45 UTC 첫 예약 수집 성공: 받은 20건, 저장 19건, 검토 0건, 오류 없음. 공개 상태 ok, 운영 현황 healthy, 계정 필터 피드 19건이 모두 GorgeouSeoyeon 작성 글. 다음 순번부터 과거 게시물 구간을 이어서 수집한다. 장기 저장량과 수동 숨김 비율은 후속 관찰 대상.

## 2026-11-10 검색·크롤러 정책과 공유 미리보기

- 변경 전 운영 실측: `/robots.txt`·`/sitemap.xml`·`/llms.txt`·없는 주소 모두 401 `access_denied`, `/` → `/feed` 307, 피드 HTML에 설명·OG·트위터 카드·canonical 없음, 서버 HTML에는 메뉴 글자만 있고 게시물은 `/api/feed`로 그린다. robots.txt 4xx는 구글 기준 제한 없음으로 처리된다.
- 변경: `validation/robots.txt`(AI 학습·답변 크롤러 16종 전체 차단, 그 외 `/api/`·`/admin` 차단), 공개 경로 목록에 `/robots.txt` 추가, `/`는 쿼리를 유지한 308로 `/feed` 이동, 피드에 사이트 안내 문구 기반 설명·OG·트위터 카드(summary)·canonical과 자체 아이콘 `app-icon-512.png`(512×512) 미리보기 이미지. 인라인 테마 스크립트와 CSP 해시는 변경하지 않았다.
- 검증: 회귀 4건 RED→GREEN(공개 경로, 308·쿼리 유지·자산/DB 미접근, robots 그룹 규칙, 미리보기 태그와 이미지 공개 경로). npm test 375/375, Wrangler dry-run 315.64KiB/gzip77.46KiB.
- 첫 PR 검사 실패: `Release checks`의 `Feed: preload`가 `/`로 접속하다 리디렉션 차단으로 `ERR_FAILED`. 검사 대역은 `/`에서 피드를 바로 제공해 운영(원래도 `/feed`로 이동)과 달랐다. Worker를 거쳐 `/`에 접속하는 `check-feed-preload.mjs`·`check-theme-first-paint.mjs`를 `/feed`로 바꾸고 대역이 Cloudflare처럼 `/feed`를 `feed.html`로 연결하게 했다. 두 검사는 release 가드에서 로컬 통과. `check-operations.mjs`는 HTML을 자체 서버로 제공해 영향이 없다.
- 배포: 보완 커밋 0ad9833의 Release checks success(03:13:06 UTC), main b13279e Workers Builds success(03:14:50 UTC). 운영 확인: `/`·`/?media=video` 308 → `/feed`(쿼리 유지), `/robots.txt` 200 text/plain, `/feed` 200에 설명·OG·트위터 카드·canonical 포함, `/app-icon-512.png` 200, 없는 주소와 `/api/admin/x`는 기존대로 401. 링크 미리보기 서비스의 캐시 갱신과 검색 콘솔 등록은 확인하지 않았다.

## 2026-11-10 구글 서치 콘솔 소유 확인 파일

- 사용자가 URL 접두어 속성 `https://seoyeon-zip.seoyeon-archive.workers.dev/`의 HTML 파일 확인 방식을 선택했다. 받은 `googleda7ef8c89123f1b6.html`(53바이트, 끝 줄바꿈 없음)을 바이트 그대로 `validation/`에 추가하고 공개 경로 목록에 넣었다.
- Cloudflare 정적 파일은 `*.html` 요청을 확장자 없는 주소로 307 이동시키므로, Worker가 이 파일만 확장자 없는 자산 경로로 요청해 이동 없이 200으로 제공한다. 회귀 2건 RED→GREEN, npm test 376/376. 로컬 `wrangler dev`(실제 자산 처리)에서 해당 주소 200·내용 일치, 비교용 `/feed.html`은 307을 확인했다. 확인 상태 유지를 위해 파일을 삭제하지 않는다.
- 운영: PR #14 main 66a1483 Workers Builds success(04:11:14 UTC). 운영 주소 200·이동 없음·53바이트 일치 확인. 사용자가 서치 콘솔에서 소유권 확인과 `/feed` 색인 생성 요청 접수를 확인했다(사용자 보고). 실제 색인 반영 시점은 미확인.

- 2026-11-16 운영 현황 신호 정리: fix/ops-signal-noise, 기준 0ee616b. X 공급자의 단발 404(연속 2회 미만, 실패 0, 이전 성공 있음)는 정상으로 표시하고 연속 2회째부터 재시도 대기로 올림. 지연 판정은 그대로 우선. Instagram의 apify_http_401/403은 처리 지연 대신 확인 필요로 표시하고 요약에 "Apify 토큰 확인 필요"를 노출. 배경: 11-12~11-16 Apify 토큰 거부(401)로 Instagram 저장 중단, 토큰 재생성·시크릿 교체 후 11-16 03:57 UTC 복구 확인. 기존 토큰이 무효화된 이유는 미확인. 로컬 npm test 378개 통과. 운영 화면 반영은 배포 후 확인.
- 2026-11-16 다음 사진 미리 받기: perf/preload-next-photo, 기준 0223c7d. 배경: 사진을 넘길 때마다 그 시점에 pbs.twimg.com으로 새 요청이 나가 장당 약 0.2~0.4초(데스크톱 측정, 카드용 small 약 48KB·확대용 orig 약 700KB)가 걸림. Worker는 이미지 전송에 관여하지 않으며 24시간 지표는 호출 약 2천 건·CPU 8ms·오류 2건으로 과부하 아님. 변경: 카드 사진이 뜨면 다음 사진 1장을, 확대 화면에서 사진이 뜨면 다음 원본 1장을 미리 요청. 화질·원본 주소 변경 없음. 로컬 check-photo-loading/viewer/touch-scroll/feed-photo-ratio 통과. 운영 체감은 배포 후 확인.
- 2026-11-16 Instagram 이미지 갱신 집계 쿼리 축소: perf/instagram-refresh-count, 기준 e16add1. 배경: D1 24시간 지표에서 이 집계 쿼리가 301회 실행·5,154만 행(전체 7,200만의 약 70%)·중앙값 267ms. 공개 판정을 통합 뷰 managed_feed_posts 대신 instagram_feed_posts로 조회(ig: 접두 id는 이 뷰에서만 나옴: X는 숫자 id, 직접 등록은 manual:, YouTube는 yt:). 스케줄러의 같은 조건도 함께 변경. 운영 D1 콘솔 읽기 전용 비교: 결과 동일(total 48, failed 6, overdue 48, next_due_at 일치), 쿼리 시간 327ms→74ms. 읽은 행 수는 콘솔에 표시되지 않아 배포 후 지표로 확인 필요. 로컬 npm test 378개 통과.
- 2026-11-16 Smart Placement 시험: perf/smart-placement, 기준 a1124dd. 배경: 이 회선에서 workers.dev가 싱가포르(SIN)로 연결(왕복 약 195ms, cloudflare.com은 ICN 14ms). D1은 APAC, 쿼리 중앙값 0.14ms. 적용 전 재사용 연결 기준 응답: /api/feed 0.63~0.91초(중앙 약 0.72), /feed 약 0.25, /feed.css 약 0.23, /api/collection-status 약 0.29. 적용 후 수치는 아래에 기록.
- 2026-11-17 Smart Placement 결과와 되돌리기: perf/revert-smart-placement, 기준 1ac9f94. 적용 직후(11-16)는 cf-placement 헤더 없음, /api/feed 0.67~0.99초. 11-17 08:48 KST에는 `cf-placement: remote-HKG`로 판정이 났고 접속 지점은 그대로 SIN. 같은 방식(재사용 연결, 응답 시작 시간, 10회)으로 /api/feed 0.64~0.77초(중앙 약 0.69), /feed 0.28~0.29, /feed.css 0.25~0.26, /api/collection-status 0.25~0.31. 적용 전(0.63~0.91, 중앙 약 0.72)과 측정 오차 범위라 개선으로 보지 않고 설정을 제거했다. 원인 추정 근거: `wrangler d1 insights`(24시간)에서 필터 없는 피드 쿼리가 평균 361ms·평균 19.4만 행으로, /api/feed의 지연은 DB 왕복 거리가 아니라 쿼리 실행 시간이 대부분이다. 피드 쿼리 자체의 축소는 하지 않았다(후속 판단 대상).
- 2026-11-17 Instagram 이미지 갱신 집계 쿼리 읽기량 확인(08:50 KST, `wrangler d1 insights --timePeriod 1d`, 읽기 전용): 이전 쿼리(managed_feed_posts) 80회·평균 171,317행·평균 295ms, 새 쿼리(instagram_feed_posts) 237회·평균 46,599행·평균 94ms. 실행당 읽은 행 약 73% 감소. 조회 구간에 배포 전후가 섞여 있어 하루 합계는 실측이 아니며, 하루 301회 기준 계산값은 약 5,154만 → 약 1,400만 행이다. 새 쿼리는 여전히 읽기량 2위(24시간 1,104만 행)다.
- 2026-11-17 Smart Placement 제거 배포: PR #21 Release checks·Workers Builds 통과 후 main c3e0bc7 병합. main Workers Builds success(11-16 23:54:13 UTC), Release checks success(23:55:55 UTC). 배포 후 /api/feed 200, cf-placement 헤더 없음 확인.
- 2026-11-17 Instagram 이미지 갱신 재개 확인(운영 D1 SELECT만 실행): 09:00 KST 전에는 idle·last_error daily_budget·starts_today 2·기한 지난 게시물 48/48. 09:02:58 KST 새 토큰으로 실행 `QQIVbupEqa7z7C7Yu` 시작(18건, 인증 오류 없음), 09:07:59 KST 완료. 12건 갱신, 6건 실패로 partial_refresh. 실패 6건(incomplete_media 2, missing_post 3, provider_post_error 1)은 실행 전과 같은 건수·사유다. 남은 기한 초과 30건, 다음 실행 09:12:59 KST 예정(UTC 하루 2회 한도 중 1회 사용). 두 번째 실행 결과와 Apify 비용은 미확인. 실패 6건이 매 실행에 다시 포함되는지와 처리 방침은 후속 판단 대상.
- 2026-11-17 Instagram 이미지 갱신 영구 실패 6건 처리: fix/instagram-refresh-permanent-failures, 기준 1a47604. 원인(실행 `QQIVbupEqa7z7C7Yu`의 Apify 로그·결과 표와 운영 D1 SELECT 대조): `DcoVgfvlCDt`는 not_found(콘텐츠 없음), `DeZa_PwvYRe`·`DeZa_SlvQFf`는 17장 묶음 `DeZgD7nGqDu`의 낱장 주소, `Ddi52GuuTtT`는 DB에 없는 8장 묶음 `Ddi6S0Uj_Zk`의 낱장 주소, `Ddk6C55kf1h`는 저장 9장·현재 7장, `DdoWuq1CQpp`는 저장 7장·현재 6장. 실패 횟수 11~30회로 매일 유료 실행에 다시 포함되고 있었다. 변경: (1) 요청한 주소에 다른 게시물이 답하면 `redirected_post`, (2) not_found가 연속 3회 실패 뒤에도 이어지면 `post_unavailable`로 기록하고 둘 다 30일 뒤에만 다시 확인한다(완전 제외가 아니라 월 1회 재확인). (3) `incomplete_media`가 연속 3회 이상이고 응답의 모든 사진이 저장된 사진의 부분집합이면 게시물에 없는 사진을 저장 목록(images·media)과 표시용 대체 주소에서 제거하고 성공 처리한다. 지문 기록은 지우지 않는다. 운영 현황은 두 사유를 갱신 실패에서 빼고 "게시물 확인 필요" 건수로 따로 보여 주며 알림 판정에는 넣지 않는다. 검증: 신규 회귀 4건과 기존 리디렉션 기대값 1건 RED→GREEN, npm test 382/382, Wrangler dry-run 성공. 변이 검사와 독립 리뷰는 하지 않았다. 운영 반영은 6건의 다음 예정(11-18 09:08 KST 이후) 실행에서 확인 필요.
- 2026-11-17 영구 실패 6건 처리 배포와 게시물 정리: PR #23 Release checks·Workers Builds 통과 후 main 0040b04 병합, main Workers Builds success(00:30:44 UTC)·Release checks success(00:31:39 UTC). 인스타 검토함에서 사용자 승인으로 4건 처리(운영 D1 SELECT로 상태 확인). `DeZa_PwvYRe`·`DeZa_SlvQFf`: 사진 파일명이 묶음 `DeZgD7nGqDu`의 3번째·5번째와 일치해 "같은 사진"으로 제외, 본체는 표시 유지. `DcoVgfvlCDt`: "원문 삭제"로 제외. `Ddi52GuuTtT`: 묶음 본체 `Ddi6S0Uj_Zk`를 직접 등록(Apify run `AdPyAv1KpHZueBQei`, 상한 $0.05, 실제 비용 미확인)해 `manual:ig:Ddi6S0Uj_Zk`가 사진 8장으로 공개 피드에 들어가고 낱장 사진이 본체에 포함된 것을 확인한 뒤 낱장을 "같은 사진"으로 제외. 처리 후 표시 중인 갱신 실패 게시물은 2건(`Ddk6C55kf1h`, `DdoWuq1CQpp`)이며, 새 코드의 사진 제거는 다음 예정(11-18 09:08 KST 이후) 실행에서 확인 필요. 직접 등록 게시물의 이미지 주소가 만료 뒤 갱신되는지는 확인하지 않았다.
- 2026-11-17 X·Instagram 사진 중복 측정(읽기 전용): 표시 중인 인스타 사진 194장(게시물 44건)을 현재 주소로 내려받아 X 사진 4,954장의 dhash와 비교. 85장은 403(만료)으로 측정 불가. 내려받은 109장 중 17장(게시물 5건: chelsea_dinos_sss 3건, natasha.bts.plave 1건, lemon_zzung 1건)이 X 사진과 같은 사진임을 비교 이미지로 육안 확인. 같은 바이트 일치는 0건이라 기존 "해시가 같으면 인스타 사진 제외" 규칙은 한 건도 동작하지 않았다. 원본 크기 그대로 X와 같은 방식(9×8 밝기)으로 계산하면 실제 중복 17장의 거리 분포 0~6·8·11 중 5 이하 14장, 가장 가까운 다른 사진은 거리 11. heic 확장자 주소도 실제로는 JPEG로 내려왔고 webp는 4장. 서명된 주소는 크기 변경 요청이 403이라 원본을 그대로 디코딩해야 한다(로컬 Node 중앙값 약 135ms/메가픽셀).
- 2026-11-17 X·Instagram 사진 중복 자동 숨김: feat/instagram-x-photo-dedup, 기준 04bf60f. 사용자 결정: 겹치면 인스타 쪽을 숨긴다(사진 단위, 모든 사진이 겹치면 게시물이 피드에서 빠짐). 변경: (1) X 유지 작업(1-59/3 cron)이 새로 해시할 사진이 없을 때 표시 중인 인스타 사진 1장을 표시용 대체 주소 우선으로 받아 dhash를 계산하고, 비율 2% 이내·거리 5 이하인 가장 가까운 X 사진의 해시를 confirmed_hash에, 근거를 candidate_metadata_json(origin instagram_auto_match)에 저장. (2) X 사진이 나중에 들어오면 아직 매칭되지 않은 인스타 사진과도 비교. (3) 인스타 사진은 X 검토 후보(near_url)로 쓰지 않고, X끼리 기준 4는 그대로. (4) 마이그레이션 0035에서 instagram_photo_rows가 자동 매칭 행만 confirmed_hash로 비교하고 그 외 행은 기존처럼 파일 해시로 비교. (5) 3메가픽셀 초과·디코딩 실패는 다시 시도하지 않고, HTTP 실패(만료 등)는 하루 뒤 재시도. 디코딩 전에 처리 중 표시를 남겨 CPU 초과로 끊겨도 같은 사진을 반복하지 않는다. (6) Worker cpu_ms 1000→3000. 운영 D1에서 새 뷰 본문과 기존 뷰를 읽기 전용 비교: 327행 동일, 차이 0. 검증: 신규 테스트 5건 RED→GREEN(재인코딩 사본 숨김과 다른 사진 유지, X가 나중에 들어온 경우, 만료 재시도·대형·webp, 대체 주소와 처리 중 표시, 자동 매칭 외 confirmed_hash는 기존 동작 유지), 첫 구현에서 기존 대체 주소 테스트 2건이 깨져 비교 키를 자동 매칭 행으로 한정, npm test 387/387. 미확인: Workers 실제 CPU 사용량, 3메가픽셀 초과로 빠지는 실제 중복(측정 표본에서 1장), 자동 숨김 되돌리기 화면 없음(X 검토함의 unmerge 경로는 인스타 행을 다루지 않음).
- 2026-11-17 X·Instagram 중복 숨김 배포: 마이그레이션 대기 목록이 0035 하나인 것을 확인하고 코드 배포 전에 `wrangler d1 migrations apply --remote`로 적용(id 35, 04:45:25 UTC). 기존 코드에서는 자동 매칭 행이 없어 결과가 같으므로 이 순서가 호환된다. 적용 후 instagram_photo_rows 327행, /api/feed 200. PR #25 Release checks·Workers Builds 통과 후 main 12b6573, Workers Builds success(04:47:38 UTC)·Release checks success(04:48:54 UTC). 배포 후 05:01~05:13 UTC 유지 작업 5회는 모두 ok(CPU 7~25ms)이며 매회 인스타 사진 1장을 시도했고 모두 만료 주소(403)라 perceptual_retry(하루 뒤 재시도)로 기록됐다. 비교 대기 188장 중 79장이 만료이고 앞쪽 72장이 연속 만료라 첫 실제 디코딩은 약 3.6시간 뒤, 첫 한 바퀴는 약 9시간 걸린다. 실제 디코딩 시 CPU 사용량과 첫 자동 숨김은 미확인.
- 2026-11-17 Instagram 중복 비교 보완: feat/instagram-dedup-images, 기준 3b73b5b. 정정: 배포한 규칙(원본 크기·3메가픽셀 상한)을 측정 표본에 그대로 적용하면 실제 중복 17장 중 숨겨지는 것은 13장이다. 3장(거리 6·6·8)은 기준 밖이고, 1장(거리 3)은 5.6메가픽셀이라 건너뛴다. 앞 기록의 "5 이하 14장"은 크기 상한을 빼고 센 값이다. 추가 측정(읽기 전용): (1) 주소의 만료 시각 `oe`(16진수 초)가 지난 85장은 모두 403, 남은 109장은 모두 200. (2) 받을 수 있는 109장 중 23장(21%)은 비교 불가였다. 3메가픽셀 초과 19장(최대 12.7), webp 4장. jpeg-js 0.4.4는 메가픽셀당 약 14MB를 할당하고 로컬 디코딩은 2.76MP 350~470ms·6.9MP 약 3초·12.7MP 약 4.1초라, Worker 메모리 128MB·CPU 한도 안에서 상한을 크게 올릴 수 없다. (3) X `small`과 같은 680px로 줄여(sharp 축소로 근사) 계산하면 실제 중복 17장 중 16장이 5 이하(나머지 1장 7), 중복이 아닌 92장 중 가장 가까운 사진은 9. 기준 5는 유지했다. 사용자 결정에 따라 변경: (1) 만료 시각이 지난 주소는 받지 않고 건너뛴다. 이미지 갱신이 새 주소나 표시용 대체 주소를 주면 다시 대상이 된다. (2) Images 바인딩(`IMAGES`)으로 인스타 사진을 680px 안으로 줄인 JPEG로 받아 디코딩한다(1메가픽셀·32MB 상한, X 쪽과 같다). 변환 실패(월 무료 한도 초과 등)는 하루 뒤 재시도하고 원인을 로그(`instagram_image_transform`)에 남긴다. (3) 디코딩이 작아져 cpu_ms를 1000으로 되돌렸다. 비용: Images 무료 플랜은 월 5,000건 무료(넘으면 오류, 과금 없음), 유료 플랜은 5,000건 초과분 1,000건당 $0.50. 갱신된 주소는 비교 결과를 옮겨 받으므로 변환은 새 사진마다 한 번이다. 검증: 축소하는 가짜 바인딩으로 테스트를 바꿨다(5메가픽셀 사진 비교, 변환 옵션, 변환 실패 재시도, 해석 불가 결과는 최종 실패). 만료 주소를 건너뛰는 신규 테스트 1건을 추가했다. npm test 388/388, Wrangler dry-run에서 env.IMAGES 바인딩 확인. 미확인: 계정의 Images 사용 가능 여부와 플랜, Cloudflare 축소 결과의 실제 거리, 운영 CPU.
- 2026-11-17 Instagram 중복 비교 보완 배포: PR #27 Release checks·Workers Builds 통과 후 main db4cd57, Workers Builds success(07:02:16 UTC)·Release checks success(07:03:09 UTC). 마이그레이션 없음. 배포 후 07:04·07:07·07:10 UTC 유지 작업 3회 모두 ok, CPU 119·121·101ms(이전 403 시도 실행은 7~25ms). `instagram_image_transform` 실패 로그는 없었고, 매회 인스타 사진 1장이 Images 바인딩으로 줄어 비교됐다(680×451 2장, 510×680 1장, X 사진과 일치 없음). 계정에서 Images 바인딩이 동작함을 확인했다. 비교 대기 190장 중 주소가 유효한 105장을 차례로 처리하고 만료 85장은 받지 않는다. 측정 때 확인한 실제 중복 게시물 5건의 사진 19장은 모두 유효 주소라 이번 바퀴에 포함된다. 첫 한 바퀴는 약 5.3시간(12:30 UTC쯤) 예상. 미확인: 첫 자동 숨김, Cloudflare 축소 결과의 실제 거리, Images 사용량·플랜.
- 2026-11-18 Instagram 중복 비교 첫 바퀴 결과(운영 D1 SELECT만 실행, 08:50~09:10 KST): 표시 중인 인스타 사진 194장 중 비교 완료 107장(X와 일치 15, 불일치 92), 비교 실패(perceptual_failed) 2장, 주소 만료로 대기 85장(하루 뒤 재시도 39·대기 46). 마지막 일치 기록 12:40 UTC. 자동 숨김 15장은 게시물 5건(Dc2Rd1HliTc 2/4, Dc4jDKGErGo 3/4, DcGd5w9s96H 1/1, DcZxgyCknAy 3/4, DcewHKBkk-v 6/6)이고, 인스타 사진과 X 사진을 나란히 붙인 비교 이미지에서 15장 모두 같은 사진임을 육안 확인했다(이미지는 커밋하지 않음). 공개 /api/feed?source=instagram 172건을 cursor로 끝까지 읽어 DcGd5w9s96H·DcewHKBkk-v는 피드에서 빠지고 Dc2Rd1HliTc 2장·DcZxgyCknAy 1장만 남은 것을 확인했다. Cloudflare 축소 결과의 실제 거리: 일치 15장 0~5, 측정 때 찾은 실제 중복 17장 중 2장(Dc2Rd1HliTc#3, Dc4jDKGErGo#1)은 거리 7로 기준 5 밖이라 표시 중, 중복이 아닌 비교 사진 중 X와 가장 가까운 거리는 11. 비교 실패 2장(DdyorjWAVwC#6·#7)은 지금 표시용 대체 주소가 정상 JPEG(200)를 주지만 디코딩 오류 내용을 기록하지 않아 원인을 확인하지 못했다. 측정 때 X와 거리 17~18이라 중복 누락은 없다.
- 2026-11-18 숨긴 X 게시물과의 일치 수정: fix/instagram-dedup-visible-x, 기준 7c0d323. 원인(운영 D1 SELECT): Dc4jDKGErGo#0이 거리 4로 같은 X 사진 2장과 동률이었고, 비교 대상이 모든 X 사진이라 먼저 읽힌 S2O806 게시물(x:2093703899299651827, 수동 숨김 decision=hidden)의 사진 해시를 기록했다. 피드는 보이는 X 게시물(x_photo_rows)과 겹칠 때만 인스타 사진을 숨기므로 이 사진은 계속 표시됐다(Dc4jDKGErGo가 1장이 아니라 2장 표시). 같은 거리의 tripleSnewsfeed 게시물(x:2093711152341508426, 표시 중) 사진과 일치했어야 한다. 변경: (1) 인스타 사진 비교 대상을 x_eligible 게시물의 X 사진으로 한정한다(x_photo_rows와 같은 게시물 기준). (2) X 사진이 나중에 들어와 대기 중인 인스타 사진과 일치하면, 그 X 사진이 x_eligible 게시물에 있을 때만 숨긴다. 운영 D1에서 새 비교 쿼리는 4,792행(숨김·삭제 게시물의 X 사진 189장 제외), 읽기 18,799행·39ms(이전 8,494행·23ms)이며 인스타 사진 1장 비교마다 1회 실행된다. 검증: 신규 회귀 2건(동률일 때 숨긴 게시물 대신 보이는 게시물과 일치·피드에서 빠짐, 숨긴 게시물로 들어온 X 사진은 대기 사진과 일치하지 않음) RED→GREEN, npm test 390/390, Wrangler dry-run 322.63KiB/gzip79.07KiB·env.IMAGES 확인. 남은 한계: 일치 뒤 X 게시물이 숨겨지면 인스타 사진은 다시 표시되고 다른 X 사본과 재비교하지 않는다. 이미 잘못 기록된 Dc4jDKGErGo#0은 배포 뒤 비교 값을 지워 다시 비교해야 한다.
- 2026-11-18 숨긴 X 게시물과의 일치 수정 배포: PR #29 Release checks·Workers Builds 통과 후 main 0fa75db, Workers Builds success(00:10:06 UTC)·Release checks success(00:11:38 UTC), 활성 버전 7016d423(00:09:59 UTC 생성). 잘못 기록된 Dc4jDKGErGo#0 1행만 조건부 UPDATE(url·기존 confirmed_hash·origin instagram_auto_match 일치)로 비교 값(dhash·크기·confirmed_hash·근거)을 지웠고 재조회로 비워진 것을 확인했다. 같은 조건(자동 일치인데 보이는 X 사진 해시가 없음)의 다른 행은 0건. 이 사진은 오늘 이미지 갱신으로 주소가 살아난 37장 뒤에 비교되므로 재비교 결과는 미확인.
- 2026-11-18 s1ham806 갱신 영구 실패 2건 확인: 09:02:58 KST 실행은 두 게시물의 예정 시각(09:07:59) 전에 시작해 포함하지 않았고, 이어진 두 번째 실행(YNJHo9fh00G7PuSc8)이 09:22:58 KST에 성공했다. Ddk6C55kf1h는 사진 9→7장, DdoWuq1CQpp는 7→6장(images·media 모두)으로 줄었고 failures 0, 다음 예정 11-21 09:22 KST. 공개 피드에서 7장·6장이 표시되고 모든 사진 주소가 HTTP 200. mediaCount는 9·7로 남지만 화면에서 쓰지 않는다(관리자 내보내기에만 포함).
- 2026-11-18 Instagram 자동 숨김 기준 5→7: feat/instagram-dedup-threshold-7, 기준 0fa75db. 사용자가 거리 7인 2장(Dc2Rd1HliTc#3, Dc4jDKGErGo#1)을 X 사진과 같은 사진으로 확인하고 결정했다. 근거: 운영 Cloudflare 축소 결과에서 실제 중복 17장은 거리 0~5와 7, 중복이 아닌 비교 사진 중 가장 가까운 거리는 11. 표본은 비교 완료 107장이다. X끼리 검토 기준 4는 그대로. 검증: 기존 근거 기대값(threshold 7) 갱신, npm test 390/390. 이미 비교가 끝난 사진은 다시 비교하지 않으므로, 배포 뒤 거리 7 이하인데 일치하지 않은 행만 비교 값을 지워 다시 비교하게 한다.
- 2026-11-18 자동 숨김 기준 7 배포와 재비교 확인: PR #30 Release checks·Workers Builds 통과 후 main 4580d02, Workers Builds success(00:40:18 UTC)·Release checks success(00:41:27 UTC), 활성 버전 bdc3e51c(00:40:11 UTC 생성). 거리 7 이하인데 일치하지 않은 행은 Dc2Rd1HliTc#3 1건이라 조건부 UPDATE(url·confirmed_hash 없음·기존 dhash 일치)로 비교 값을 지웠다(1행). Dc4jDKGErGo#1은 유일한 X 사본(HQ5enWAXsAIyG8r)이 숨긴 게시물(x:2093714929924604185)에 있어 그대로 표시한다(필요하면 Instagram 검토에서 직접 숨김). 재비교 결과(16:37 KST 조회): Dc2Rd1HliTc#3은 거리 7로 triplescosmos(x:2024402827175743966)의 HBfw5q4aYAAXG_p와, Dc4jDKGErGo#0은 거리 4로 tripleSnewsfeed(x:2093711152341508426)의 HQ5bL51X0AAudHN와 일치(threshold 7). 두 X 게시물 모두 x_eligible. 공개 피드(/api/feed?source=instagram, 4페이지 HTTP 200)에서 두 게시물 모두 사진 1장만 남았다. 배포 뒤 다른 자동 일치는 DcGd5w9s96H#0 1건(거리 0, S2O806 x:2088634954620289367의 HPxSasmaQAA37BG, x_eligible)으로 기준 5에서도 일치했을 사진이다. 지연 원인: 오늘 이미지 갱신으로 주소가 바뀐 사진의 해시 계산이 비교보다 먼저 처리되어, 두 사진 차례가 예상(11:30 KST)보다 5시간 늦었다. 미확인: 11-17 13:58~16:01 KST에 연속으로 난 비교 실패 41건(perceptual_retry)의 원인. 24시간 뒤 자동 재시도 대상이며 결과는 아직 확인하지 않았다.
- 2026-11-19 11-17 비교 실패 41건 원인과 재시도 결과(읽기 전용, 08:40 KST 운영 D1 조회): 원인은 첫 배포(main 12b6573, Workers Builds 04:47 UTC)의 비교가 만료 주소를 거르지 않아 Instagram 403을 받은 것이다. 실패 구간 04:58~07:01 UTC는 첫 배포부터 만료 주소 건너뛰기 배포(main db4cd57, 07:02 UTC) 직전까지와 일치하고, 이 버전은 `image_http_` 오류만 perceptual_retry로 기록했다. next_check(실패 시각+24시간)로 찾은 39장은 모두 실패 시점에 저장 주소의 oe가 이미 지났고, 표시용 대체 주소는 11-18 09:07 KST 이미지 갱신에서 생겼다. 재시도 결과: 28장은 비교 완료(X 사진과 일치 없음). 11장(De_KMToFJkn 7장, DfHv1ehj3YD 4장)은 이미지 갱신으로 주소가 바뀌어 옛 주소 행만 perceptual_retry로 남았고, 두 게시물의 현재 주소 사진 11장은 모두 비교 완료(일치 없음). 남은 11행은 어떤 게시물도 참조하지 않아 다시 선택되지 않으며 화면·집계에 쓰이지 않는다(삭제하지 않음). 미확인: 41건 중 2건은 next_check로 찾지 못했다. 이미지 갱신의 주소 이전이 이미 있는 행의 next_check를 0으로 되돌리므로 그 경우로 추정한다.
- 2026-11-19 옛 주소 비교 기록 11행 삭제(사용자 요청): 위 perceptual_retry 11행을 운영 D1에서 조건부 DELETE(해시 11개·Instagram 주소·perceptual_retry·dhash와 confirmed_hash 없음·Instagram 게시물·near_url·x_photo_differences 참조 없음)로 지웠다(changes 11). 삭제 전 전체 행을 Git 제외된 `.local/orphan-cleanup/`에 백업했다. 사후 조회: perceptual_retry 0행, De_KMToFJkn 사진 7장·DfHv1ehj3YD 사진 4장 모두 현재 주소 행이 남아 비교 완료 상태. 옛 주소를 source_url로 가진 instagram_preview_urls 11행은 현재 사진 주소로만 조회되어 쓰이지 않으며 그대로 두었다.
- 2026-11-19 X 유사 사진 자동 묶기 배포: PR #34 Release checks·Workers Builds 통과 후 main 48d5aad, Workers Builds success(08:11:05 UTC)·Release checks success(08:12:14 UTC), 활성 버전 9d33d20d(08:11:00 UTC 생성). 근거(읽기 전용 운영 D1 조회): 2026-09-12~11-19 수동 판정 중 차이값 0~2 후보 174건 중 173건이 같은 사진(다른 사진 1건, 차이값 1), 3~4는 25건 모두 같은 사진. 배포 후 검토 기록에 검토자 "자동 판정" 3건(08:13:10, 08:16, 08:19:11 UTC, 차이값 1·2·2)으로 유지관리 주기마다 1쌍씩 묶임을 확인. 08:20 UTC 남은 열린 후보는 차이값 0~2 29쌍(자동 처리 대기, 약 90분), 3~4 16쌍(직접 판정). 밀린 0~2 후보 전부 처리 완료는 미확인.
- 2026-11-20 공식 계정 사진 대표 우선: feat/official-photo-first, 기준 7bbec54. 확인(운영 D1 SELECT만, changed_db=false): 기존 대표는 x_photo_rows의 `ORDER BY p.id`(가장 작은 트윗 ID)로 정해져 공식 우선 조건이 없었다. 공식 사진이 든 묶음 3개(x:2123371457287958929와 triples_fan_fr 재업로드)는 공식이 먼저 올려 이미 대표였고, 공식 글이 피드에서 빠진 경우는 0건. X와 겹쳐 숨긴 Instagram 사진 16장은 일반 계정 3곳뿐. 변경: (1) 0036에서 대표 순서를 공식 작성자(authorHandle, 발견 출처 아님) 우선, 그다음 기존 게시물 ID 순으로 변경. (2) X 검토함 visible 분류도 같은 순서로 맞춤(기존 피드-검토함 동등성 기준 x_feed_posts와 일치). 검증: 새 테스트(팬 글이 먼저여도 공식이 대표·팬은 같은 사진 출처, 공식 없는 묶음은 기존 순서, 공식 숨김 시 팬이 대표, 검토함=피드 동등) 수정 전 실패·수정 후 통과, npm test 392/392. 운영 데이터에 새 순서를 SELECT로 미리 적용해 대표가 바뀌는 사진 0건(6,496행) 확인, 대기 마이그레이션은 0036 하나.
- 2026-11-20 공식 계정 사진 대표 우선 배포: PR #36 Release checks·Workers Builds 통과 후, 대기 목록이 0036 하나인 것을 확인하고 병합 전에 `wrangler d1 migrations apply --remote`로 적용(id 36, 00:02:44 UTC). 현재 데이터에서는 대표가 바뀌는 사진이 0건이라 기존 코드와 결과가 같아 이 순서가 호환된다. 적용 후 x_photo_rows 정의에 공식 조건 포함, x_photo_rows 6,496행·x_feed_posts 3,589건으로 적용 전과 같음. main fa38645, Workers Builds success(00:03:33 UTC)·Release checks success(00:05:00 UTC), 활성 버전 941163c7(00:03:29 UTC 생성). 운영 D1 SELECT로 공식 글 x:2123371457287958929의 사진 4장 모두 대표(rank 1)·피드 표시, triples_fan_fr 재업로드 x:2123453153270006013은 겹치는 3장이 rank 2이고 겹치지 않는 1장으로 피드에 남는 것을 확인. 공개 /api/feed 200, 비인증 /api/x-review 401. 팬이 먼저 올린 사진에 공식 글이 나중에 들어오는 실제 사례는 아직 없어 운영에서 대표가 바뀌는 동작은 테스트로만 확인했다.
- 2026-11-20 X 자동 묶기 기준 2→3: feat/auto-merge-distance-3, 기준 842a13e. 계기: 공식 글 x:2123371457287958929와 TRIPLES_FAN_FR 재업로드의 4번째 사진 쌍이 차이값 3이라 검토함에 남았고, 사용자가 직접 같은 사진으로 묶은 뒤(MARK_SAME_IMAGE, 팬 글 피드 제외·공식 4장 대표 확인) 3까지 자동 처리를 결정했다. 근거(운영 D1 SELECT, changed_db=false): 검토 기록의 차이값별 같은 사진 판정 수동 0:83·1:52·2:38·3:16·4:10, 자동 0:9·1:8·2:6. x_photo_differences는 1건뿐(기존 기록상 차이값 1). 현재 열린 후보 16쌍의 실제 dhash 차이값은 3이 10쌍, 4가 6쌍. 변경: autoX 2→3, 주석의 근거 갱신. 검증: 자동 묶기 테스트를 3비트 묶음·4비트 유지로 갱신해 수정 전 실패·수정 후 통과, npm test 392/392.
- 2026-11-20 X 자동 묶기 기준 3 배포: PR #38 Release checks·Workers Builds 통과 후 main 8b05914, Workers Builds success(01:01:17 UTC)·Release checks success(01:02:05 UTC), 활성 버전 cc9b938f(01:01:11 UTC 생성). 마이그레이션 없음. 배포 후 검토 기록에 검토자 "자동 판정", 메모 "사진 차이값 3 (3 이하 자동)" 2건(01:04:11, 01:07:12 UTC)으로 유지관리 주기마다 1쌍씩 묶이는 것을 확인. 배포 전 열린 차이값 3 후보는 10쌍이라 약 30분 뒤 전부 처리될 예정이나 완료와 자동으로 묶인 쌍의 육안 확인은 미확인. 차이값 4 후보 6쌍은 검토함에 남는다.
- 2026-11-20 Instagram 검토함 X 사진 비교 표시: feat/instagram-review-x-match, 기준 d364c69. 현황(운영 D1 SELECT만, changed_db=false): 승인된 Instagram 사진(영상 제외) 209장 중 X 일치로 자동 숨김 16장(5건), 비교 완료·불일치 159장, 비교 대기 34장(오늘 승인 15장 포함), 실패 2장. 주소 갱신 뒤 이전 주소의 X 일치가 사라진 사례 0건. 미검토 16장·보류 6장은 비교 대상이 아니었다. 최근 30일 유입 사진 307장(승인 53·미검토 16·제외 238)이라 미검토 비교를 더해도 Images 변환은 최대 월 약 300건 증가로 추정(실제 사용량은 배포 후 확인). 변경: (1) x-maintenance 파일 해시·비교 대상을 kept에서 kept·pending·held로 넓히고 pending을 먼저 처리. (2) Instagram 검토 GET에 xComparison(photos·compared·waiting·failed·matches[position·X 사진·글 주소·작성자·게시일·차이값·X 쪽 피드 표시 여부]) 추가. (3) 검토 카드 태그와 X 검토함 비교 배치 재사용. 검증: 미검토 글 비교→API 일치 표시→승인 시 즉시 숨김 테스트가 수정 전 실패·수정 후 통과, npm test 393/393. 로컬 실제 라우터·Chrome에서 일치/불일치/대기 카드, 사진 이동 시 비교 패널 전환, 1440·390px 가로 넘침 없음, 다크 테마 확인(로컬 검증 스크립트·캡처는 커밋하지 않음). 기존 scripts/check-instagram.mjs는 변경 전 main에서도 확대 대화상자 대기 시간 초과로 실패하며 출시 검사 목록에 없다.
- 2026-11-20 Instagram 검토함 X 비교 배포: PR #40 Release checks·Workers Builds 통과 후 main d5a9099, Workers Builds success(01:54:45 UTC)·Release checks success(01:55:41 UTC), 활성 버전 cf34fd99(01:54:37 UTC 생성). 마이그레이션 없음. 운영 D1 SELECT로 미검토 사진이 유지관리 주기마다 1장씩 파일 해시되는 것을 확인(01:56 1장→02:02 3장, 나머지 미검토 13장·보류 6장 대기). Claude in Chrome으로 운영 Instagram 검토함에서 사진 11장 미검토 글 Df7-_EGkj2D에 "X 비교 대기 11/11장" 태그, 영상 글은 태그 없음을 확인. 미리보기가 없는 글 2건은 비교할 사진이 없어 태그가 없다. 파일 해시를 마친 뒤 비교가 진행되므로 첫 실제 비교 결과·일치 카드 표시와 Images 사용량 증가는 미확인.
- 2026-11-29 X 영상 썸네일 중복 묶기: feat/video-thumbnail-dedup, 기준 9acf11e. 현황(Claude in Chrome, 운영 /api/feed 읽기 전용): 영상 탭 1,810건, 영상·GIF 썸네일 1,860장 중 X 1,690·Instagram 43·직접 등록 2장을 브라우저 canvas로 dHash(서버 jpeg-js 값과 1~2비트 다를 수 있음), Instagram 125장은 CORS로 미확인. 게시 72시간 이내 차이값 0~6 16쌍(12묶음, 숨김 대상 14건)은 나란히 놓고 육안으로 모두 같은 영상, 7~10 0쌍, 11~16 25쌍 모두 다른 영상. 기간 제한 없이는 차이값 5(473시간)·8(1,848시간)에서 다른 팬싸 영상이 걸림. 5묶음은 썸네일 주소의 X 미디어 ID가 같은 재공유. FxTwitter 길이로 확인: 맨 위 GorgeouSeoyeon·Pumpkin030806 셀카 영상은 12.683s·7.833s로 다른 영상, MCO 영상 tripleSnewsfeed·GorgeouSeoyeon은 5.466s·5.44s로 같은 영상이나 썸네일 프레임이 달라 차이값 16(이번 범위 밖). 조사 중 /api/feed가 약 1분간 연속 500(validation_failure) 후 자동 회복, worker catch가 원인을 숨겨 미확인. 변경: 0037 x_photo_rows 영상·GIF 포함, 유지관리 영상 단계(실행당 1장, 3일·영상끼리, 사진 차이값 기준 재사용), 사진·Instagram 후보에서 영상 썸네일 제외, X 검토함 표시 분류 종류 일치, 피드 "같은 영상 출처". 로컬: Node 24.14.1 `node --test tests/*.test.mjs` 394건 통과, 새 테스트 x-video-dedup은 기간 제한·사진 제외·영상끼리 조건을 각각 제거하면 실패함을 확인. 운영 적용·배포·결과는 미확인.
- 2026-11-29 X 영상 썸네일 중복 묶기 배포: PR #42 Release checks·Workers Builds 통과 후, 대기 목록이 0037 하나이고 영상 썸네일 지문이 0건(video_fps 0, 대상 썸네일 1,696장)임을 확인하고 병합 전에 `wrangler d1 migrations apply --remote`로 적용(id 37, 15:25:29 UTC, 11-29 00:25 KST). 적용 전후 x_photo_rows 6,623행·대표 6,360·x_feed_posts 3,646건 동일, 뷰 정의에 영상 종류 포함. main 8c1f815, Workers Builds success(15:26:18 UTC)·Release checks success(15:27:31 UTC), 활성 버전 e916ab27(15:26:13 UTC 생성). 배포 후 유지관리 3주기(15:28·15:31·15:34 UTC)에 영상 썸네일 3장이 최신 글부터 해시됨(오류 0, 후보 없음). 서버 dHash는 브라우저 조사 값과 몇 비트 다름(예: 같은 썸네일 b2122686be48ce09↔f21226863e48ce89). /api/feed?media=video·image 200. 기존 영상 처리 완료(약 3.5일)와 첫 자동 묶기 결과·검토함 표시는 미확인. wrangler는 이 PC에 사용자 OAuth 로그인, Node 24.14.1 portable(공식 배포본 SHA256 확인)로 실행.
- 2026-12-15 X 공급자 403 자동 재시도(배포 전): fix/x-403-retry, 기준 f3d51ac. 현황(Claude in Chrome, 운영 API 읽기 전용, 21:11 KST): 활성 X 계정 14개 모두 오류, 403 중단 7개(Or1gin030806·S2O806·hamhamm806·merongseo806·myeongsim_·sogeumdwarf·yeoniverse_bb, 마지막 시도 12-13 04:12~20:00 KST), 404·500 재시도 7개, 마지막 성공 12-15 19:09 KST(WEV86_). Instagram 동기화·YouTube는 정상. 원인: 공급자 장애로, 로컬 직접 호출에서 계정 목록 API가 무관한 계정(@X)까지 HTTP 500이었다. FxEmbed 이슈 #2850에 12-11부터 같은 장애가 보고돼 열려 있다. with_replies=1도 3개 계정 모두 500·404로 실패. 403 중단 계정 중 직접 호출한 2개(Or1gin030806·sogeumdwarf)는 403이 아니라 500·404를 반환해 403을 같은 장애의 일부로 추정하며, 나머지 5개는 확인하지 않았다. 변경: scheduler가 403을 5xx와 같은 백오프로 재시도하고 acquireDueSource가 기존 403 중단 계정을 다시 획득한다. 검증: 새 회귀 4개 RED(idle·needs_attention)→GREEN, Node v24.14.1 전체 398/398 통과. 이 변경은 공급자 장애를 해결하지 않으며, 장애 중 누락된 글의 수는 미확인이다.
- 2026-12-15 X 공급자 403 자동 재시도 배포: PR #44 Release checks·Workers Builds 통과 후 main 1fe4838, Workers Builds success(12:19:22 UTC)·Release checks success(12:20:31 UTC), 활성 버전 7ea72fd6. 마이그레이션 없음. 공개 /api/collection-status에서 403 중단 7개 중 3개(Or1gin030806·myeongsim_·sogeumdwarf)가 재시도 상태로 바뀐 것을 확인했고, 그 시점에 나머지 4개는 아직 중단이었다. 공급자 장애가 이어져 실제 수집 성공은 미확인.
- 2026-12-15 Instagram 이름 없는 새 글 자동 제외(배포 전): feat/instagram-auto-exclude-unnamed, 기준 1fe4838. 현황(운영 D1 SELECT·Apify 콘솔 읽기 전용): 검토함 600건 중 서연 태그 487, 본문에만 이름 29, 이름 없음 84(제외 75·미검토 6·표시 3). 작업은 이틀마다 세 입력으로 실행된다(게시물 #윤서연+#트리플에스서연 각 20건, 릴스 #윤서연 20건, 릴스 키워드 "트리플에스 서연" 10건). 최근 게시물 실행 3회의 로그 순서와 결과를 대조하니 이름 없는 글은 #윤서연 0/60, #트리플에스서연 17/60(12-10 1·12-12 13·12-14 3)이었고, 12-12 키워드 실행은 2/10이었다. 실제 태그가 없는 글이 섞이는 이유는 Instagram 검색 동작으로 추정하며, Apify 콘솔에도 해시태그 수집 제한 공지가 있다. 이름 기준을 기존 판정에 대입하면 표시 중 239건 중 3건만 걸린다. 변경: 처음 저장하는 글의 본문에 이름이 없으면 제외 상태로 저장하고 검토 기준 안내에 한 문장을 추가했다. 검증: 새 테스트 2개 RED→GREEN, 직접 등록 예외는 조건 제거 변이로 검출 확인, 본문이 없던 동기화 테스트 예시에 이름 추가, Node v24.14.1 전체 401/401 통과.
- 2026-12-15 Instagram 이름 없는 새 글 자동 제외 배포: PR #45 Release checks·Workers Builds 통과 후 main 8634a42, Workers Builds success(12:33:43 UTC)·Release checks success(12:34:22 UTC), 활성 버전 5c18f1c2. 마이그레이션 없음. Claude in Chrome으로 운영 검토함의 결정 API를 통해 미검토 중 이름 없는 6건을 제외(검토 기록 6건 저장)했고 미검토 14→8건, 남은 8건 모두 이름 있음. 새 글의 자동 제외는 다음 Apify 실행 전이라 미확인.
- 2026-12-15 유튜브 동명이인 채널 자동 제외(배포 전): feat/youtube-namesake-channels, 기준 8634a42. 운영 D1 SELECT로 자동 수집 영상의 판정 1,001건을 날짜 순서로 대조(같은 날 판정은 예측에 쓰지 않음). 채널 5개 ID와 제외 297건·다른 판정 0건 확인. 변경: 처음 저장할 때만 목록 채널을 제외 상태로 넣고 검토 기준 안내에 한 문장 추가. 검증: 새 테스트 RED(pending)→GREEN, Node v24.14.1 전체 402/402 통과.
- 2026-12-15 유튜브 동명이인 채널 자동 제외 배포: PR #46 Release checks·Workers Builds 통과 후 main 5e360cc, Workers Builds success(12:50:23 UTC)·Release checks success(12:51:23 UTC), 활성 버전 4469ba05. 마이그레이션 없음. 직후 운영 D1은 미검토 0·제외 524(목록 채널 297)건으로 기존 판정 유지. 배포 뒤 첫 유튜브 검색(22:54 KST) 전이라 새 영상의 자동 제외는 미확인.
- 2026-12-15 X 403 자동 재시도 감시: 21:23~22:20 KST, 3분 간격 공개 상태 API 20회. 중단됐던 7개 계정이 모두 재시도 상태로 돌아왔고(1개는 감시 시작 전) 새로 중단된 계정 0건. 새 수집 성공은 0건이며 제공자(FxTwitter)는 시작·종료 모두 HTTP 500으로 미복구.
- 2026-12-15 확대 화면 작은 사진 먼저 표시(배포 전): feat/viewer-preview-first, 기준 5e360cc. check-photo-viewer에 원본 지연·실패·늦은 도착·재시도 조건을 추가해 RED(작은 사진 없음)→GREEN, 320/390/844/1280과 검토 화면 통과. Node v24.14.1 전체 402/402, check:ui·photo-loading·touch-scroll·photo-ratio 통과. 운영 화면에 로컬 파일을 대체해 실제 X 사진 8장이 모두 23ms 안에 표시됨을 확인(수치는 `PERFORMANCE.md`). 실제 휴대폰은 미확인.
- 2026-12-18 X 간헐 장애 확인(읽기 전용, 13:49~13:57 KST): 공개 상태 API에서 활성 14개 중 ok 2·retry 12(provider_unavailable 8, not_found 4)였지만, 14개 모두 12-16 이후 저장에 성공했고 12-15에 403으로 멈췄던 7개도 모두 성공했다. FxEmbed #2850은 열려 있음(마지막 갱신 12-12), triplescosmos 첫 페이지 직접 요청 1회는 HTTP 500. 운영 D1 SELECT(모두 rows_written 0): 활성 계정 전부 history_paused=1이며 9/10~11에 시작한 사이클이 완료되지 않았다(committed/complete null). 그래서 latest 첫 페이지 20개만 읽는다. normalizePage가 boundaryVerified를 항상 false로 반환하므로 기존 설계에 사이클 완료 경로가 없다. runs 기준 성공 간격은 평소 평균 1.1~1.2시간, 12-10 이후 최대 24.1~129시간. 일별 저장 수와 페이지 내 관련 비율로 추정하면 대부분 계정은 공백 동안 게시량이 20개 미만이다. TRIPLES_FAN_FR(약 23개/일, 12-11~12 공백 26.1시간)은 초과 가능(관련 글 기대 누락 1건 미만), triplescosmos(약 12개/일 추정)는 마지막 성공 12-16 23:54 KST로 확인 시점 공백 약 38시간이 첫 페이지 범위에 근접했다. 추정이며 실제 누락 수는 미확인. Wrangler `d1 execute --file`은 import 경로라 SELECT 결과가 나오지 않아 `--command`로 조회했다.
- 2026-12-18 X 재시도 상한 1시간(배포 전): fix/x-retry-cap, 기준 3c20ecc. retryAt 상한 21600→3600초(첫 실패 1800초). 6시간은 9/9 첫 구현의 기본값이었다. 검증: 상한·403 간격 테스트를 1시간 기준으로 바꿔 기존 코드에서 3건 실패를 확인한 뒤 수정, Node v24.14.1 전체 402/402 통과.
- 2026-12-18 X 재시도 상한 1시간 배포: PR #48 Release checks·Workers Builds 통과 후 main a41f531, Workers Builds success(05:07:23 UTC)·Release checks success(05:08:32 UTC), 활성 버전 b876d805. 마이그레이션 없음. 배포 후 05:25 UTC까지 운영 D1 SELECT(모두 rows_written 0): GorgeouSeoyeon·WEV86_ 저장 성공. yeoniverse_bb 첫 500 실패는 1802초 뒤 재시도로, 첫 실패 간격이라 기존과 같다. triplescosmos는 14:24:44 KST 시도가 404라 30분 뒤 재시도이며 마지막 성공 12-16 23:54 KST가 유지됐다. 실패가 누적된 계정의 500/403 재시도가 1시간으로 잡히는 운영 관찰은 아직 없다. 기존 코드가 정한 다음 시도 시각(myeongsim_ 16:06, merongseo806 16:57, Or1gin030806 19:42 KST)은 운영 DB를 수정하지 않고 그대로 두었다.
- 2026-12-18 X 재시도 1시간 운영 확인과 장애 기간 누락 점검(읽기 전용, 16:12~16:18 KST): D1 `collection_state` 조회(rows_written 0)에서 배포 뒤 연속 3회 500인 TRIPLES_FAN_FR·Seowoo_0501의 다음 시도가 3602·3605초 뒤로 잡혔다(이전 코드 7200초). 연속 1~2회 실패는 1800·3600초로 이전과 같다. 404는 900·1800초 규칙 그대로다. 배포 뒤 시도 11건은 500 7건·404 4건이었고, 11개 계정 모두 12-18 저장 성공이 있다. triplescosmos는 15:03 KST에 성공했다(직전 성공 12-16 23:54 KST, 공백 약 39시간). 누락 점검은 이 저장소의 `fetchPage`·`normalizePage`로 FxTwitter 타임라인을 12-10 이전까지 읽어(triplescosmos 5페이지, TRIPLES_FAN_FR 9페이지, 요청 간 3초, 500 없음) 판별 기준에 맞는 글을 D1 `posts`와 대조했다. triplescosmos 4/4 저장, TRIPLES_FAN_FR 13/14 저장. 누락 1건은 ONF_offcl 원글을 TRIPLES_FAN_FR가 리포스트한 `x:2132763036201140373`이다. 타임라인 항목의 게시 시각은 원글 시각(12-15 09:01:47 UTC)이었다. TRIPLES_FAN_FR 성공 실행은 12-15 09:39 UTC(맞는 글 4) 다음이 12-16 09:09 UTC(0)였다. 따라서 리포스트가 그 사이에 일어나 첫 페이지 20개 밖으로 밀린 것으로 판단한다(리포스트 시각은 타임라인 위치로 추정, 직접 확인 못 함). D1에는 이 글의 검토·수동 등록·품질·미디어 기록이 없다. 현재 타임라인에 남은 글만 대조했으므로 삭제되거나 리포스트가 취소된 글은 확인 범위 밖이다. 보충 여부는 미정이다.
- 2026-12-18 장애 기간 누락 1건 보충(사용자 결정, 16:26 KST): Claude in Chrome으로 관리자 화면 `수집 및 관리 > 자료 관리`에 `https://x.com/ONF_offcl/status/2132763036201140373`을 수동 등록했다. 등록 직후 화면은 "링크를 저장했어요"를 표시했다. D1 조회(rows_written 0)에서 `manual:x:2132763036201140373`(created_at 07:26:50 UTC)의 미디어 작업이 2초 뒤 `ready`, 오류 없음이었다. 저장 값은 작성자 ONF_offcl, 게시 12-15 09:01:47 UTC, 영상 1개(pbs.twimg.com 썸네일)다. 소유자 세션의 피드 영상 탭 2026.12.15 묶음에서 카드가 보였다. 수동 등록이라 `posts`·`discoveries`에는 없고 TRIPLES_FAN_FR 발견 기록도 남지 않는다. 같은 날 앞 항목의 점검 시각을 실제 커밋 시각에 맞춰 16:12~16:18 KST로 고쳤다.
- 2026-12-23 X 최신 페이지 답글 포함 재시도(배포 전): fix/x-replies-fallback, 기준 39ca26a. 현황(13:20~13:30 KST, 운영 D1 SELECT rows_written 0): 활성 14개 중 정상 4·재시도 10, 하루 저장 성공 12-06~10 평균 281회 → 12-19~22 평균 135회. 로컬 직접 호출을 계정별로 짝지은 20회에서 기본 타임라인 0회, 답글 포함 11회 성공. 누락 대조(12-18 이후): triplescosmos 4/4, TRIPLES_FAN_FR 12/12 저장, 나머지 계정은 미확인. 검증: 새 회귀 3개 RED→GREEN. 404 간격 테스트 2개는 시도당 호출이 2회가 되어 호출 수 기대값만 7→14로 바꿈. 변경 코드의 실제 호출은 첫 5개 계정 모두 실패, 이어진 8개 계정 중 3개(TRIPLES_FAN_FR·GorgeouSeoyeon·Pumpkin030806)가 재시도로 정상 해석까지 성공. Node v24.14.1 전체 405/405 통과.
- 2026-12-23 X 최신 페이지 답글 포함 재시도 배포: PR #52 Release checks·Workers Builds 통과 후 main 97a9f0a, Workers Builds success(04:35:40 UTC)·Release checks success(04:37:02 UTC), 활성 버전 7be03b88. 마이그레이션 없음. 배포 후 13:36~13:52 KST 운영 시도 6회(D1 SELECT): 재시도로 성공 1회(TRIPLES_FAN_FR, runs의 fallbackFrom provider_http_error:500, 수신 20·저장 3), 기본 방식 성공 1회(myeongsim_), 두 방식 모두 실패 4회. 표본이 작아 하루 성공 횟수 개선 폭은 미확인이며 공급자 장애는 계속된다.
- 2026-12-23 미완료 확인 정리(코드·운영 데이터 변경 없음): (1) YouTube 동명이인 채널 새 영상 20건(12-15 배포 후) 모두 excluded, 사람 판정 0건. 5개 채널 중 새 영상이 있던 곳은 2개. (2) 운영 피드 확대 화면을 데스크톱 Chrome에서 사진 3장 측정: 작은 사진 37·64·100ms, 원본 213·6956·347ms. 휴대폰 실기기는 미확인. (3) Apify 콘솔: 11월(11/10~30) $2.75, 이번 기간(12/10~) $1.99/$5.00, 청구서 없음. 12/1~9는 일별 그래프 눈금으로 약 $1.0이라 11/10~12/9 합계 약 $3.8은 근사값이다. (4) DB export·격리 복원 재훈련은 [RECOVERY](RECOVERY.md) 참고. 관찰: X 간헐 장애로 운영 알림 이벤트가 12-18 이후 하루 109~179건 쌓인다(전체 0.4MB라 용량 문제는 아님).
- 2026-12-28 X 추가 페이지 읽기(배포 전): fix/x-catch-up-pages, 기준 36cbf9a. 현황(08:32 KST, 운영 D1 SELECT rows_written 0): 활성 14개 중 정상 2·재시도 12. 하루 저장 성공 12-24~27 평균 146회(재시도 성공 평균 18.5회). 14개 중 10개의 평균 공백 감소, 4개 증가. 누락 대조: triplescosmos 5/5(12-23 이후 확인), TRIPLES_FAN_FR 5/6(12-23 22:18 KST까지 확인), 나머지 계정 미확인. 검증: 새 회귀 9개 중 8개 RED→GREEN(짧은 공백은 기존 동작 유지 확인), Node v24.14.1 전체 414/414 통과. 실제 공급자 확인: TRIPLES_FAN_FR 답글 포함 타임라인 3페이지가 겹침 없이 이어졌고 12-25 09:39 UTC까지 덮음. 같은 시각 GorgeouSeoyeon·yeoniverse_bb는 404만 응답해 미확인.
- 2026-12-28 X 추가 페이지 읽기 배포: PR #56 Release checks·Workers Builds 통과 후 main 71e7575, Workers Builds success(12-27 23:41:41 UTC)·main Release checks success, 활성 버전 9116eb60. 마이그레이션 없음. 08:41~09:13 KST 운영 관찰(D1 SELECT): 저장 성공 3회(Pumpkin030806·sogeumdwarf·First0806_). 이 중 sogeumdwarf(공백 약 4.8시간)·First0806_(약 3.8시간)는 `catchUp` 기록이 없어 첫 페이지만으로 직전 저장 시각에 닿은 것으로 판단. 따라서 운영에서 추가 페이지를 실제로 읽은 사례는 아직 미확인이다. 같은 기간 다른 계정은 404·403으로 재시도 대기. 누락 글 수동 등록은 Claude in Chrome으로 진행했고 D1 state ready·사진 4장, 피드 화면 표시를 확인했다.
- 2026-12-28 플랫폼 탭 재분류(배포 전): feat/platform-tabs, 기준 20895c4. 현황(운영 화면과 D1 SELECT, rows_written 0): 피드 X 3,815·Instagram 263·YouTube 440건, 분류가 기타인 비율 X 67%·Instagram 97%. 운영에서 건너뛰기 링크 뒤 뒤로 가기 시 `Cannot set properties of null` 재현. 검증: 바꾼 테스트가 기존 코드에서 실패(media=video 0≠49, 새 탭 없음)한 뒤 통과. 단위 테스트는 전체 병렬 실행에서 413 통과·1 시간 초과(브라우저 guard, 다른 브라우저 검사 3개와 동시 실행)였고 해당 파일 단독 실행은 4/4 통과. feed-filters(320/390/768/1280, 200% 글자 포함)·youtube-format·youtube·photo-viewer·paging·preload·photo-ratio·photo-loading·touch-scroll 통과. 조사 중 `/api/feed?platform=instagram&media=all`이 동시 요청 때 500을 1회 반환했고 순차 재시도 3회는 200이었다. 원인은 미확인.
- 2026-12-28 플랫폼 탭 재분류 배포: PR #58 Release checks·Workers Builds 통과 후 main 1ebcb86, Workers Builds success·main Release checks success, 활성 버전 d73f3846(02:18:20 UTC). 마이그레이션 없음. Claude in Chrome 데스크톱 운영 화면: 첫 화면 전체+사진 2,148건, 전체+영상 2,391건(X 1,751+Instagram 200+YouTube 440), 전체+전부 4,518건, 인스타 263건, 유튜브 440건. 뒤로 3회·앞으로 1회에서 탭과 건수가 복원되고 스크립트 오류 0건. 재생 표시와 유튜브 길이 표시 확인. 휴대폰 실기기는 미확인(로컬 320/390px 검사만 통과).
- 2026-12-28 탭 고정·확대 화면 버튼(배포 전): feat/sticky-tabs-viewer-arrows, 기준 25bb648. 고정·목록 시작 위치·데스크톱 화살표 위치 검사가 기존 코드에서 실패한 뒤 통과. 확대 화면 검사의 1280px은 터치 흉내를 끄고 마우스 환경으로 바꿨다. Node 전체 414/414, feed-filters·youtube-format·photo-viewer·touch-scroll·photo-loading·paging·preload·photo-ratio 통과.
- 2026-12-28 확대 화면 바깥 눌러 닫기(배포 전): feat/viewer-close-outside, 기준 5953fac. 바깥 클릭 검사가 기존 코드에서 실패한 뒤 통과. 사진 클릭·끌기·화살표 옆·터치에서 닫히지 않음을 함께 검사. Node 전체와 photo-viewer·photo-loading·touch-scroll·paging 통과.
- 2026-12-28 확대 화면 어두운 배경(배포 전): feat/viewer-dim-backdrop, 기준 9f3595b. 배경·커서 검사가 기존 코드에서 실패한 뒤 통과. Node 전체와 photo-viewer·photo-loading·touch-scroll·theme·forced-dark 통과.
- 2026-12-28 모바일 카드 버튼·유튜브 썸네일(배포 전): fix/mobile-actions-youtube-thumbs, 기준 3c732b6. 운영 D1 SELECT: 표시 중인 유튜브 444건 중 440건이 hqdefault(480×360), 4건은 썸네일 없음. 실제 썸네일 24개(쇼츠 12·일반 12)를 채우기 방식으로 나란히 보고 얼굴이 심하게 잘린 경우가 없음을 확인. 검사가 기존 코드에서 실패한 뒤 통과. Node 전체와 youtube-format·feed-filters·photo-ratio·paging·touch-scroll 통과.
- 2026-12-28 화면 분할 한 줄 유지(배포 전): fix/split-screen-filter-row, 기준 6a34b9c. 운영 사이트를 Chrome 기기 모드(390·360 어두운 테마·가로 844×390, 데스크톱 500·768)로 조작해 오류·가로 넘침 0건, 768px에서 고정 줄이 125px 두 줄임을 확인. 610·683·720·768·900·1000px 한 줄 검사가 기존 코드에서 실패한 뒤 통과. Node 전체와 feed-filters·youtube-format·theme 통과. 휴대폰 실기기는 미확인.
- 2026-12-28 종류·계정 필터 정리(배포 전): feat/filter-choices, 기준 6d8561c. 운영 D1 SELECT: 인스타 263건 중 기타 256·공식 0, X 3,815건 중 직찍 1,151. 계정 X 42개(글 1개 17개)·인스타 110개(글 1개 74개), X 상위 10개 계정이 91%. 새 검사가 기존 코드에서 실패한 뒤 통과. Node 전체와 feed-filters·youtube-format·paging·preload·runtime feed batch 통과.
- 2026-12-28 직찍 계정 분류(배포 전): feat/direct-account-kind. 사용자가 확인한 10개 계정. 운영 D1 SELECT 기준 `기타`에서 직찍으로 바뀌는 글 2,167개. 새 검사가 기존 코드에서 실패한 뒤 통과. Node 전체와 feed-filters·runtime feed batch 통과.
- 2026-12-28 직찍 본문 규칙(배포 전): feat/direct-kind-rules. 계정별 대표 이미지 표본(9개 계정 180개, GorgeouSeoyeon 54개)과 1차 규칙에서 빠지는 두 계정의 글 122개를 이미지로 확인. yeoniverse_bb는 날짜 없는 직찍이 많아 날짜 조건 대신 제외 단어로 변경. Node 전체와 feed-filters·runtime feed batch 통과, 운영 D1 조회 행 수 동일.
- 2026-12-28 글별 분류 직접 지정(배포 전): feat/admin-kind-override. 우선순위·되돌리기·입력 오류·권한 검사가 기존 코드에서 실패한 뒤 통과. Node 전체와 review-audit·review-filters·x-review runtime·runtime feed batch·feed-filters 통과. 0038은 새 테이블만 추가한다.
- 2026-12-28 공식 계정 분류(배포 전): fix/official-author-kind. 운영 D1 SELECT: @triplescosmos X 88건 중 21건만 공식이고 다른 계정을 통해 발견된 67건과 인스타 17건이 기타. 새 검사가 기존 코드에서 실패한 뒤 통과. Node 전체와 runtime feed batch·feed-filters·review-filters 통과.
- 2026-12-28 유튜브 팬 편집 분리·종류 필터 연결(배포 전): feat/youtube-kind-rules. 표시 판정된 441건(제목 있음) 결과: 직캠 256, COSMO 라이브 37, 공식 7, 외부 출연 25, 기타 13, 팬 편집 102. 직캠에서 옮겨진 26건은 제목을 모두 읽음(영상은 보지 않음). 첫 구현은 Node 테스트를 통과했지만 workerd D1에서 `Expression tree is too large (maximum depth 100)`로 500이 나서 단어 비교를 json_each로 바꾸고, 런타임 검사에 모든 종류·분류 조회를 추가. 운영 D1 SELECT(rows_written 0)로 같은 결과와 읽은 행 증가 약 3%(220,466→226,388)를 확인. Node 421/421, runtime feed batch·operations, feed-filters·youtube-format·review-filters·check-youtube 통과.
- 2026-12-28 유튜브 기타의 팬 편집 분리(배포 전): fix/youtube-other-fan-edits. 사용자 지적에 따라 기타에도 직캠과 같은 근거를 요구. 조사한 실제 제목 기준 기타 15→2건, 팬 편집 102→113건 예상. 새 검사가 기존 코드에서 실패한 뒤 통과. Node 421건 중 420건 통과, browser guard 1건은 동시 실행 중 30초 초과 후 단독 통과. runtime feed batch·youtube-format·feed-filters 통과.
- 2026-12-28 유튜브 외부 출연의 팬 편집 분리(배포 전): fix/youtube-appearance-fan-edits. 사용자 승인. 새 검사가 기존 코드에서 실패한 뒤 통과. Node 전체와 runtime feed batch·youtube-format·feed-filters·check-youtube 통과.
- 2026-12-28 유튜브 영상 1건 팬 편집 지정(배포 전): fix/youtube-single-fan-edit. 사용자 지정. 새 검사가 기존 코드에서 실패한 뒤 통과. Node 전체와 runtime feed batch 통과.
- 2026-12-28 인스타 영상 표지 저장(배포 전): feat/instagram-covers. 새 검사가 구현 전 실패한 뒤 통과. 저장·제공·숨김 즉시 차단·삭제·형식과 크기 거부·비공개 설정 확인. Node 427/427, workerd D1에서 전체 마이그레이션 적용과 이미지 저장·응답 일치 확인. 0039는 새 테이블만 추가한다.
- 2026-12-29 만료된 인스타 영상 표지 복구 기능(배포 전): feat/instagram-cover-recovery. 새 검사가 구현 전 실패한 뒤 통과. 요청 없이는 조회하지 않음, 요청당 실행 1회, 불확실한 시작의 재실행 방지, 삭제·다른 글·작성자 불일치·숨김 제외 확인. Node 전체와 workerd D1 전체 마이그레이션·복구 흐름 통과. 공급자는 로컬 대역이며 실제 Apify 성공을 뜻하지 않는다. 0040은 새 테이블만 추가한다.
- 2026-12-29 만료된 인스타 영상 표지 복구 배포·시험: PR #75, main 25fc359, Workers Builds·Release checks 성공, 활성 버전 3c2e64c1. 0040 운영 적용. 시험 실행 `emtoqbIwZiB17Ye57`(08:32 KST) 1회: 요청 18·응답 18·표지 48개 저장·이름 변경 0·실패 0. 비용 $0.05(기간 사용량 $2.70→$2.75). 운영 주소에서 48개 모두 200과 저장 크기 일치 확인. 최신 글 18개의 결과이며 오래된 글의 삭제 비율은 미확인. 나머지 복구는 미실행.
- 2026-12-29 인스타 사진 주소 갱신의 묶음 실패 수정(배포 전): fix/instagram-refresh-renamed-author. 원인은 12-28 09:02 KST 실행의 기존 결과 표와 운영 D1 SELECT로 확인(새 유료 실행 없음). 새 검사 3개가 기존 코드에서 실패한 뒤 통과. Release checks 통과. 마이그레이션 없음.
- 2026-12-29 인스타 사진 주소 갱신의 묶음 실패 수정 배포: PR #77, main 5b16b4e, Workers Builds·Release checks 성공, 활성 버전 447f6e50. 정기 갱신 `1jNeJPt5gbqTOrlNK`(09:17 KST)에서 글 5개 성공, `DeXQwvkyths` 작성자 hamnmochi로 갱신. 운영 피드에서 6개 글의 이미지 39장 모두 200. `DfHv1ehj3YD`는 저장된 사진 파일 이름이 새 결과에 없어 incomplete_media로 실패했으며 기존 주소는 아직 유효하다.
- 2026-12-29 파일 이름이 바뀐 인스타 사진의 주소 갱신(배포 전): fix/instagram-refresh-renamed-files. 새 검사가 기존 코드에서 실패한 뒤 통과. 장수·종류·아는 파일의 자리가 다르면 기존처럼 incomplete_media로 남는 것 확인. 마이그레이션 없음.

## 2026-12-29 잘린 인스타 사진의 X 원본 후보

- 배포: #80 병합 `95325f5`, Workers Builds와 Release checks 성공, 버전 `88b41cfc`. #81 병합 `d5613f6`은 로컬 채우기 도구와 문서만 바꿨다. 0041은 #80 병합 전에 적용했다.
- 리뷰: 1단계 계획은 Codex 8차까지 needs-attention이었고 사용자 승인으로 구현을 시작했다. 구현은 `e9a63ed`, `3a4e440`에서 승인됐다.
- 로컬: 전체 테스트 454개 중 453개 통과, 1개(`browser guard permits loopback…`)는 다른 작업과 동시에 돌릴 때 30초 제한에 걸렸고 단독 실행은 통과. 최대 입력(글 25개×사진 100장, X 600장) 중앙값 265~664ms. 다른 검사와 동시에 돌린 1회는 1,466ms.
- 채우기: 대상 5,754장 중 5,742장 저장. 101장은 원본 SHA-256이 같고 X의 축소본만 1픽셀 커졌다. 12장은 원본이 404라 남았다.
- 운영 API: 표시 중·보류·미검토 269개 글을 모두 조회해 후보 조회 실패 0, 비교 전 X 사진이 남은 글 0. 후보는 표시 중인 글 4개의 사진 19장이고, 19쌍을 나란히 보고 모두 같은 사진임을 확인했다. 판정은 바꾸지 않았다.
  - `Dg2V_4FGqBj` 7장, `Dgj5NOyjGWx` 3장, `DChOWKCIRKj` 4장, `Ddk6C55kf1h` 5장.
- 운영 비용: 목록 요청 11회의 Worker CPU 3~12ms, 전체 응답 0.7~2.1초. 배포 전 응답 시간을 재지 않아 이 기능이 늘린 시간은 모른다.
- 미확인: 새 글이 들어왔을 때의 후보 표시, 실제 모바일 화면, 제외한 글에서 놓쳤던 사진의 재현 비율.

## 2026-12-31 유튜브 정보 갱신 오류가 수집을 막는 문제

- 로컬(배포 전): fix/youtube-refresh-malformed-video. 첫 구현의 새 검사 5개 중 문제를 재현한 4개가 기존 코드에서 실패한 뒤 통과. 공급자 연결 오류가 수집을 멈추는 기존 동작은 유지. Codex 1차 리뷰 Major 3건(상태 정보 누락, 본문을 읽을 수 없는 HTTP 실패, null 항목)도 실패하는 검사를 먼저 추가한 뒤 수정. 본문을 읽을 수 없는 401·403은 권한 오류로 무기한 멈추지 않고 5분 뒤 다시 시도한다. 2차 리뷰의 남은 1건은 공식 문서에 없는 상태값을 모두 형식 오류로 보는 방식으로 수정했고, 비공개·삭제 등 실제 이용 불가 영상은 기존처럼 숨긴다. 마이그레이션 없음.
- 배포: PR #83, main 824b9a8, Workers Builds·Release checks 성공, 활성 버전 15ca1fcb(18:44 KST). Codex 3차 리뷰에서 `314fcc8` 승인.
- 운영(D1 SELECT): 19:09 KST 갱신에서 대상 8개 모두 저장, 밀린 영상 0, 오류·차단 없음, 이용 가능 1,125개로 배포 전과 동일. 20:39 KST `search:en-fancam` 수집 성공. 공개 유튜브 피드 200(총 447).
- 미확인: 운영에서 형식이 잘못된 영상을 실제로 건너뛰는 동작. 해당 영상이 없어 로컬 검사로만 확인했다.
