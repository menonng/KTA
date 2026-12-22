# 브라우저 검사 스크립트

빌드 사본을 `vite preview`로 띄운 뒤 포트를 주고 실행합니다. Playwright가 필요합니다(`npm i -g playwright && npx playwright install chromium`).

```sh
cd web && npm run build && npx vite preview --host 127.0.0.1 --port 5184
node tools/checks/progs.mjs 5184 ultra 2,-1                 # 첫 화면 셰이더 프로그램 수 (낮음 110·높음 130·최상 133)
node tools/checks/shot.mjs 5184 after ultra                 # 같은 장면 밝기 재기와 사진 (T=21 밤, VARS로 비교)
node tools/checks/nav.mjs 5184 0,0 t1                       # 길찾기 경로
node tools/checks/crashdrive.mjs 5184 t1 high 4,0 straight,turns,alley 45   # 자동 주행 충돌 기록
node tools/checks/handling.mjs 5184 t1 low 2,-1 straight,turns,alley 40     # 차 다루기 장면
```

- `KTA_GPU=1`이면 진짜 그래픽 카드로 창을 띄워 그립니다(내 PC). 없으면 소프트웨어 렌더러입니다.
- 결과는 `KTA_OUT` 폴더(없으면 시스템 임시 폴더의 `kta-checks`)에 저장합니다.
- `mergedoc.py`: `docs/implementation-plan.md` 병합 충돌을 절 번호 순서로 정리합니다.
