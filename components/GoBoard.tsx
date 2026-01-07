'use client';

import React, { useState, useMemo } from 'react';
import { Canvas, type ThreeEvent } from '@react-three/fiber';
import { OrbitControls, Environment, ContactShadows, useCursor } from '@react-three/drei';
import * as THREE from 'three';
import { BOARD_SIZE, type StoneColor, type BoardState } from '@/lib/game';

const BOARD_WIDTH = 19;
const HALF_SIZE = (BOARD_SIZE - 1) / 2;

// Star points for 19x19 board (0-indexed)
const STAR_POINTS = [
    [3, 3], [3, 9], [3, 15],
    [9, 3], [9, 9], [9, 15],
    [15, 3], [15, 9], [15, 15]
];

function Stone({ color, position, isLastMove }: { color: StoneColor, position: [number, number, number], isLastMove?: boolean }) {
    return (
        <group position={position}>
            <mesh castShadow receiveShadow scale={[1, 0.45, 1]} position={[0, 0.1, 0]}>
                <sphereGeometry args={[0.22, 32, 16]} />
                <meshStandardMaterial
                    color={color === 'black' ? '#0f0f0f' : '#f8fafc'}
                    roughness={color === 'black' ? 0.3 : 0.15}
                    metalness={color === 'black' ? 0.3 : 0.1}
                />
            </mesh>
            {isLastMove && (
                <mesh position={[0, 0.35, 0]}>
                    <ringGeometry args={[0.08, 0.12, 32]} />
                    <meshBasicMaterial color={color === 'black' ? '#ef4444' : '#ef4444'} side={THREE.DoubleSide} />
                </mesh>
            )}
        </group>
    );
}

function Board3D({ board, lastMove, onPlay, turn }: { board: BoardState, lastMove: [number, number] | null, onPlay: (x: number, y: number) => void, turn: StoneColor }) {
    const [hovered, setHover] = useState<[number, number] | null>(null);
    useCursor(!!hovered, 'pointer', 'auto');

    const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        const x = Math.round(e.point.x + HALF_SIZE);
        const y = Math.round(e.point.z + HALF_SIZE);
        if (x >= 0 && x < BOARD_SIZE && y >= 0 && y < BOARD_SIZE && !board[y][x]) {
            setHover([x, y]);
        } else {
            setHover(null);
        }
    };

    const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        const x = Math.round(e.point.x + HALF_SIZE);
        const y = Math.round(e.point.z + HALF_SIZE);
        if (x >= 0 && x < BOARD_SIZE && y >= 0 && y < BOARD_SIZE) {
            onPlay(x, y);
        }
    };

    const gridLines = useMemo(() => {
        const lines = [];
        // Vertical lines
        for (let i = 0; i < BOARD_SIZE; i++) {
            const x = i - HALF_SIZE;
            lines.push(
                <mesh key={`v-${i}`} position={[x, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                    <planeGeometry args={[0.03, BOARD_WIDTH - 1]} />
                    <meshBasicMaterial color="#ffffff" opacity={0.2} transparent />
                </mesh>
            );
        }
        // Horizontal lines (along Z axis in 3D)
        for (let i = 0; i < BOARD_SIZE; i++) {
            const z = i - HALF_SIZE;
            lines.push(
                <mesh key={`h-${i}`} position={[0, 0.01, z]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
                    <planeGeometry args={[0.03, BOARD_WIDTH - 1]} />
                    <meshBasicMaterial color="#ffffff" opacity={0.2} transparent />
                </mesh>
            );
        }
        return lines;
    }, []);

    return (
        <group>
            {/* Board Base - Dark Modern Style */}
            <mesh
                receiveShadow
                position={[0, -0.5, 0]}
                onPointerMove={handlePointerMove}
                onPointerOut={() => setHover(null)}
                onPointerDown={handlePointerDown}
            >
                <boxGeometry args={[BOARD_WIDTH + 1, 1, BOARD_WIDTH + 1]} />
                <meshStandardMaterial color="#334155" roughness={0.7} metalness={0.1} />
            </mesh>

            {/* Grid Lines */}
            {gridLines}

            {/* Star Points */}
            {STAR_POINTS.map(([x, y], i) => (
                <mesh key={`star-${i}`} position={[x - HALF_SIZE, 0.02, y - HALF_SIZE]} rotation={[-Math.PI / 2, 0, 0]}>
                    <circleGeometry args={[0.08, 32]} />
                    <meshBasicMaterial color="#ffffff" opacity={0.5} transparent />
                </mesh>
            ))}

            {/* Stones */}
            {board.map((row, y) => (
                row.map((cell, x) => {
                    if (!cell) return null;
                    return (
                        <Stone
                            key={`${x}-${y}`}
                            color={cell}
                            position={[x - HALF_SIZE, 0, y - HALF_SIZE]}
                            isLastMove={lastMove?.[0] === x && lastMove?.[1] === y}
                        />
                    );
                })
            ))}

            {/* Ghost Stone (Hover Preview) */}
            {hovered && (
                <mesh position={[hovered[0] - HALF_SIZE, 0.25, hovered[1] - HALF_SIZE]}>
                    <sphereGeometry args={[0.2, 32, 16]} />
                    <meshStandardMaterial
                        color={turn === 'black' ? '#000000' : '#ffffff'}
                        transparent
                        opacity={0.5}
                    />
                </mesh>
            )}
        </group>
    );
}

export default function GoBoard({ board, lastMove, onPlay, turn }: { board: BoardState, lastMove: [number, number] | null, onPlay: (x: number, y: number) => void, turn: StoneColor }) {
    return (
        <div className="w-full h-full relative">
            <Canvas shadows camera={{ position: [0, 18, 12], fov: 35 }}>
                <fog attach="fog" args={['#171717', 20, 60]} />
                <ambientLight intensity={0.4} />
                <spotLight position={[10, 20, 10]} angle={0.25} penumbra={1} castShadow intensity={2} shadow-mapSize={2048} />
                <pointLight position={[-10, 5, -10]} intensity={0.5} color="#4f46e5" />

                <group position={[0, -0.5, 0]}>
                    <Board3D board={board} lastMove={lastMove} onPlay={onPlay} turn={turn} />
                </group>

                <ContactShadows position={[0, -1.01, 0]} opacity={0.4} scale={40} blur={2.5} far={4} color="#000000" />
                <OrbitControls
                    minPolarAngle={0}
                    maxPolarAngle={Math.PI / 2.2}
                    minDistance={10}
                    maxDistance={35}
                    enablePan={false}
                />
                <Environment preset="night" />
            </Canvas>
        </div>
    );
}
