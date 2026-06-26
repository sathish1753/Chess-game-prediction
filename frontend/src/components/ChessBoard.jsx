import React from 'react';
import { parseFen } from '../utils/chessUtils';

const squareToCoords = (square) => {
  if (!square || square.length < 2) return null;
  const file = square.charCodeAt(0) - 97; // 'a' = 97
  const rank = 8 - parseInt(square[1], 10);
  if (file >= 0 && file < 8 && rank >= 0 && rank < 8) {
    return { row: rank, col: file };
  }
  return null;
};

const ChessBoard = ({ fen, lastMove, orientation = 'white' }) => {
  const board = parseFen(fen);
  
  // Parse last move for highlighting
  let highlightSquares = [];
  if (lastMove && lastMove.length >= 4) {
    const fromSquare = lastMove.slice(0, 2);
    const toSquare = lastMove.slice(2, 4);
    const fromCoords = squareToCoords(fromSquare);
    const toCoords = squareToCoords(toSquare);
    if (fromCoords) highlightSquares.push(fromCoords);
    if (toCoords) highlightSquares.push(toCoords);
  }

  const squares = [];
  
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      // Adjust indexes based on white or black orientation
      const row = orientation === 'black' ? 7 - r : r;
      const col = orientation === 'black' ? 7 - c : c;
      
      const isDark = (r + c) % 2 === 1;
      // Beautiful dark slate green vs warm cream palette
      const squareColor = isDark ? '#769656' : '#eeeed2';
      
      const piece = board[row][col];
      const isHighlighted = highlightSquares.some(h => h.row === row && h.col === col);
      
      squares.push({
        r: row,
        c: col,
        gridX: c * 100,
        gridY: r * 100,
        color: squareColor,
        piece,
        isHighlighted
      });
    }
  }

  return (
    <div className="chess-board-container">
      <svg viewBox="0 0 800 800" className="chess-board-svg">
        {/* Render tiles */}
        {squares.map((sq, i) => (
          <g key={i}>
            <rect
              x={sq.gridX}
              y={sq.gridY}
              width="100"
              height="100"
              fill={sq.color}
            />
            {sq.isHighlighted && (
              <rect
                x={sq.gridX}
                y={sq.gridY}
                width="100"
                height="100"
                fill="rgba(245, 158, 11, 0.4)" // Neon amber highlight
                style={{ mixBlendMode: 'multiply' }}
              />
            )}
          </g>
        ))}

        {/* Coordinate Labels */}
        {Array.from({ length: 8 }).map((_, idx) => {
          const fileLabel = orientation === 'black' 
            ? String.fromCharCode(104 - idx) 
            : String.fromCharCode(97 + idx);
          const rankLabel = orientation === 'black'
            ? (idx + 1).toString()
            : (8 - idx).toString();

          return (
            <React.Fragment key={idx}>
              {/* Rank indicators (numbers) */}
              <text
                x="6"
                y={idx * 100 + 22}
                fontSize="16"
                fontWeight="700"
                fill={idx % 2 === 0 ? '#769656' : '#eeeed2'}
                style={{ fontFamily: 'monospace', pointerEvents: 'none' }}
              >
                {rankLabel}
              </text>
              {/* File indicators (letters) */}
              <text
                x={idx * 100 + 88}
                y="792"
                fontSize="16"
                fontWeight="700"
                fill={idx % 2 === 0 ? '#eeeed2' : '#769656'}
                style={{ fontFamily: 'monospace', pointerEvents: 'none' }}
                textAnchor="end"
              >
                {fileLabel}
              </text>
            </React.Fragment>
          );
        })}

        {/* Render Chess Pieces */}
        {squares.map((sq, i) => {
          if (!sq.piece) return null;
          const pieceCode = `${sq.piece.color}${sq.piece.type.toUpperCase()}`;
          return (
            <image
              key={`piece-${i}`}
              href={`https://lichess1.org/assets/piece/cburnett/${pieceCode}.svg`}
              x={sq.gridX + 4}
              y={sq.gridY + 4}
              height="92"
              width="92"
              className="chess-piece"
              style={{ transition: 'transform 0.15s ease-out' }}
            />
          );
        })}
      </svg>
    </div>
  );
};

export default ChessBoard;
