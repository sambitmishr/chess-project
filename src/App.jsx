import { useState, useEffect, useCallback, useRef } from "react";
import { Chess } from "chess.js";

// Uses chess.js library - BSD 2-Clause License
// Magical chess game with Harry Potter theme by Sambit Mishra

const PIECES = {
  K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘", P: "♙",
  k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟",
};

const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

// Simple AI using minimax
function evaluateBoard(chess) {
  let score = 0;
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (piece) {
        const value = PIECE_VALUES[piece.type] || 0;
        score += piece.color === 'w' ? value : -value;
      }
    }
  }
  return score;
}

function minimax(chess, depth, alpha, beta, maximizing) {
  if (depth === 0 || chess.isGameOver()) {
    return { score: evaluateBoard(chess) };
  }
  
  const moves = chess.moves({ verbose: true });
  let best = maximizing ? { score: -Infinity } : { score: Infinity };
  
  for (const move of moves) {
    chess.move(move);
    const result = minimax(chess, depth - 1, alpha, beta, !maximizing);
    chess.undo();
    
    if (maximizing) {
      if (result.score > best.score) {
        best = { score: result.score, move };
      }
      alpha = Math.max(alpha, result.score);
    } else {
      if (result.score < best.score) {
        best = { score: result.score, move };
      }
      beta = Math.min(beta, result.score);
    }
    
    if (beta <= alpha) break;
  }
  
  return best;
}

function getAIMove(chess) {
  return minimax(chess, 3, -Infinity, Infinity, false).move;
}

function getBestMove(chess) {
  return minimax(chess, 3, -Infinity, Infinity, chess.turn() === 'w').move;
}

function playSound(type) {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);
  
  if (type === "move") {
    osc.frequency.value = 440;
    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.1);
  } else if (type === "capture") {
    osc.frequency.value = 330;
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.15);
  } else if (type === "check") {
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.2);
  }
}

function FloatingPieces() {
  const pieces = ['♔', '♕', '♖', '♗', '♘', '♙'];
  return (
    <div style={S.floatingContainer}>
      {[...Array(12)].map((_, i) => (
        <div
          key={i}
          style={{
            ...S.floatingPiece,
            left: `${Math.random() * 100}%`,
            animationDelay: `${Math.random() * 5}s`,
            animationDuration: `${15 + Math.random() * 10}s`,
            fontSize: `${40 + Math.random() * 40}px`,
          }}
        >
          {pieces[Math.floor(Math.random() * pieces.length)]}
        </div>
      ))}
    </div>
  );
}

function MagicParticles() {
  return (
    <div style={S.particlesContainer}>
      {[...Array(30)].map((_, i) => (
        <div
          key={i}
          style={{
            ...S.particle,
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            animationDelay: `${Math.random() * 3}s`,
            animationDuration: `${2 + Math.random() * 2}s`,
          }}
        />
      ))}
    </div>
  );
}

