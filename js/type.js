// 全部的字都用一套：朱雀仿宋。它复刻自民国铅字，源头是宋代的木版书，笔画像刀刻的，粗细正好和山上的勾线一样。
// 只有一种粗细。字小了笔画会显细，刻在印上、牌上又要重一点，用的地方自己描一圈。
export const TYPE = 'Zhuque,"Zhuque Fangsong",STFangsong,"Songti SC","Noto Serif SC","Noto Serif CJK SC",serif';
// 切成词，断行、断列的时候别把一个词拆开
export const words = (() => {
  try {
    const S = new Intl.Segmenter('zh', { granularity: 'word' });
    return (t) => [...S.segment(t)].map((x) => x.segment);
  } catch {
    return (t) => t.match(/[!-\u2e7f]+|[^]/gu) || [];
  }
})();
