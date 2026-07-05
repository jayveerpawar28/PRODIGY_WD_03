(function() {
    "use strict";

    const boardEl = document.getElementById('board');
    const statusEl = document.getElementById('statusMessage');
    const resetBtn = document.getElementById('resetBtn');
    const scoreX = document.getElementById('scoreX');
    const scoreO = document.getElementById('scoreO');
    const scoreDraw = document.getElementById('scoreDraw');
    const modeBtns = document.querySelectorAll('.mode-btn');

    let board = Array(9).fill(null);
    let currentPlayer = 'X';
    let gameActive = true;
    let mode = 'ai';         // 'ai' or 'two'
    let scores = { X: 0, O: 0, draw: 0 };
    let aiTimeout = null;
    let winCombo = null;

    const winPatterns = [
        [0,1,2], [3,4,5], [6,7,8],
        [0,3,6], [1,4,7], [2,5,8],
        [0,4,8], [2,4,6]
    ];

    function renderBoard() {
        boardEl.innerHTML = '';
        for (let i = 0; i < 9; i++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            cell.dataset.index = i;
            if (board[i] === 'X') {
                cell.textContent = '✕';
                cell.classList.add('x-mark');
            } else if (board[i] === 'O') {
                cell.textContent = '◯';
                cell.classList.add('o-mark');
            }
            if (winCombo && winCombo.includes(i)) {
                cell.classList.add('win-highlight');
            }
            cell.addEventListener('click', () => handleCellClick(i));
            boardEl.appendChild(cell);
        }
    }

    function updateStatus(message, isWin = false) {
        statusEl.textContent = message;
        if (isWin) {
            statusEl.style.color = '#b3d9ff';
        } else {
            statusEl.style.color = '#b8cbff';
        }
    }

    function checkWinner() {
        for (let pattern of winPatterns) {
            const [a,b,c] = pattern;
            if (board[a] && board[a] === board[b] && board[a] === board[c]) {
                winCombo = pattern;
                return board[a];
            }
        }
        if (board.every(cell => cell !== null)) return 'draw';
        return null;
    }

    function handleGameOver(winner) {
        gameActive = false;
        if (winner === 'X') {
            scores.X++;
            scoreX.textContent = scores.X;
            updateStatus('✕ wins!', true);
        } else if (winner === 'O') {
            scores.O++;
            scoreO.textContent = scores.O;
            updateStatus('◯ wins!', true);
        } else if (winner === 'draw') {
            scores.draw++;
            scoreDraw.textContent = scores.draw;
            updateStatus('Draw 🤝');
        }
        renderBoard();
        if (mode === 'ai' && winner === 'O' && !aiTimeout) {
            // AI won, nothing else
        }
    }

    function makeMove(index, player) {
        if (!gameActive) return false;
        if (board[index] !== null) return false;
        if (player !== currentPlayer) return false;

        board[index] = player;
        renderBoard();

        const winner = checkWinner();
        if (winner) {
            handleGameOver(winner);
            return true;
        }

        // switch player
        currentPlayer = (currentPlayer === 'X' ? 'O' : 'X');
        if (mode === 'ai' && currentPlayer === 'O' && gameActive) {
            updateStatus('AI thinking ...');
            scheduleAIMove();
        } else if (gameActive) {
            updateStatus(`${currentPlayer === 'X' ? '✕' : '◯'} turn`);
        }
        return true;
    }

    // ----- AI (minimax) -----
    function minimax(boardArr, depth, isMaximizing) {
        const result = evaluateBoard(boardArr);
        if (result === 'X') return -10 + depth;
        if (result === 'O') return 10 - depth;
        if (result === 'draw') return 0;

        if (isMaximizing) {
            let best = -Infinity;
            for (let i = 0; i < 9; i++) {
                if (boardArr[i] === null) {
                    boardArr[i] = 'O';
                    const val = minimax(boardArr, depth + 1, false);
                    boardArr[i] = null;
                    best = Math.max(best, val);
                }
            }
            return best;
        } else {
            let best = Infinity;
            for (let i = 0; i < 9; i++) {
                if (boardArr[i] === null) {
                    boardArr[i] = 'X';
                    const val = minimax(boardArr, depth + 1, true);
                    boardArr[i] = null;
                    best = Math.min(best, val);
                }
            }
            return best;
        }
    }

    function evaluateBoard(boardArr) {
        for (let pattern of winPatterns) {
            const [a,b,c] = pattern;
            if (boardArr[a] && boardArr[a] === boardArr[b] && boardArr[a] === boardArr[c]) {
                return boardArr[a];
            }
        }
        if (boardArr.every(cell => cell !== null)) return 'draw';
        return null;
    }

    function getBestAIMove() {
        let bestScore = -Infinity;
        let bestMove = null;
        const boardCopy = [...board];
        for (let i = 0; i < 9; i++) {
            if (boardCopy[i] === null) {
                boardCopy[i] = 'O';
                const score = minimax(boardCopy, 0, false);
                boardCopy[i] = null;
                if (score > bestScore) {
                    bestScore = score;
                    bestMove = i;
                }
            }
        }
        return bestMove;
    }

    function scheduleAIMove() {
        if (aiTimeout) clearTimeout(aiTimeout);
        aiTimeout = setTimeout(() => {
            aiTimeout = null;
            if (!gameActive) return;
            if (mode !== 'ai') return;
            if (currentPlayer !== 'O') return;
            const move = getBestAIMove();
            if (move !== null && board[move] === null) {
                makeMove(move, 'O');
            } else {
                // fallback: if no move (should not happen)
                if (board.every(cell => cell !== null)) {
                    const winner = checkWinner();
                    if (winner) handleGameOver(winner);
                }
            }
        }, 120);
    }

    // ----- reset -----
    function resetGame() {
        if (aiTimeout) {
            clearTimeout(aiTimeout);
            aiTimeout = null;
        }
        board = Array(9).fill(null);
        currentPlayer = 'X';
        gameActive = true;
        winCombo = null;
        renderBoard();
        updateStatus('Your turn (X)');
        if (mode === 'ai') {
            // if AI starts? No, X always starts.
        }
    }

    // ----- cell click handler -----
    function handleCellClick(index) {
        if (!gameActive) return;
        if (mode === 'ai' && currentPlayer === 'O') return; // AI turn
        if (board[index] !== null) return;
        makeMove(index, currentPlayer);
    }

    // ----- mode switch -----
    function setMode(newMode) {
        if (newMode === mode) return;
        mode = newMode;
        modeBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.mode === mode);
        });
        resetGame();
        // extra: if mode = ai and currentPlayer === O ? no, X starts
        if (mode === 'ai' && currentPlayer === 'O') {
            // not happen after reset
        }
    }

    // ----- score reset -----
    function resetScores() {
        scores = { X: 0, O: 0, draw: 0 };
        scoreX.textContent = '0';
        scoreO.textContent = '0';
        scoreDraw.textContent = '0';
    }

    // ----- init events -----
    function init() {
        modeBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const newMode = e.currentTarget.dataset.mode;
                setMode(newMode);
                resetScores();
                resetGame();
            });
        });

        resetBtn.addEventListener('click', () => {
            resetScores();
            resetGame();
        });

        // initial render
        resetGame();
        // set active mode button
        document.querySelector('.mode-btn[data-mode="ai"]').classList.add('active');
        mode = 'ai';
    }

    init();
})();