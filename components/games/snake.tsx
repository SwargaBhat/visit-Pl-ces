"use client";

import { useT } from "@/components/i18n/language-provider";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { primaryButton, secondaryButton, statusText } from "./styles";

const GRID = 15;
const CELL = 20;
const SIZE = GRID * CELL; // 300 px

type Point = { x: number; y: number };
type Status = "ready" | "running" | "over";

const START_SNAKE: Point[] = [
  { x: 7, y: 7 },
  { x: 6, y: 7 },
  { x: 5, y: 7 },
];
const START_FOOD: Point = { x: 11, y: 7 };

const KEY_DIRS: Record<string, Point> = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  w: { x: 0, y: -1 },
  s: { x: 0, y: 1 },
  a: { x: -1, y: 0 },
  d: { x: 1, y: 0 },
};

function randomFood(snake: Point[]): Point {
  const free: Point[] = [];
  for (let x = 0; x < GRID; x++) {
    for (let y = 0; y < GRID; y++) {
      if (!snake.some((p) => p.x === x && p.y === y)) free.push({ x, y });
    }
  }
  return free[Math.floor(Math.random() * free.length)];
}

function draw(canvas: HTMLCanvasElement, snake: Point[], food: Point) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, SIZE, SIZE);
  // Faint checkerboard so the grid is readable
  ctx.fillStyle = "rgba(255,255,255,0.03)";
  for (let x = 0; x < GRID; x++) {
    for (let y = 0; y < GRID; y++) {
      if ((x + y) % 2 === 0) ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
    }
  }
  // Food: a mango-coloured dot
  ctx.fillStyle = "#fbbf24";
  ctx.beginPath();
  ctx.arc(
    food.x * CELL + CELL / 2,
    food.y * CELL + CELL / 2,
    CELL / 2.6,
    0,
    Math.PI * 2,
  );
  ctx.fill();
  // Snake
  snake.forEach((p, i) => {
    ctx.fillStyle = i === 0 ? "#6ee7b7" : "#34d399";
    ctx.beginPath();
    ctx.roundRect(p.x * CELL + 1.5, p.y * CELL + 1.5, CELL - 3, CELL - 3, 5);
    ctx.fill();
  });
}

/**
 * Snake. Keys only work while the game area has focus, so typing elsewhere
 * on the page never moves the snake.
 */
export function Snake() {
  const { t } = useT();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const snake = useRef<Point[]>(START_SNAKE);
  const food = useRef<Point>(START_FOOD);
  const dir = useRef<Point>({ x: 1, y: 0 });
  const nextDir = useRef<Point>({ x: 1, y: 0 });
  const scoreRef = useRef(0);
  const [score, setScore] = useState(0);
  const [status, setStatus] = useState<Status>("ready");

  // Sharp drawing on high-density screens, and the first frame
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = SIZE * dpr;
    canvas.height = SIZE * dpr;
    canvas.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(canvas, snake.current, food.current);
  }, []);

  // The game loop: only while running. It speeds up as the score grows.
  useEffect(() => {
    if (status !== "running") return;
    let timer: ReturnType<typeof setTimeout>;

    function step() {
      dir.current = nextDir.current;
      const head = snake.current[0];
      const next = { x: head.x + dir.current.x, y: head.y + dir.current.y };
      const hitWall =
        next.x < 0 || next.y < 0 || next.x >= GRID || next.y >= GRID;
      const hitSelf = snake.current.some(
        (p) => p.x === next.x && p.y === next.y,
      );
      if (hitWall || hitSelf) {
        setStatus("over");
        return;
      }
      const ate = next.x === food.current.x && next.y === food.current.y;
      snake.current = [next, ...snake.current];
      if (ate) {
        scoreRef.current += 1;
        setScore(scoreRef.current);
        food.current = randomFood(snake.current);
      } else {
        snake.current.pop();
      }
      if (canvasRef.current)
        draw(canvasRef.current, snake.current, food.current);
      timer = setTimeout(step, Math.max(60, 120 - scoreRef.current * 4));
    }

    timer = setTimeout(step, 120);
    return () => clearTimeout(timer);
  }, [status]);

  function start() {
    snake.current = START_SNAKE;
    food.current = randomFood(START_SNAKE);
    dir.current = { x: 1, y: 0 };
    nextDir.current = { x: 1, y: 0 };
    scoreRef.current = 0;
    setScore(0);
    if (canvasRef.current) draw(canvasRef.current, snake.current, food.current);
    setStatus("running");
    areaRef.current?.focus();
  }

  function turn(d: Point) {
    // No reversing straight into yourself
    if (d.x === -dir.current.x && d.y === -dir.current.y) return;
    nextDir.current = d;
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const d = KEY_DIRS[e.key] ?? KEY_DIRS[e.key.toLowerCase()];
    if (d || e.key === " ") e.preventDefault(); // don't scroll the page
    if (status !== "running") {
      if (d || e.key === " " || e.key === "Enter") start();
      return;
    }
    if (d) turn(d);
  }

  const message =
    status === "over"
      ? t("game.over", { score })
      : status === "ready"
        ? t("snake.ready")
        : t("game.score", { score });

  return (
    <div className="flex flex-col items-center gap-4">
      <p className={statusText} aria-live="polite">
        {message}
      </p>
      <div
        ref={areaRef}
        tabIndex={0}
        onKeyDown={onKeyDown}
        aria-label="Snake game area. Use the arrow keys to steer."
        className="rounded-lg outline-none ring-amber-300/70 focus-visible:ring-2"
      >
        <canvas
          ref={canvasRef}
          style={{ width: SIZE, height: SIZE }}
          className="max-w-full rounded-lg border border-white/15"
        />
      </div>

      {status !== "running" && (
        <button type="button" onClick={start} className={primaryButton}>
          {status === "over" ? t("game.playAgain") : t("game.start")}
        </button>
      )}

      {/* On-screen arrows for touch screens */}
      <div className="grid grid-cols-3 gap-1.5" aria-label="Arrow buttons">
        <span />
        <ArrowButton
          label="Up"
          icon="⬆️"
          onPress={() => turn(KEY_DIRS.ArrowUp)}
        />
        <span />
        <ArrowButton
          label="Left"
          icon="⬅️"
          onPress={() => turn(KEY_DIRS.ArrowLeft)}
        />
        <ArrowButton
          label="Down"
          icon="⬇️"
          onPress={() => turn(KEY_DIRS.ArrowDown)}
        />
        <ArrowButton
          label="Right"
          icon="➡️"
          onPress={() => turn(KEY_DIRS.ArrowRight)}
        />
      </div>
    </div>
  );
}

function ArrowButton({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: string;
  onPress: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={(e) => {
        e.preventDefault(); // keep focus on the game area
        onPress();
      }}
      className={`${secondaryButton} px-0 py-2 text-lg`}
    >
      {icon}
    </button>
  );
}
