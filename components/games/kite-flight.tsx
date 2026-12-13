"use client";

import { useT } from "@/components/i18n/language-provider";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { statusText } from "./styles";

/*
 * Kite Flight: an original tap-to-fly game. Keep a festival kite in the air
 * and steer it through the gaps between rooftops and storm clouds.
 */

const W = 320;
const H = 440;
const GROUND = 34; // street height at the bottom
const KITE_X = 90;
const KITE_R = 11; // collision radius

const GRAVITY = 1100; // px/s²
const LIFT = 330; // upward speed after a tap, px/s
const SPEED = 130; // how fast the scenery moves, px/s
const GAP = 140;
const OBSTACLE_W = 54;
const SPACING = 190;

type Status = "ready" | "running" | "over";
type Obstacle = { x: number; gapY: number; scored: boolean };

function newObstacle(x: number): Obstacle {
  const min = 90;
  const max = H - GROUND - 90;
  return { x, gapY: min + Math.random() * (max - min), scored: false };
}

function circleHitsRect(
  cx: number,
  cy: number,
  r: number,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const nx = Math.max(x, Math.min(cx, x + w));
  const ny = Math.max(y, Math.min(cy, y + h));
  return (cx - nx) ** 2 + (cy - ny) ** 2 < r * r;
}

function drawScene(
  ctx: CanvasRenderingContext2D,
  kiteY: number,
  vy: number,
  obstacles: Obstacle[],
  time: number,
) {
  // Dusk sky and a low sun
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#1e1b4b");
  sky.addColorStop(0.6, "#7c3aed");
  sky.addColorStop(1, "#f59e0b");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "rgba(253, 224, 71, 0.35)";
  ctx.beginPath();
  ctx.arc(250, H - GROUND - 40, 46, 0, Math.PI * 2);
  ctx.fill();

  for (const o of obstacles) {
    const top = o.gapY - GAP / 2;
    const bottom = o.gapY + GAP / 2;

    // Storm cloud bank hanging from the top
    ctx.fillStyle = "#475569";
    ctx.fillRect(o.x, 0, OBSTACLE_W, top - 10);
    ctx.fillStyle = "#64748b";
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(o.x + 9 + i * 18, top - 12, 13, 0, Math.PI * 2);
      ctx.fill();
    }

    // Building rising from the street, with a flat roof and lit windows
    ctx.fillStyle = "#b45309";
    ctx.fillRect(o.x, bottom, OBSTACLE_W, H - GROUND - bottom);
    ctx.fillStyle = "#92400e";
    ctx.fillRect(o.x - 4, bottom, OBSTACLE_W + 8, 8);
    ctx.fillStyle = "rgba(254, 240, 138, 0.85)";
    for (let wy = bottom + 18; wy < H - GROUND - 14; wy += 22) {
      ctx.fillRect(o.x + 10, wy, 10, 12);
      ctx.fillRect(o.x + 34, wy, 10, 12);
    }
  }

  // Street
  ctx.fillStyle = "#292524";
  ctx.fillRect(0, H - GROUND, W, GROUND);
  ctx.fillStyle = "#facc15";
  const dash = (time * SPEED) % 40;
  for (let x = -dash; x < W; x += 40)
    ctx.fillRect(x, H - GROUND / 2 - 1, 20, 3);

  // Ribbon tail, waving behind the kite
  ctx.save();
  ctx.translate(KITE_X, kiteY);
  ctx.rotate(Math.max(-0.5, Math.min(0.6, vy / 600)));
  ctx.strokeStyle = "#f9a8d4";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 18);
  for (let k = 1; k <= 6; k++) {
    ctx.lineTo(-k * 7, 18 + k * 5 + Math.sin(time * 10 + k) * 4);
  }
  ctx.stroke();
  for (let k = 2; k <= 6; k += 2) {
    const bx = -k * 7;
    const by = 18 + k * 5 + Math.sin(time * 10 + k) * 4;
    ctx.fillStyle = k % 4 === 0 ? "#34d399" : "#fbbf24";
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx - 4, by - 4);
    ctx.lineTo(bx - 4, by + 4);
    ctx.closePath();
    ctx.fill();
  }

  // Diamond kite with cross spars
  ctx.fillStyle = "#ec4899";
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(12, 0);
  ctx.lineTo(0, 18);
  ctx.lineTo(-12, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#f97316";
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(12, 0);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.8)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(0, 18);
  ctx.moveTo(-12, 0);
  ctx.lineTo(12, 0);
  ctx.stroke();
  ctx.restore();
}

type CanvasLabels = {
  tapToFly: string;
  howTo: string;
  gameOver: string;
  retry: string;
};

