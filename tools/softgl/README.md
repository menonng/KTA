# 소프트웨어 GL로 게임 화면 찍기

브라우저도 그래픽카드도 없는 곳(클라우드 세션)에서 게임을 그대로 띄워 그림을 찍습니다. 게임 코드를 vite로 묶어 Node에서 돌리고, WebGL2 호출은 Mesa의 소프트웨어 OpenGL ES 3.2(llvmpipe)로 보냅니다. 셰이더·그림자·후처리가 모두 게임의 것입니다.

```sh
tools/softgl/run.sh build /tmp/dist                       # 1초
tools/softgl/run.sh scenes /tmp/dist /tmp/pics            # 기준 장면 12곳, 한 장에 20~40초
tools/softgl/run.sh scenes /tmp/dist /tmp/pics 02_eoul_heart
python3 tools/softgl/sheet.py /tmp/all.jpg 3 640 /tmp/pics/*.jpg
python3 -I tools/baseline/measure.py --pair /tmp/before /tmp/pics
```

회색 판에 비친 햇빛과 그늘만 재려면 따로 묶어 잽니다.

```sh
tools/softgl/run.sh build /tmp/cards tools/checks/lightcards.entry.ts
tools/softgl/run.sh cards /tmp/cards 13,17.2
```

- 필요한 것: Xvfb, libGL(Mesa), Node 22 이상. npm 패키지(koffi, @napi-rs/canvas, jsdom)는 처음 돌릴 때 이 폴더에 받습니다.
- **속도를 재는 데 쓰지 않습니다.** CPU로 그리므로 걸린 시간은 실제 그래픽카드와 상관이 없습니다. 속도는 `tools/checks/gpuperf.mjs`로 진짜 PC에서 잽니다.
- 시동에서 사진 직전까지는 화면을 그리지 않고 넘깁니다(`stats.skip`). 하늘빛처럼 한 번 그려 두고 쓰는 그림은 그때도 그립니다. 몇 초 뒤에 불러오는 것(골목 소품, 가게 앞 물건, 바닥 자국)은 기다렸다가 찍습니다.
- 사람과 차의 자리는 돌릴 때마다 조금씩 다릅니다.
