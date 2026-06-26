export const parseFen = (fen) => {
  if (!fen) return Array(8).fill(null).map(() => Array(8).fill(null));
  
  const boardPart = fen.split(' ')[0];
  const ranks = boardPart.split('/');
  const board = [];
  
  for (let r = 0; r < 8; r++) {
    const rankRow = [];
    const rankStr = ranks[r];
    
    for (let c = 0; c < rankStr.length; c++) {
      const char = rankStr[c];
      if (isNaN(char)) {
        const isWhite = char === char.toUpperCase();
        rankRow.push({
          type: char.toLowerCase(),
          color: isWhite ? 'w' : 'b'
        });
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

export const getSquareName = (row, col) => {
  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];
  return files[col] + ranks[row];
};