function drawText(
  ctx: CanvasRenderingContext2D,
  score: number,
  status: Status,
  labels: CanvasLabels,
) {
  ctx.textAlign = "center";
  ctx.fillStyle = "white";
  ctx.font = "bold 36px system-ui, sans-serif";
  ctx.fillText(String(score), W / 2, 56);
  if (status !== "running") {
    ctx.fillStyle = "rgba(15, 23, 42, 0.65)";
    ctx.fillRect(30, H / 2 - 44, W - 60, 76);
    ctx.fillStyle = "white";
    ctx.font = "bold 20px system-ui, sans-serif";
    ctx.fillText(
      status === "ready" ? labels.tapToFly : labels.gameOver,
      W / 2,
      H / 2 - 12,
    );
    ctx.font = "14px system-ui, sans-serif";
    ctx.fillText(
      status === "ready" ? labels.howTo : labels.retry,
      W / 2,
      H / 2 + 14,
    );
  }
}

/**
 * Kite Flight. Keys only work while the game area has focus, so typing
 * elsewhere on the page never moves the kite.
 */
export function KiteFlight() {
  const { t } = useT();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const game = useRef({
    status: "ready" as Status,
    y: H / 2 - 40,
    vy: 0,
    obstacles: [] as Obstacle[],
    score: 0,
    overAt: 0,
  });
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [status, setStatus] = useState<Status>("ready");
  const labels = useRef<CanvasLabels>({
    tapToFly: "",
    howTo: "",
    gameOver: "",
    retry: "",
  });

  // Keep the canvas text in the current language
  useEffect(() => {
    labels.current = {
      tapToFly: t("kite.tapToFly"),
      howTo: t("kite.howTo"),
      gameOver: t("kite.gameOver"),
      retry: t("kite.retry"),
    };
  }, [t]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let frame = 0;
    let last = performance.now();
    let time = 0;

    function loop(now: number) {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      time += dt;
      const g = game.current;

      if (g.status === "ready") {
        g.y = H / 2 - 40 + Math.sin(time * 3) * 8; // gentle bobbing
      } else if (g.status === "running") {
        g.vy += GRAVITY * dt;
        g.y += g.vy * dt;
        for (const o of g.obstacles) o.x -= SPEED * dt;
        g.obstacles = g.obstacles.filter((o) => o.x > -OBSTACLE_W - 10);
        const lastX = g.obstacles.at(-1)?.x ?? W;
        if (lastX < W - SPACING) g.obstacles.push(newObstacle(W + 10));

        for (const o of g.obstacles) {
          if (!o.scored && o.x + OBSTACLE_W < KITE_X) {
            o.scored = true;
            g.score += 1;
            setScore(g.score);
          }
        }

        const hit =
          g.y - KITE_R < 0 ||
          g.y + KITE_R > H - GROUND ||
          g.obstacles.some(
            (o) =>
              circleHitsRect(
                KITE_X,
                g.y,
                KITE_R,
                o.x,
                0,
                OBSTACLE_W,
                o.gapY - GAP / 2,
              ) ||
              circleHitsRect(
                KITE_X,
                g.y,
                KITE_R,
                o.x,
                o.gapY + GAP / 2,
                OBSTACLE_W,
                H - GROUND - (o.gapY + GAP / 2),
              ),
          );
        if (hit) {
          g.status = "over";
          g.overAt = now;
          setStatus("over");
          setBest((b) => Math.max(b, g.score));
        }
      }

      drawScene(ctx!, g.y, g.vy, g.obstacles, time);
      drawText(ctx!, g.score, g.status, labels.current);
      frame = requestAnimationFrame(loop);
    }

    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, []);

  function flap() {
    const g = game.current;
    if (g.status === "over") {
      if (performance.now() - g.overAt < 500) return; // avoid an instant restart
      g.status = "ready";
      g.y = H / 2 - 40;
      g.vy = 0;
      g.obstacles = [];
      g.score = 0;
      setScore(0);
      setStatus("ready");
      return;
    }
    if (g.status === "ready") {
      g.status = "running";
      g.obstacles = [newObstacle(W + 40)];
      setStatus("running");
    }
    g.vy = -LIFT;
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === " " || e.key === "ArrowUp" || e.key.toLowerCase() === "w") {
      e.preventDefault(); // don't scroll the page
      if (!e.repeat) flap();
    }
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <p className={statusText} aria-live="polite">
        {status === "over"
          ? t("kite.result", { score, best })
          : status === "ready"
            ? t("kite.ready")
            : t("game.score", { score })}
      </p>
      <div
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={(e) => {
          e.currentTarget.focus();
          flap();
        }}
        aria-label="Kite Flight game area. Press Space or tap to lift the kite."
        className="cursor-pointer touch-none rounded-lg outline-none ring-amber-300/70 select-none focus-visible:ring-2"
      >
        <canvas
          ref={canvasRef}
          style={{ width: W, height: H }}
          className="max-w-full rounded-lg border border-white/15"
        />
      </div>
    </div>
  );
}
