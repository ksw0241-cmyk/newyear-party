// 추가 춤: 기본 자세 위에 관절을 덧돌린다. 0은 원래 허리춤
export const DANCES = ['허리춤', '가슴털기', '말춤', '만세춤', '엎드려뻗쳐'];
const S = Math.sin, PI = Math.PI;
export function groove(a, k, t, beat) {
  const Y = a.base || 0, b = beat * PI, hit = Math.abs(S(b)), sd = Math.floor(beat / 4) % 2 ? 1 : -1, { torso: T, head: H, armL: L, armR: R, legL: l, legR: r, body: B, pelvis: P } = a;
  if (k === 1) { // 가슴털기: 두 팔을 벌리고 가슴을 앞뒤로 퉁기면서 어깨를 빠르게 턴다
    const buzz = S(t * 34), burst = beat % 8 < 6 ? 1 : 0; T.rotation.x = -.3 + hit * .42; T.rotation.y = buzz * .24 * burst; T.rotation.z = sd * .14; T.position.x = buzz * .045 * burst; T.position.z = .05 + hit * .11;
    H.rotation.x = -.12 - hit * .12; H.rotation.y = -buzz * .2 * burst; H.rotation.z = -sd * .16; const up = burst ? 0 : 1; L.rotation.set(.5 - up * 2.9, 0, 1.05 + buzz * .22 * burst - up * .5); R.rotation.set(.5 - up * 2.9, 0, -1.05 + buzz * .22 * burst + up * .5);
    B.position.y = Y + -.03 - hit * .05; l.rotation.set(-.12 - hit * .1, 0, .2); r.rotation.set(-.12 - hit * .1, 0, -.2); P.rotation.y = 0;
  } else if (k === 2) { // 말춤: 고삐를 쥐고 폴짝폴짝
    const s = S(b * 2); B.position.y = Y + Math.abs(S(b * 2)) * .2; L.rotation.set(-1.35 + s * .28, 0, -.5); R.rotation.set(-1.35 + s * .28, 0, .5); T.rotation.set(.14, sd * .25, S(b) * .1); H.rotation.x = s * .14; l.rotation.set(s > 0 ? -.85 * s : 0, 0, .16); r.rotation.set(s < 0 ? .85 * s : 0, 0, -.16);
  } else if (k === 4) { // 엎드려뻗쳐: 바닥을 짚고 팔굽혀펴기
    const d = (1 - Math.cos(b)) / 2; B.rotation.x = 1.3 + d * .08; B.position.y = Y + .42 - d * .16; B.position.z = -.85; T.rotation.set(0, 0, 0); P.rotation.set(0, 0, 0); H.rotation.set(-1.0 - d * .1, S(b / 4) * .15, 0);
    L.rotation.set(-1.4, 0, .3 + d * .5); R.rotation.set(-1.4, 0, -.3 - d * .5); l.rotation.set(0, 0, .14); r.rotation.set(0, 0, -.14);
  } else { // 만세춤: 두 팔을 번갈아 찌르며 좌우로
    const s = S(b); B.position.y = Y + Math.abs(s) * .1; B.position.x = s * .16; L.rotation.set(-2.9 + (s > 0 ? 0 : .9), 0, .28); R.rotation.set(-2.9 + (s < 0 ? 0 : .9), 0, -.28); T.rotation.z = -s * .24; T.rotation.x = 0; H.rotation.z = s * .22; l.rotation.set(0, 0, .12 + Math.max(0, s) * .4); r.rotation.set(0, 0, -.12 - Math.max(0, -s) * .4);
  }
}
