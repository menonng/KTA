# 브라우저(Playwright)로 게임 띄우기

보통은 `tools/softgl`로 충분합니다. 브라우저가 꼭 필요할 때만 봅니다.

- 브라우저 확인은 Playwright로 합니다. 불러오기는 `createRequire('/usr/lib/node_modules/')('playwright')`이고, 실행 인자는 `['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']`입니다.
- **메모리 주의 (기계 15 GB).** 새 전체 지도를 띄운 브라우저는 약 8 GB를 써서, 전에 OOM으로 프로세스가 죽은 적이 있습니다.
  - 브라우저는 한 번에 하나만 띄웁니다.
  - 띄우기 전에 `free -g`로 여유를 확인합니다. 전체 지도는 9 GB 이상, 가벼운 지도(`?tiles=1`)는 6 GB 이상이어야 합니다.
  - 전체 지도는 swiftshader에서 낮음 품질로 불러오는 데 약 30초가 걸리지만(2026-12-09 측정) 그 뒤 초당 1프레임쯤이라 움직임 시험은 어렵습니다. 가능하면 `?tiles=1`로 확인합니다.
  - 개발 서버(vite)로 브라우저 시험이 도는 동안에는 그 작업 폴더의 `web/` 아래 파일을 고치지 않습니다. 페이지가 다시 불려 시험이 깨집니다(2026-12-09에 겪음). 고치면서 시험하려면 빌드 사본을 `vite preview --outDir <사본>`으로 띄웁니다.
  - 시험용 서버는 직접 띄운 그 프로세스의 PID로 끕니다(`nohup vite ... & echo $! > pid`). `cd web && vite ... &`처럼 묶어 띄우면 `$!`가 껍데기 셸이라 서버가 남고, 다음 시험이 옛 빌드를 찍습니다(2026-12-10에 겪음). 찍기 전에 `curl`로 새 코드가 나오는지 확인합니다.
  - 같은 `web/` 폴더에서 `vite preview`를 둘 띄우면 둘째가 "Found another Vite preview process"로 죽습니다. `--bypass-lock`을 붙이고, 서버가 떴는지 `curl`로 확인한 뒤 시험을 시작합니다(2026-12-10에 무한 대기로 30분을 잃었습니다).
  - 브라우저 잠금(`flock scratchpad/browser.lock`)은 한 번에 8분 이내로 잡습니다. 시간 제한은 잠금 안쪽에 둡니다(`flock <잠금> timeout 470 node ...`). 바깥에 두면 잠금을 기다린 시간까지 세어 시험이 중간에 끊깁니다. 에이전트 여럿이 30분씩 잡으면 서로 한 시간씩 기다립니다.
