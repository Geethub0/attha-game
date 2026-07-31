import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Trophy, Users, Star, Skull, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Bot, User, Wifi, Copy, Check, Save, Upload, Undo2, Layers, HelpCircle, Volume2, VolumeX } from 'lucide-react';
import Peer from 'peerjs';
import HowToPlay from './components/HowToPlay';
import WinOverlay from './components/WinOverlay';
import * as sfx from './lib/sfx';

function ModeBtn({ onClick, children, className }) {
  return (
    <button
      type="button"
      onClick={() => { sfx.playTap(); onClick(); }}
      className={`flex items-center gap-2 rounded-xl px-4 py-3 font-semibold text-white transition active:scale-[0.98] ${className}`}
    >
      {children}
    </button>
  );
}

export default function BoardGame() {
  // Each color's path around the board
  // Position 0 is the first square AFTER home
  // Outer circle: positions 0-14 (15 squares)
  // Inner circle: positions 15-22 (8 squares leading to heaven)
  // Heaven: position 23
  const paths = {
    // Yellow: home [4,2], enters inner from [4,1], spirals through inner circle to heaven
    // Outer (0-14): around the board edge
    // Inner (15-22): [3,1]→[2,1]→[1,1]→[1,2]→[1,3]→[2,3]→[3,3]→[3,2]
    // Heaven (23): [2,2]
    yellow: [
      [4,3],[4,4],[3,4],[2,4],[1,4],[0,4],[0,3],[0,2],  // 0-7
      [0,1],[0,0],[1,0],[2,0],[3,0],[4,0],[4,1],        // 8-14 (enters inner after 14)
      [3,1],[2,1],[1,1],[1,2],[1,3],[2,3],[3,3],[3,2]   // 15-22 inner circle, then 23=heaven [2,2]
    ],
    // Green: home [2,4], enters inner from [1,4], spirals through inner circle to heaven
    // Outer (0-14): opposite direction - goes up first then around
    // Inner (15-22): [3,3]→[3,2]→[3,1]→[2,1]→[1,1]→[1,2]→[1,3]→[2,3]
    // Heaven (23): [2,2]
    green: [
      [1,4],[0,4],[0,3],[0,2],[0,1],[0,0],[1,0],[2,0],  // 0-7
      [3,0],[4,0],[4,1],[4,2],[4,3],[4,4],[3,4],        // 8-14 (enters inner after 14)
      [3,3],[3,2],[3,1],[2,1],[1,1],[1,2],[1,3],[2,3]   // 15-22 inner circle, then 23=heaven [2,2]
    ],
    // Blue: home [0,2], enters inner from [0,3], spirals through inner circle to heaven
    // Outer (0-14): around the board edge
    // Inner (15-22): [1,3]→[2,3]→[3,3]→[3,2]→[3,1]→[2,1]→[1,1]→[1,2]
    // Heaven (23): [2,2]
    blue: [
      [0,1],[0,0],[1,0],[2,0],[3,0],[4,0],[4,1],[4,2],  // 0-7
      [4,3],[4,4],[3,4],[2,4],[1,4],[0,4],[0,3],        // 8-14 (enters inner after 14)
      [1,3],[2,3],[3,3],[3,2],[3,1],[2,1],[1,1],[1,2]   // 15-22 inner circle, then 23=heaven [2,2]
    ],
    // Red: home [2,0], enters inner from [1,0], spirals through inner circle to heaven
    // Outer (0-14): around the board edge
    // Inner (15-22): [1,1]→[1,2]→[1,3]→[2,3]→[3,3]→[3,2]→[3,1]→[2,1]
    // Heaven (23): [2,2]
    red: [
      [3,0],[4,0],[4,1],[4,2],[4,3],[4,4],[3,4],[2,4],  // 0-7
      [1,4],[0,4],[0,3],[0,2],[0,1],[0,0],[1,0],        // 8-14 (enters inner after 14)
      [1,1],[1,2],[1,3],[2,3],[3,3],[3,2],[3,1],[2,1]   // 15-22 inner circle, then 23=heaven [2,2]
    ]
  };

  // Inner circle starts at position 15 (after the 15 outer squares 0-14)
  // Heaven is at position 23 (beyond position 22)
  const INNER_CIRCLE_START = 15;
  const HEAVEN_POS = 23;

  // Starting positions for each color - these are safe zones
  const startingSquares = {
    yellow: [4, 2],
    green: [2, 4],
    blue: [0, 2],
    red: [2, 0]
  };

  const allColors = ['yellow', 'green', 'blue', 'red'];
  // 3D coin color classes with lighting effects
  const colorClasses = {
    yellow: 'bg-gradient-to-br from-yellow-200 via-yellow-400 to-amber-600 shadow-[0_3px_6px_rgba(0,0,0,0.4),inset_0_2px_4px_rgba(255,255,255,0.6),inset_0_-2px_4px_rgba(0,0,0,0.3)]',
    green: 'bg-gradient-to-br from-green-300 via-green-500 to-emerald-700 shadow-[0_3px_6px_rgba(0,0,0,0.4),inset_0_2px_4px_rgba(255,255,255,0.6),inset_0_-2px_4px_rgba(0,0,0,0.3)]',
    blue: 'bg-gradient-to-br from-blue-300 via-blue-500 to-indigo-700 shadow-[0_3px_6px_rgba(0,0,0,0.4),inset_0_2px_4px_rgba(255,255,255,0.6),inset_0_-2px_4px_rgba(0,0,0,0.3)]',
    red: 'bg-gradient-to-br from-red-300 via-red-500 to-rose-700 shadow-[0_3px_6px_rgba(0,0,0,0.4),inset_0_2px_4px_rgba(255,255,255,0.6),inset_0_-2px_4px_rgba(0,0,0,0.3)]'
  };

  const [playerCount, setPlayerCount] = useState(null);
  const [colors, setColors] = useState([]);
  const [currentPlayer, setCurrentPlayer] = useState(0);

  // innerMoves tracks how many positions a coin has moved within the inner circle
  // After 8 moves in inner circle (one full lap), recircling is restricted
  const [gameState, setGameState] = useState({
    yellow: [{ pos: -1, id: 0, stacked: false, innerMoves: 0 }, { pos: -1, id: 1, stacked: false, innerMoves: 0 }, { pos: -1, id: 2, stacked: false, innerMoves: 0 }, { pos: -1, id: 3, stacked: false, innerMoves: 0 }],
    green: [{ pos: -1, id: 0, stacked: false, innerMoves: 0 }, { pos: -1, id: 1, stacked: false, innerMoves: 0 }, { pos: -1, id: 2, stacked: false, innerMoves: 0 }, { pos: -1, id: 3, stacked: false, innerMoves: 0 }],
    blue: [{ pos: -1, id: 0, stacked: false, innerMoves: 0 }, { pos: -1, id: 1, stacked: false, innerMoves: 0 }, { pos: -1, id: 2, stacked: false, innerMoves: 0 }, { pos: -1, id: 3, stacked: false, innerMoves: 0 }],
    red: [{ pos: -1, id: 0, stacked: false, innerMoves: 0 }, { pos: -1, id: 1, stacked: false, innerMoves: 0 }, { pos: -1, id: 2, stacked: false, innerMoves: 0 }, { pos: -1, id: 3, stacked: false, innerMoves: 0 }]
  });

  // Track if each player has made at least one kill (required for inner circle)
  const [hasKilled, setHasKilled] = useState({
    yellow: false,
    green: false,
    blue: false,
    red: false
  });

  // Track if each player has ever started (moved first coin out) - only need 1,4,8 once per game
  const [hasStarted, setHasStarted] = useState({
    yellow: false,
    green: false,
    blue: false,
    red: false
  });

  const [diceResult, setDiceResult] = useState(null);
  const [message, setMessage] = useState('');
  const [winner, setWinner] = useState(null);
  const [selectedCoins, setSelectedCoins] = useState([]);

  // Track individual unused rolls (each roll must be used on ONE coin/stack)
  const [unusedRolls, setUnusedRolls] = useState([]); // Array of roll values not yet used
  const [selectedRollIndex, setSelectedRollIndex] = useState(null); // Which roll is selected to use
  const [canRoll, setCanRoll] = useState(true);
  const [consecutiveBonusCount, setConsecutiveBonusCount] = useState(0);

  // Computer player settings
  const [computerPlayers, setComputerPlayers] = useState({}); // { color: true/false }
  const [isComputerThinking, setIsComputerThinking] = useState(false);

  // Undo history - stores last 2 game states
  const [undoHistory, setUndoHistory] = useState([]);

  // Online multiplayer state
  const [onlineMode, setOnlineMode] = useState(false);
  const [isHost, setIsHost] = useState(false);
  const [roomCode, setRoomCode] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [peer, setPeer] = useState(null);
  const [, setConnection] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('disconnected'); // 'disconnected', 'connecting', 'connected'
  const [myColor, setMyColor] = useState(null);
  const [copied, setCopied] = useState(false);
  const connectionRef = useRef(null);

  // Mobile stack mode - allows selecting coins without Shift key
  const [stackMode, setStackMode] = useState(false);

  // Mobile coin management - selected coin from panel
  const [mobileCoinSelected, setMobileCoinSelected] = useState(null); // { coinIndex, isStack }
  const [mobileDestination, setMobileDestination] = useState(null); // position to move to

  const [isRolling, setIsRolling] = useState(false);
  const [shellFlips, setShellFlips] = useState([0, 0, 0, 0]);
  const [showHowTo, setShowHowTo] = useState(false);
  const [soundOn, setSoundOn] = useState(() => !sfx.isMuted());
  const [lastMovedKey, setLastMovedKey] = useState(null);
  const lastCpuConfig = useRef({});

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    sfx.setMuted(!next);
    if (next) sfx.playTap();
  };

  const startGame = (numPlayers, cpuPlayers = {}) => {
    lastCpuConfig.current = cpuPlayers;
    const selectedColors = numPlayers === 2 ? ['yellow', 'blue'] : allColors;
    setPlayerCount(numPlayers);
    setColors(selectedColors);
    setCurrentPlayer(0);
    setComputerPlayers(cpuPlayers);
    setIsComputerThinking(false);
    setMessage(`${selectedColors[0]}'s turn! Roll the dice.`);
    setGameState({
      yellow: [{ pos: -1, id: 0, stacked: false, innerMoves: 0 }, { pos: -1, id: 1, stacked: false, innerMoves: 0 }, { pos: -1, id: 2, stacked: false, innerMoves: 0 }, { pos: -1, id: 3, stacked: false, innerMoves: 0 }],
      green: [{ pos: -1, id: 0, stacked: false, innerMoves: 0 }, { pos: -1, id: 1, stacked: false, innerMoves: 0 }, { pos: -1, id: 2, stacked: false, innerMoves: 0 }, { pos: -1, id: 3, stacked: false, innerMoves: 0 }],
      blue: [{ pos: -1, id: 0, stacked: false, innerMoves: 0 }, { pos: -1, id: 1, stacked: false, innerMoves: 0 }, { pos: -1, id: 2, stacked: false, innerMoves: 0 }, { pos: -1, id: 3, stacked: false, innerMoves: 0 }],
      red: [{ pos: -1, id: 0, stacked: false, innerMoves: 0 }, { pos: -1, id: 1, stacked: false, innerMoves: 0 }, { pos: -1, id: 2, stacked: false, innerMoves: 0 }, { pos: -1, id: 3, stacked: false, innerMoves: 0 }]
    });
    setHasKilled({ yellow: false, green: false, blue: false, red: false });
    setHasStarted({ yellow: false, green: false, blue: false, red: false });
    setDiceResult(null);
    setWinner(null);
    setSelectedCoins([]);
    setUnusedRolls([]);
    setSelectedRollIndex(null);
    setCanRoll(true);
    setConsecutiveBonusCount(0);
    setUndoHistory([]);
  };

  // Save current state to undo history (max 2 states)
  const saveToUndoHistory = () => {
    const currentState = {
      gameState: JSON.parse(JSON.stringify(gameState)),
      hasKilled: { ...hasKilled },
      hasStarted: { ...hasStarted },
      currentPlayer,
      unusedRolls: [...unusedRolls],
      canRoll,
      consecutiveBonusCount,
      winner,
      selectedRollIndex
    };
    setUndoHistory(prev => {
      const newHistory = [...prev, currentState];
      // Keep only last 2 states
      if (newHistory.length > 2) {
        return newHistory.slice(-2);
      }
      return newHistory;
    });
  };

  // Undo last move
  const undoMove = () => {
    if (undoHistory.length === 0) {
      setMessage('No moves to undo!');
      return;
    }

    const lastState = undoHistory[undoHistory.length - 1];
    setGameState(lastState.gameState);
    setHasKilled(lastState.hasKilled);
    setHasStarted(lastState.hasStarted || { yellow: false, green: false, blue: false, red: false });
    setCurrentPlayer(lastState.currentPlayer);
    setUnusedRolls(lastState.unusedRolls);
    setCanRoll(lastState.canRoll);
    setConsecutiveBonusCount(lastState.consecutiveBonusCount);
    setWinner(lastState.winner);
    setSelectedRollIndex(lastState.selectedRollIndex);
    setSelectedCoins([]);

    // Remove the used state from history
    setUndoHistory(prev => prev.slice(0, -1));
    setMessage('Move undone! ' + (undoHistory.length - 1) + ' undo(s) remaining.');
  };

  // Save game to localStorage and also download as file
  const saveGame = () => {
    const saveData = {
      version: 1,
      timestamp: new Date().toISOString(),
      gameState,
      hasKilled,
      hasStarted,
      currentPlayer,
      colors,
      playerCount,
      computerPlayers,
      unusedRolls,
      canRoll,
      consecutiveBonusCount,
      winner
    };

    // Save to localStorage
    localStorage.setItem('attha_save', JSON.stringify(saveData));

    // Also download as file
    const blob = new Blob([JSON.stringify(saveData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attha_save_${new Date().toISOString().slice(0,10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setMessage('Game saved!');
  };

  // Load game from localStorage or file
  const loadGame = (saveData) => {
    try {
      if (!saveData || !saveData.gameState) {
        setMessage('Invalid save file!');
        return false;
      }

      setGameState(saveData.gameState);
      setHasKilled(saveData.hasKilled || { yellow: false, green: false, blue: false, red: false });
      setHasStarted(saveData.hasStarted || { yellow: false, green: false, blue: false, red: false });
      setCurrentPlayer(saveData.currentPlayer || 0);
      setColors(saveData.colors || ['yellow', 'blue']);
      setPlayerCount(saveData.playerCount || 2);
      setComputerPlayers(saveData.computerPlayers || []);
      setUnusedRolls(saveData.unusedRolls || []);
      setCanRoll(saveData.canRoll !== undefined ? saveData.canRoll : true);
      setConsecutiveBonusCount(saveData.consecutiveBonusCount || 0);
      setWinner(saveData.winner || null);
      setSelectedCoins([]);
      setSelectedRollIndex(null);
      setMessage('Game loaded! ' + (saveData.colors?.[saveData.currentPlayer] || 'yellow') + "'s turn.");

      return true;
    } catch {
      console.error('Error loading game:');
      setMessage('Error loading game!');
      return false;
    }
  };

  // Load from localStorage
  const loadFromLocalStorage = () => {
    const saved = localStorage.getItem('attha_save');
    if (saved) {
      const saveData = JSON.parse(saved);
      loadGame(saveData);
    } else {
      setMessage('No saved game found!');
    }
  };

  // Handle file upload for loading
  const handleFileLoad = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const saveData = JSON.parse(e.target.result);
        loadGame(saveData);
      } catch {
        setMessage('Invalid save file!');
      }
    };
    reader.readAsText(file);
    event.target.value = ''; // Reset input
  };

  // Generate a random 6-character room code
  const generateRoomCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Removed ambiguous chars
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  };

  // Send game state to peer
  const sendGameState = useCallback((conn, action, data) => {
    if (conn && conn.open) {
      conn.send({ action, ...data });
    }
  }, []);

  // Handle incoming peer messages
  const handlePeerMessage = (data) => {
    switch (data.action) {
      case 'gameStart':
        setPlayerCount(2);
        setColors(['yellow', 'blue']);
        setCurrentPlayer(0);
        setGameState(data.gameState);
        setHasKilled(data.hasKilled);
        setMyColor('blue'); // Guest is always blue
        setMessage("Game started! Yellow's turn.");
        break;
      case 'stateUpdate':
        setGameState(data.gameState);
        setHasKilled(data.hasKilled);
        setCurrentPlayer(data.currentPlayer);
        setUnusedRolls(data.unusedRolls);
        setSelectedRollIndex(data.selectedRollIndex);
        setCanRoll(data.canRoll);
        setConsecutiveBonusCount(data.consecutiveBonusCount);
        setMessage(data.message);
        setWinner(data.winner);
        setDiceResult(data.diceResult);
        break;
      case 'disconnect':
        setConnectionStatus('disconnected');
        setMessage('Opponent disconnected!');
        break;
    }
  };

  // Create an online game room (host)
  const createOnlineGame = () => {
    const code = generateRoomCode();
    setRoomCode(code);
    setIsHost(true);
    setConnectionStatus('connecting');
    setMyColor('yellow'); // Host is always yellow

    try {
      const newPeer = new Peer(`attha-${code}`, {
        debug: 2,
        config: {
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
            { urls: 'stun:stun2.l.google.com:19302' }
          ]
        }
      });

    newPeer.on('open', () => {
      setConnectionStatus('waiting');
      setMessage('Waiting for opponent to join...');
    });

    newPeer.on('connection', (conn) => {
      connectionRef.current = conn;
      setConnection(conn);

      conn.on('open', () => {
        setConnectionStatus('connected');
        setMessage('Opponent connected! Starting game...');

        // Initialize game
        const initialState = {
          yellow: [{ pos: -1, id: 0, stacked: false, innerMoves: 0 }, { pos: -1, id: 1, stacked: false, innerMoves: 0 }, { pos: -1, id: 2, stacked: false, innerMoves: 0 }, { pos: -1, id: 3, stacked: false, innerMoves: 0 }],
          green: [{ pos: -1, id: 0, stacked: false, innerMoves: 0 }, { pos: -1, id: 1, stacked: false, innerMoves: 0 }, { pos: -1, id: 2, stacked: false, innerMoves: 0 }, { pos: -1, id: 3, stacked: false, innerMoves: 0 }],
          blue: [{ pos: -1, id: 0, stacked: false, innerMoves: 0 }, { pos: -1, id: 1, stacked: false, innerMoves: 0 }, { pos: -1, id: 2, stacked: false, innerMoves: 0 }, { pos: -1, id: 3, stacked: false, innerMoves: 0 }],
          red: [{ pos: -1, id: 0, stacked: false, innerMoves: 0 }, { pos: -1, id: 1, stacked: false, innerMoves: 0 }, { pos: -1, id: 2, stacked: false, innerMoves: 0 }, { pos: -1, id: 3, stacked: false, innerMoves: 0 }]
        };
        const initialKilled = { yellow: false, green: false, blue: false, red: false };

        setPlayerCount(2);
        setColors(['yellow', 'blue']);
        setCurrentPlayer(0);
        setGameState(initialState);
        setHasKilled(initialKilled);
        setOnlineMode(true);
        setCanRoll(true);
        setUnusedRolls([]);
        setMessage("Game started! Your turn (Yellow).");

        // Send game start to guest
        sendGameState(conn, 'gameStart', {
          gameState: initialState,
          hasKilled: initialKilled
        });
      });

      conn.on('data', handlePeerMessage);

      conn.on('close', () => {
        setConnectionStatus('disconnected');
        setMessage('Opponent disconnected!');
      });
    });

    newPeer.on('error', () => {
      console.error('Peer error');
      setConnectionStatus('disconnected');
      setMessage('Connection error. Try again.');
    });

    setPeer(newPeer);
    } catch (error) {
      console.error('Error creating peer:', error);
      setConnectionStatus('disconnected');
      setMessage('Failed to create connection. Try again.');
    }
  };

  // Join an online game room (guest)
  const joinOnlineGame = () => {
    if (!joinCode.trim()) {
      setMessage('Please enter a room code!');
      return;
    }

    setConnectionStatus('connecting');
    setIsHost(false);
    setMyColor('blue'); // Guest is always blue

    try {
      const newPeer = new Peer(undefined, {
        debug: 2,
        config: {
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
            { urls: 'stun:stun2.l.google.com:19302' }
          ]
        }
      });

    // Set a timeout for connection
    const connectionTimeout = setTimeout(() => {
      if (connectionStatus === 'connecting') {
        setConnectionStatus('disconnected');
        setMessage('Connection timed out. Check the code and try again.');
        newPeer.destroy();
      }
    }, 15000); // 15 second timeout

    newPeer.on('open', () => {
      const conn = newPeer.connect(`attha-${joinCode.toUpperCase()}`, {
        reliable: true
      });
      connectionRef.current = conn;
      setConnection(conn);

      conn.on('open', () => {
        clearTimeout(connectionTimeout);
        setConnectionStatus('connected');
        setOnlineMode(true);
        setMessage('Connected! Waiting for game to start...');
      });

      conn.on('data', handlePeerMessage);

      conn.on('error', (err) => {
        clearTimeout(connectionTimeout);
        console.error('Connection error:', err);
        setConnectionStatus('disconnected');
        setMessage('Connection error. Try again.');
      });

      conn.on('close', () => {
        clearTimeout(connectionTimeout);
        setConnectionStatus('disconnected');
        setMessage('Host disconnected!');
      });
    });

    newPeer.on('error', (err) => {
      clearTimeout(connectionTimeout);
      console.error('Peer error:', err);
      setConnectionStatus('disconnected');
      if (err.type === 'peer-unavailable') {
        setMessage('Room not found! Check the code and try again.');
      } else {
        setMessage(`Connection error: ${err.type}`);
      }
    });

    setPeer(newPeer);
    } catch (error) {
      console.error('Error creating guest peer:', error);
      setConnectionStatus('disconnected');
      setMessage('Failed to create connection. Try again.');
    }
  };

  // Cleanup peer connection on unmount
  useEffect(() => {
    return () => {
      if (peer) {
        peer.destroy();
      }
    };
  }, [peer]);

  // Copy room code to clipboard
  const copyRoomCode = () => {
    navigator.clipboard.writeText(roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Cancel online game setup
  const cancelOnlineSetup = () => {
    if (peer) {
      peer.destroy();
    }
    setPeer(null);
    setConnection(null);
    setConnectionStatus('disconnected');
    setRoomCode('');
    setJoinCode('');
    setIsHost(false);
    setOnlineMode(false);
    setMyColor(null);
  };

  // Sync state to peer after local changes (only for host or when it's your turn)
  const syncStateToPeer = useCallback(() => {
    if (connectionRef.current && connectionRef.current.open && onlineMode) {
      sendGameState(connectionRef.current, 'stateUpdate', {
        gameState,
        hasKilled,
        currentPlayer,
        unusedRolls,
        selectedRollIndex,
        canRoll,
        consecutiveBonusCount,
        message,
        winner,
        diceResult
      });
    }
  }, [gameState, hasKilled, currentPlayer, unusedRolls, selectedRollIndex, canRoll, consecutiveBonusCount, message, winner, diceResult, onlineMode, sendGameState]);

  // Check if a position is in inner circle
  const isInnerCircle = (pos) => pos >= INNER_CIRCLE_START && pos < HEAVEN_POS;

  // Check if any coin (NOT in inner circle) can use the given roll value
  // Used to determine if recircling should be allowed
  const canAnyNonInnerCoinUseRoll = (color, rollValue, killed) => {
    const playerCoins = gameState[color];

    for (const coin of playerCoins) {
      if (coin.pos === HEAVEN_POS) continue; // Skip coins in heaven
      if (isInnerCircle(coin.pos)) continue; // Skip inner circle coins - we're checking non-inner only

      // Check if coin at home can leave with this roll
      if (coin.pos === -1) {
        // First move of game needs 1,4,8. After that any roll works.
        if (!hasStarted[color] && ![1, 4, 8].includes(rollValue)) continue;
        const newPos = rollValue - 1;
        // Check if landing position is valid (not entering inner without kill)
        if (newPos < INNER_CIRCLE_START || killed) {
          return true; // This coin can use the roll
        }
        continue;
      }

      // Coin is on outer circle (pos 0-14)
      const newPos = coin.pos + rollValue;

      // Check if move is valid
      if (newPos > HEAVEN_POS) continue; // Would overshoot - can't use

      // Entering inner circle requires kill
      if (newPos >= INNER_CIRCLE_START && !killed) continue;

      // Check if any inner circle coin can reach heaven exactly with this roll
      // (those get priority over outer circle moves too)
      // Actually, inner circle coins that CAN reach heaven should use the roll
      // But that's handled separately - here we just check if outer/home coins can use it

      return true; // This coin can use the roll
    }

    // Also check if any inner circle coin can reach heaven EXACTLY with this roll
    for (const coin of playerCoins) {
      if (!isInnerCircle(coin.pos)) continue;
      const newPos = coin.pos + rollValue;
      if (newPos === HEAVEN_POS) {
        return true; // An inner circle coin can reach heaven exactly
      }
    }

    return false;
  };

  // Check if player can make any valid move with given rolls
  const canMakeAnyMoveWithRolls = (color, rolls, killed) => {
    if (rolls.length === 0) return false;

    const playerCoins = gameState[color];

    // Group coins by position to handle stacks
    const coinsByPos = {};
    playerCoins.forEach((coin, idx) => {
      if (coin.pos === HEAVEN_POS) return; // Skip coins in heaven
      const key = coin.pos;
      if (!coinsByPos[key]) coinsByPos[key] = [];
      coinsByPos[key].push({ ...coin, coinIndex: idx });
    });

    // First pass: check for non-recircle moves (these have priority)
    for (const posKey of Object.keys(coinsByPos)) {
      const coinsAtPos = coinsByPos[posKey];
      const pos = parseInt(posKey);

      // Check stacked coins
      const stackedCoins = coinsAtPos.filter(c => c.stacked);
      const unstackedCoins = coinsAtPos.filter(c => !c.stacked);

      // For stacked coins, roll must divide evenly by stack size
      if (stackedCoins.length > 1) {
        const stackSize = stackedCoins.length;
        for (const roll of rolls) {
          if (roll % stackSize !== 0) continue; // Roll doesn't divide evenly
          const blocksToMove = roll / stackSize;
          let newPos = pos + blocksToMove;

          if (pos === -1) {
            // Leaving home
            if (hasStarted[color] || [1, 4, 8].includes(roll)) {
              newPos = blocksToMove - 1;
              if (newPos <= HEAVEN_POS && (newPos < INNER_CIRCLE_START || killed)) {
                return true;
              }
            }
          } else if (newPos <= HEAVEN_POS) {
            const wasInOuter = pos < INNER_CIRCLE_START;
            const enteringInnerOrHeaven = newPos >= INNER_CIRCLE_START;
            if (!(wasInOuter && enteringInnerOrHeaven && !killed)) {
              return true;
            }
          }
        }
      }

      // For unstacked coins, any roll works (single coin)
      for (const coin of unstackedCoins) {
        if (coin.pos === -1) {
          // Check if coin at home can leave
          for (const roll of rolls) {
            if (hasStarted[color] || [1, 4, 8].includes(roll)) {
              const newPos = roll - 1;
              if (newPos <= HEAVEN_POS && (newPos < INNER_CIRCLE_START || killed)) {
                return true;
              }
            }
          }
        } else {
          // Check if coin on board can move with any roll
          for (const roll of rolls) {
            let newPos = coin.pos + roll;
            if (newPos > HEAVEN_POS) continue;
            const wasInOuter = coin.pos < INNER_CIRCLE_START;
            const enteringInnerOrHeaven = newPos >= INNER_CIRCLE_START;
            if (wasInOuter && enteringInnerOrHeaven && !killed) continue;
            return true;
          }
        }
      }
    }

    // Second pass: check for recircle moves (only if no normal moves available)
    for (const roll of rolls) {
      for (const posKey of Object.keys(coinsByPos)) {
        const coinsAtPos = coinsByPos[posKey];
        const pos = parseInt(posKey);
        if (!isInnerCircle(pos)) continue;

        // Check stacked coins
        const stackedCoins = coinsAtPos.filter(c => c.stacked);
        if (stackedCoins.length > 1) {
          if (roll % stackedCoins.length === 0) {
            const blocksToMove = roll / stackedCoins.length;
            if (pos + blocksToMove > HEAVEN_POS) return true;
          }
        }

        // Check unstacked coins
        const unstackedCoins = coinsAtPos.filter(c => !c.stacked);
        for (const coin of unstackedCoins) {
          if (coin.pos + roll > HEAVEN_POS) return true;
        }
      }
    }

    return false;
  };

  // Cowrie shell dice (4 shells: 4 heads=8, 3=3, 2=2, 1=1, 0 heads=4)
  const rollDice = () => {
    // In online mode, only allow rolling on your turn
    if (onlineMode && colors[currentPlayer] !== myColor) {
      setMessage("Wait for your turn!");
      return;
    }
    if (isRolling || !canRoll || winner) return;

    // Roll the cowrie dice
    const flips = Array(4).fill(0).map(() => Math.random() > 0.5 ? 1 : 0);
    const heads = flips.reduce((a, b) => a + b, 0);
    const diceValues = { 4: 8, 3: 3, 2: 2, 1: 1, 0: 4 };
    const result = diceValues[heads];

    setIsRolling(true);
    setShellFlips(flips);
    sfx.playRoll();
    setDiceResult(null);
    setSelectedCoins([]);
    setSelectedRollIndex(null);

    const finishRoll = () => {
      setIsRolling(false);
      setDiceResult(result);

      const color = colors[currentPlayer];
      const isBonusRoll = result === 4 || result === 8;

      // Count unused bonus rolls (4s and 8s) currently in the pool
      const unusedBonusCount = unusedRolls.filter(r => r === 4 || r === 8).length;
      const newUnusedBonusCount = isBonusRoll ? unusedBonusCount + 1 : unusedBonusCount;

      // Check for triple unused bonus penalty (3 unused bonus rolls)
      if (newUnusedBonusCount >= 3) {
        setUnusedRolls([]);
        setConsecutiveBonusCount(0);
        setCanRoll(true);
        sfx.playInvalid();
        setMessage(`Triple unused bonus! All moves lost. Roll again!`);
        return;
      }

      // Update consecutive count for UI warning (tracks unused bonuses)
      setConsecutiveBonusCount(newUnusedBonusCount);
      const newRolls = [...unusedRolls, result];
      setUnusedRolls(newRolls);

      if (isBonusRoll) sfx.playBonus();

      // Check if any valid move exists
      const hasValidMove = canMakeAnyMoveWithRolls(color, newRolls, hasKilled[color]);

      if (!hasValidMove) {
        if (isBonusRoll) {
          setCanRoll(true);
          setMessage(`Rolled ${result}! No valid moves. Roll again.`);
        } else {
          setMessage(`Rolled ${result}! No valid moves. Turn passes.`);
          setTimeout(() => nextTurn(), 1500);
        }
        return;
      }

      // Auto-select if only one roll available
      if (newRolls.length === 1) {
        setSelectedRollIndex(0);
      }

      if (isBonusRoll) {
        setCanRoll(true);
        setMessage(`Rolled ${result}! ${newRolls.length === 1 ? 'Tap a coin to move.' : 'Tap a roll, then a coin.'}`);
      } else {
        setCanRoll(false);
        setMessage(`Rolled ${result}! ${newRolls.length === 1 ? 'Tap a coin to move.' : 'Tap a roll, then a coin.'}`);
      }
    };

    setTimeout(finishRoll, 550);
  };

  const isHome = (row, col) => {
    return (row === 4 && col === 2) || (row === 2 && col === 4) ||
           (row === 0 && col === 2) || (row === 2 && col === 0);
  };

  const isHeaven = (row, col) => row === 2 && col === 2;

  const isStartingSquare = (row, col) => {
    for (const color of allColors) {
      const [sr, sc] = startingSquares[color];
      if (row === sr && col === sc) return true;
    }
    return false;
  };

  // Check if a position is a safe zone
  const isSafeSquare = (row, col) => {
    if (isHome(row, col)) return true;
    if (isHeaven(row, col)) return true;
    for (const color of allColors) {
      const [sr, sc] = startingSquares[color];
      if (row === sr && col === sc) return true;
    }
    return false;
  };

  // Check if position is safe for a color
  // Safe zones: all 4 home squares (any color), all 4 starting squares (same as homes), heaven
  const _isPositionSafe = (color, pos) => {
    if (pos === -1 || pos === HEAVEN_POS) return true;
    if (pos < 0 || pos >= paths[color].length) return false;
    const [row, col] = paths[color][pos];
    return isSafeSquare(row, col);
  };

  // Get all coins at a specific board position (any color)
  const getAllCoinsAtPosition = (row, col) => {
    const result = [];
    colors.forEach(color => {
      gameState[color].forEach((coin, i) => {
        if (coin.pos >= 0 && coin.pos < paths[color].length) {
          const [coinRow, coinCol] = paths[color][coin.pos];
          if (coinRow === row && coinCol === col) {
            result.push({ color, coinIndex: i, stacked: coin.stacked });
          }
        }
      });
    });
    return result;
  };

  // Get opponent coins at a specific board position
  const getOpponentCoinsAtPosition = (row, col, excludeColor) => {
    const result = [];
    colors.forEach(opponentColor => {
      if (opponentColor !== excludeColor) {
        gameState[opponentColor].forEach((oppCoin, i) => {
          if (oppCoin.pos >= 0 && oppCoin.pos < paths[opponentColor].length) {
            const [oppRow, oppCol] = paths[opponentColor][oppCoin.pos];
            if (oppRow === row && oppCol === col) {
              result.push({ color: opponentColor, coinIndex: i, stacked: oppCoin.stacked });
            }
          }
        });
      }
    });
    return result;
  };

  // Check if position has mixed colors (protected from capture)
  const hasMultipleColors = (row, col) => {
    const coinsAtPos = getAllCoinsAtPosition(row, col);
    const uniqueColors = new Set(coinsAtPos.map(c => c.color));
    return uniqueColors.size > 1;
  };

  // Get valid destination for a coin with the selected roll (for mobile UI)
  const getValidDestination = (color, coinIndex, rollValue, numCoins = 1) => {
    const coin = gameState[color][coinIndex];
    const currentPos = coin.pos;

    // Check if roll divides evenly for stacks
    if (numCoins > 1 && rollValue % numCoins !== 0) return null;

    const blocksToMove = numCoins > 1 ? rollValue / numCoins : rollValue;

    // Leaving home
    if (currentPos === -1) {
      if (!hasStarted[color] && ![1, 4, 8].includes(rollValue)) return null;
      const newPos = blocksToMove - 1;
      if (newPos >= INNER_CIRCLE_START && !hasKilled[color]) return null;
      return newPos;
    }

    // On board
    let newPos = currentPos + blocksToMove;

    // Inner circle wrap
    if (newPos > HEAVEN_POS && currentPos >= INNER_CIRCLE_START) {
      newPos = INNER_CIRCLE_START + ((currentPos - INNER_CIRCLE_START + blocksToMove) % 8);
    } else if (newPos > HEAVEN_POS) {
      return null; // Can't overshoot
    }

    // Inner circle restriction
    if (currentPos < INNER_CIRCLE_START && newPos >= INNER_CIRCLE_START && !hasKilled[color]) {
      return null;
    }

    return newPos;
  };

  // Get coin status text for mobile panel
  const getCoinStatus = (color, coinIndex) => {
    const coin = gameState[color][coinIndex];
    if (coin.pos === -1) return 'Home';
    if (coin.pos === HEAVEN_POS) return 'Heaven';
    return `Pos ${coin.pos + 1}`;
  };

  // State for drag-to-merge rolls
  const [draggedRollIndex, setDraggedRollIndex] = useState(null);

  // Form a stack from selected coins
  const formStack = () => {
    if (selectedCoins.length < 2) return;

    const color = colors[currentPlayer];
    const newState = {
      yellow: gameState.yellow.map(c => ({ ...c })),
      green: gameState.green.map(c => ({ ...c })),
      blue: gameState.blue.map(c => ({ ...c })),
      red: gameState.red.map(c => ({ ...c }))
    };

    // Mark all selected coins as stacked
    selectedCoins.forEach(idx => {
      newState[color][idx].stacked = true;
    });

    setGameState(newState);
    setSelectedCoins([]);
    setMessage(`Formed a stack of ${selectedCoins.length} coins!`);
  };

  // Select a roll to use
  const handleRollClick = (index) => {
    if (selectedRollIndex === index) {
      setSelectedRollIndex(null);
    } else {
      setSelectedRollIndex(index);
    }
    setSelectedCoins([]);
  };

  // Drag handlers for merging rolls
  const handleRollDragStart = (e, index) => {
    setDraggedRollIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleRollDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleRollDrop = (e, targetIndex) => {
    e.preventDefault();
    if (draggedRollIndex === null || draggedRollIndex === targetIndex) {
      setDraggedRollIndex(null);
      return;
    }

    // Merge the two rolls
    const draggedValue = unusedRolls[draggedRollIndex];
    const targetValue = unusedRolls[targetIndex];
    const mergedValue = draggedValue + targetValue;

    // Create new rolls array without the two merged rolls, plus the new merged roll
    const newRolls = unusedRolls.filter((_, i) => i !== draggedRollIndex && i !== targetIndex);
    newRolls.push(mergedValue);

    setUnusedRolls(newRolls);
    setDraggedRollIndex(null);
    setSelectedRollIndex(null);

    // Auto-select if only one roll remains
    if (newRolls.length === 1) {
      setSelectedRollIndex(0);
    }

    setMessage(`Merged ${draggedValue} + ${targetValue} = ${mergedValue}!`);
  };

  const handleRollDragEnd = () => {
    setDraggedRollIndex(null);
  };

  // Get total of selected rolls (for combining multiple rolls on one coin)
  const _getSelectedRollsTotal = () => {
    if (selectedRollIndex === null) return 0;
    // For now, single roll selection. Can be extended for multi-roll selection.
    return unusedRolls[selectedRollIndex];
  };

  // Check if a coin in inner circle can move with given roll
  // Recircling (wrapping around inner circle) is ONLY allowed when:
  // 1. The roll would NOT land exactly on heaven, AND
  // 2. No other coin (home/outer) can use this roll, AND
  // 3. No other inner circle coin can reach heaven exactly with this roll
  const canMoveInnerCircleCoin = (color, coinIdx, coinPos, rollValue) => {
    const newPos = coinPos + rollValue;

    // If this coin can reach heaven exactly, always allow
    if (newPos === HEAVEN_POS) {
      return true;
    }

    // If move wouldn't overshoot heaven, always allow (normal move within inner circle)
    if (newPos < HEAVEN_POS) {
      return true;
    }

    // At this point, the move would overshoot heaven (recircle case)
    // Only allow recircling if NO other coin can use this roll
    const canOtherCoinUseRoll = canAnyNonInnerCoinUseRoll(color, rollValue, hasKilled[color]);

    if (canOtherCoinUseRoll) {
      // Another coin can use this roll - don't allow recircling
      return false;
    }

    // No other coin can use the roll - allow recircling
    return true;
  };

  // Move selected coins with the selected roll
  const moveCoins = (coinIndices) => {
    if (winner || selectedRollIndex === null) return;

    const color = colors[currentPlayer];
    const numCoins = coinIndices.length;
    const rollValue = unusedRolls[selectedRollIndex];

    // For stacking: roll must divide evenly by number of coins
    if (numCoins > 1 && rollValue % numCoins !== 0) {
      setMessage(`Can't move ${numCoins} coins with roll ${rollValue}! (doesn't divide evenly)`);
      return;
    }

    const blocksToMove = numCoins > 1 ? rollValue / numCoins : rollValue;
    const coins = coinIndices.map(idx => ({ ...gameState[color][idx], coinIndex: idx }));

    // All coins must be at the same position
    const positions = [...new Set(coins.map(c => c.pos))];
    if (positions.length > 1) {
      setMessage('Selected coins must be on the same square!');
      return;
    }

    const currentPos = positions[0];

    if (currentPos === HEAVEN_POS) {
      setMessage('These coins are already in heaven!');
      return;
    }

    // Create deep copy
    const newState = {
      yellow: gameState.yellow.map(c => ({ ...c })),
      green: gameState.green.map(c => ({ ...c })),
      blue: gameState.blue.map(c => ({ ...c })),
      red: gameState.red.map(c => ({ ...c }))
    };

    let newPos;

    // Leaving home
    if (currentPos === -1) {
      // First move of the game needs 1, 4, or 8. After that, any roll works forever.
      if (!hasStarted[color] && ![1, 4, 8].includes(rollValue)) {
        setMessage('Need a roll of 1, 4, or 8 to start!');
        return;
      }

      // Mark that this player has started (first coin ever left home)
      if (!hasStarted[color]) {
        setHasStarted(prev => ({ ...prev, [color]: true }));
      }

      newPos = blocksToMove - 1;
    } else {
      newPos = currentPos + blocksToMove;

      // Inner circle coins wrap around if they overshoot heaven
      // Inner circle is positions 15-22 (8 positions), heaven is 23
      if (newPos > HEAVEN_POS && currentPos >= INNER_CIRCLE_START) {
        // Wrap around: calculate how many positions past heaven
        // Inner circle has 8 positions (15-22), so we wrap within those
        // Wrap back to start of inner circle
        newPos = INNER_CIRCLE_START + ((currentPos - INNER_CIRCLE_START + blocksToMove) % 8);
      } else if (newPos > HEAVEN_POS) {
        // Outer circle or home coins cannot overshoot
        setMessage(`Need exact ${HEAVEN_POS - currentPos} to reach heaven!`);
        return;
      }
    }

    // OUTER CIRCLE BOUNDARY: Coins in outer circle (0-15) CANNOT move beyond position 15
    // They can only enter inner circle (16+) if they have killed an opponent
    // No re-circling allowed - position 15 is the final outer circle position
    const wasInOuterCircle = currentPos >= 0 && currentPos < INNER_CIRCLE_START;
    const wouldExceedOuterCircle = newPos >= INNER_CIRCLE_START; // 16+ means entering inner or beyond

    if (wasInOuterCircle && wouldExceedOuterCircle) {
      if (!hasKilled[color]) {
        // Cannot enter inner circle without a kill - stuck at position 15
        const hasOtherMoves = canMakeAnyMoveWithRolls(color, [rollValue], hasKilled[color]);
        if (hasOtherMoves) {
          setMessage('Cannot enter inner circle without a kill! Choose a different coin.');
        } else {
          setMessage('Cannot enter inner circle without a kill! No valid moves - roll wasted.');
          // Remove the roll since no valid moves exist
          const newUnusedRolls = unusedRolls.filter((_, i) => i !== selectedRollIndex);
          setUnusedRolls(newUnusedRolls);
          setSelectedRollIndex(newUnusedRolls.length === 1 ? 0 : null);
          if (newUnusedRolls.length === 0 && !canRoll) {
            setTimeout(() => nextTurn(), 1500);
          }
        }
        return;
      }
      // Has killed - can enter inner circle, newPos is valid
    }
    // Also check for coins leaving home and landing in inner circle or heaven
    if (currentPos === -1 && newPos >= INNER_CIRCLE_START && !hasKilled[color]) {
      const hasOtherMoves = canMakeAnyMoveWithRolls(color, [rollValue], hasKilled[color]);
      if (hasOtherMoves) {
        setMessage('Cannot enter inner circle without a kill! Choose a different coin.');
      } else {
        setMessage('Cannot enter inner circle without a kill! No valid moves - roll wasted.');
        const newUnusedRolls = unusedRolls.filter((_, i) => i !== selectedRollIndex);
        setUnusedRolls(newUnusedRolls);
        setSelectedRollIndex(newUnusedRolls.length === 1 ? 0 : null);
        if (newUnusedRolls.length === 0 && !canRoll) {
          setTimeout(() => nextTurn(), 1500);
        }
      }
      return;
    }

    // Check inner circle cycling restriction (use first coin's index for the check)
    if (isInnerCircle(currentPos) && !canMoveInnerCircleCoin(color, coinIndices[0], currentPos, rollValue)) {
      setMessage('Must move coins outside inner circle first (completed one lap)!');
      return;
    }

    // Save state to undo history before making the move (only for human players, not online)
    if (!onlineMode && !computerPlayers[color]) {
      saveToUndoHistory();
    }

    // Move all selected coins and track inner circle moves
    coinIndices.forEach(idx => {
      newState[color][idx].pos = newPos;

      // Track moves within inner circle for recircling restriction
      // If moving FROM inner circle position, increment innerMoves
      if (currentPos >= INNER_CIRCLE_START && currentPos < HEAVEN_POS) {
        newState[color][idx].innerMoves = (newState[color][idx].innerMoves || 0) + blocksToMove;
      }
      // If entering inner circle for the first time, reset innerMoves
      else if (currentPos < INNER_CIRCLE_START && newPos >= INNER_CIRCLE_START) {
        newState[color][idx].innerMoves = 0;
      }
    });

    // Check if landing on opponent's home square - auto-unstack there
    let landedOnOpponentHome = false;
    if (newPos >= 0 && newPos < paths[color].length) {
      const [landRow, landCol] = paths[color][newPos];
      // Check if this is a home square that belongs to a different color
      const homeColors = {
        '4-2': 'yellow',
        '2-4': 'green',
        '0-2': 'blue',
        '2-0': 'red'
      };
      const homeOwner = homeColors[`${landRow}-${landCol}`];
      if (homeOwner && homeOwner !== color) {
        landedOnOpponentHome = true;
      }
    }

    // Stacks auto-break at opponent's home squares
    // Otherwise stacks stay together
    if (landedOnOpponentHome) {
      // Unstack when landing on opponent's home
      coinIndices.forEach(idx => {
        newState[color][idx].stacked = false;
      });
    } else if (numCoins > 1) {
      // Keep stacked when moving as a group
      coinIndices.forEach(idx => {
        newState[color][idx].stacked = true;
      });
    } else {
      // Single coin stays unstacked
      coinIndices.forEach(idx => {
        newState[color][idx].stacked = false;
      });
    }

    const stackMsg = numCoins > 1
      ? ` (${numCoins} coins, ${blocksToMove} blocks each)`
      : '';

    // Remove the used roll
    const newUnusedRolls = unusedRolls.filter((_, i) => i !== selectedRollIndex);
    setUnusedRolls(newUnusedRolls);

    // Update unused bonus count after using a roll
    const newUnusedBonusCount = newUnusedRolls.filter(r => r === 4 || r === 8).length;
    setConsecutiveBonusCount(newUnusedBonusCount);

    // Auto-select if only one roll remains
    if (newUnusedRolls.length === 1) {
      setSelectedRollIndex(0);
    } else {
      setSelectedRollIndex(null);
    }

    // Check for reaching heaven
    if (newPos === HEAVEN_POS) {
      setGameState(newState);
      setSelectedCoins([]);

      const allInHeaven = newState[color].every(c => c.pos === HEAVEN_POS);
      if (allInHeaven) {
        setWinner(color);
        setMessage(`${color.toUpperCase()} WINS!`);
        setUnusedRolls([]);
        sfx.playWin();
        return;
      }

      sfx.playMove();
      setLastMovedKey(`${color}-${coinIndices.join(',')}-${newPos}`);
      setMessage(`${numCoins > 1 ? numCoins + ' coins' : 'Coin'} reached heaven!`);

      if (newUnusedRolls.length === 0 && !canRoll) {
        setTimeout(() => nextTurn(), 1000);
      }
      return;
    }

    // Check for collision with opponent
    const [newRow, newCol] = paths[color][newPos];
    let killedOpponent = false;

    if (!isSafeSquare(newRow, newCol)) {
      // Check if position has mixed colors (protected)
      const mixedColors = hasMultipleColors(newRow, newCol);

      if (!mixedColors) {
        const opponentCoins = getOpponentCoinsAtPosition(newRow, newCol, color);

        // Stack vs Stack rule: can only kill if stack sizes match
        if (opponentCoins.length > 0 && opponentCoins.length === numCoins) {
          opponentCoins.forEach(opp => {
            newState[opp.color][opp.coinIndex].pos = -1;
            newState[opp.color][opp.coinIndex].stacked = false;
          });
          killedOpponent = true;
          setHasKilled(prev => ({ ...prev, [color]: true }));
        }
      }
      // If mixed colors, no capture happens - coins coexist safely
    }

    setGameState(newState);
    setSelectedCoins([]);

    if (killedOpponent) {
      setCanRoll(true);
      // Note: consecutiveBonusCount already updated above based on remaining unused rolls
      sfx.playCapture();
      setLastMovedKey(`${color}-${coinIndices.join(',')}-${newPos}`);
      setMessage(`Captured opponent${stackMsg}! Roll again.`);
      return;
    }

    if (newUnusedRolls.length === 0 && !canRoll) {
      sfx.playMove();
      setLastMovedKey(`${color}-${coinIndices.join(',')}-${newPos}`);
      setMessage(`Moved ${blocksToMove} blocks${stackMsg}!`);
      setTimeout(() => nextTurn(), 1000);
    } else {
      sfx.playMove();
      setLastMovedKey(`${color}-${coinIndices.join(',')}-${newPos}`);
      const rollsLeft = newUnusedRolls.length;
      setMessage(`Moved ${blocksToMove} blocks${stackMsg}! ${rollsLeft > 0 ? `${rollsLeft} roll(s) left.` : ''}${canRoll ? ' Can roll again.' : ''}`);
    }
  };

  // Check if a coin is selected
  const isCoinSelected = (coinIndex) => selectedCoins.includes(coinIndex);

  // Handle coin click
  const handleCoinClick = (color, coinIndex, event) => {
    if (winner) return;
    // In online mode, only allow moves on your turn
    if (onlineMode && colors[currentPlayer] !== myColor) {
      setMessage("Wait for your turn!");
      return;
    }
    if (unusedRolls.length === 0) {
      setMessage('Roll the dice first!');
      return;
    }
    if (color !== colors[currentPlayer]) {
      setMessage(`It's ${colors[currentPlayer]}'s turn!`);
      return;
    }

    const coin = gameState[color][coinIndex];
    const coinPos = coin.pos;

    // Get all coins at same position (potential stack)
    const coinsAtSamePos = gameState[color]
      .map((c, idx) => ({ ...c, coinIndex: idx }))
      .filter(c => c.pos === coinPos && c.pos !== HEAVEN_POS); // Exclude coins in heaven

    // Check if THE CLICKED COIN is stacked (not just any coin at this position)
    const clickedCoinIsStacked = coin.stacked;

    // If no roll selected, prompt user
    if (selectedRollIndex === null) {
      setMessage('Click a roll first to select it!');
      return;
    }

    // If the clicked coin is stacked, must move all stacked coins together
    if (clickedCoinIsStacked) {
      const stackedIndices = coinsAtSamePos.filter(c => c.stacked).map(c => c.coinIndex);
      if (stackedIndices.length > 1) {
        moveCoins(stackedIndices);
        return;
      }
    }

    // Ctrl+click, Shift+click, or Stack Mode to toggle selection for stacking (works anywhere)
    if (event?.ctrlKey || event?.metaKey || event?.shiftKey || stackMode) {
      if (selectedCoins.length > 0) {
        const firstSelectedPos = gameState[color][selectedCoins[0]].pos;
        if (coinPos !== firstSelectedPos) {
          setMessage('Can only select coins on the same square!');
          return;
        }
      }

      if (isCoinSelected(coinIndex)) {
        setSelectedCoins(selectedCoins.filter(idx => idx !== coinIndex));
      } else {
        setSelectedCoins([...selectedCoins, coinIndex]);
      }
      return;
    }

    // Multiple coins at same position but not stacked - each moves independently
    // Use Shift+click at safe zones to form a stack first, then move together

    // Regular click - move coin(s)
    if (selectedCoins.length > 0) {
      if (isCoinSelected(coinIndex)) {
        moveCoins(selectedCoins);
      } else {
        const firstSelectedPos = gameState[color][selectedCoins[0]].pos;
        if (coin.pos === firstSelectedPos) {
          moveCoins([...selectedCoins, coinIndex]);
        } else {
          setSelectedCoins([]);
          moveCoins([coinIndex]);
        }
      }
    } else {
      moveCoins([coinIndex]);
    }
  };

  const nextTurn = () => {
    const nextPlayer = (currentPlayer + 1) % colors.length;
    setCurrentPlayer(nextPlayer);
    setDiceResult(null);
    setSelectedCoins([]);
    setUnusedRolls([]);
    setSelectedRollIndex(null);
    setCanRoll(true);
    setConsecutiveBonusCount(0);
    setMessage(`${colors[nextPlayer]}'s turn! Roll the dice.`);
  };

  // ============ COMPUTER AI LOGIC ============

  // Evaluate a potential move and return a score (higher is better)
  const evaluateMove = (color, coinIndex, currentPos, newPos, rollValue, state, killed) => {
    let score = 0;

    // Reaching heaven is the best move
    if (newPos === HEAVEN_POS) {
      score += 1000;
    }

    // Moving closer to heaven is good
    score += newPos * 5;

    // Entering inner circle (if allowed) is good
    if (currentPos < INNER_CIRCLE_START && newPos >= INNER_CIRCLE_START && killed) {
      score += 100;
    }

    // Leaving home is important
    if (currentPos === -1) {
      score += 50;
    }

    // Check if we can capture an opponent
    if (newPos >= 0 && newPos < paths[color].length) {
      const [newRow, newCol] = paths[color][newPos];
      if (!isSafeSquare(newRow, newCol)) {
        // Check for opponent coins we can capture
        for (const oppColor of allColors) {
          if (oppColor === color) continue;
          for (const oppCoin of state[oppColor]) {
            if (oppCoin.pos >= 0 && oppCoin.pos < paths[oppColor].length) {
              const [oppRow, oppCol] = paths[oppColor][oppCoin.pos];
              if (oppRow === newRow && oppCol === newCol) {
                // Can capture! High priority
                score += 200;
              }
            }
          }
        }
      }
    }

    // Avoid landing where we can be captured (if not safe)
    if (newPos >= 0 && newPos < paths[color].length && newPos !== HEAVEN_POS) {
      const [newRow, newCol] = paths[color][newPos];
      if (!isSafeSquare(newRow, newCol)) {
        // Check if opponents could capture us
        for (const oppColor of allColors) {
          if (oppColor === color) continue;
          for (const oppCoin of state[oppColor]) {
            if (oppCoin.pos >= 0 && oppCoin.pos < INNER_CIRCLE_START) {
              // Check if opponent is within striking distance (1-8 moves)
              const oppPath = paths[oppColor];
              for (let dist = 1; dist <= 8; dist++) {
                const oppNewPos = oppCoin.pos + dist;
                if (oppNewPos < oppPath.length) {
                  const [oppNewRow, oppNewCol] = oppPath[oppNewPos];
                  if (oppNewRow === newRow && oppNewCol === newCol) {
                    score -= 30; // Penalty for being in danger
                  }
                }
              }
            }
          }
        }
      }
    }

    // Prefer moving coins that are further behind
    if (currentPos >= 0) {
      score += (HEAVEN_POS - currentPos) * 2;
    }

    return score;
  };

  // Find the best move for the computer
  const findBestMove = (color, rolls, state, killed) => {
    let bestMove = null;
    let bestScore = -Infinity;

    const playerCoins = state[color];

    for (let rollIdx = 0; rollIdx < rolls.length; rollIdx++) {
      const rollValue = rolls[rollIdx];

      for (let coinIdx = 0; coinIdx < playerCoins.length; coinIdx++) {
        const coin = playerCoins[coinIdx];
        const currentPos = coin.pos;

        // Skip coins in heaven
        if (currentPos === HEAVEN_POS) continue;

        let newPos;

        // Check if coin can leave home
        // First move of game needs 1,4,8. After that any roll works.
        if (currentPos === -1) {
          if (!hasStarted[color] && ![1, 4, 8].includes(rollValue)) continue;
          newPos = rollValue - 1;
        } else {
          newPos = currentPos + rollValue;

          // Inner circle coins wrap around if they overshoot heaven
          if (newPos > HEAVEN_POS && currentPos >= INNER_CIRCLE_START) {
            // Wrap around within inner circle (8 positions: 15-22)
            newPos = INNER_CIRCLE_START + ((currentPos - INNER_CIRCLE_START + rollValue) % 8);
          } else if (newPos > HEAVEN_POS) {
            continue; // Outer circle can't overshoot
          }
        }

        // Check inner circle entry restriction
        const wasInOuter = currentPos >= 0 && currentPos < INNER_CIRCLE_START;
        const enteringInner = newPos >= INNER_CIRCLE_START;
        if (wasInOuter && enteringInner && !killed) continue;

        // Check if leaving home would land in inner circle without kill
        if (currentPos === -1 && newPos >= INNER_CIRCLE_START && !killed) continue;

        // Valid move found - evaluate it
        const score = evaluateMove(color, coinIdx, currentPos, newPos, rollValue, state, killed);

        if (score > bestScore) {
          bestScore = score;
          bestMove = { rollIndex: rollIdx, coinIndex: coinIdx };
        }
      }
    }

    return bestMove;
  };

  // Computer takes its turn
  const computerTakeTurn = () => {
    const color = colors[currentPlayer];
    if (!computerPlayers[color] || winner) return;

    setIsComputerThinking(true);

    // If can roll, roll first
    if (canRoll && unusedRolls.length === 0) {
      setTimeout(() => {
        rollDice();
        // Reset thinking so useEffect can re-trigger after roll
        setIsComputerThinking(false);
      }, 300);
      return;
    }

    // If has rolls to use, find best move
    if (unusedRolls.length > 0) {
      const bestMove = findBestMove(color, unusedRolls, gameState, hasKilled[color]);

      if (bestMove) {
        setTimeout(() => {
          setSelectedRollIndex(bestMove.rollIndex);
          setTimeout(() => {
            // Get the coin and check if it's stacked
            const coin = gameState[color][bestMove.coinIndex];
            const coinsAtSamePos = gameState[color]
              .map((c, idx) => ({ ...c, coinIndex: idx }))
              .filter(c => c.pos === coin.pos && c.pos !== HEAVEN_POS);
            const isStacked = coinsAtSamePos.length > 1 && coinsAtSamePos.some(c => c.stacked);

            if (isStacked) {
              const stackedIndices = coinsAtSamePos.filter(c => c.stacked).map(c => c.coinIndex);
              moveCoins(stackedIndices);
            } else {
              moveCoins([bestMove.coinIndex]);
            }
            setIsComputerThinking(false);
          }, 200);
        }, 200);
      } else {
        // No valid move, but might be able to roll again
        if (canRoll) {
          setTimeout(() => {
            rollDice();
            setIsComputerThinking(false);
          }, 300);
        } else {
          // No valid moves and can't roll - pass turn
          setIsComputerThinking(false);
          setTimeout(() => nextTurn(), 300);
        }
      }
    } else if (!canRoll) {
      // No rolls and can't roll - pass turn
      setIsComputerThinking(false);
      setTimeout(() => nextTurn(), 300);
    }
  };

  // Effect to trigger computer turn
  useEffect(() => {
    if (!playerCount || winner || isRolling) return;

    const color = colors[currentPlayer];
    if (computerPlayers[color] && !isComputerThinking) {
      const timer = setTimeout(() => {
        computerTakeTurn();
      }, 400);
      return () => clearTimeout(timer);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- computerTakeTurn uses latest closure state
  }, [currentPlayer, computerPlayers, canRoll, unusedRolls, winner, isComputerThinking, playerCount, colors, isRolling]);

  // ============ END COMPUTER AI LOGIC ============

  // Effect to sync state to peer in online mode
  useEffect(() => {
    if (onlineMode && connectionRef.current && connectionRef.current.open) {
      // Only sync if it's our turn (we made the change)
      if (colors[currentPlayer] === myColor || isHost) {
        syncStateToPeer();
      }
    }
  }, [gameState, hasKilled, currentPlayer, unusedRolls, canRoll, winner, diceResult, onlineMode, myColor, isHost, colors, syncStateToPeer]);

  const getCoinsAtPosition = (row, col) => {
    const result = [];
    allColors.forEach(color => {
      gameState[color].forEach((c, idx) => {
        if (c.pos === -1 || c.pos === HEAVEN_POS) return;
        if (c.pos < 0 || c.pos >= paths[color].length) return; // Safety check
        const [r, co] = paths[color][c.pos];
        if (r === row && co === col) {
          result.push({ color, coinIndex: idx, stacked: c.stacked });
        }
      });
    });
    return result;
  };

  const getHomeCoins = (row, col) => {
    const homeColors = {
      '4-2': 'yellow',
      '2-4': 'green',
      '0-2': 'blue',
      '2-0': 'red'
    };
    const color = homeColors[`${row}-${col}`];
    if (!color) return [];

    const coinsAtHome = [];
    gameState[color].forEach((c, idx) => {
      if (c.pos === -1) {
        coinsAtHome.push({ color, coinIndex: idx });
      }
    });
    return coinsAtHome;
  };

  // Get all coins that have reached heaven
  const getHeavenCoins = () => {
    const result = [];
    allColors.forEach(color => {
      gameState[color].forEach((c, idx) => {
        if (c.pos === HEAVEN_POS) {
          result.push({ color, coinIndex: idx });
        }
      });
    });
    return result;
  };

  const isInnerCircleSquare = (row, col) => {
    if (isHome(row, col) || isHeaven(row, col)) return false;
    return row >= 1 && row <= 3 && col >= 1 && col <= 3;
  };

  // Get inner circle entry arrow info for a cell (color and direction)
  // Arrows placed at position 14 (last outer position) to show inner circle entry direction
  const getInnerCircleEntryArrow = (row, col) => {
    // Yellow: position 14 is [4,1], enters inner at [3,1], arrow points UP
    if (row === 4 && col === 1) return { color: 'yellow', Arrow: ArrowUp };
    // Green: position 14 is [3,4], enters inner at [3,3], arrow points LEFT
    if (row === 3 && col === 4) return { color: 'green', Arrow: ArrowLeft };
    // Blue: position 14 is [0,3], enters inner at [1,3], arrow points DOWN
    if (row === 0 && col === 3) return { color: 'blue', Arrow: ArrowDown };
    // Red: position 14 is [1,0], enters inner at [1,1], arrow points RIGHT
    if (row === 1 && col === 0) return { color: 'red', Arrow: ArrowRight };
    return null;
  };

  // Player selection screen
  if (playerCount === null) {
    return (
      <div className="board-grain relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-8">
        <div className="pointer-events-none absolute inset-0 opacity-30" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23c4a574\' fill-opacity=\'0.15\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")' }} />

        <div className="relative z-10 mb-6 flex w-full max-w-lg items-start justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-amber-200/50">Cowrie race</p>
            <h1 className="attha-display text-5xl font-bold text-amber-50 sm:text-6xl">Attha</h1>
            <p className="mt-2 max-w-xs text-sm text-amber-100/65">Stack, capture, race to heaven — the classic shell game, rebuilt for play.</p>
          </div>
          <div className="flex gap-1">
            <button type="button" onClick={toggleSound} className="rounded-lg p-2 text-amber-100/70 hover:bg-white/10" aria-label="Toggle sound">
              {soundOn ? <Volume2 size={20} /> : <VolumeX size={20} />}
            </button>
            <button type="button" onClick={() => setShowHowTo(true)} className="rounded-lg p-2 text-amber-100/70 hover:bg-white/10" aria-label="How to play">
              <HelpCircle size={20} />
            </button>
          </div>
        </div>

        <div className="relative z-10 w-full max-w-lg rounded-2xl border border-amber-700/35 bg-[#2a1c14]/95 p-5 shadow-2xl backdrop-blur sm:p-7">
          <h2 className="mb-4 flex items-center justify-center gap-2 text-lg font-semibold text-amber-50">
            <Users size={22} className="text-amber-400" /> Play
          </h2>

          <div className="mb-5">
            <h3 className="mb-2 text-sm font-medium text-amber-200/70">2 players · Yellow vs Blue</h3>
            <div className="flex flex-wrap gap-2">
              <ModeBtn onClick={() => startGame(2, {})} className="bg-sky-700 hover:bg-sky-600">
                <User size={16} /> vs <User size={16} /> Local
              </ModeBtn>
              <ModeBtn onClick={() => startGame(2, { blue: true })} className="bg-emerald-700 hover:bg-emerald-600">
                <User size={16} /> vs <Bot size={16} /> AI
              </ModeBtn>
              <ModeBtn onClick={() => startGame(2, { yellow: true, blue: true })} className="bg-amber-800 hover:bg-amber-700">
                <Bot size={16} /> Watch
              </ModeBtn>
            </div>
          </div>

          <div className="mb-5">
            <h3 className="mb-2 text-sm font-medium text-amber-200/70">4 players · all colors</h3>
            <div className="flex flex-wrap gap-2">
              <ModeBtn onClick={() => startGame(4, {})} className="bg-sky-700 hover:bg-sky-600">
                All human
              </ModeBtn>
              <ModeBtn onClick={() => startGame(4, { green: true, blue: true, red: true })} className="bg-emerald-700 hover:bg-emerald-600">
                You vs 3 AI
              </ModeBtn>
              <ModeBtn onClick={() => startGame(4, { yellow: true, green: true, blue: true, red: true })} className="bg-amber-800 hover:bg-amber-700">
                Watch 4 AI
              </ModeBtn>
            </div>
          </div>

          <div className="mb-5 border-t border-amber-800/50 pt-4">
            <h3 className="mb-2 flex items-center gap-2 text-sm font-medium text-amber-200/70">
              <Wifi size={16} className="text-teal-400" /> Online (P2P)
            </h3>

            {connectionStatus === 'disconnected' && (
              <div className="flex flex-wrap items-center gap-2">
                <ModeBtn onClick={createOnlineGame} className="bg-teal-700 hover:bg-teal-600">
                  <Wifi size={16} /> Create
                </ModeBtn>
                <input
                  type="text"
                  placeholder="CODE"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  maxLength={6}
                  className="w-28 rounded-xl border border-amber-700/50 bg-black/30 px-3 py-3 font-mono text-lg uppercase text-amber-50 outline-none focus:border-teal-500"
                />
                <ModeBtn onClick={joinOnlineGame} className="bg-cyan-800 hover:bg-cyan-700">
                  Join
                </ModeBtn>
              </div>
            )}

            {connectionStatus === 'connecting' && (
              <div className="flex items-center gap-3 text-amber-100/80">
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-teal-400 border-t-transparent" />
                <span>Connecting…</span>
                <button type="button" onClick={cancelOnlineSetup} className="text-sm text-rose-300">Cancel</button>
              </div>
            )}

            {connectionStatus === 'waiting' && (
              <div className="rounded-xl border border-teal-700/40 bg-teal-950/40 p-4">
                <p className="mb-2 text-sm text-amber-100/70">Share this code:</p>
                <div className="flex items-center gap-2">
                  <span className="rounded-lg border border-teal-600/50 bg-black/40 px-4 py-2 font-mono text-3xl font-bold tracking-widest text-teal-300">
                    {roomCode}
                  </span>
                  <button type="button" onClick={copyRoomCode} className="rounded-lg bg-teal-900/60 p-2" title="Copy">
                    {copied ? <Check size={20} className="text-emerald-400" /> : <Copy size={20} className="text-teal-300" />}
                  </button>
                </div>
                <p className="mt-2 flex items-center gap-2 text-sm text-amber-100/50">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" /> Waiting for opponent…
                </p>
                <button type="button" onClick={cancelOnlineSetup} className="mt-3 text-sm text-rose-300">Cancel</button>
              </div>
            )}

            {connectionStatus === 'connected' && !playerCount && (
              <div className="flex items-center gap-2 text-emerald-400">
                <Wifi size={18} />
                <span className="font-semibold">Connected — starting…</span>
              </div>
            )}
          </div>

          <div className="mb-2 border-t border-amber-800/50 pt-4">
            <h3 className="mb-2 flex items-center gap-2 text-sm font-medium text-amber-200/70">
              <Save size={16} className="text-amber-400" /> Resume
            </h3>
            <div className="flex flex-wrap gap-2">
              <ModeBtn onClick={loadFromLocalStorage} className="bg-amber-700 hover:bg-amber-600">
                <Upload size={16} /> Last save
              </ModeBtn>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-orange-800 px-4 py-3 font-semibold text-white hover:bg-orange-700">
                <Upload size={16} /> File
                <input type="file" accept=".json" onChange={handleFileLoad} className="hidden" />
              </label>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowHowTo(true)}
            className="mt-4 w-full text-center text-sm text-amber-200/50 underline-offset-2 hover:text-amber-100 hover:underline"
          >
            How to play Attha
          </button>
        </div>

        {showHowTo && <HowToPlay onClose={() => setShowHowTo(false)} />}
      </div>
    );
  }

  // Handle leaving online game
  const leaveOnlineGame = () => {
    if (connectionRef.current && connectionRef.current.open) {
      sendGameState(connectionRef.current, 'disconnect', {});
    }
    cancelOnlineSetup();
    setPlayerCount(null);
    setGameState({
      yellow: [{ pos: -1, id: 0, stacked: false, innerMoves: 0 }, { pos: -1, id: 1, stacked: false, innerMoves: 0 }, { pos: -1, id: 2, stacked: false, innerMoves: 0 }, { pos: -1, id: 3, stacked: false, innerMoves: 0 }],
      green: [{ pos: -1, id: 0, stacked: false, innerMoves: 0 }, { pos: -1, id: 1, stacked: false, innerMoves: 0 }, { pos: -1, id: 2, stacked: false, innerMoves: 0 }, { pos: -1, id: 3, stacked: false, innerMoves: 0 }],
      blue: [{ pos: -1, id: 0, stacked: false, innerMoves: 0 }, { pos: -1, id: 1, stacked: false, innerMoves: 0 }, { pos: -1, id: 2, stacked: false, innerMoves: 0 }, { pos: -1, id: 3, stacked: false, innerMoves: 0 }],
      red: [{ pos: -1, id: 0, stacked: false, innerMoves: 0 }, { pos: -1, id: 1, stacked: false, innerMoves: 0 }, { pos: -1, id: 2, stacked: false, innerMoves: 0 }, { pos: -1, id: 3, stacked: false, innerMoves: 0 }]
    });
    setHasKilled({ yellow: false, green: false, blue: false, red: false });
    setWinner(null);
  };

  return (
    <div className="board-grain flex min-h-screen flex-col items-center p-1 sm:p-4">
      <div className="mb-1 flex w-full items-center justify-between gap-1 px-1 sm:mb-4 sm:gap-2 lg:max-w-none lg:justify-center">
        <h1 className="attha-display flex items-center gap-1 text-xl font-bold text-amber-50 sm:gap-3 sm:text-4xl">
          Attha
          {onlineMode && (
            <span className="flex items-center gap-1 rounded-full bg-teal-600 px-1.5 py-0.5 text-[10px] sm:px-3 sm:py-1 sm:text-lg">
              <Wifi size={10} className="sm:h-4 sm:w-4" />
              {myColor && <span className="capitalize">{myColor}</span>}
            </span>
          )}
          {!onlineMode && <span className="font-sans text-sm font-medium text-amber-200/60 sm:text-2xl">· {playerCount}P</span>}
        </h1>
        <div className="flex gap-1">
          <button type="button" onClick={toggleSound} className="rounded-lg bg-white/10 p-1.5 text-amber-100" title="Sound">
            {soundOn ? <Volume2 size={14} /> : <VolumeX size={14} />}
          </button>
          <button type="button" onClick={() => setShowHowTo(true)} className="rounded-lg bg-white/10 p-1.5 text-amber-100" title="Help">
            <HelpCircle size={14} />
          </button>
          {!onlineMode && (
            <>
              <button
                onClick={undoMove}
                disabled={undoHistory.length === 0}
                className={`rounded-lg p-1.5 text-xs font-bold text-white transition sm:px-3 sm:py-2 ${
                  undoHistory.length > 0 ? 'bg-amber-600' : 'bg-gray-600'
                }`}
                title="Undo"
              >
                <Undo2 size={14} />
              </button>
              <button onClick={saveGame} className="rounded-lg bg-emerald-700 p-1.5 text-xs font-bold text-white sm:px-3 sm:py-2" title="Save">
                <Save size={14} />
              </button>
              <label className="cursor-pointer rounded-lg bg-sky-700 p-1.5 text-xs font-bold text-white sm:px-3 sm:py-2" title="Load">
                <Upload size={14} />
                <input type="file" accept=".json" onChange={handleFileLoad} className="hidden" />
              </label>
            </>
          )}
          <button
            onClick={onlineMode ? leaveOnlineGame : () => setPlayerCount(null)}
            className="rounded-lg bg-white/15 p-1.5 text-xs font-bold text-white sm:px-4 sm:py-2"
          >
            <span className="sm:hidden">X</span>
            <span className="hidden sm:inline">{onlineMode ? 'Leave' : 'Menu'}</span>
          </button>
        </div>
      </div>

      <WinOverlay
        winner={winner}
        onMenu={() => {
          if (onlineMode) leaveOnlineGame();
          else setPlayerCount(null);
        }}
        onRematch={onlineMode ? null : () => startGame(playerCount, lastCpuConfig.current)}
      />
      {showHowTo && <HowToPlay onClose={() => setShowHowTo(false)} />}

      {/* Main Game Area - Mobile: board first, controls at bottom */}
      <div className="flex flex-col lg:flex-row gap-2 lg:gap-6 items-center lg:items-start w-full max-w-[100vw] overflow-hidden pb-36 lg:pb-0">

        {/* Board - Full width on mobile */}
        <div className="relative flex-shrink-0 lg:order-1 order-1 w-full lg:w-auto flex justify-center">
          {/* Minimal border on mobile, decorative on desktop */}
          <div className="hidden sm:block absolute -inset-4 bg-gradient-to-br from-amber-600 via-amber-800 to-amber-950 rounded-2xl shadow-[0_4px_8px_rgba(0,0,0,0.3)]"></div>
          <div className="hidden sm:block absolute -inset-3 bg-gradient-to-br from-amber-500 via-amber-700 to-amber-900 rounded-xl"></div>
          <div className="hidden sm:block absolute -inset-2 bg-gradient-to-br from-amber-600 via-amber-700 to-amber-800 rounded-lg"></div>

          {/* Board container - calc width based on viewport */}
          <div className="relative grid grid-cols-5 gap-[2px] lg:gap-0.5 bg-gradient-to-br from-amber-700 to-amber-900 p-[2px] sm:p-2 md:p-3 rounded-md sm:rounded-lg shadow-[inset_0_2px_8px_rgba(0,0,0,0.4)] w-[calc(100vw-16px)] max-w-[400px] sm:w-auto">
            {Array(5).fill(0).map((_, row) =>
              Array(5).fill(0).map((_, col) => {
                const coinsHere = getCoinsAtPosition(row, col);
                const homeCoins = getHomeCoins(row, col);
                const home = isHome(row, col);
                const heaven = isHeaven(row, col);
                const startSquare = isStartingSquare(row, col);
                const innerCircle = isInnerCircleSquare(row, col);
                const isSafe = isSafeSquare(row, col);
                const entryArrow = getInnerCircleEntryArrow(row, col);

                // Check if this cell is the destination from mobile coin selection
                const isDestinationHighlight = (() => {
                  if (!mobileCoinSelected || mobileDestination === null) return false;
                  const color = colors[currentPlayer];
                  const destPos = mobileDestination;
                  if (destPos < 0 || destPos >= paths[color].length) return false;
                  const [destRow, destCol] = paths[color][destPos];
                  return destRow === row && destCol === col;
                })();

                // Arrow color classes
                const arrowColorClasses = {
                  yellow: 'text-yellow-400 drop-shadow-lg',
                  green: 'text-green-400 drop-shadow-lg',
                  blue: 'text-blue-400 drop-shadow-lg',
                  red: 'text-red-400 drop-shadow-lg'
                };

                // Get home color for this cell
                const getHomeColor = (r, c) => {
                  if (r === 4 && c === 2) return 'yellow';
                  if (r === 2 && c === 4) return 'green';
                  if (r === 0 && c === 2) return 'blue';
                  if (r === 2 && c === 0) return 'red';
                  return null;
                };
                const homeColor = getHomeColor(row, col);

                // Rich 3D gradient classes for each home - no transparency
                const homeColorClasses = {
                  yellow: 'bg-gradient-to-br from-yellow-300 via-yellow-400 to-amber-500 shadow-[inset_0_2px_4px_rgba(255,255,255,0.4),inset_0_-2px_4px_rgba(0,0,0,0.2)]',
                  green: 'bg-gradient-to-br from-green-400 via-green-500 to-emerald-600 shadow-[inset_0_2px_4px_rgba(255,255,255,0.4),inset_0_-2px_4px_rgba(0,0,0,0.2)]',
                  blue: 'bg-gradient-to-br from-blue-400 via-blue-500 to-indigo-600 shadow-[inset_0_2px_4px_rgba(255,255,255,0.4),inset_0_-2px_4px_rgba(0,0,0,0.2)]',
                  red: 'bg-gradient-to-br from-red-400 via-red-500 to-rose-600 shadow-[inset_0_2px_4px_rgba(255,255,255,0.4),inset_0_-2px_4px_rgba(0,0,0,0.2)]'
                };

                // Starting square colors matching their team
                const getStartingSquareColor = (r, c) => {
                  if (r === 4 && c === 3) return 'bg-gradient-to-br from-yellow-100 to-yellow-200 border-yellow-400';
                  if (r === 2 && c === 4) return null; // This is green home
                  if (r === 3 && c === 4) return 'bg-gradient-to-br from-green-100 to-green-200 border-green-400';
                  if (r === 0 && c === 2) return null; // This is blue home
                  if (r === 0 && c === 1) return 'bg-gradient-to-br from-blue-100 to-blue-200 border-blue-400';
                  if (r === 2 && c === 0) return null; // This is red home
                  if (r === 1 && c === 0) return 'bg-gradient-to-br from-red-100 to-red-200 border-red-400';
                  return null;
                };
                const startingColor = getStartingSquareColor(row, col);

                return (
                  <div
                    key={`${row}-${col}`}
                    className={`aspect-square w-[calc((100vw-24px)/5)] max-w-[76px] sm:w-16 md:w-20 rounded sm:rounded-lg flex items-center justify-center relative transition-all duration-200 ${
                      heaven
                        ? 'bg-gradient-to-br from-yellow-300 via-amber-400 to-orange-500 shadow-[0_4px_8px_rgba(0,0,0,0.3),inset_0_2px_4px_rgba(255,255,255,0.5),inset_0_-2px_4px_rgba(0,0,0,0.2)] border-2 border-yellow-200'
                        : home && homeColor
                          ? `${homeColorClasses[homeColor]} border-2 border-white`
                          : startSquare && startingColor
                            ? `${startingColor} border-2 shadow-[0_2px_4px_rgba(0,0,0,0.2),inset_0_1px_2px_rgba(255,255,255,0.3)]`
                            : startSquare
                              ? 'bg-gradient-to-br from-emerald-200 to-green-300 border-2 border-green-400 shadow-[0_2px_4px_rgba(0,0,0,0.2),inset_0_1px_2px_rgba(255,255,255,0.3)]'
                              : innerCircle
                                ? 'bg-gradient-to-br from-orange-200 via-amber-200 to-orange-300 border border-amber-400 shadow-[0_2px_4px_rgba(0,0,0,0.15),inset_0_1px_2px_rgba(255,255,255,0.4)]'
                                : 'bg-gradient-to-br from-amber-100 via-orange-100 to-amber-200 border border-amber-300 shadow-[0_2px_4px_rgba(0,0,0,0.1),inset_0_1px_2px_rgba(255,255,255,0.3)]'
                    } ${isDestinationHighlight ? 'ring-4 ring-green-500 ring-opacity-75 animate-pulse scale-105 z-20' : ''}`}
                  >
                    {/* Decorative corner accents for regular squares */}
                    {!heaven && !home && (
                      <>
                        <div className="absolute top-0.5 left-0.5 w-2 h-2 border-t border-l border-amber-500 rounded-tl"></div>
                        <div className="absolute bottom-0.5 right-0.5 w-2 h-2 border-b border-r border-amber-600 rounded-br"></div>
                      </>
                    )}

                    {/* Heaven with 3D glowing effect and coins that reached it */}
                    {heaven && (
                      <>
                        <Trophy className="text-amber-900 drop-shadow-[0_2px_4px_rgba(255,255,255,0.8)] absolute animate-pulse" size={28} style={{ top: '4px' }} />
                        {/* Show coins that have reached heaven */}
                        {(() => {
                          const heavenCoins = getHeavenCoins();
                          if (heavenCoins.length === 0) return null;
                          return (
                            <div className="absolute bottom-1 flex flex-wrap gap-0.5 justify-center items-center max-w-[70px]">
                              {heavenCoins.map((coin) => (
                                <div
                                  key={`heaven-${coin.color}-${coin.coinIndex}`}
                                  className={`${colorClasses[coin.color]} rounded-full w-4 h-4 flex items-center justify-center text-white font-bold text-[8px] border border-white shadow-lg`}
                                >
                                  {coin.coinIndex + 1}
                                </div>
                              ))}
                            </div>
                          );
                        })()}
                      </>
                    )}

                    {/* Starting square star */}
                    {startSquare && !home && <Star className="text-green-600 absolute drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)]" size={24} />}

                  {/* Inner circle entry arrow - positioned at boundary between blocks */}
                  {entryArrow && (
                    <entryArrow.Arrow
                      className={`absolute ${arrowColorClasses[entryArrow.color]} opacity-90 z-30 ${
                        entryArrow.Arrow === ArrowUp ? '-top-6' :
                        entryArrow.Arrow === ArrowDown ? '-bottom-6' :
                        entryArrow.Arrow === ArrowLeft ? '-left-6' :
                        '-right-6'
                      }`}
                      size={40}
                      strokeWidth={3}
                    />
                  )}

                  {/* Show ALL coins (home + board) in unified grid */}
                  {(homeCoins.length > 0 || coinsHere.length > 0) && (() => {
                    // Group board coins by color and stack status
                    const stackedByColor = {};
                    const unstackedBoardCoins = [];

                    coinsHere.forEach(coin => {
                      if (coin.stacked) {
                        if (!stackedByColor[coin.color]) {
                          stackedByColor[coin.color] = [];
                        }
                        stackedByColor[coin.color].push(coin);
                      } else {
                        unstackedBoardCoins.push(coin);
                      }
                    });

                    // Combine all items: home coins + stacks + unstacked board coins
                    const allItems = [
                      ...homeCoins.map(coin => ({ type: 'home', coin })),
                      ...Object.entries(stackedByColor).map(([color, coins]) => ({ type: 'stack', color, coins })),
                      ...unstackedBoardCoins.map(coin => ({ type: 'board', coin }))
                    ];

                    // Use grid layout when there are multiple items
                    const useGrid = allItems.length > 1;

                    return (
                      <div className={`absolute inset-0 ${useGrid ? 'grid grid-cols-2 grid-rows-2 gap-0.5 p-1' : 'flex items-center justify-center'} z-10 transition-all duration-300 ease-out`}>
                        {allItems.map((item, i) => {
                          if (item.type === 'stack') {
                            // Render stacked coins as single visual with count
                            const stackCoins = item.coins;
                            const stackColor = item.color;
                            const isAnySelected = stackCoins.some(c => c.color === colors[currentPlayer] && isCoinSelected(c.coinIndex));
                            const stackSize = stackCoins.length;
                            const firstCoin = stackCoins[0];

                            return (
                              <button
                                key={`stack-${stackColor}-${i}`}
                                onClick={(e) => handleCoinClick(firstCoin.color, firstCoin.coinIndex, e)}
                                title={`Stack of ${stackSize} - ${isSafe ? 'at safe zone' : 'moves together'}`}
                                className={`relative ${colorClasses[stackColor]} rounded-full flex items-center justify-center text-white font-bold border transition-all duration-200 ${
                                  useGrid ? 'w-5 h-5 sm:w-6 sm:h-6' : 'w-6 h-6 sm:w-7 sm:h-7'
                                } ${
                                  isAnySelected ? 'border-white ring-1 ring-white scale-105' : 'border-white/50'
                                } ${
                                  unusedRolls.length > 0 && stackColor === colors[currentPlayer] && !winner
                                    ? 'hover:scale-110 cursor-pointer'
                                    : ''
                                }`}
                              >
                                <span className="text-[9px] sm:text-[10px] font-bold drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]">×{stackSize}</span>
                              </button>
                            );
                          } else {
                            // Render home or board coin
                            const coin = item.coin;
                            const isSelected = coin.color === colors[currentPlayer] && isCoinSelected(coin.coinIndex);
                            return (
                              <button
                                key={`${item.type}-${coin.color}-${coin.coinIndex}`}
                                onClick={(e) => handleCoinClick(coin.color, coin.coinIndex, e)}
                                title="Shift+click to select for stacking"
                                className={`${colorClasses[coin.color]} rounded-full ${useGrid ? 'w-5 h-5 sm:w-6 sm:h-6' : 'w-6 h-6 sm:w-7 sm:h-7'} flex items-center justify-center text-white font-bold text-[9px] sm:text-[10px] border transition-all duration-200 ${
                                  isSelected ? 'border-white ring-1 ring-white scale-105' : 'border-white/50'
                                } ${
                                  unusedRolls.length > 0 && coin.color === colors[currentPlayer] && !winner
                                    ? 'hover:scale-110 cursor-pointer'
                                    : ''
                                } ${lastMovedKey && lastMovedKey.startsWith(`${coin.color}-`) && lastMovedKey.includes(String(coin.coinIndex)) ? 'piece-land' : ''}`}
                              >
                                <span className="drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]">{coin.coinIndex + 1}</span>
                              </button>
                            );
                          }
                        })}
                      </div>
                    );
                  })()}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Mobile Bottom Controls - thumb friendly */}
        <div className="safe-area-pb fixed bottom-0 left-0 right-0 z-50 order-2 w-full bg-gradient-to-t from-[#1c1410] via-[#2a1c14] to-[#2a1c14]/95 p-2 pb-3 lg:hidden">
          {/* Message */}
          {message && <div className="text-[10px] text-white/70 text-center mb-1 truncate">{message}</div>}

          {/* Main control row */}
          <div className="flex items-center gap-2">
            {/* Turn indicator with scores */}
            <div className="flex flex-col items-center px-2">
              <div className="flex items-center gap-1" style={{ color: colors[currentPlayer] }}>
                <span className="text-xs font-bold capitalize">{colors[currentPlayer]}</span>
                <Skull size={10} className={hasKilled[colors[currentPlayer]] ? 'text-red-500' : 'text-gray-400'} />
              </div>
              <div className="flex gap-1 mt-0.5">
                {colors.map(color => (
                  <div key={color} className={`w-2 h-2 rounded-full ${color === 'yellow' ? 'bg-yellow-500' : color === 'green' ? 'bg-green-500' : color === 'blue' ? 'bg-blue-500' : 'bg-red-500'} ${colors[currentPlayer] === color ? 'ring-1 ring-white' : 'opacity-50'}`}>
                  </div>
                ))}
              </div>
            </div>

            {/* Rolls display */}
            <div className="flex gap-1 flex-1 justify-center">
              {unusedRolls.length === 0 ? (
                <span className="text-gray-500 text-xs">No rolls</span>
              ) : (
                unusedRolls.map((roll, i) => (
                  <button
                    key={i}
                    onClick={() => handleRollClick(i)}
                    className={`w-8 h-8 rounded-lg text-sm font-bold transition-all ${
                      selectedRollIndex === i
                        ? 'bg-blue-500 text-white scale-110 ring-2 ring-blue-300'
                        : roll === 4 || roll === 8
                          ? 'bg-green-500/20 text-green-400 border border-green-500'
                          : 'bg-white/10 text-white border border-white/20'
                    }`}
                  >
                    {roll}
                  </button>
                ))
              )}
            </div>

            {/* Cowrie dice */}
            <div className="flex flex-col items-center gap-0.5">
              {isRolling ? (
                <div className="flex gap-0.5">
                  {shellFlips.map((h, i) => (
                    <span
                      key={i}
                      className={`cowrie-flip inline-block h-2.5 w-4 rounded-full ${h ? 'bg-amber-100' : 'bg-amber-800'}`}
                      style={{ animationDelay: `${i * 40}ms` }}
                    />
                  ))}
                </div>
              ) : null}
              <div className={`flex h-10 w-10 items-center justify-center rounded-lg text-xl font-bold ${
                diceResult
                  ? (diceResult === 4 || diceResult === 8 ? 'bg-emerald-500 text-white' : 'bg-amber-500 text-white')
                  : 'bg-white/10 text-gray-400'
              }`}>
                {isRolling ? '…' : (diceResult || '?')}
              </div>
            </div>

            {/* Roll button */}
            <button
              onClick={rollDice}
              disabled={isRolling || !canRoll || winner || computerPlayers[colors[currentPlayer]] || (onlineMode && colors[currentPlayer] !== myColor)}
              className={`rounded-lg px-5 py-2.5 font-bold text-white ${
                isRolling || !canRoll || winner || computerPlayers[colors[currentPlayer]] || (onlineMode && colors[currentPlayer] !== myColor)
                  ? 'bg-gray-600'
                  : 'bg-emerald-500 active:scale-95 active:bg-emerald-600'
              }`}
            >
              {isRolling ? '…' : canRoll ? 'ROLL' : 'USE'}
            </button>
          </div>

          {/* Coin selector panel - shows when roll is selected */}
          {selectedRollIndex !== null && (
            <div className="mt-2 bg-white/10 rounded-lg p-2">
              <div className="flex gap-1.5 justify-center">
                {[0, 1, 2, 3].map(coinIndex => {
                  const color = colors[currentPlayer];
                  const coin = gameState[color][coinIndex];
                  const isInHeaven = coin.pos === HEAVEN_POS;
                  const rollValue = unusedRolls[selectedRollIndex];
                  const isStacked = coin.stacked;
                  let numCoins = 1;
                  if (isStacked) {
                    numCoins = gameState[color].filter((c) => c.stacked && c.pos === coin.pos).length;
                  }
                  const destination = getValidDestination(color, coinIndex, rollValue, numCoins);
                  const hasValidMove = destination !== null && !isInHeaven;
                  const isSelected = mobileCoinSelected?.coinIndex === coinIndex;
                  const status = getCoinStatus(color, coinIndex);

                  return (
                    <button
                      key={coinIndex}
                      disabled={!hasValidMove}
                      onClick={() => {
                        if (hasValidMove) {
                          setMobileCoinSelected({ coinIndex, isStack: isStacked, stackSize: numCoins });
                          setMobileDestination(destination);
                        }
                      }}
                      className={`flex flex-col items-center p-2 rounded-lg transition-all min-w-[60px] ${
                        isSelected
                          ? 'bg-blue-500 scale-105'
                          : hasValidMove
                            ? 'bg-white/10 active:bg-white/20'
                            : 'opacity-30'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm border-2 ${
                        color === 'yellow' ? 'bg-yellow-500 border-yellow-300' :
                        color === 'green' ? 'bg-green-500 border-green-300' :
                        color === 'blue' ? 'bg-blue-500 border-blue-300' : 'bg-red-500 border-red-300'
                      } ${isStacked ? 'ring-2 ring-purple-400' : ''}`}>
                        {isStacked ? `×${numCoins}` : coinIndex + 1}
                      </div>
                      <span className="text-[9px] text-white/70 mt-1">{status}</span>
                      {hasValidMove && <span className="text-[8px] text-green-400">→{destination === HEAVEN_POS ? '★' : destination + 1}</span>}
                    </button>
                  );
                })}
              </div>
              {/* Action buttons */}
              <div className="flex gap-2 mt-2">
                <button
                  onClick={() => { setMobileCoinSelected(null); setMobileDestination(null); setSelectedRollIndex(null); }}
                  className="flex-1 py-2 bg-white/10 text-white/70 rounded-lg text-sm"
                >
                  Cancel
                </button>
                {mobileCoinSelected && (
                  <button
                    onClick={() => {
                      const color = colors[currentPlayer];
                      if (mobileCoinSelected.isStack) {
                        const stackedIndices = gameState[color]
                          .map((c, i) => ({ ...c, idx: i }))
                          .filter(c => c.stacked && c.pos === gameState[color][mobileCoinSelected.coinIndex].pos)
                          .map(c => c.idx);
                        setSelectedCoins(stackedIndices);
                        setTimeout(() => {
                          const coin = gameState[color][mobileCoinSelected.coinIndex];
                          handleCoinClick(color, mobileCoinSelected.coinIndex, { pos: coin.pos, stacked: coin.stacked });
                          setMobileCoinSelected(null);
                          setMobileDestination(null);
                        }, 50);
                      } else {
                        handleCoinClick(color, mobileCoinSelected.coinIndex, gameState[color][mobileCoinSelected.coinIndex]);
                        setMobileCoinSelected(null);
                        setMobileDestination(null);
                      }
                    }}
                    className="flex-[2] py-2 bg-green-500 text-white font-bold rounded-lg active:scale-95"
                  >
                    Move Coin {mobileCoinSelected.coinIndex + 1}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Stack mode toggle */}
          <div className="flex justify-center mt-2 gap-2">
            <button
              onClick={() => { setStackMode(!stackMode); if (stackMode) setSelectedCoins([]); }}
              className={`px-3 py-1 rounded text-xs ${stackMode ? 'bg-purple-600 text-white' : 'bg-white/10 text-white/50'}`}
            >
              <Layers size={12} className="inline mr-1" />Stack
            </button>
            {selectedCoins.length >= 2 && (
              <button onClick={formStack} className="px-3 py-1 bg-purple-500 text-white rounded text-xs font-bold">
                Stack {selectedCoins.length}
              </button>
            )}
          </div>
        </div>

        {/* Right Panel - Desktop Only (hidden on mobile, shown above board instead) */}
        <div className="hidden lg:flex flex-col gap-2 w-auto">
          {/* Desktop Dice Control Box */}
          <div className="bg-gradient-to-br from-white via-gray-50 to-gray-100 rounded-xl shadow-lg p-3 w-64 border border-gray-200">
            {/* Turn indicator - compact */}
            <div className="flex items-center justify-between mb-2">
              <div className="text-lg font-bold flex items-center gap-1" style={{ color: colors[currentPlayer] }}>
                {computerPlayers[colors[currentPlayer]] ? <Bot size={18} /> : onlineMode ? <Wifi size={18} /> : <User size={18} />}
                <span className="capitalize">{colors[currentPlayer]}</span>
              </div>
              <div className="flex items-center gap-1">
                <Skull size={14} className={hasKilled[colors[currentPlayer]] ? 'text-red-500' : 'text-gray-300'} />
                {onlineMode && (
                  <span className={`text-xs font-semibold ${colors[currentPlayer] === myColor ? 'text-green-600' : 'text-orange-500'}`}>
                    {colors[currentPlayer] === myColor ? 'You' : 'Wait'}
                  </span>
                )}
              </div>
            </div>

            {/* Dice display + Roll button row */}
            <div className="mb-2 flex items-center gap-2">
              {/* Cowrie dice */}
              <div className="flex flex-col items-center gap-1">
                {(isRolling || diceResult != null) && (
                  <div className="flex gap-0.5">
                    {(isRolling ? shellFlips : shellFlips).map((h, i) => (
                      <span
                        key={i}
                        className={`inline-block h-2 w-3.5 rounded-full border border-amber-900/40 ${isRolling ? 'cowrie-flip' : ''} ${h ? 'bg-amber-50' : 'bg-amber-900'}`}
                        style={{ animationDelay: `${i * 40}ms` }}
                      />
                    ))}
                  </div>
                )}
                <div className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-lg text-2xl font-bold shadow-md ${
                  diceResult
                    ? (diceResult === 4 || diceResult === 8
                        ? 'bg-gradient-to-br from-emerald-400 to-emerald-600 text-white'
                        : 'bg-gradient-to-br from-amber-400 to-orange-500 text-white')
                    : 'bg-gradient-to-br from-stone-200 to-stone-300 text-stone-400'
                }`}>
                  {isRolling ? '…' : (diceResult || '?')}
                </div>
              </div>

              {/* Roll button */}
              <button
                onClick={rollDice}
                disabled={isRolling || !canRoll || winner || computerPlayers[colors[currentPlayer]] || (onlineMode && colors[currentPlayer] !== myColor)}
                className={`flex-1 rounded-lg px-3 py-2 text-sm font-bold text-white transition-all ${
                  isRolling || !canRoll || winner || computerPlayers[colors[currentPlayer]] || (onlineMode && colors[currentPlayer] !== myColor)
                    ? 'cursor-not-allowed bg-gray-400'
                    : 'bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 active:scale-95'
                }`}
              >
                {isRolling ? 'Rolling…' : canRoll ? 'ROLL' : 'USE ROLLS'}
              </button>

              {/* Stack mode toggle */}
              <button
                onClick={() => {
                  setStackMode(!stackMode);
                  if (stackMode) setSelectedCoins([]);
                }}
                className={`p-2 rounded-lg font-bold transition-all flex-shrink-0 ${
                  stackMode
                    ? 'bg-purple-600 text-white ring-2 ring-purple-400'
                    : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                }`}
                title={stackMode ? 'Stack Mode ON' : 'Stack Mode OFF'}
              >
                <Layers size={18} />
              </button>
            </div>

            {/* Available rolls */}
            <div className="flex gap-1 flex-wrap items-center min-h-[32px] mb-2 p-1.5 bg-gray-100 rounded">
              {unusedRolls.length === 0 ? (
                <span className="text-gray-400 text-xs">No rolls</span>
              ) : (
                unusedRolls.map((roll, i) => (
                  <button
                    key={i}
                    draggable
                    onClick={() => handleRollClick(i)}
                    onDragStart={(e) => handleRollDragStart(e, i)}
                    onDragOver={handleRollDragOver}
                    onDrop={(e) => handleRollDrop(e, i)}
                    onDragEnd={handleRollDragEnd}
                    className={`px-2.5 py-1.5 rounded text-sm font-bold cursor-grab transition-all ${
                      selectedRollIndex === i
                        ? 'bg-blue-500 text-white ring-2 ring-blue-700 scale-110'
                        : draggedRollIndex === i
                          ? 'bg-purple-400 text-white opacity-50'
                          : draggedRollIndex !== null && draggedRollIndex !== i
                            ? 'bg-purple-200 text-purple-800 ring-2 ring-purple-400'
                            : roll === 4 || roll === 8
                              ? 'bg-green-200 text-green-800'
                              : 'bg-gray-200 text-gray-700'
                    }`}
                  >
                    {roll}
                  </button>
                ))
              )}
            </div>

            {/* Selected coins / Stack controls */}
            {selectedCoins.length > 0 && (
              <div className="flex items-center justify-between gap-2 mb-2 p-1.5 bg-blue-50 rounded border border-blue-200">
                <span className="text-xs font-semibold text-blue-700">{selectedCoins.length} selected</span>
                <div className="flex gap-1">
                  {selectedCoins.length >= 2 && (
                    <button onClick={formStack} className="px-2 py-1 bg-purple-500 text-white rounded text-xs font-bold">
                      Stack
                    </button>
                  )}
                  <button onClick={() => { setSelectedCoins([]); setSelectedRollIndex(null); }} className="px-2 py-1 bg-red-500 text-white rounded text-xs font-bold">
                    Clear
                  </button>
                </div>
              </div>
            )}

            {/* Message */}
            <div className="text-xs font-medium text-gray-600 text-center min-h-[16px]">{message}</div>

            {/* Warning for consecutive bonuses */}
            {consecutiveBonusCount >= 2 && (
              <div className="text-xs text-red-500 text-center font-semibold mt-1">
                Warning: {consecutiveBonusCount}/3 bonuses!
              </div>
            )}
          </div>

          {/* Score - Compact */}
          <div className="bg-white/90 rounded-lg shadow p-2 w-full lg:w-64 border border-gray-200">
            <div className="flex justify-between items-center">
              {colors.map(color => {
                const inHeaven = gameState[color].filter(c => c.pos === HEAVEN_POS).length;
                const isCurrentTurn = colors[currentPlayer] === color;
                return (
                  <div key={color} className={`flex flex-col items-center px-2 ${isCurrentTurn ? 'font-bold' : ''}`}>
                    <div className={`w-4 h-4 rounded-full ${color === 'yellow' ? 'bg-yellow-500' : color === 'green' ? 'bg-green-500' : color === 'blue' ? 'bg-blue-500' : 'bg-red-500'}`}></div>
                    <span className="text-xs mt-0.5">{inHeaven}/4</span>
                    {hasKilled[color] && <Skull size={10} className="text-red-500" />}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Rules Section - Only on larger screens */}
          <div className="bg-gradient-to-br from-slate-800 via-slate-900 to-gray-900 rounded-lg shadow p-3 w-full lg:w-64 border border-slate-700 hidden lg:block">
            <h3 className="text-xs font-bold text-amber-300 mb-1.5 flex items-center gap-1">
              <Star size={12} className="text-amber-400" /> How to Play
            </h3>
            <div className="text-[10px] text-gray-300 space-y-1">
              <div>1. Click roll to select, click coin to move</div>
              <div>2. Drag rolls together to merge</div>
              <div>3. Use Stack button on mobile</div>
              <div>4. Capture to unlock inner circle</div>
              <div className="pt-1 border-t border-slate-600 text-amber-200/80">
                Tip: Inner circle only moves if no other moves!
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
