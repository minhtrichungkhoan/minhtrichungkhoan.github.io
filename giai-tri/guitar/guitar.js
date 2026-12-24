/* Lý thuyết và nội dung. Dây đánh số 6 (trầm nhất) tới 1 (cao nhất). Thế bấm ghi từ dây 6 tới dây 1. */
const NOTES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
const OPEN = { 6: 40, 5: 45, 4: 50, 3: 55, 2: 59, 1: 64 };
const QUAL = { "": ["Trưởng", [0, 4, 7]], m: ["Thứ", [0, 3, 7]], 7: ["7", [0, 4, 7, 10]], m7: ["m7", [0, 3, 7, 10]], maj7: ["maj7", [0, 4, 7, 11]], sus4: ["sus4", [0, 5, 7]], add9: ["add9", [0, 2, 4, 7]] };
// tên: [ngăn, ngón]
const LIB = {
  C: ["x32010", "x32010"], D: ["xx0232", "xx0132"], E: ["022100", "023100"], F: ["133211", "134211"], G: ["320003", "210003"], A: ["x02220", "x01230"], B: ["x24442", "x12341"], Bb: ["x13331", "x12341"],
  Am: ["x02210", "x02310"], Dm: ["xx0231", "xx0231"], Em: ["022000", "023000"], Bm: ["x24432", "x13421"], "F#m": ["244222", "134111"],
  C7: ["x32310", "x32410"], D7: ["xx0212", "xx0213"], E7: ["020100", "020100"], G7: ["320001", "320001"], A7: ["x02020", "x02030"], B7: ["x21202", "x21304"],
  Am7: ["x02010", "x02010"], Dm7: ["xx0211", "xx0211"], Em7: ["020000", "020000"], Cmaj7: ["x32000", "x32000"], Fmaj7: ["xx3210", "xx3210"], Gmaj7: ["320002", "320001"], Amaj7: ["x02120", "x02130"], Dmaj7: ["xx0222", "xx0111"], Emaj7: ["021100", "031200"],
  Asus4: ["x02230", "x01240"], Dsus4: ["xx0233", "xx0134"], Esus4: ["022200", "023400"], Cadd9: ["x32030", "x21030"], Gadd9: ["300203", "200103"], Dadd9: ["x54230", "x43120"],
  Bm7b5: ["x2323x", "x1324x"], Dm9: ["x5355x", "x2134x"], G13: ["3x345x", "1x234x"], Cmaj9: ["x3243x", "x2143x"], Adim7: ["x01212", "x01324"]
};
const FORM = {
  "": [[0, 2, 2, 1, 0, 0], "134211", ["x", 0, 2, 2, 2, 0], "x12341"], m: [[0, 2, 2, 0, 0, 0], "134111", ["x", 0, 2, 2, 1, 0], "x13421"],
  7: [[0, 2, 0, 1, 0, 0], "131211", ["x", 0, 2, 0, 2, 0], "x13141"], m7: [[0, 2, 0, 0, 0, 0], "131111", ["x", 0, 2, 0, 1, 0], "x13121"],
  maj7: [[0, "x", 1, 1, 0, "x"], "1x231x", ["x", 0, 2, 1, 2, 0], "x13241"], sus4: [[0, 2, 2, 2, 0, 0], "123411", ["x", 0, 2, 2, 3, 0], "x12341"],
  add9: [null, "", ["x", 0, -1, -3, 0, -3], "x32141"]
};
const split = n => { const m = n.match(/^([A-G][#b]?)(.*)$/); return [NOTES.indexOf({ Db: "C#", "D#": "Eb", Gb: "F#", "G#": "Ab", "A#": "Bb" }[m[1]] || m[1]), m[2]]; };
/* Trả về {f: [6 ngăn, dây 6 trước, -1 là bỏ], g: ngón, barre} */
function shape(name) {
  if (LIB[name]) { const [f, g] = LIB[name]; return { f: [...f].map(c => c === "x" ? -1 : +c), g: [...g].map(c => +c || 0) }; }
  const [r, q] = split(name), F = FORM[q]; if (!F) return null;
  const e = (r - 4 + 12) % 12 || 12, a = (r - 9 + 12) % 12 || 12; let useE = F[0] && e <= a; if (q === "add9") useE = false;
  const base = useE ? e : a + (q === "add9" && a < 3 ? 12 : 0), sh = useE ? F[0] : F[2], g = useE ? F[1] : F[3];
  return { f: sh.map(v => v === "x" ? -1 : v + base), g: [...g].map(c => +c || 0) };
}
const pitches = f => f.map((v, i) => v < 0 ? null : OPEN[6 - i] + v);
const transpose = (n, k) => { const [r, q] = split(n); return NOTES[(r + k + 120) % 12] + q; };

/* Điệu: mỗi bước là nửa phách (hoặc u phách). D quạt xuống, U quạt lên, P dây trầm gốc, Q dây trầm phụ, số là dây móc */
const PAT = {
  q4: { t: "Quạt xuống đều", m: 4, u: 1, s: ["D", "D", "D", "D"], bpm: 70 },
  ballad: { t: "Ballad quạt", m: 4, u: .5, s: ["D", "", "D", "U", "", "U", "D", "U"], bpm: 72 },
  rai: { t: "Ballad rải", m: 4, u: .5, s: ["P", "3", "2", "3", "1", "3", "2", "3"], bpm: 66 },
  slow: { t: "Slow rock", m: 4, u: 1 / 3, s: ["P", "3", "2", "1", "2", "3", "P", "3", "2", "1", "2", "3"], bpm: 60 },
  valse: { t: "Valse", m: 3, u: 1, s: ["P", "321", "321"], bpm: 100 },
  fox: { t: "Fox", m: 4, u: 1, s: ["P", "321", "Q", "321"], bpm: 110 },
  bolero: { t: "Bolero đơn giản", m: 4, u: .5, s: ["P", "", "321", "321", "Q", "", "321", ""], bpm: 84 },
  travis: { t: "Travis", m: 4, u: .5, s: ["P", "", "Q", "2", "P", "3", "Q", "1"], bpm: 80 },
  bossa: { t: "Bossa nova", m: 8, u: .5, s: ["P321", "", "", "321", "Q", "", "321", "", "P", "", "321", "", "Q", "321", "", ""], bpm: 120 }
};
const PROG = [["Vòng Am – F – C – G", "Am F C G"], ["Vòng C – G – Am – F", "C G Am F"], ["Vòng G – D – Em – C", "G D Em C"], ["Giọng Am buồn", "Am Dm E7 Am"], ["Vòng Canon", "C G Am Em F C F G"], ["Blues giọng A, 12 ô", "A7 A7 A7 A7 D7 D7 A7 A7 E7 D7 A7 E7"], ["Jazz 2–5–1", "Dm7 G7 Cmaj7 Cmaj7"]];

/* Bài học. ex: c = chuỗi hợp âm theo điệu, tab = "dây:ngăn" cách nhau bằng dấu cách, + là gảy cùng lúc, h p b là luyến, *n là số phách */
const LESSONS = [
  { id: "tu-the", lv: 1, part: "Bắt đầu", t: "Tư thế và tên dây", p: ["Ngồi thẳng, đặt đàn lên đùi, cần đàn hơi chếch lên. Ngón cái tay trái tựa sau cần, các ngón còn lại cong và bấm bằng đầu ngón, sát phím đàn về phía thùng.", "Từ dây trầm nhất tới dây cao nhất: 6 E, 5 A, 4 D, 3 G, 2 B, 1 E. Trên cần đàn trong ứng dụng, dây 1 nằm trên cùng, giống khi bạn cúi nhìn đàn của mình."], ex: [{ t: "Gảy sáu dây buông", tab: "6:0 5:0 4:0 3:0 2:0 1:0 2:0 3:0 4:0 5:0", u: 1, bpm: 60 }] },
  { id: "ngon", lv: 1, part: "Bắt đầu", t: "Khởi động ngón 1-2-3-4", p: ["Ngón 1 trỏ, 2 giữa, 3 áp út, 4 út. Mỗi ngón giữ một ngăn, giữ ngón cũ trên dây cho tới khi cần chuyển.", "Tập chậm sao cho từng nốt vang rõ, không bị rè. Đầu ngón đau trong vài tuần đầu là bình thường, đau cổ tay thì phải dừng và chỉnh tư thế."], ex: [{ t: "Đi từ dây 6 tới dây 1", tab: [6, 5, 4, 3, 2, 1].flatMap(s => [1, 2, 3, 4].map(f => s + ":" + f)).join(" "), bpm: 50 }, { t: "Bắt chéo 1-3-2-4", tab: [6, 5, 4, 3, 2, 1].flatMap(s => [1, 3, 2, 4].map(f => s + ":" + f)).join(" "), bpm: 50 }] },
  { id: "em-am", lv: 1, part: "Hợp âm mở", t: "Em và Am", p: ["Đặt ngón theo số trên hình, gảy từng dây để kiểm tra rồi mới quạt. Dấu x là không gảy dây đó, dấu o là dây buông.", "Từ Em sang Am, ngón 2 và 3 chuyển cùng lúc xuống một dây với hình gần như giữ nguyên."], ex: [{ t: "Em", c: "Em Em", pat: "q4", bpm: 60 }, { t: "Am", c: "Am Am", pat: "q4", bpm: 60 }, { t: "Chuyển Em và Am", c: "Em Am", pat: "q4", bpm: 60 }] },
  { id: "cgd", lv: 1, part: "Hợp âm mở", t: "C, G và D", p: ["Ba hợp âm này cùng Em, Am đủ để đệm rất nhiều bài. Từ Am sang C chỉ cần dời ngón 3, hai ngón kia giữ nguyên.", "Bí quyết chuyển nhanh: nhấc các ngón cùng lúc, định hình trên không, rồi đặt xuống cùng lúc."], ex: [{ t: "Am sang C", c: "Am C", pat: "q4", bpm: 60 }, { t: "G sang D", c: "G D", pat: "q4", bpm: 60 }, { t: "Cả vòng", c: "G D Em C", pat: "q4", bpm: 60 }] },
  { id: "quat", lv: 1, part: "Tay phải", t: "Quạt xuống và lên", p: ["Cổ tay thả lỏng, lắc đều như vẩy nước. Tay luôn đi xuống ở phách và đi lên ở nửa phách, kể cả khi không chạm dây.", "Quạt lên chỉ cần chạm 3 tới 4 dây cao."], ex: [{ t: "Ballad quạt, một hợp âm", c: "Em Em", pat: "ballad", bpm: 60 }, { t: "Ballad quạt cả vòng", c: "C G Am Em", pat: "ballad", bpm: 64 }] },
  { id: "rai", lv: 1, part: "Tay phải", t: "Rải hợp âm", p: ["Ngón cái (P) gảy dây trầm 6, 5, 4. Ngón trỏ gảy dây 3, ngón giữa dây 2, ngón áp út dây 1.", "Dây trầm là nốt gốc của hợp âm: C và Am bắt đầu ở dây 5, G và Em ở dây 6, D và Dm ở dây 4."], ex: [{ t: "Rải Am", c: "Am Am", pat: "rai", bpm: 56 }, { t: "Rải cả vòng", c: "C G Am Em", pat: "rai", bpm: 60 }] },
  { id: "giai-dieu", lv: 1, part: "Tay phải", t: "Giai điệu đầu tiên", p: ["Đây là đoạn mở đầu Khúc hoan ca của Beethoven. Đọc tab: số là ngăn cần bấm, hàng là dây, 0 là dây buông.", "Bấm ngón 1 ở ngăn 1 và ngón 3 ở ngăn 3."], ex: [{ t: "Khúc hoan ca", tab: "1:0 1:0 1:1 1:3 1:3 1:1 1:0 2:3 2:1 2:1 2:3 1:0 1:0*1.5 2:3*.5 2:3*2 1:0 1:0 1:1 1:3 1:3 1:1 1:0 2:3 2:1 2:1 2:3 1:0 2:3*1.5 2:1*.5 2:1*2", u: 1, bpm: 84 }] },
  { id: "slow", lv: 1, part: "Điệu đệm hát", t: "Slow rock và Valse", p: ["Slow rock chia mỗi phách làm ba, đếm 1-2-3 4-5-6. Valse có ba phách: một nốt trầm rồi hai lần móc hợp âm.", "Giữ nhịp quan trọng hơn bấm đúng. Lỡ hợp âm thì bỏ qua và vào lại ở ô nhịp sau."], ex: [{ t: "Slow rock", c: "Am Dm E7 Am", pat: "slow", bpm: 52 }, { t: "Valse", c: "C Am Dm G7", pat: "valse", bpm: 90 }] },
  { id: "fa", lv: 1, part: "Điệu đệm hát", t: "Hợp âm F", p: ["Bắt đầu với Fmaj7 vì không phải chặn. Khi quen, chuyển sang F đầy đủ: ngón 1 nằm ngang chặn cả sáu dây ở ngăn 1, hơi nghiêng về cạnh ngón.", "Nếu dây bị câm, đẩy ngón chặn sát phím hơn và kéo nhẹ cánh tay về sau thay vì bóp mạnh ngón cái."], ex: [{ t: "Dùng Fmaj7", c: "Am Fmaj7 C G", pat: "ballad", bpm: 60 }, { t: "Dùng F chặn", c: "Am F C G", pat: "ballad", bpm: 60 }] },
  { id: "chan", lv: 2, part: "Cần đàn", t: "Hợp âm chặn hai dạng", p: ["Dạng E: thế bấm E dời lên, nốt gốc ở dây 6. Dạng A: thế bấm A dời lên, nốt gốc ở dây 5. Thuộc tên nốt trên hai dây này là bấm được mọi hợp âm trưởng, thứ, 7.", "Dây 6: ngăn 1 F, 3 G, 5 A, 7 B, 8 C. Dây 5: ngăn 2 B, 3 C, 5 D, 7 E, 8 F."], ex: [{ t: "Dạng E: F#m và Gm", c: "F#m Gm", pat: "q4", bpm: 60 }, { t: "Dạng A: Bm và Cm", c: "Bm Cm", pat: "q4", bpm: 60 }, { t: "Kết hợp", c: "Bm G D F#m", pat: "ballad", bpm: 66 }] },
  { id: "ngucung", lv: 2, part: "Cần đàn", t: "Gam ngũ cung La thứ", p: ["Năm nốt A, C, D, E, G. Đây là gam dùng nhiều nhất trong solo rock, blues và nhiều giai điệu Việt Nam.", "Ngón 1 giữ ngăn 5, ngón 3 ngăn 7, ngón 4 ngăn 8. Muốn sang giọng khác chỉ cần dời cả hình sao cho nốt đầu trên dây 6 là nốt chủ."], ex: [{ t: "Đi lên rồi đi xuống", tab: "6:5 6:8 5:5 5:7 4:5 4:7 3:5 3:7 2:5 2:8 1:5 1:8 1:5 2:8 2:5 3:7 3:5 4:7 4:5 5:7 5:5 6:8 6:5*2", base: 5, bpm: 70 }, { t: "Chuỗi ba nốt", tab: "6:5 6:8 5:5 6:8 5:5 5:7 5:5 5:7 4:5 5:7 4:5 4:7 4:5 4:7 3:5 4:7 3:5 3:7 3:5 3:7 2:5 3:7 2:5 2:8", base: 5, u: 1 / 3, bpm: 60 }] },
  { id: "gamtruong", lv: 2, part: "Cần đàn", t: "Gam Đô trưởng", p: ["C D E F G A B C. Vừa đi gam vừa đọc tên nốt để nhớ cần đàn.", "Hợp âm của giọng C được xếp từ gam này: C, Dm, Em, F, G, Am. Biết điều đó, bạn đoán được phần lớn hợp âm của một bài."], ex: [{ t: "Một quãng tám", tab: "5:3 4:0 4:2 4:3 3:0 3:2 2:0 2:1 2:0 3:2 3:0 4:3 4:2 4:0 5:3*2", bpm: 72 }, { t: "Hợp âm theo bậc", c: "C Dm Em F G Am G C", pat: "q4", bpm: 76 }] },
  { id: "luyen", lv: 2, part: "Kỹ thuật", t: "Luyến và nhấn dây", p: ["Luyến lên (h): gảy một lần rồi đập ngón xuống ngăn cao hơn. Luyến xuống (p): giật nhẹ ngón ra để nốt thấp vang. Hai nốt phải to đều nhau.", "Nhấn dây (b): đẩy dây lên cho cao độ tăng một cung, dùng ngón 3 với ngón 1 và 2 đỡ phía sau. Trong bài, 7 nhấn phải nghe như ngăn 9."], ex: [{ t: "Luyến lên, luyến xuống", tab: "3:5 3:7h 3:5p 4:7 3:5 3:7h 3:5p 4:7 2:5 2:8h 2:5p 3:7 2:5 2:8h 2:5p 3:7", base: 5, bpm: 64 }, { t: "Câu solo có nhấn", tab: "3:7b*1 2:5 2:8 2:5 3:7 3:5 4:7*1 3:5 4:7 4:5 4:7*2", base: 5, bpm: 66 }] },
  { id: "travis", lv: 2, part: "Kỹ thuật", t: "Fingerstyle kiểu Travis", p: ["Ngón cái đi đều từng phách, luân phiên giữa hai dây trầm. Các ngón còn lại chen vào nửa phách.", "Tập riêng ngón cái cho tới khi nó chạy tự động, rồi thêm từng nốt một."], ex: [{ t: "Một hợp âm", c: "C C", pat: "travis", bpm: 60 }, { t: "Cả vòng", c: "C Am Dm G", pat: "travis", bpm: 70 }] },
  { id: "blues", lv: 2, part: "Phong cách", t: "Blues 12 ô nhịp", p: ["Khung 12 ô ở giọng A: bốn ô A7, hai ô D7, hai ô A7, rồi E7, D7, A7, E7.", "Đệm shuffle: giữ dây trầm buông và luân phiên ngăn 2, ngăn 4 ở dây kế bên. Gam ngũ cung La thứ dùng để solo trên cả vòng này."], ex: [{ t: "Shuffle trên A", tab: "5:0+4:2 5:0+4:2 5:0+4:4 5:0+4:4 5:0+4:2 5:0+4:2 5:0+4:4 5:0+4:4", bpm: 90 }, { t: "Cả 12 ô", c: "A7 A7 A7 A7 D7 D7 A7 A7 E7 D7 A7 E7", pat: "ballad", bpm: 84 }] },
  { id: "bolero", lv: 2, part: "Phong cách", t: "Bolero và Bossa nova", p: ["Bolero có nhiều cách đệm. Bản ở đây được rút gọn: nốt trầm, hai tiếng móc liền, nốt trầm phụ rồi một tiếng móc.", "Bossa nova: ngón cái giữ nhịp đều, ba ngón còn lại móc lệch phách. Một chu kỳ dài hai ô nhịp."], ex: [{ t: "Bolero", c: "Am Dm E7 Am", pat: "bolero", bpm: 76 }, { t: "Bossa nova", c: "Dm7 G7 Cmaj7 Cmaj7", pat: "bossa", bpm: 100 }] },
  { id: "mau", lv: 2, part: "Phong cách", t: "Hợp âm màu", p: ["Hợp âm 7, 9, 13 thêm nốt để tiếng dày và mềm hơn. Chỉ cần gảy 4 dây, bỏ bớt nốt trùng.", "Vòng 2–5–1 là nền của jazz và nhiều bản tình ca: Dm9, G13, Cmaj9. Để ý các ngón di chuyển rất ít giữa ba thế."], ex: [{ t: "Vòng 2–5–1", c: "Dm9 G13 Cmaj9 Cmaj9", pat: "q4", bpm: 66 }, { t: "2–5–1 giọng thứ", c: "Bm7b5 E7 Am7 Am7", pat: "q4", bpm: 66 }] }
];
if (typeof module !== "undefined") module.exports = { NOTES, OPEN, QUAL, LIB, shape, split, pitches, transpose, PAT, PROG, LESSONS };
