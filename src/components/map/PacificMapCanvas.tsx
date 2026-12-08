import React, { useEffect, useRef, useState } from 'react';
import { Compass, Crosshair, Globe, Minus, Plus, RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { isPointOnLand, LANDMASSES, WORLD_MAP_H, WORLD_MAP_W } from '../../data/landmasses';
import { getBaseName, getFleetName, getMissionLabel } from '../../i18n/helpers';
import { useGameStore } from '../../store/gameStore';
import { Base, FACTION_META, Fleet, isHostile } from '../../types/game';

const MAP_W = WORLD_MAP_W;
const MAP_H = WORLD_MAP_H;

export const PacificMapCanvas: React.FC = () => {
  const { t, i18n } = useTranslation();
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
    ctx.font = '12px "JetBrains Mono", monospace';
    ctx.fillText(t('map.equator'), 1720, 616);

    // Ocean Name Watermarks
    ctx.fillStyle = 'rgba(217, 188, 122, 0.28)';
    ctx.font = 'bold 26px "Noto Serif TC", serif';
    ctx.textAlign = 'center';
    ctx.fillText(t('map.oceans.pacific'), 1860, 665);
    ctx.fillText(t('map.oceans.indian'), 790, 790);
    ctx.fillText(t('map.oceans.atlantic'), 95, 760);
    ctx.fillText(t('map.oceans.atlantic'), 2710, 480);
    ctx.restore();

    // Decorative Compass Rose in South Pacific
    const cx = 1980;
    const cy = 835;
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

    // Helper to draw wrap-around aware segment across x=0..MAP_W
    const drawWrappedSegment = (x1: number, y1: number, x2: number, y2: number) => {
      const dx = x2 - x1;
      if (Math.abs(dx) <= MAP_W / 2) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      } else {
        // Wrap across East-West Atlantic edge
        const midY = (y1 + y2) / 2;
        if (x1 > x2) {
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(MAP_W, midY);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(0, midY);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(0, midY);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(MAP_W, midY);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
      }
    };

    // 4. Sea Lanes between bases (wrap-around aware)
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
        drawWrappedSegment(base.x, base.y, nb.x, nb.y);
      }
    }
    ctx.restore();

    // 5. Active Fleet Routes (both base-to-base and open-ocean waypoints)
    for (const fleet of Object.values(fleets)) {
      if (fleet.faction !== playerFaction && !fleet.detected) continue;

      if (fleet.route.length > 0) {
        ctx.save();
        ctx.strokeStyle =
          fleet.mission === 'SUPPLY' ? '#f1c40f' : FACTION_META[fleet.faction].color;
        ctx.lineWidth = fleet.id === selectedFleetId ? 3.5 : 2;
        ctx.setLineDash([9, 5]);
        let prevX = fleet.x;
        let prevY = fleet.y;
        for (const wpId of fleet.route) {
          const wp = bases[wpId];
          if (wp) {
            drawWrappedSegment(prevX, prevY, wp.x, wp.y);
            prevX = wp.x;
            prevY = wp.y;
          }
        }
        ctx.restore();
      } else if (fleet.targetX != null && fleet.targetY != null) {
        ctx.save();
        ctx.strokeStyle = '#5ef2d6';
        ctx.lineWidth = fleet.id === selectedFleetId ? 3 : 1.8;
        ctx.setLineDash([7, 5]);
        drawWrappedSegment(fleet.x, fleet.y, fleet.targetX, fleet.targetY);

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
        ctx.strokeStyle = FACTION_META[fleet.faction].color;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(fleet.x, fleet.y, 68, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 6. Bases
    const playerOpTarget = factions[playerFaction].currentOperation?.targetBaseId;
    for (const base of Object.values(bases)) {
      const isSelected = base.id === selectedBaseId;
      const isOpTarget = base.id === playerOpTarget;
      const color = FACTION_META[base.faction].color;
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
      const baseLabel = getBaseName(base);
      ctx.font = 'bold 12px "Noto Sans TC", sans-serif';
      const labelW = ctx.measureText(baseLabel).width + 12;
      ctx.fillStyle = 'rgba(13, 27, 42, 0.82)';
      ctx.fillRect(base.x - labelW / 2, base.y + radius + 4, labelW, 18);
      ctx.strokeStyle = 'rgba(197, 160, 89, 0.65)';
      ctx.lineWidth = 1;
      ctx.strokeRect(base.x - labelW / 2, base.y + radius + 4, labelW, 18);

      ctx.fillStyle = '#f6ecd6';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(baseLabel, base.x, base.y + radius + 13);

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
      const badgeColor = FACTION_META[fleet.faction].color;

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
        ctx.fillText(t('map.supplyTag'), 0, -11);
      }

      ctx.restore();
    }

    ctx.restore();
  }, [
    bases,
    fleets,
    ships,
    camera,
    selectedBaseId,
    selectedFleetId,
    playerFaction,
    factions,
    i18n.language,
    t,
  ]);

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
        title: `${getFleetName(hit.fleet)} (${hit.fleet.faction})`,
        subtitle: t('map.hoverFleetSubtitle', {
          count: hit.fleet.shipIds.length,
          mission: getMissionLabel(hit.fleet.mission),
        }),
      });
    } else if (hit.base) {
      const locBaseName = getBaseName(hit.base);
      const title =
        locBaseName === hit.base.englishName
          ? locBaseName
          : `${locBaseName} (${hit.base.englishName})`;
      setHoveredInfo({
        x: e.clientX - rect.left + 14,
        y: e.clientY - rect.top - 10,
        title,
        subtitle: t('map.hoverBaseSubtitle', {
          faction: hit.base.faction,
          fuel: hit.base.fuel,
          ammo: hit.base.ammo,
          garrison: hit.base.garrison,
        }),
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
      const mission = isHostile(hit.base.faction, playerFaction) ? 'INVADE' : 'MOVE';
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

  const jumpToRegion = (centerX: number, centerY: number, zoom = 0.78) => {
    const el = containerRef.current;
    if (!el) return;
    setCamera({
      zoom,
      x: el.clientWidth / 2 - centerX * zoom,
      y: el.clientHeight / 2 - centerY * zoom,
    });
  };

  const resetCamera = () => {
    const el = containerRef.current;
    if (!el) return;
    const fitZoom = Math.min(el.clientWidth / MAP_W, el.clientHeight / MAP_H) * 0.96;
    const clampedZoom = Math.max(0.32, Math.min(1.1, fitZoom));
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
          title={t('map.zoomIn')}
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          onClick={() => setCamera((c) => ({ ...c, zoom: Math.max(0.3, c.zoom * 0.85) }))}
          className="rounded p-1.5 hover:bg-white/10"
          title={t('map.zoomOut')}
        >
          <Minus className="h-4 w-4" />
        </button>
        <button
          onClick={resetCamera}
          className="rounded p-1.5 hover:bg-white/10"
          title={t('map.resetCamera')}
        >
          <RotateCcw className="h-4 w-4" />
        </button>
        <div className="mx-1 h-4 w-px bg-[#c5a059]/40" />
        <div className="hidden items-center gap-1 md:flex">
          <Globe className="h-3.5 w-3.5 text-[#c5a059]" />
          <button
            onClick={() => jumpToRegion(320, 340, 0.85)}
            className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] hover:bg-white/20"
          >
            {t('map.regions.europeAtlantic')}
          </button>
          <button
            onClick={() => jumpToRegion(860, 620, 0.85)}
            className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] hover:bg-white/20"
          >
            {t('map.regions.indianOcean')}
          </button>
          <button
            onClick={() => jumpToRegion(1620, 520, 0.78)}
            className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] hover:bg-white/20"
          >
            {t('map.regions.pacific')}
          </button>
          <button
            onClick={() => jumpToRegion(2420, 460, 0.82)}
            className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] hover:bg-white/20"
          >
            {t('map.regions.americasCanal')}
          </button>
        </div>
        <div className="mx-1 h-4 w-px bg-[#c5a059]/40" />
        <button
          onClick={() => setWaypointMode((w) => !w)}
          className={`flex items-center gap-1 rounded px-2 py-1 text-[11px] font-bold transition-colors ${
            waypointMode
              ? 'bg-[#5ef2d6] text-[#0d1b2a]'
              : 'bg-white/10 text-[#f3e6c8] hover:bg-white/20'
          }`}
          title={t('map.waypointTitle')}
        >
          <Crosshair className="h-3.5 w-3.5" />
          {waypointMode ? t('map.waypointActive') : t('map.waypointIdle')}
        </button>
        <div className="mx-1 h-4 w-px bg-[#c5a059]/40" />
        <div className="hidden items-center gap-2 px-1 text-[10px] xl:flex">
          <Compass className="h-3.5 w-3.5 text-[#c5a059]" />
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#c0392b]" /> IJN
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#5c6670]" /> KMS
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#1f6aa5]" /> USN
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#2e8b57]" /> RN
          </span>
        </div>
      </div>
    </div>
  );
};