export default function App() {
  const [screen, setScreen] = useState("menu"); // menu, setup, game
  const [mode, setMode] = useState(null); // 2p, ai
  const [timeControl, setTimeControl] = useState(null); // null, bullet, blitz, rapid
  const [game, setGame] = useState(new Chess());
  const [selected, setSelected] = useState(null);
  const [legalMoves, setLegalMoves] = useState([]);
  const [moveHistory, setMoveHistory] = useState([]);
  const [aiThinking, setAiThinking] = useState(false);
  const [lastMove, setLastMove] = useState(null);
  const [draggedPiece, setDraggedPiece] = useState(null);
  const [showHint, setShowHint] = useState(false);
  const [hintMove, setHintMove] = useState(null);
  const [whiteTime, setWhiteTime] = useState(null);
  const [blackTime, setBlackTime] = useState(null);
  const [timerActive, setTimerActive] = useState(false);

  const timerRef = useRef(null);

  // Timer setup
  const TIME_CONTROLS = {
    bullet: 60, // 1 minute
    blitz: 180, // 3 minutes
    rapid: 600, // 10 minutes
  };

  useEffect(() => {
    if (timeControl && screen === "game") {
      setWhiteTime(TIME_CONTROLS[timeControl]);
      setBlackTime(TIME_CONTROLS[timeControl]);
      setTimerActive(true);
    }
  }, [timeControl, screen]);

  useEffect(() => {
    if (!timerActive || !timeControl) return;

    timerRef.current = setInterval(() => {
      if (game.turn() === 'w') {
        setWhiteTime(prev => {
          if (prev <= 0) {
            setTimerActive(false);
            return 0;
          }
          return prev - 1;
        });
      } else {
        setBlackTime(prev => {
          if (prev <= 0) {
            setTimerActive(false);
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [timerActive, game.turn(), timeControl]);

  useEffect(() => {
    if (whiteTime === 0 || blackTime === 0) {
      setTimerActive(false);
    }
  }, [whiteTime, blackTime]);

  // AI move
  useEffect(() => {
    if (mode === "ai" && game.turn() === 'b' && !game.isGameOver() && !aiThinking && screen === "game") {
      setAiThinking(true);
      setTimeout(() => {
        const aiMove = getAIMove(game);
        if (aiMove) {
          makeMove(aiMove.from, aiMove.to, aiMove.promotion);
        }
        setAiThinking(false);
      }, 500);
    }
  }, [game.turn(), mode, screen]);

  function startGame(gameMode, timer) {
    setMode(gameMode);
    setTimeControl(timer);
    setScreen("game");
    setGame(new Chess());
    setMoveHistory([]);
    setLastMove(null);
    setSelected(null);
    setLegalMoves([]);
    setShowHint(false);
    setHintMove(null);
  }

  function resetToMenu() {
    setScreen("menu");
    setMode(null);
    setTimeControl(null);
    setGame(new Chess());
    setMoveHistory([]);
    setWhiteTime(null);
    setBlackTime(null);
    setTimerActive(false);
    setShowHint(false);
    setHintMove(null);
  }

  function makeMove(from, to, promotion) {
    try {
      const move = game.move({ from, to, promotion: promotion || 'q' });
      if (move) {
        playSound(move.captured ? "capture" : "move");
        setMoveHistory(prev => [...prev, move.san]);
        setLastMove({ from, to });
        setSelected(null);
        setLegalMoves([]);
        setShowHint(false);
        setHintMove(null);
        setGame(new Chess(game.fen()));
        
        if (game.isCheck()) {
          playSound("check");
        }
      }
    } catch (e) {
      console.log("Invalid move");
    }
  }

  function handleSquareClick(square) {
    if (aiThinking || game.isGameOver()) return;
    if (mode === "ai" && game.turn() === 'b') return;

    const piece = game.get(square);
    
    if (selected) {
      const isLegal = legalMoves.includes(square);
      if (isLegal) {
        makeMove(selected, square);
      } else if (piece && piece.color === game.turn()) {
        setSelected(square);
        setLegalMoves(game.moves({ square, verbose: true }).map(m => m.to));
      } else {
        setSelected(null);
        setLegalMoves([]);
      }
    } else {
      if (piece && piece.color === game.turn()) {
        setSelected(square);
        setLegalMoves(game.moves({ square, verbose: true }).map(m => m.to));
      }
    }
  }

  function handleDragStart(e, square) {
    if (aiThinking || game.isGameOver()) return;
    if (mode === "ai" && game.turn() === 'b') return;
    
    const piece = game.get(square);
    if (piece && piece.color === game.turn()) {
      setDraggedPiece(square);
      setSelected(square);
      setLegalMoves(game.moves({ square, verbose: true }).map(m => m.to));
    }
  }

  function handleDrop(e, square) {
    e.preventDefault();
    if (!draggedPiece) return;
    
    const isLegal = legalMoves.includes(square);
    if (isLegal) {
      makeMove(draggedPiece, square);
    }
    
    setDraggedPiece(null);
    setSelected(null);
    setLegalMoves([]);
  }

  function toggleHint() {
    if (!showHint) {
      const best = getBestMove(game);
      if (best) {
        setHintMove(best);
        setShowHint(true);
      }
    } else {
      setShowHint(false);
      setHintMove(null);
    }
  }

  function formatTime(seconds) {
    if (seconds === null) return "--:--";
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  const board = game.board();
  const captured = { w: [], b: [] };
  
  // Calculate captured pieces
  const allPieces = { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 };
  const currentPieces = { w: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 }, b: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 } };
  
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (piece) {
        currentPieces[piece.color][piece.type]++;
      }
    }
  }
  
  for (const type of ['p', 'n', 'b', 'r', 'q']) {
    const whiteMissing = allPieces[type] - currentPieces.w[type];
    const blackMissing = allPieces[type] - currentPieces.b[type];
    for (let i = 0; i < whiteMissing; i++) captured.b.push(type.toUpperCase());
    for (let i = 0; i < blackMissing; i++) captured.w.push(type);
  }

  const materialCount = (color) => {
    return captured[color].reduce((sum, p) => sum + (PIECE_VALUES[p.toLowerCase()] || 0), 0);
  };

  const isLight = (r, c) => (r + c) % 2 === 0;

  // MENU SCREEN
  if (screen === "menu") {
    return (
      <div style={S.menuBg}>
        <FloatingPieces />
        <MagicParticles />
        
        <div style={S.menuCard}>
          <div style={S.magicGlow} />
          
          <div style={S.logoSection}>
            <div style={S.logoIcon}>♟</div>
            <h1 style={S.logoText}>WIZARD'S CHESS</h1>
            <div style={S.subtitle}>The Ancient Game of Strategy</div>
          </div>

          <div style={S.ornamentLine} />

          <div style={S.modeSection}>
            <button
              style={S.modeCard}
              onClick={() => setScreen("setup")}
            >
              <div style={S.modeIcon}>⚔️</div>
              <div style={S.modeTitle}>Begin Your Challenge</div>
              <div style={S.modeDesc}>Choose your opponent and time control</div>
              <div style={S.shimmer} />
            </button>
          </div>

          <div style={S.credits}>Created by Sambit Mishra</div>
        </div>
      </div>
    );
  }

  // SETUP SCREEN
  if (screen === "setup") {
    return (
      <div style={S.menuBg}>
        <FloatingPieces />
        <MagicParticles />
        
        <div style={S.setupCard}>
          <button style={S.backBtn} onClick={() => setScreen("menu")}>
            ← Return to Hall
          </button>

          <h2 style={S.setupTitle}>Choose Your Challenge</h2>

          <div style={S.setupSection}>
            <div style={S.sectionLabel}>Opponent</div>
            <div style={S.optionsGrid}>
              <button
                style={{...S.optionCard, ...(mode === "2p" ? S.optionSelected : {})}}
                onClick={() => setMode("2p")}
              >
                <div style={{fontSize: 36}}>👥</div>
                <div style={{fontSize: 16, fontWeight: 700}}>Two Wizards</div>
                <div style={{fontSize: 12, color: "#d4a574"}}>Local duel</div>
              </button>
              <button
                style={{...S.optionCard, ...(mode === "ai" ? S.optionSelected : {})}}
                onClick={() => setMode("ai")}
              >
                <div style={{fontSize: 36}}>🧙</div>
                <div style={{fontSize: 16, fontWeight: 700}}>Dark Wizard</div>
                <div style={{fontSize: 12, color: "#d4a574"}}>You play White</div>
              </button>
            </div>
          </div>

          <div style={S.setupSection}>
            <div style={S.sectionLabel}>Time Control</div>
            <div style={S.optionsGrid}>
              <button
                style={{...S.optionCard, ...(timeControl === null ? S.optionSelected : {})}}
                onClick={() => setTimeControl(null)}
              >
                <div style={{fontSize: 28}}>∞</div>
                <div style={{fontSize: 14, fontWeight: 700}}>Unlimited</div>
                <div style={{fontSize: 11, color: "#d4a574"}}>No timer</div>
              </button>
              <button
                style={{...S.optionCard, ...(timeControl === "bullet" ? S.optionSelected : {})}}
                onClick={() => setTimeControl("bullet")}
              >
                <div style={{fontSize: 28}}>⚡</div>
                <div style={{fontSize: 14, fontWeight: 700}}>Bullet</div>
                <div style={{fontSize: 11, color: "#d4a574"}}>1 min</div>
              </button>
              <button
                style={{...S.optionCard, ...(timeControl === "blitz" ? S.optionSelected : {})}}
                onClick={() => setTimeControl("blitz")}
              >
                <div style={{fontSize: 28}}>🔥</div>
                <div style={{fontSize: 14, fontWeight: 700}}>Blitz</div>
                <div style={{fontSize: 11, color: "#d4a574"}}>3 min</div>
              </button>
              <button
                style={{...S.optionCard, ...(timeControl === "rapid" ? S.optionSelected : {})}}
                onClick={() => setTimeControl("rapid")}
              >
                <div style={{fontSize: 28}}>⏱️</div>
                <div style={{fontSize: 14, fontWeight: 700}}>Rapid</div>
                <div style={{fontSize: 11, color: "#d4a574"}}>10 min</div>
              </button>
            </div>
          </div>

          <button
            style={{...S.startBtn, opacity: mode ? 1 : 0.5}}
            onClick={() => mode && startGame(mode, timeControl)}
            disabled={!mode}
          >
            <span style={{fontSize: 20}}>⚔️</span>
            Begin the Duel
          </button>
        </div>
      </div>
    );
  }

  // GAME SCREEN
  return (
    <div style={S.gameBg}>
      <div style={S.gameContainer}>
        <div style={S.gameHeader}>
          <div style={{display: "flex", alignItems: "center", gap: 12}}>
            <span style={{fontSize: 24}}>♟</span>
            <div>
              <div style={{fontSize: 18, fontWeight: 700, color: "#fff"}}>WIZARD'S CHESS</div>
              <div style={{fontSize: 11, color: "#d4a574", letterSpacing: 1}}>
                {mode === "2p" ? "TWO WIZARDS" : "VS DARK WIZARD"}
              </div>
            </div>
          </div>
          <button style={S.menuBtn} onClick={resetToMenu}>
            ← Hall
          </button>
        </div>

        <div style={S.gameLayout}>
          {/* LEFT PANEL */}
          <div style={S.leftPanel}>
            {/* Black Player */}
            <div style={S.playerPanel}>
              <div style={S.playerInfo}>
                <div style={{display: "flex", alignItems: "center", gap: 8}}>
                  <div style={S.turnDot(game.turn() === 'b')} />
                  <div style={{fontSize: 15, fontWeight: 600}}>
                    {mode === "ai" ? "Dark Wizard" : "Black"}
                  </div>
                </div>
                {timeControl && (
                  <div style={{
                    ...S.timer,
                    color: blackTime <= 10 ? "#ef4444" : "#fff",
                    background: game.turn() === 'b' ? "rgba(245,158,11,0.2)" : "rgba(255,255,255,0.05)",
                  }}>
                    {formatTime(blackTime)}
                  </div>
                )}
              </div>
              <div style={S.capturedRow}>
                {captured.w.map((p, i) => (
                  <span key={i} style={S.capturedPiece}>{PIECES[p]}</span>
                ))}
                {materialCount("w") > 0 && (
                  <span style={S.materialAdv}>+{materialCount("w")}</span>
                )}
              </div>
            </div>

            {/* Board */}
            <div style={S.boardWrapper}>
              <div style={S.board}>
                {board.map((row, r) => (
                  <div key={r} style={{display: "flex"}}>
                    {row.map((piece, c) => {
                      const square = String.fromCharCode(97 + c) + (8 - r);
                      const light = isLight(r, c);
                      const isSelected = selected === square;
                      const isLegal = legalMoves.includes(square);
                      const isLast = lastMove && (lastMove.from === square || lastMove.to === square);
                      const isHint = showHint && hintMove && (hintMove.from === square || hintMove.to === square);
                      const inCheck = piece && piece.type === 'k' && piece.color === game.turn() && game.inCheck();
                      const isDragging = draggedPiece === square;

                      return (
                        <div
                          key={c}
                          onClick={() => handleSquareClick(square)}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={(e) => handleDrop(e, square)}
                          style={{
                            ...S.square,
                            background: isSelected ? "#f6f669" :
                                       inCheck ? "#ef4444" :
                                       isHint ? "#22c55e" :
                                       isLast ? (light ? "#cdd26a" : "#aaa23a") :
                                       light ? "#f0d9b5" : "#b58863",
                            cursor: piece && piece.color === game.turn() ? "grab" : "default",
                          }}
                        >
                          {r === 0 && <span style={{...S.coord, bottom: 2, right: 2}}>{String.fromCharCode(97+c)}</span>}
                          {c === 0 && <span style={{...S.coord, top: 2, left: 2}}>{8-r}</span>}
                          
                          {isLegal && <div style={piece ? S.legalRing : S.legalDot} />}
                          
                          {piece && !isDragging && (
                            <span
                              draggable={piece.color === game.turn()}
                              onDragStart={(e) => handleDragStart(e, square)}
                              style={{
                                ...S.piece,
                              color: piece.color === 'w' ? "#b8860b" : "#000000",
textShadow: piece.color === 'w'
  ? "-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000, 0 0 8px #fff, 0 0 12px #fff, 2px 2px 6px rgba(0,0,0,0.8)"
  : "0 0 6px #fff, 0 0 10px rgba(255,255,255,0.6), 2px 2px 4px rgba(0,0,0,0.8)",
                               filter: isSelected ? "drop-shadow(0 0 20px #f59e0b)" : "drop-shadow(0 2px 4px rgba(0,0,0,0.3))",
transform: isSelected ? "scale(1.15) translateY(-8px)" : "scale(1)",
transition: "all 0.3s ease",
animation: isSelected ? "float 1.5s ease-in-out infinite" : "none",
                              }}
                            >
                              {PIECES[piece.color === 'w' ? piece.type.toUpperCase() : piece.type]}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            {/* White Player */}
            <div style={S.playerPanel}>
              <div style={S.playerInfo}>
                <div style={{display: "flex", alignItems: "center", gap: 8}}>
                  <div style={S.turnDot(game.turn() === 'w')} />
                  <div style={{fontSize: 15, fontWeight: 600}}>
                    {mode === "ai" ? "You" : "White"}
                  </div>
                </div>
                {timeControl && (
                  <div style={{
                    ...S.timer,
                    color: whiteTime <= 10 ? "#ef4444" : "#fff",
                    background: game.turn() === 'w' ? "rgba(245,158,11,0.2)" : "rgba(255,255,255,0.05)",
                  }}>
                    {formatTime(whiteTime)}
                  </div>
                )}
              </div>
              <div style={S.capturedRow}>
                {captured.b.map((p, i) => (
                  <span key={i} style={S.capturedPiece}>{PIECES[p]}</span>
                ))}
                {materialCount("b") > 0 && (
                  <span style={S.materialAdv}>+{materialCount("b")}</span>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT PANEL */}
          <div style={S.rightPanel}>
            {/* Status */}
            {(game.isCheckmate() || game.isDraw() || whiteTime === 0 || blackTime === 0) && (
              <div style={S.statusCard}>
                <div style={{fontSize: 16, fontWeight: 700, color: "#fff"}}>
                  {game.isCheckmate() ? `${game.turn() === 'w' ? 'Black' : 'White'} wins by checkmate! 🎉` :
                   whiteTime === 0 ? "Black wins on time! ⏱️" :
                   blackTime === 0 ? "White wins on time! ⏱️" :
                   game.isStalemate() ? "Stalemate - Draw! 🤝" :
                   game.isThreefoldRepetition() ? "Draw by repetition! 🔄" :
                   game.isInsufficientMaterial() ? "Draw - Insufficient material! ⚖️" :
                   "Draw! 🤝"}
                </div>
                <button style={S.playAgainBtn} onClick={resetToMenu}>
                  New Game
                </button>
              </div>
            )}

            {game.inCheck() && !game.isCheckmate() && (
              <div style={{...S.statusCard, background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.3)"}}>
                <div style={{fontSize: 14, fontWeight: 600, color: "#fca5a5"}}>
                  {game.turn() === 'w' ? 'White' : 'Black'} is in check! ⚠️
                </div>
              </div>
            )}

            {/* Controls */}
            <div style={S.controlCard}>
              <button
                style={{...S.hintBtn, opacity: (game.isGameOver() || (mode === "ai" && game.turn() === 'b')) ? 0.5 : 1}}
                onClick={toggleHint}
                disabled={game.isGameOver() || (mode === "ai" && game.turn() === 'b')}
              >
                <span style={{fontSize: 20}}>💡</span>
                {showHint ? "Hide Hint" : "Show Hint"}
              </button>
            </div>

            {/* Move History */}
            <div style={S.historyCard}>
              <div style={S.historyTitle}>SPELL BOOK</div>
              <div style={S.historyScroll}>
                {moveHistory.length === 0 ? (
                  <div style={{color: "#6b7280", fontSize: 12, textAlign: "center", padding: 20}}>
                    No moves yet
                  </div>
                ) : (
                  <div style={{display: "flex", flexDirection: "column", gap: 4}}>
                    {moveHistory.map((move, i) => {
                      if (i % 2 === 0) {
                        return (
                          <div key={i} style={S.moveRow}>
                            <span style={S.moveNum}>{Math.floor(i/2) + 1}.</span>
                            <span style={S.moveText}>{move}</span>
                            {moveHistory[i + 1] && (
                              <span style={S.moveText}>{moveHistory[i + 1]}</span>
                            )}
                          </div>
                        );
                      }
                      return null;
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Info */}
            <div style={S.infoCard}>
              <div style={{fontSize: 11, color: "#9ca3af", lineHeight: 1.7}}>
                <div style={{marginBottom: 6, color: "#d4a574", fontWeight: 600}}>
                  Wizard's Guide:
                </div>
                <div>• Click or drag to cast moves</div>
                <div>• Green = hint from ancient magic</div>
                <div>• Yellow = your last spell</div>
                {timeControl && <div>• Red timer = time running low!</div>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const S = {
  // MENU STYLES
  menuBg: {
    minHeight: "100vh",
    background: "linear-gradient(135deg, #1a0b0b 0%, #2d1b1b 50%, #1a0b0b 100%)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontFamily: "'Cinzel', 'Trajan Pro', serif",
    position: "relative",
    overflow: "hidden",
  },
  floatingContainer: {
    position: "absolute",
    width: "100%",
    height: "100%",
    overflow: "hidden",
    pointerEvents: "none",
  },
  floatingPiece: {
    position: "absolute",
    color: "rgba(212, 165, 116, 0.15)",
    animation: "float 15s infinite ease-in-out",
    textShadow: "0 0 20px rgba(212, 165, 116, 0.3)",
  },
  particlesContainer: {
    position: "absolute",
    width: "100%",
    height: "100%",
    overflow: "hidden",
    pointerEvents: "none",
  },
  particle: {
    position: "absolute",
    width: "3px",
    height: "3px",
    background: "#d4a574",
    borderRadius: "50%",
    boxShadow: "0 0 10px #d4a574",
    animation: "sparkle 3s infinite",
  },
  menuCard: {
    position: "relative",
    background: "rgba(26, 11, 11, 0.85)",
    backdropFilter: "blur(20px)",
    border: "2px solid rgba(212, 165, 116, 0.3)",
    borderRadius: 20,
    padding: "60px 80px",
    boxShadow: "0 40px 80px rgba(0, 0, 0, 0.8), 0 0 100px rgba(212, 165, 116, 0.1)",
    textAlign: "center",
    maxWidth: 600,
    zIndex: 1,
  },
  magicGlow: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: "radial-gradient(circle at 50% 0%, rgba(212, 165, 116, 0.15), transparent 70%)",
    borderRadius: 20,
    pointerEvents: "none",
  },
  logoSection: {
    position: "relative",
    zIndex: 1,
  },
  logoIcon: {
    fontSize: 80,
    marginBottom: 20,
    filter: "drop-shadow(0 0 20px rgba(212, 165, 116, 0.6))",
    animation: "glow 2s infinite alternate",
  },
  logoText: {
    fontSize: 48,
    fontWeight: 700,
    background: "linear-gradient(135deg, #d4a574 0%, #f4d7a8 50%, #d4a574 100%)",
    WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent",
    letterSpacing: 6,
    margin: "0 0 10px 0",
    textShadow: "0 0 30px rgba(212, 165, 116, 0.5)",
  },
  subtitle: {
    color: "#a8845f",
    fontSize: 14,
    letterSpacing: 3,
    textTransform: "uppercase",
    marginBottom: 40,
  },
  ornamentLine: {
    height: 2,
    background: "linear-gradient(90deg, transparent, #d4a574, transparent)",
    margin: "40px 0",
    boxShadow: "0 0 10px rgba(212, 165, 116, 0.5)",
  },
  modeSection: {
    marginBottom: 40,
  },
  modeCard: {
    position: "relative",
    width: "100%",
    background: "rgba(212, 165, 116, 0.05)",
    border: "2px solid rgba(212, 165, 116, 0.3)",
    borderRadius: 16,
    padding: "32px",
    cursor: "pointer",
    transition: "all 0.3s ease",
    overflow: "hidden",
  },
  shimmer: {
    position: "absolute",
    top: 0,
    left: "-100%",
    width: "100%",
    height: "100%",
    background: "linear-gradient(90deg, transparent, rgba(212, 165, 116, 0.2), transparent)",
    animation: "shimmer 3s infinite",
  },
  modeIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  modeTitle: {
    fontSize: 24,
    fontWeight: 700,
    color: "#d4a574",
    marginBottom: 8,
    letterSpacing: 2,
  },
  modeDesc: {
    fontSize: 13,
    color: "#a8845f",
    letterSpacing: 1,
  },
  credits: {
    fontSize: 11,
    color: "#6b5844",
    letterSpacing: 2,
    marginTop: 30,
  },

  // SETUP STYLES
  setupCard: {
    position: "relative",
    background: "rgba(26, 11, 11, 0.9)",
    backdropFilter: "blur(20px)",
    border: "2px solid rgba(212, 165, 116, 0.3)",
    borderRadius: 20,
    padding: "40px 50px",
    boxShadow: "0 40px 80px rgba(0, 0, 0, 0.8)",
    maxWidth: 700,
    zIndex: 1,
  },
  backBtn: {
    background: "rgba(212, 165, 116, 0.1)",
    border: "1px solid rgba(212, 165, 116, 0.3)",
    color: "#d4a574",
    padding: "10px 20px",
    borderRadius: 8,
    cursor: "pointer",
    fontSize: 13,
    fontWeight: 600,
    marginBottom: 30,
  },
  setupTitle: {
    fontSize: 32,
    fontWeight: 700,
    background: "linear-gradient(135deg, #d4a574, #f4d7a8)",
    WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent",
    textAlign: "center",
    marginBottom: 40,
    letterSpacing: 3,
  },
  setupSection: {
    marginBottom: 35,
  },
  sectionLabel: {
    fontSize: 14,
    color: "#d4a574",
    letterSpacing: 2,
    textTransform: "uppercase",
    marginBottom: 15,
    fontWeight: 600,
  },
  optionsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
    gap: 12,
  },
  optionCard: {
    background: "rgba(212, 165, 116, 0.05)",
    border: "2px solid rgba(212, 165, 116, 0.2)",
    borderRadius: 12,
    padding: "20px",
    cursor: "pointer",
    transition: "all 0.3s ease",
    color: "#d4a574",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 8,
  },
  optionSelected: {
    background: "rgba(212, 165, 116, 0.2)",
    border: "2px solid rgba(212, 165, 116, 0.6)",
    boxShadow: "0 0 20px rgba(212, 165, 116, 0.3)",
  },
  startBtn: {
    width: "100%",
    background: "linear-gradient(135deg, #d4a574, #c4955f)",
    border: "none",
    borderRadius: 12,
    padding: "18px",
    color: "#1a0b0b",
    fontSize: 18,
    fontWeight: 700,
    cursor: "pointer",
    letterSpacing: 2,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    marginTop: 30,
    boxShadow: "0 8px 24px rgba(212, 165, 116, 0.3)",
  },

  // GAME STYLES
  gameBg: {
    minHeight: "100vh",
    background: "linear-gradient(135deg, #0f0808 0%, #1a0b0b 100%)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontFamily: "'Cinzel', serif",
    padding: 20,
  },
  gameContainer: {
    width: "100%",
    maxWidth: 1200,
  },
  gameHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  menuBtn: {
    background: "rgba(212, 165, 116, 0.1)",
    border: "1px solid rgba(212, 165, 116, 0.3)",
    color: "#d4a574",
    padding: "10px 20px",
    borderRadius: 8,
    cursor: "pointer",
    fontSize: 13,
    fontWeight: 600,
  },
  gameLayout: {
    display: "grid",
    gridTemplateColumns: "auto 300px",
    gap: 20,
  },
  leftPanel: {
    display: "flex",
    flexDirection: "column",
    gap: 12,
  },
  rightPanel: {
    display: "flex",
    flexDirection: "column",
    gap: 12,
  },
  playerPanel: {
    background: "rgba(26, 11, 11, 0.6)",
    backdropFilter: "blur(10px)",
    border: "1px solid rgba(212, 165, 116, 0.2)",
    borderRadius: 12,
    padding: "14px 18px",
  },
  playerInfo: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    color: "#d4a574",
  },
  turnDot: (active) => ({
    width: 10,
    height: 10,
    borderRadius: "50%",
    background: active ? "#f59e0b" : "#4a3728",
    boxShadow: active ? "0 0 12px #f59e0b" : "none",
    transition: "all 0.3s",
  }),
  timer: {
    fontSize: 18,
    fontWeight: 700,
    fontFamily: "'Courier New', monospace",
    padding: "6px 14px",
    borderRadius: 8,
    border: "1px solid rgba(212, 165, 116, 0.3)",
  },
  capturedRow: {
    display: "flex",
    alignItems: "center",
    gap: 4,
    minHeight: 28,
    flexWrap: "wrap",
  },
  capturedPiece: {
    fontSize: 18,
    opacity: 0.6,
    color: "#d4a574",
  },
  materialAdv: {
    fontSize: 12,
    fontWeight: 700,
    color: "#f59e0b",
    marginLeft: 8,
  },
  boardWrapper: {
    display: "flex",
    justifyContent: "center",
  },
  board: {
    border: "4px solid #8b6914",
    borderRadius: 8,
    overflow: "hidden",
    boxShadow: "0 20px 60px rgba(0, 0, 0, 0.9), inset 0 0 60px rgba(139, 105, 20, 0.2)",
  },
  square: {
    width: 64,
    height: 64,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    transition: "background 0.2s",
  },
  piece: {
    fontSize: 48,
    lineHeight: 1,
    userSelect: "none",
    cursor: "grab",
    position: "relative",
    zIndex: 2,
    transition: "all 0.2s",
  },
  coord: {
    position: "absolute",
    fontSize: 9,
    fontWeight: 600,
    color: "rgba(0, 0, 0, 0.3)",
    pointerEvents: "none",
  },
  legalDot: {
    position: "absolute",
    width: 18,
    height: 18,
    borderRadius: "50%",
    background: "rgba(0, 0, 0, 0.25)",
    zIndex: 1,
  },
  legalRing: {
    position: "absolute",
    width: "85%",
    height: "85%",
    border: "5px solid rgba(0, 0, 0, 0.3)",
    borderRadius: "50%",
    boxSizing: "border-box",
    zIndex: 1,
  },
  statusCard: {
    background: "rgba(34, 197, 94, 0.15)",
    border: "1px solid rgba(34, 197, 94, 0.3)",
    borderRadius: 12,
    padding: "16px 20px",
    display: "flex",
    flexDirection: "column",
    gap: 12,
    alignItems: "center",
  },
  playAgainBtn: {
    background: "#22c55e",
    border: "none",
    borderRadius: 8,
    color: "#0f0808",
    padding: "10px 24px",
    cursor: "pointer",
    fontWeight: 700,
    fontSize: 14,
  },
  controlCard: {
    background: "rgba(26, 11, 11, 0.6)",
    backdropFilter: "blur(10px)",
    border: "1px solid rgba(212, 165, 116, 0.2)",
    borderRadius: 12,
    padding: "14px",
  },
  hintBtn: {
    width: "100%",
    background: "rgba(245, 158, 11, 0.15)",
    border: "1px solid rgba(245, 158, 11, 0.3)",
    borderRadius: 8,
    color: "#f59e0b",
    padding: "12px",
    cursor: "pointer",
    fontSize: 14,
    fontWeight: 600,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  historyCard: {
    background: "rgba(26, 11, 11, 0.6)",
    backdropFilter: "blur(10px)",
    border: "1px solid rgba(212, 165, 116, 0.2)",
    borderRadius: 12,
    padding: "16px 18px",
    flex: 1,
    display: "flex",
    flexDirection: "column",
  },
  historyTitle: {
    fontSize: 12,
    fontWeight: 700,
    color: "#d4a574",
    letterSpacing: 2,
    marginBottom: 12,
  },
  historyScroll: {
    overflowY: "auto",
    maxHeight: 300,
    flex: 1,
  },
  moveRow: {
    display: "grid",
    gridTemplateColumns: "30px 1fr 1fr",
    gap: 8,
    padding: "6px 8px",
    borderRadius: 6,
    background: "rgba(212, 165, 116, 0.05)",
    marginBottom: 4,
  },
  moveNum: {
    fontSize: 11,
    color: "#6b5844",
    fontWeight: 600,
  },
  moveText: {
    fontSize: 12,
    color: "#d4a574",
    fontFamily: "'Courier New', monospace",
    fontWeight: 600,
  },
  infoCard: {
    background: "rgba(26, 11, 11, 0.6)",
    backdropFilter: "blur(10px)",
    border: "1px solid rgba(212, 165, 116, 0.2)",
    borderRadius: 12,
    padding: "14px 16px",
  },
};

// Add keyframes in a style tag
const styleSheet = document.createElement("style");
styleSheet.textContent = `
  @keyframes float {
    0%, 100% { transform: translateY(0) rotate(0deg); }
    50% { transform: translateY(-30px) rotate(10deg); }
  }
  @keyframes sparkle {
    0%, 100% { opacity: 0; transform: scale(0); }
    50% { opacity: 1; transform: scale(1); }
  }
  @keyframes glow {
    0% { filter: drop-shadow(0 0 20px rgba(212, 165, 116, 0.4)); }
    100% { filter: drop-shadow(0 0 30px rgba(212, 165, 116, 0.8)); }
  }
  @keyframes shimmer {
    0% { left: -100%; }
    100% { left: 100%; }
  }
`;
document.head.appendChild(styleSheet);
