'use client';

import React, { useState, useEffect } from 'react';
import {
  Github,
  RotateCcw,
  ChevronRight,
  Terminal,
  Play,
  Share2
} from 'lucide-react';
import GoBoard from '@/components/GoBoard';
import {
  type BoardState,
  type StoneColor,
  BOARD_SIZE,
  cloneBoard,
  attemptMove
} from '@/lib/game';

// Placeholder "Reasoning" data to mimic the reference app style
type LogEntry = {
  id: string;
  player: 'black' | 'white';
  message: string;
  timestamp: number;
};

export default function Home() {
  const [board, setBoard] = useState<BoardState>(
    Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(null))
  );
  const [turn, setTurn] = useState<StoneColor>('black');
  const [history, setHistory] = useState<BoardState[]>([]);
  const [lastMove, setLastMove] = useState<[number, number] | null>(null);
  const [captures, setCaptures] = useState({ black: 0, white: 0 });
  const [logs, setLogs] = useState<LogEntry[]>([]);

  // Initialize with a welcome log
  useEffect(() => {
    addLog('system', 'Match initialized. Black to move.');
  }, []);

  const addLog = (player: 'black' | 'white' | 'system', message: string) => {
    setLogs(prev => [{
      id: Math.random().toString(36).substr(2, 9),
      player: player === 'system' ? 'black' : player, // system uses neutral/black for now
      message,
      timestamp: Date.now()
    }, ...prev]);
  };

  const handlePlay = (x: number, y: number) => {
    const result = attemptMove(board, x, y, turn, history);

    if (!result.success) {
      // You could log error here if you want
      return;
    }

    const newCaptures = { ...captures };
    if (result.captured && result.captured.length > 0) {
      if (turn === 'black') newCaptures.black += result.captured.length;
      else newCaptures.white += result.captured.length;
      addLog(turn, `Placed at ${String.fromCharCode(65 + x)}${y + 1}. Captured ${result.captured.length} stones.`);
    } else {
      addLog(turn, `Placed at ${String.fromCharCode(65 + x)}${y + 1}.`);
    }

    setHistory([...history, cloneBoard(board)]);
    setBoard(result.newBoard!);
    setCaptures(newCaptures);
    setLastMove([x, y]);
    setTurn(turn === 'black' ? 'white' : 'black');
  };

  const resetGame = () => {
    setBoard(Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(null)));
    setTurn('black');
    setHistory([]);
    setCaptures({ black: 0, white: 0 });
    setLastMove(null);
    setLogs([]);
    addLog('system', 'Game reset.');
  };

  return (
    <main className="h-screen w-full bg-[#0a0a0a] text-gray-200 flex flex-col font-sans overflow-hidden">
      {/* Header */}
      <header className="h-14 border-b border-gray-800 flex items-center justify-between px-6 bg-[#0a0a0a]/80 backdrop-blur-md z-10 shrink-0">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-mono font-medium text-sm text-gray-400">LIVE MATCH</span>
          </div>

          <div className="h-4 w-[1px] bg-gray-700" />

          {/* Player 1 Log Info */}
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-slate-200" />
            <span className="font-semibold text-sm">AlphaGo Zero</span>
            <span className="text-xs text-gray-500 font-mono">v12.0</span>
          </div>

          <span className="text-gray-600 text-xs">vs</span>

          {/* Player 2 Log Info */}
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-slate-700 border border-gray-500" />
            <span className="font-semibold text-sm">DeepMind Alpha</span>
            <span className="text-xs text-gray-500 font-mono">v4.2</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button onClick={resetGame} className="p-2 hover:bg-gray-800 rounded-md transition-colors text-gray-400 hover:text-white" title="Reset Game">
            <RotateCcw className="w-4 h-4" />
          </button>
          <button className="px-3 py-1.5 bg-white text-black text-xs font-bold rounded hover:bg-gray-200 transition-colors">
            Deploy
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden">

        {/* Left/Center: Game Board */}
        <div className="flex-1 relative bg-gradient-to-b from-[#0a0a0a] to-[#111] flex flex-col">
          {/* Score Overlay */}
          <div className="absolute top-6 left-1/2 -translate-x-1/2 flex items-center gap-8 bg-black/40 backdrop-blur-md px-6 py-2 rounded-full border border-white/5 z-10 pointer-events-none">
            <div className="flex flex-col items-center">
              <span className="text-xs text-gray-500 uppercase tracking-wider">White</span>
              <span className="text-xl font-mono font-bold">{captures.white}</span>
            </div>
            <div className="h-8 w-[1px] bg-white/10" />
            <div className="flex flex-col items-center">
              <span className="text-xs text-gray-500 uppercase tracking-wider">Black</span>
              <span className="text-xl font-mono font-bold">{captures.black}</span>
            </div>
          </div>

          <div className="flex-1 w-full relative">
            <GoBoard board={board} lastMove={lastMove} onPlay={handlePlay} turn={turn} />
          </div>

          {/* Footer inside board area for controls? Optional. */}
        </div>

        {/* Right: Sidebar / Reasoning Logs */}
        <aside className="w-80 border-l border-gray-800 bg-[#050505] flex flex-col shrink-0">
          <div className="p-4 border-b border-gray-800 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-medium text-gray-300">
              <Terminal className="w-4 h-4 text-gray-500" />
              Processing Logs
            </div>
            <span className="text-[10px] uppercase tracking-wider text-gray-600 font-mono">Real-time</span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 font-mono text-xs">
            {logs.map((log) => (
              <div key={log.id} className="flex gap-3 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="pt-1">
                  <div className={`w-1.5 h-1.5 rounded-full ${log.player === 'black' ? 'bg-white' : 'bg-gray-600'}`} />
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between text-gray-500">
                    <span className="capitalize">{log.player === 'black' ? 'AlphaGo' : 'Alpha'}</span>
                    <span>{new Date(log.timestamp).toLocaleTimeString([], { hour12: false, minute: '2-digit', second: '2-digit' })}</span>
                  </div>
                  <p className="text-gray-300 leading-relaxed">
                    {log.message}
                  </p>
                </div>
              </div>
            ))}

            {/* Fake typing indicator */}
            <div className="flex gap-3 opacity-50">
              <div className="pt-1">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              </div>
              <div className="flex-1">
                <span className="text-gray-500">Reasoning...</span>
              </div>
            </div>
          </div>

          <div className="p-4 border-t border-gray-800 bg-[#0a0a0a]">
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Ask about this position..."
                className="flex-1 bg-gray-900 border border-gray-700 rounded px-3 py-2 text-xs focus:outline-none focus:border-gray-500 text-gray-300"
                disabled
              />
              <button className="p-2 bg-white text-black rounded hover:bg-gray-200">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </aside>

      </div>

      {/* Global Footer */}
      <footer className="h-8 border-t border-gray-800 bg-[#0a0a0a] flex items-center px-4 justify-between text-[10px] text-gray-500">
        <div className="flex gap-4">
          <a href="#" className="hover:text-gray-300">History</a>
          <a href="#" className="hover:text-gray-300">About</a>
        </div>
        <div className="flex gap-4 items-center">
          <span>Powered by Next.js & R3F</span>
          <Github className="w-3 h-3 hover:text-white cursor-pointer" />
        </div>
      </footer>
    </main>
  );
}
