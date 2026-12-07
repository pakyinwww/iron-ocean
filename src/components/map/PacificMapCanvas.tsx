import React, { useEffect, useRef, useState } from 'react';
import { Compass, Crosshair, Minus, Plus, RotateCcw } from 'lucide-react';
import { isPointOnLand, LANDMASSES } from '../../data/landmasses';
import { useGameStore } from '../../store/gameStore';
import { Base, Fleet } from '../../types/game';

const MAP_W = 1600;
const MAP_H = 900;

export const PacificMapCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const bases = useGameStore((s) => s.bases);
  const fleets = useGameStore((s) => s.fleets);
  const ships = useGameStore((s) => s.ships);
  const playerFaction = useGameStore((s) => s.playerFaction);
  const factions = useGameStore((s) => s.factions);
  const selectedBaseId = useGameStore((s) => s.selectedBaseId);
  const selectedFleetId = useGameStore((s) => s.selectedFleetId);
  const selectBase = useGameStore((s) => s.selectBase);
  const selectFleet = useGameStore((s) => s.selectFleet);
  const dispatchFleet = useGameStore((s) => s.dispatchFleet);
  const dispatchFleetToSea = useGameStore((s) => s.dispatchFleetToSea);

  const [camera, setCamera] = useState({ x: 0, y: 0, zoom: 0.82 });
  const [waypointMode, setWaypointMode] = useState(false);
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef({ mx: 0, my: 0, cx: 0, cy: 0, moved: false });
  const [hoveredInfo, setHoveredInfo] = useState<{
    x: number;
    y: number;
    title: string;
    subtitle: string;
  } | null>(null);

  // Fit initial view once container mounts
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const w = el.clientWidth;
    const h = el.clientHeight;
    const fitZoom = Math.min(w / MAP_W, h / MAP_H) * 0.94;
    const clampedZoom = Math.max(0.45, Math.min(1.15, fitZoom));
    setCamera({
      zoom: clampedZoom,
      x: (w - MAP_W * clampedZoom) / 2,
      y: (h - MAP_H * clampedZoom) / 2,
    });
  }, []);

  const screenToMap = (sx: number, sy: number) => ({
    mx: (sx - camera.x) / camera.zoom,
    my: (sy - camera.y) / camera.zoom,
  });

  // Render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const dpr = window.devicePixelRatio || 1;
    const width = container.clientWidth;
    const height = container.clientHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    // 1. Deep Vintage Nautical Ocean Backdrop
    const grad = ctx.createRadialGradient(
      width * 0.48,
      height * 0.5,
      80,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.85
    );
    grad.addColorStop(0, '#1e4263');
    grad.addColorStop(0.55, '#15314b');
    grad.addColorStop(1, '#0d1f33');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.translate(camera.x, camera.y);
    ctx.scale(camera.zoom, camera.zoom);

    // 2. Latitude / Longitude Graticule & Rhumb Lines
    ctx.strokeStyle = 'rgba(214, 186, 128, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= MAP_W; x += 100) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, MAP_H);
      ctx.stroke();
    }
    for (let y = 0; y <= MAP_H; y += 100) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(MAP_W, y);
      ctx.stroke();
    }

    // Equator dashed line
    ctx.save();
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = 'rgba(214, 186, 128, 0.34)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 625);
    ctx.lineTo(MAP_W, 625);
    ctx.stroke();
    ctx.fillStyle = 'rgba(214, 186, 128, 0.45)';
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.fillText('EQUATOR 0°', 980, 618);
    ctx.restore();

    // Decorative Compass Rose in open Pacific
    const cx = 1230;
    const cy = 695;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = 'rgba(197, 160, 89, 0.25)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(ang) * (i % 2 === 0 ? 64 : 42), Math.sin(ang) * (i % 2 === 0 ? 64 : 42));
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(217, 188, 122, 0.48)';
    ctx.font = 'bold 13px "Noto Serif TC", serif';
    ctx.textAlign = 'center';
    ctx.fillText('N', 0, -68);
    ctx.fillText('PACIFIC OCEAN', 0, 82);
    ctx.restore();

    // 3. Vintage Parchment-Olive Landmasses
    for (const land of LANDMASSES) {
      ctx.beginPath();
      land.pts.forEach(([px, py], idx) => {
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.fillStyle = '#cfc2a0';
      ctx.fill();
      ctx.strokeStyle = '#7c6a48';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // 4. Sea Lanes between bases
    const drawnEdges = new Set<string>();
    ctx.save();
    ctx.setLineDash([5, 7]);
    ctx.strokeStyle = 'rgba(235, 214, 168, 0.28)';
    ctx.lineWidth = 1.5;
    for (const base of Object.values(bases)) {
      for (const nId of base.neighbors) {
        const edgeKey = [base.id, nId].sort().join('--');
        if (drawnEdges.has(edgeKey)) continue;
        drawnEdges.add(edgeKey);
        const nb = bases[nId];
        if (!nb) continue;
        ctx.beginPath();
        ctx.moveTo(base.x, base.y);
        ctx.lineTo(nb.x, nb.y);
        ctx.stroke();
      }
    }
    ctx.restore();

    // 5. Active Fleet Routes (both base-to-base and open-ocean waypoints)
    for (const fleet of Object.values(fleets)) {
      if (fleet.faction !== playerFaction && !fleet.detected) continue;

      if (fleet.route.length > 0) {
        ctx.save();
        ctx.strokeStyle =
          fleet.mission === 'SUPPLY'
            ? '#f1c40f'
            : fleet.faction === 'IJN'
            ? '#e74c3c'
            : '#5dade2';
        ctx.lineWidth = fleet.id === selectedFleetId ? 3.5 : 2;
        ctx.setLineDash([9, 5]);
        ctx.beginPath();
        ctx.moveTo(fleet.x, fleet.y);
        for (const wpId of fleet.route) {
          const wp = bases[wpId];
          if (wp) ctx.lineTo(wp.x, wp.y);
        }
        ctx.stroke();
        ctx.restore();
      } else if (fleet.targetX != null && fleet.targetY != null) {
        ctx.save();
        ctx.strokeStyle = '#5ef2d6';
        ctx.lineWidth = fleet.id === selectedFleetId ? 3 : 1.8;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(fleet.x, fleet.y);
        ctx.lineTo(fleet.targetX, fleet.targetY);
        ctx.stroke();

        // Draw open-ocean target crosshair
        ctx.setLineDash([]);
        ctx.strokeStyle = '#5ef2d6';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(fleet.targetX, fleet.targetY, 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(fleet.targetX - 13, fleet.targetY);
        ctx.lineTo(fleet.targetX + 13, fleet.targetY);
        ctx.moveTo(fleet.targetX, fleet.targetY - 13);
        ctx.lineTo(fleet.targetX, fleet.targetY + 13);
        ctx.stroke();
        ctx.restore();
      }

      // Draw radar patrol circle if patrolling in open ocean
      if (!fleet.baseId && fleet.mission === 'PATROL' && fleet.targetX == null) {
        ctx.save();
        ctx.strokeStyle =
          fleet.faction === 'IJN'
            ? 'rgba(231, 76, 60, 0.35)'
            : 'rgba(93, 173, 226, 0.35)';
        ctx.fillStyle =
          fleet.faction === 'IJN'
            ? 'rgba(231, 76, 60, 0.08)'
            : 'rgba(93, 173, 226, 0.08)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(fleet.x, fleet.y, 68, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // 6. Bases
    const playerOpTarget = factions[playerFaction].currentOperation?.targetBaseId;
    for (const base of Object.values(bases)) {
      const isSelected = base.id === selectedBaseId;
      const isOpTarget = base.id === playerOpTarget;
      const color = base.faction === 'IJN' ? '#b82936' : '#1f6aa5';
      const radius = base.isHQ ? 14 : 10;

      // Operation target outer ring
      if (isOpTarget) {
        ctx.save();
        ctx.strokeStyle = '#f5c542';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.arc(base.x, base.y, radius + 9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Selection ring
      if (isSelected) {
        ctx.strokeStyle = '#fff5d6';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(base.x, base.y, radius + 5, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Base medallion
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(base.x, base.y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f3e6c8';
      ctx.lineWidth = 2;
      ctx.stroke();

      // HQ Star
      if (base.isHQ) {
        ctx.fillStyle = '#f7d774';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★', base.x, base.y + 0.5);
      }

      // Base label plate
      ctx.font = 'bold 12px "Noto Sans TC", sans-serif';
      const labelW = ctx.measureText(base.name).width + 12;
      ctx.fillStyle = 'rgba(13, 27, 42, 0.82)';
      ctx.fillRect(base.x - labelW / 2, base.y + radius + 4, labelW, 18);
      ctx.strokeStyle = 'rgba(197, 160, 89, 0.65)';
      ctx.lineWidth = 1;
      ctx.strokeRect(base.x - labelW / 2, base.y + radius + 4, labelW, 18);

      ctx.fillStyle = '#f6ecd6';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(base.name, base.x, base.y + radius + 13);

      // Tiny fuel bar under friendly bases
      if (base.faction === playerFaction) {
        const fuelPct = Math.min(1, base.fuel / Math.max(1, base.maxFuel));
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(base.x - 16, base.y - radius - 8, 32, 4);
        ctx.fillStyle = fuelPct < 0.25 ? '#e74c3c' : '#e0b354';
        ctx.fillRect(base.x - 16, base.y - radius - 8, 32 * fuelPct, 4);
      }
    }

    // 7. Fleets
    const dockedOffsets: Record<string, number> = {};
    for (const fleet of Object.values(fleets)) {
      if (fleet.shipIds.length === 0) continue;
      // Fog-of-war light rule: enemy fleets visible when near friendly bases or at sea within range
      let drawX = fleet.x;
      let drawY = fleet.y;
      if (fleet.baseId) {
        const count = dockedOffsets[fleet.baseId] ?? 0;
        dockedOffsets[fleet.baseId] = count + 1;
        drawX += 20 + count * 18;
        drawY -= 16;
      }

      const isSelected = fleet.id === selectedFleetId;
      const isPlayer = fleet.faction === playerFaction;
      const badgeColor = fleet.faction === 'IJN' ? '#c9303e' : '#2579ba';

      ctx.save();
      ctx.translate(drawX, drawY);

      if (isSelected) {
        ctx.strokeStyle = '#ffdf7e';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Stylized Naval Warship Diamond/Hull Token
      ctx.fillStyle = badgeColor;
      ctx.strokeStyle = isPlayer ? '#fdf3d6' : '#9fb4c7';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-12, 3);
      ctx.lineTo(-8, -5);
      ctx.lineTo(8, -5);
      ctx.lineTo(13, 3);
      ctx.lineTo(8, 7);
      ctx.lineTo(-9, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Ship count inside token
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(fleet.shipIds.length), 0, 1);

      // Mission icon tag
      if (fleet.mission === 'SUPPLY') {
        ctx.fillStyle = '#f1c40f';
        ctx.font = 'bold 9px sans-serif';
        ctx.fillText('補', 0, -11);
      }

      ctx.restore();
    }

    ctx.restore();
  }, [bases, fleets, ships, camera, selectedBaseId, selectedFleetId, playerFaction, factions]);

  // Hit-testing helper
  const findHit = (clientX: number, clientY: number): { base?: Base; fleet?: Fleet } => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return {};
    const { mx, my } = screenToMap(clientX - rect.left, clientY - rect.top);

    // Check fleets first
    const dockedOffsets: Record<string, number> = {};
    for (const fleet of Object.values(fleets)) {
      if (fleet.shipIds.length === 0) continue;
      let fx = fleet.x;
      let fy = fleet.y;
      if (fleet.baseId) {
        const count = dockedOffsets[fleet.baseId] ?? 0;
        dockedOffsets[fleet.baseId] = count + 1;
        fx += 20 + count * 18;
        fy -= 16;
      }
      if (Math.hypot(mx - fx, my - fy) <= 16) {
        return { fleet };
      }
    }

    // Check bases
    for (const base of Object.values(bases)) {
      if (Math.hypot(mx - base.x, my - base.y) <= 18) {
        return { base };
      }
    }
    return {};
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setDragging(true);
    dragStartRef.current = {
      mx: e.clientX,
      my: e.clientY,
      cx: camera.x,
      cy: camera.y,
      moved: false,
    };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (dragging) {
      const dx = e.clientX - dragStartRef.current.mx;
      const dy = e.clientY - dragStartRef.current.my;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
        dragStartRef.current.moved = true;
      }
      setCamera((c) => ({
        ...c,
        x: dragStartRef.current.cx + dx,
        y: dragStartRef.current.cy + dy,
      }));
      return;
    }

    const hit = findHit(e.clientX, e.clientY);
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    if (hit.fleet) {
      setHoveredInfo({
        x: e.clientX - rect.left + 14,
        y: e.clientY - rect.top - 10,
        title: `${hit.fleet.name} (${hit.fleet.faction})`,
        subtitle: `艦艇 ${hit.fleet.shipIds.length} 艘・任務：${hit.fleet.mission}`,
      });
    } else if (hit.base) {
      setHoveredInfo({
        x: e.clientX - rect.left + 14,
        y: e.clientY - rect.top - 10,
        title: `${hit.base.name} (${hit.base.englishName})`,
        subtitle: `${hit.base.faction} 據點・燃料 ${hit.base.fuel}・彈藥 ${hit.base.ammo}・守軍 ${hit.base.garrison}`,
      });
    } else {
      setHoveredInfo(null);
    }
  };

  const issueMapOrderAt = (clientX: number, clientY: number) => {
    const selFleet = selectedFleetId ? fleets[selectedFleetId] : null;
    if (!selFleet || selFleet.faction !== playerFaction) return false;

    const hit = findHit(clientX, clientY);
    if (hit.base) {
      const mission = hit.base.faction === playerFaction ? 'MOVE' : 'INVADE';
      dispatchFleet(selFleet.id, hit.base.id, mission);
      return true;
    }

    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return false;
    const { mx, my } = screenToMap(clientX - rect.left, clientY - rect.top);
    if (mx < 10 || mx > MAP_W - 10 || my < 10 || my > MAP_H - 10) return false;
    if (isPointOnLand(mx, my)) return false;

    dispatchFleetToSea(selFleet.id, mx, my);
    return true;
  };

  const handleMouseUp = (e: React.MouseEvent) => {
    setDragging(false);
    if (!dragStartRef.current.moved) {
      if (waypointMode && e.button === 0) {
        if (issueMapOrderAt(e.clientX, e.clientY)) {
          setWaypointMode(false);
          return;
        }
      }
      const hit = findHit(e.clientX, e.clientY);
      if (hit.fleet) {
        selectFleet(hit.fleet.id);
      } else if (hit.base) {
        selectBase(hit.base.id);
      }
    }
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    issueMapOrderAt(e.clientX, e.clientY);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    setCamera((c) => ({
      ...c,
      zoom: Math.max(0.45, Math.min(2.0, c.zoom * factor)),
    }));
  };

  const resetCamera = () => {
    const el = containerRef.current;
    if (!el) return;
    const fitZoom = Math.min(el.clientWidth / MAP_W, el.clientHeight / MAP_H) * 0.94;
    const clampedZoom = Math.max(0.45, Math.min(1.15, fitZoom));
    setCamera({
      zoom: clampedZoom,
      x: (el.clientWidth - MAP_W * clampedZoom) / 2,
      y: (el.clientHeight - MAP_H * clampedZoom) / 2,
    });
  };

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full select-none overflow-hidden bg-[#0d1f33]"
    >
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onContextMenu={handleContextMenu}
        onMouseLeave={() => {
          setDragging(false);
          setHoveredInfo(null);
        }}
        onWheel={handleWheel}
        className={`block h-full w-full ${
          waypointMode ? 'cursor-crosshair' : dragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      />

      {/* Hover Tooltip */}
      {hoveredInfo && (
        <div
          className="pointer-events-none absolute z-20 rounded border border-[#c5a059] bg-[#102136]/95 px-3 py-1.5 text-xs text-[#f3e6c8] shadow-lg"
          style={{ left: hoveredInfo.x, top: hoveredInfo.y }}
        >
          <div className="font-bold text-[#f3d286]">{hoveredInfo.title}</div>
          <div className="text-[11px] text-[#c7d6e6]">{hoveredInfo.subtitle}</div>
        </div>
      )}

      {/* Map Controls Bottom-Left */}
      <div className="absolute bottom-4 left-4 z-10 flex items-center gap-1.5 rounded border border-[#c5a059]/60 bg-[#102136]/90 p-1.5 text-[#f3e6c8] shadow-lg">
        <button
          onClick={() => setCamera((c) => ({ ...c, zoom: Math.min(2.0, c.zoom * 1.15) }))}
          className="rounded p-1.5 hover:bg-white/10"
          title="放大海圖"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          onClick={() => setCamera((c) => ({ ...c, zoom: Math.max(0.45, c.zoom * 0.85) }))}
          className="rounded p-1.5 hover:bg-white/10"
          title="縮小海圖"
        >
          <Minus className="h-4 w-4" />
        </button>
        <button
          onClick={resetCamera}
          className="rounded p-1.5 hover:bg-white/10"
          title="重置視角"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
        <div className="mx-1 h-4 w-px bg-[#c5a059]/40" />
        <button
          onClick={() => setWaypointMode((w) => !w)}
          className={`flex items-center gap-1 rounded px-2 py-1 text-[11px] font-bold transition-colors ${
            waypointMode
              ? 'bg-[#5ef2d6] text-[#0d1b2a]'
              : 'bg-white/10 text-[#f3e6c8] hover:bg-white/20'
          }`}
          title="開啟後左鍵點擊任意海面即可派遣已選艦隊前往該海域哨戒"
        >
          <Crosshair className="h-3.5 w-3.5" />
          {waypointMode ? '請點擊海面座標...' : '海面航點模式'}
        </button>
        <div className="mx-1 h-4 w-px bg-[#c5a059]/40" />
        <div className="flex items-center gap-2 px-1 text-[11px]">
          <Compass className="h-3.5 w-3.5 text-[#c5a059]" />
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#b82936]" /> IJN
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#1f6aa5]" /> USN
          </span>
          <span className="text-[#a9bdd1]">右鍵點擊海面/基地即可直航・拖曳平移</span>
        </div>
      </div>
    </div>
  );
};
