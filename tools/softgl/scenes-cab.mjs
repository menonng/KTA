export default async ({ K, run, view, key, say }) => {
  await run(40); say('board', K.ride.board(process.env.ST ?? '홍대입구', +(process.env.LN ?? 2), +(process.env.TR ?? 1), true)); await run(90);
  const C = K.cab(), RD = C.d.ride, G = K.play.d.game; await run(3); G.place_player(9060, 9008.4, 0, 0); await run(5);
  await key('KeyF'); for (let i = 0; i < 300 && C.state !== 'drive'; i++) await run(1);
  const I = () => RD.driveInfo(), R = () => { const i = I(); return `${C.state} ${RD.phase} box ${RD.box} ${i?.name} v ${i?.kmh.toFixed(1)} to ${i?.to.toFixed(1)} doors ${i?.doors} served ${i?.served} lever ${i?.lever.toFixed(2)} t ${RD.phase === 'station' ? RD.station.train(RD.box, RD.track).t.toFixed(2) : '-'}`; };
  const down = (c, on) => window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c }));
  const doors = async () => { await key('KeyE'); for (let i = 0; i < 400; i++) { await run(1); if (I().doors === 'open' && RD.station.train(RD.box, RD.track).door > 0.99) break; } say('opened', R()); await run(60); await key('KeyE'); for (let i = 0; i < 400 && I().doors !== 'shut'; i++) await run(1); say('closed', R()); };
  say(R()); if (I().doors === 'open') { await key('KeyE'); for (let i = 0; i < 400 && I().doors !== 'shut'; i++) await run(1); say('closed', R()); }
  for (let leg = 0; leg < +(process.env.LEGS ?? 2); leg++) {
    let n = 0; const b0 = RD.box;
    for (let i = 0; i < 9000; i++) {
      const q = I(), v = q.kmh / 3.6, stop = q.to < (v * v) / (2 * 1.25) + v * 0.45 + 0.4 && !(RD.phase === 'station' && RD.box === b0 && q.served);
      down('KeyW', !stop && q.kmh < 75); down('KeyS', stop && v > 0.6);
      if (stop && v <= 0.6 && q.to < 1.2) { down('KeyS', true); }
      await run(1); if (i % 300 === 0) say(i, R());
      if (process.env.PIC && i === 300) await view('run' + leg);
      n = q.kmh === 0 && !q.turning ? n + 1 : 0; if (n > 200) { say('STUCK', R()); process.exit(1); }
      if (i > 200 && I().at && I().kmh === 0) break;
    }
    down('KeyW', false); down('KeyS', false); say('stopped', R());
    if (process.env.PIC) await view('st' + leg);
    await doors();
  }
  await key('KeyF'); for (let i = 0; i < 200 && C.state !== 'off'; i++) await run(1); say('up', R(), RD.hero);
  await run(200); say('left', R(), C.d.ride.doorsOpen); await key('KeyF'); say(C.state);

};
