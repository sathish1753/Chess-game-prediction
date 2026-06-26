const parseBoard = (fenBoard) => {
  const board = [];
  const ranks = fenBoard.split('/');
  for (let r = 0; r < 8; r++) {
    const rankRow = [];
    const rankStr = ranks[r];
    for (let c = 0; c < rankStr.length; c++) {
      const char = rankStr[c];
      if (isNaN(char)) {
        rankRow.push(char);
      } else {
        const emptyCount = parseInt(char, 10);
        for (let i = 0; i < emptyCount; i++) {
          rankRow.push(null);
        }
      }
    }
    board.push(rankRow);
  }
  return board;
};

const PIECE_VALUES = {
  'P': 1.0, 'N': 3.2, 'B': 3.3, 'R': 5.0, 'Q': 9.0, 'K': 200.0,
  'p': -1.0, 'n': -3.2, 'b': -3.3, 'r': -5.0, 'q': -9.0, 'k': -200.0
};

// Piece-Square Tables (from White's perspective)
const pawnPST = [
  [ 0.0,  0.0,  0.0,  0.0,  0.0,  0.0,  0.0,  0.0],
  [ 0.5,  0.5,  0.5,  0.5,  0.5,  0.5,  0.5,  0.5],
  [ 0.1,  0.1,  0.2,  0.3,  0.3,  0.2,  0.1,  0.1],
  [ 0.05, 0.05, 0.1,  0.25, 0.25, 0.1,  0.05, 0.05],
  [ 0.0,  0.0,  0.0,  0.2,  0.2,  0.0,  0.0,  0.0],
  [ 0.05,-0.05,-0.1,  0.0,  0.0, -0.1, -0.05, 0.05],
  [ 0.05, 0.1,  0.1, -0.2, -0.2,  0.1,  0.1,  0.05],
  [ 0.0,  0.0,  0.0,  0.0,  0.0,  0.0,  0.0,  0.0]
];

const knightPST = [
  [-0.5, -0.4, -0.3, -0.3, -0.3, -0.3, -0.4, -0.5],
  [-0.4, -0.2,  0.0,  0.0,  0.0,  0.0, -0.2, -0.4],
  [-0.3,  0.0,  0.1,  0.15, 0.15,  0.1,  0.0, -0.3],
  [-0.3,  0.05, 0.15, 0.2,  0.2,  0.15, 0.05, -0.3],
  [-0.3,  0.0,  0.15, 0.2,  0.2,  0.15,  0.0, -0.3],
  [-0.3,  0.05, 0.1,  0.15, 0.15,  0.1,  0.05, -0.3],
  [-0.4, -0.2,  0.0,  0.05, 0.05,  0.0, -0.2, -0.4],
  [-0.5, -0.4, -0.3, -0.3, -0.3, -0.3, -0.4, -0.5]
];

const bishopPST = [
  [-0.2, -0.1, -0.1, -0.1, -0.1, -0.1, -0.1, -0.2],
  [-0.1,  0.0,  0.0,  0.0,  0.0,  0.0,  0.0, -0.1],
  [-0.1,  0.0,  0.05, 0.1,  0.1,  0.05, 0.0, -0.1],
  [-0.1,  0.05, 0.05, 0.1,  0.1,  0.05, 0.05, -0.1],
  [-0.1,  0.0,  0.1,  0.1,  0.1,  0.1,  0.0, -0.1],
  [-0.1,  0.1,  0.1,  0.1,  0.1,  0.1,  0.1, -0.1],
  [-0.1,  0.05, 0.0,  0.0,  0.0,  0.0,  0.05, -0.1],
  [-0.2, -0.1, -0.1, -0.1, -0.1, -0.1, -0.1, -0.2]
];

const rookPST = [
  [ 0.0,  0.0,  0.0,  0.0,  0.0,  0.0,  0.0,  0.0],
  [ 0.05, 0.1,  0.1,  0.1,  0.1,  0.1,  0.1,  0.05],
  [-0.05, 0.0,  0.0,  0.0,  0.0,  0.0,  0.0, -0.05],
  [-0.05, 0.0,  0.0,  0.0,  0.0,  0.0,  0.0, -0.05],
  [-0.05, 0.0,  0.0,  0.0,  0.0,  0.0,  0.0, -0.05],
  [-0.05, 0.0,  0.0,  0.0,  0.0,  0.0,  0.0, -0.05],
  [-0.05, 0.0,  0.0,  0.0,  0.0,  0.0,  0.0, -0.05],
  [ 0.0,  0.0,  0.0,  0.5,  0.5,  0.0,  0.0,  0.0]
];

const queenPST = [
  [-0.2, -0.1, -0.1, -0.05, -0.05, -0.1, -0.1, -0.2],
  [-0.1,  0.0,  0.0,  0.0,  0.0,  0.0,  0.0, -0.1],
  [-0.1,  0.0,  0.05, 0.05, 0.05, 0.05, 0.0, -0.1],
  [-0.05, 0.0,  0.05, 0.05, 0.05, 0.05, 0.0, -0.05],
  [ 0.0,  0.0,  0.05, 0.05, 0.05, 0.05, 0.0,  0.0],
  [-0.1,  0.05, 0.05, 0.05, 0.05, 0.05, 0.0, -0.1],
  [-0.1,  0.0,  0.05, 0.0,  0.0,  0.0,  0.0, -0.1],
  [-0.2, -0.1, -0.1, -0.05, -0.05, -0.1, -0.1, -0.2]
];

const kingPST = [
  [-0.3, -0.4, -0.4, -0.5, -0.5, -0.4, -0.4, -0.3],
  [-0.3, -0.4, -0.4, -0.5, -0.5, -0.4, -0.4, -0.3],
  [-0.3, -0.4, -0.4, -0.5, -0.5, -0.4, -0.4, -0.3],
  [-0.3, -0.4, -0.4, -0.5, -0.5, -0.4, -0.4, -0.3],
  [-0.2, -0.3, -0.3, -0.4, -0.4, -0.3, -0.3, -0.2],
  [-0.1, -0.2, -0.2, -0.2, -0.2, -0.2, -0.2, -0.1],
  [ 0.2,  0.2,  0.0,  0.0,  0.0,  0.0,  0.2,  0.2],
  [ 0.2,  0.3,  0.1,  0.0,  0.0,  0.1,  0.3,  0.2]
];

export const evaluatePosition = (fen) => {
  if (!fen) return 0.0;
  const parts = fen.split(' ');
  const boardStr = parts[0];
  
  const board = parseBoard(boardStr);
  let score = 0.0;
  
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      
      // Material score
      const val = PIECE_VALUES[piece] || 0;
      score += val;
      
      // Positional score
      const isWhite = piece === piece.toUpperCase();
      const pType = piece.toLowerCase();
      
      let pstValue = 0;
      const row = isWhite ? r : 7 - r;
      const col = isWhite ? c : 7 - c;
      
      switch (pType) {
        case 'p': pstValue = pawnPST[row][col]; break;
        case 'n': pstValue = knightPST[row][col]; break;
        case 'b': pstValue = bishopPST[row][col]; break;
        case 'r': pstValue = rookPST[row][col]; break;
        case 'q': pstValue = queenPST[row][col]; break;
        case 'k': pstValue = kingPST[row][col]; break;
      }
      
      score += isWhite ? pstValue : -pstValue;
    }
  }
  
  // Return evaluation rounded to 2 decimal places. 
  // White advantage is positive, Black is negative.
  return Math.round(score * 100) / 100;
};
