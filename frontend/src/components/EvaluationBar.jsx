import React from 'react';

const EvaluationBar = ({ evaluation }) => {
  // Clamp evaluation between -10.0 and +10.0
  const clampedEval = Math.max(-10, Math.min(10, evaluation));
  
  // Calculate percentage of white's bar height.
  // -10.0 => 0% (full Black), 0 => 50% (Equal), +10.0 => 100% (full White)
  // Since we want White to fill from bottom, White height = percentage.
  const whitePercentage = ((clampedEval + 10) / 20) * 100;
  
  const displayValue = evaluation > 0 
    ? `+${evaluation.toFixed(1)}` 
    : evaluation === 0 
      ? '0.0' 
      : evaluation.toFixed(1);

  // Position label in the middle, but adjust colors for readability
  const labelColor = whitePercentage > 50 ? '#0f172a' : '#ffffff';

  return (
    <div className="eval-bar-wrapper">
      <div className="eval-bar">
        {/* White evaluation space (expanding from bottom) */}
        <div 
          className="eval-bar-white" 
          style={{ height: `${whitePercentage}%` }}
        />
        {/* Label floating over the bar */}
        <span 
          className="eval-bar-label select-none" 
          style={{ color: labelColor }}
        >
          {displayValue}
        </span>
      </div>
      <div className="eval-bar-legend">
        <span>Engine Eval</span>
      </div>
    </div>
  );
};

export default EvaluationBar;
