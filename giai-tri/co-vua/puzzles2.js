/* Bài tập nâng cao, đã kiểm bằng Stockfish. w: thắng quân, m3: chiếu hết 3 nước */
const PUZZLES2 = [
  {"id": "w-1", "k": "w", "f": "7k/1R4p1/2p4p/8/6rP/P7/Q2r3K/8 w - - 2 47", "m": ["a2d2", "h6h5", "b7b8"], "n": "Hậu"},
  {"id": "w-2", "k": "w", "f": "5R2/6pk/7p/4p3/4P2P/4r3/1p6/2RK1B2 b - - 0 47", "m": ["e3e1", "d1e1", "b2c1q"], "n": "Xe"},
  {"id": "w-3", "k": "w", "f": "3q4/R1n5/5R1k/1rN4p/3P1n1P/3Q1Pp1/8/6K1 b - - 0 49", "m": ["d8f6", "d3c2", "f6d4"], "n": "Hậu"},
  {"id": "w-4", "k": "w", "f": "5k2/1p2N2p/2pr1b2/7p/r7/1B3NP1/4RP1P/6K1 b - - 0 35", "m": ["a4a1", "g1g2", "f6e7"], "n": "Xe"},
  {"id": "w-5", "k": "w", "f": "4r3/pBr1kppp/3q4/1R1pn3/P5P1/3P3P/5P2/3Q1RK1 w - - 6 26", "m": ["b5d5", "c7b7", "d5d6"], "n": "Xe"},
  {"id": "w-6", "k": "w", "f": "r5k1/p3b1pp/p1p1N2q/5P2/3B2n1/P3N1P1/1P6/2KR1R2 w - - 1 30", "m": ["f1h1", "h6e3", "d4e3"], "n": "Xe"},
  {"id": "w-7", "k": "w", "f": "2k2r2/pr5p/2b2q1P/2p5/2P1p1p1/Q1N5/2PP1PP1/3K1BNR b - - 3 28", "m": ["f6f2", "f1e2", "f2g2"], "n": "Hậu"},
  {"id": "w-8", "k": "w", "f": "r5r1/1p2bk2/p1n5/1p2B3/n1p3p1/1N1BP3/P5PP/RN2KR2 b - - 3 22", "m": ["f7e6", "e5d4", "c4d3"], "n": "Vua"},
  {"id": "w-9", "k": "w", "f": "r3k3/p4pp1/b1pbp2r/4Bn1p/1q1P1N1P/5Q2/1PP2PP1/2KR3R w q - 0 21", "m": ["f3c6", "e8e7", "c6a8"], "n": "Hậu"},
  {"id": "w-10", "k": "w", "f": "3r1rk1/ppp2ppp/2q5/2b1p3/P5P1/2BP2P1/1PP3BP/R1Q1K2R b KQ - 0 16", "m": ["c6g2", "h1f1", "g2h2"], "n": "Hậu"},
  {"id": "w-11", "k": "w", "f": "2kr1b1r/ppp2pp1/2n3q1/4p2p/QPP5/P1NBKN2/1B4PP/R6R b - - 0 15", "m": ["d8d3", "e3f2", "e5e4"], "n": "Xe"},
  {"id": "w-12", "k": "w", "f": "1r1q3r/3n1p2/p1pp2pk/2p2pNp/2P1PPbP/PPQP4/R5P1/5RK1 w - - 0 29", "m": ["g5f7", "h6h7", "f7d8"], "n": "Mã"},
  {"id": "w-13", "k": "w", "f": "r1bq3r/1ppp1kp1/2nb1n1p/8/2PP4/1QN1P3/P4PPP/R1B1KB1R w KQ - 0 10", "m": ["c4c5", "f7e7", "c5d6"], "n": "Tốt"},
  {"id": "w-14", "k": "w", "f": "r2qk2r/ppp1ppbp/6pn/n2p4/N2P4/4BPPP/PPP2P2/R2QKB1R w KQkq - 3 9", "m": ["d1d2", "h6f5", "d2a5"], "n": "Hậu"},
  {"id": "w-15", "k": "w", "f": "r2qkb1r/5ppp/p2p4/1ppPp3/3n2b1/P1PP2P1/1P1N1P1P/R1BQKB1R w KQkq - 1 11", "m": ["f2f3", "d4f3", "d2f3"], "n": "Tốt"},
  {"id": "w-16", "k": "w", "f": "8/6p1/1p6/1B3P2/P6p/k6P/1pK5/8 b - - 1 50", "m": ["a3a2", "b5c4", "a2a1", "c2d2", "b2b1q"], "n": "Vua"},
  {"id": "w-17", "k": "w", "f": "2r3k1/1b1n1r2/6qp/p2p2PN/1n1P4/4B2Q/1P1NKPP1/1R3B1R b - - 0 23", "m": ["b7a6", "e2e1", "b4c2", "e1d1", "c2e3"], "n": "Tượng"},
  {"id": "w-18", "k": "w", "f": "r1br2k1/1p5p/4p1p1/pBn1Qp2/1n6/1P2P3/P2N1PPP/2R1K2R b K - 0 18", "m": ["c5d3", "b5d3", "b4d3", "e1e2", "d3e5"], "n": "Mã"},
  {"id": "w-19", "k": "w", "f": "r1bq1rk1/pp1n1pp1/4p2p/2p1P2Q/2Pp1PPR/N2Pn3/1P1BB3/3RK1N1 b - - 0 17", "m": ["d8h4", "h5h4", "e3g2", "e1f2", "g2h4"], "n": "Hậu"},
  {"id": "w-20", "k": "w", "f": "r1b1kbr1/pp2qn2/2p1Npp1/4n2p/1P1BN1P1/1QP1p3/P3BP1P/R3K2R w KQq - 2 17", "m": ["e6c7", "e7c7", "e4f6", "e8e7", "f6g8"], "n": "Mã"},
  {"id": "m3-1", "k": "m3", "f": "4r1k1/5p2/p5p1/5p1p/1RP2K2/3r2P1/7P/8 b - - 0 32", "m": ["e8e4", "f4g5", "g8g7", "c4c5", "f7f6"], "n": "Xe"},
  {"id": "m3-2", "k": "m3", "f": "1R6/1K1k1pp1/2r1p3/N3P3/7P/5PP1/5b2/5n2 w - - 0 50", "m": ["a5c6", "f2b6", "b7b6", "f1g3", "b8d8"], "n": "Mã"},
  {"id": "m3-3", "k": "m3", "f": "2br4/ppR1p1k1/5q2/3p4/1n1P4/1P2PpPp/7P/2R2BK1 b - - 1 30", "m": ["f3f2", "g1h1", "f6f3", "f1g2", "h3g2"], "n": "Tốt"},
  {"id": "m3-4", "k": "m3", "f": "5rr1/p3Q3/1p1P4/1Npk2pp/P2p4/2P1B1P1/1P2K2P/R7 w - - 6 33", "m": ["c3c4", "d5c4", "e7e6", "c4b4", "e3d2"], "n": "Tốt"},
  {"id": "m3-5", "k": "m3", "f": "3k1b1r/1p1Pp2p/6p1/r1p1Nnp1/pq6/7B/3RQP1P/4K2R w K - 1 29", "m": ["e5f7", "d8c7", "d7d8q", "c7c6", "f7e5"], "n": "Mã"}
];
if (typeof module !== "undefined") module.exports = PUZZLES2;
