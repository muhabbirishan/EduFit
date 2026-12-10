"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

interface HeroStadium3DProps {
  isDark: boolean;
  onSkipToContent: () => void;
  onProgressChange?: (progress: number) => void;
}

interface CameraChapter {
  id: string;
  num: string;
  code: string;
  label: string;
  title: string;
  accentWord: string;
  description: string;
  metricLabel: string;
  metricValue: string;
  subMetricLabel: string;
  subMetricValue: string;
}

interface CameraKeyframe {
  pos: THREE.Vector3;
  look: THREE.Vector3;
}

interface ArticulatedLimb {
  upperPivot: THREE.Group;
  lowerPivot: THREE.Group;
}

interface StylizedAthleteRig {
  root: THREE.Group;
  pelvis: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: ArticulatedLimb;
  rightArm: ArticulatedLimb;
  leftLeg: ArticulatedLimb;
  rightLeg: ArticulatedLimb;
}

const CHAPTERS: CameraChapter[] = [
  {
    id: "stadion",
    num: "01",
    code: "EDUFIT ARENA",
    label: "Stadion",
    title: "Ukur Fisik. Rancang FITT.",
    accentWord: "Capai Puncak.",
    description:
      "Ikuti alur evaluasi kebugaran jasmani PJOK di dalam stadion digital EduFit—mulai dari 5 Pos TKJI, pengukuran IMT, hingga program latihan adaptif 8 minggu.",
    metricLabel: "Standar Ujian",
    metricValue: "5 Pos TKJI",
    subMetricLabel: "Kurikulum",
    subMetricValue: "Fase E & F SMA",
  },
  {
    id: "pos1",
    num: "02",
    code: "POS 01 · KECEPATAN",
    label: "Lari 60m",
    title: "Lintasan Lurus",
    accentWord: "Sprint 60 Meter.",
    description:
      "Peserta seperti Muhabbi memacu kecepatan penuh dari garis start menuju gerbang finis 60 meter dengan stopwatch server dan pelacakan GPS lapangan.",
    metricLabel: "Peserta Aktif",
    metricValue: "Muhabbi · 60m",
    subMetricLabel: "Indikator",
    subMetricValue: "Waktu (Detik)",
  },
  {
    id: "pos2",
    num: "03",
    code: "POS 02 · KEKUATAN LENGAN",
    label: "Pull-Up",
    title: "Gantung Angkat Tubuh &",
    accentWord: "Siku Tekuk.",
    description:
      "Mengukur kekuatan serta daya tahan otot lengan dan bahu dengan klasifikasi norma otomatis: repetisi pull-up bagi Putra dan durasi tahan bagi Putri.",
    metricLabel: "Batas Waktu",
    metricValue: "60 Detik",
    subMetricLabel: "Norma Otomatis",
    subMetricValue: "Putra / Putri",
  },
  {
    id: "pos3",
    num: "04",
    code: "POS 03 · OTOT INTI",
    label: "Sit-Up",
    title: "Baring Duduk",
    accentWord: "60 Detik (Core).",
    description:
      "Evaluasi ketahanan otot perut di matras menggunakan kronometer digital lapangan yang berjalan serempak antara layar Guru PJOK dan ponsel siswa.",
    metricLabel: "Durasi Uji",
    metricValue: "60 Detik",
    subMetricLabel: "Satuan Skor",
    subMetricValue: "Repetisi Sah",
  },
  {
    id: "pos4",
    num: "05",
    code: "POS 04 · DAYA LEDAK",
    label: "Loncat Tegak",
    title: "Tower Ukur",
    accentWord: "Vertical Jump.",
    description:
      "Menghitung selisih tinggi raihan vertikal murni dari tiga kesempatan lompatan terbaik untuk memetakan daya ledak otot tungkai siswa.",
    metricLabel: "Percobaan",
    metricValue: "3× Lompatan",
    subMetricLabel: "Satuan Skor",
    subMetricValue: "Selisih (cm)",
  },
  {
    id: "pos5",
    num: "06",
    code: "POS 05 · DAYA TAHAN",
    label: "Lari 1.200m",
    title: "Sirkuit Oval",
    accentWord: "1.200m / 1.000m.",
    description:
      "Berbeda dari sprint 60 meter, pos kelima menguji kapasitas kardiorespirasi jantung-paru di lintasan oval biru sejauh 1.200m (Putra) dan 1.000m (Putri).",
    metricLabel: "Jarak Tempuh",
    metricValue: "1.200m / 1.000m",
    subMetricLabel: "Pemantauan",
    subMetricValue: "GPS & Pace",
  },
  {
    id: "coach",
    num: "07",
    code: "KOMANDO LAPANGAN",
    label: "Pak Purwanto",
    title: "Live Studio oleh",
    accentWord: "Pak Purwanto.",
    description:
      "Pak Purwanto memimpin gelombang uji dari podium lapangan, memverifikasi skor 5 Pos TKJI dan IMT, lalu mengonversinya menjadi 24 sesi latihan FITT personal.",
    metricLabel: "Pelatih & Guru PJOK",
    metricValue: "Pak Purwanto",
    subMetricLabel: "Output Sistem",
    subMetricValue: "Rapor 4K & 24 Sesi",
  },
];

// ============================================================================
// PROCEDURAL PBR TEXTURES & 3D SIGNAGE
// ============================================================================
function createTurfTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const mapCanvas = document.createElement("canvas");
  mapCanvas.width = 1024;
  mapCanvas.height = 512;
  const ctx = mapCanvas.getContext("2d")!;

  const stripeCount = 16;
  const sw = mapCanvas.width / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#1C653E" : "#175433";
    ctx.fillRect(i * sw, 0, sw, mapCanvas.height);
  }

  for (let i = 0; i < 6000; i++) {
    const x = Math.random() * mapCanvas.width;
    const y = Math.random() * mapCanvas.height;
    ctx.fillStyle =
      i % 2 === 0 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.055)";
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.lineWidth = 4;
  ctx.strokeRect(26, 26, mapCanvas.width - 52, mapCanvas.height - 52);

  ctx.beginPath();
  ctx.moveTo(mapCanvas.width / 2, 26);
  ctx.lineTo(mapCanvas.width / 2, mapCanvas.height - 26);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(mapCanvas.width / 2, mapCanvas.height / 2, 72, 0, Math.PI * 2);
  ctx.stroke();

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bCtx = bumpCanvas.getContext("2d")!;
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3000; i++) {
    const shade = 105 + Math.floor(Math.random() * 48);
    bCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    bCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }

  const map = new THREE.CanvasTexture(mapCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(6, 4);

  return { map, bumpMap };
}

function createTartanTrackTexture(baseHex = "#1D4ED8"): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 5000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.fillStyle =
      i % 2 === 0 ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.12)";
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

function createSkyGradientTexture(isDark: boolean): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);

  if (isDark) {
    grad.addColorStop(0.0, "#05070D");
    grad.addColorStop(0.38, "#090F1D");
    grad.addColorStop(0.66, "#0F1D36");
    grad.addColorStop(0.88, "#09090B");
    grad.addColorStop(1.0, "#050507");
  } else {
    grad.addColorStop(0.0, "#DDEAF8");
    grad.addColorStop(0.36, "#EDF3FA");
    grad.addColorStop(0.64, "#F5F7FA");
    grad.addColorStop(0.86, "#EEF2F7");
    grad.addColorStop(1.0, "#E5EAF1");
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createScoreboardTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 384;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = "#07090F";
  ctx.fillRect(0, 0, 1024, 384);

  ctx.fillStyle = "#2563EB";
  ctx.fillRect(0, 0, 1024, 10);

  ctx.strokeStyle = "rgba(148, 163, 184, 0.12)";
  ctx.lineWidth = 1;
  for (let x = 64; x < 1024; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 10);
    ctx.lineTo(x, 384);
    ctx.stroke();
  }

  ctx.fillStyle = "#FFFFFF";
  ctx.font = '700 66px "Poppins", sans-serif';
  ctx.fillText("EduFit", 54, 118);

  const w = ctx.measureText("EduFit").width;
  ctx.fillStyle = "#3B82F6";
  ctx.beginPath();
  ctx.arc(54 + w + 14, 108, 10, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#60A5FA";
  ctx.font = '600 22px "Poppins", sans-serif';
  ctx.fillText("LIVE ASSESSMENT STUDIO · KOMANDO PAK PURWANTO", 54, 164);

  const cols = [
    { lbl: "PESERTA AKTIF", val: "MUHABBI", col: "#FFFFFF" },
    { lbl: "MATRIKS FITT", val: "4.800 RESEP", col: "#60A5FA" },
    { lbl: "SIKLUS MANDIRI", val: "24 SESI · 8 MGG", col: "#34D399" },
  ];

  cols.forEach((item, idx) => {
    const bx = 54 + idx * 314;
    ctx.fillStyle = "rgba(255,255,255,0.04)";
    ctx.fillRect(bx, 212, 290, 122);
    ctx.fillStyle = "#2563EB";
    ctx.fillRect(bx, 212, 4, 122);

    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.font = '500 17px "Poppins", sans-serif';
    ctx.fillText(item.lbl, bx + 20, 252);

    ctx.fillStyle = item.col;
    ctx.font = '700 32px "Poppins", sans-serif';
    ctx.fillText(item.val, bx + 20, 304);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createNameplateTexture(
  overline: string,
  title: string,
  accentHex: string
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 152;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = "#090B12";
  ctx.fillRect(0, 0, 512, 152);

  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 14, 152);

  ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 508, 148);

  ctx.fillStyle = accentHex;
  ctx.font = '600 22px "Poppins", sans-serif';
  ctx.fillText(overline, 36, 54);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = '700 44px "Poppins", sans-serif';
  ctx.fillText(title, 36, 114);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createArchBannerTexture(
  code: string,
  title: string,
  accentHex: string
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 140;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = "#090B12";
  ctx.fillRect(0, 0, 640, 140);

  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 640, 10);

  ctx.fillStyle = accentHex;
  ctx.font = '600 22px "Poppins", sans-serif';
  ctx.textAlign = "center";
  ctx.fillText(code, 320, 54);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = '700 38px "Poppins", sans-serif';
  ctx.fillText(title, 320, 108);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSitUpTimerTexture(secondsLeft: number): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#090B10";
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = "#10B981";
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 120);

  ctx.fillStyle = "#34D399";
  ctx.font = '600 18px "Poppins", sans-serif';
  ctx.textAlign = "center";
  ctx.fillText("POS 03 · SIT-UP", 128, 36);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = '700 54px "Poppins", sans-serif';
  ctx.fillText(`00:${String(secondsLeft).padStart(2, "0")}`, 128, 98);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStadiumOvalShape(
  halfStraight: number,
  radius: number
): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-halfStraight, -radius);
  s.lineTo(halfStraight, -radius);
  s.absarc(halfStraight, 0, radius, -Math.PI / 2, Math.PI / 2, false);
  s.lineTo(-halfStraight, radius);
  s.absarc(-halfStraight, 0, radius, Math.PI / 2, (3 * Math.PI) / 2, false);
  return s;
}

function sampleOvalPoint(
  uNorm: number,
  halfStraight: number,
  radius: number
): { x: number; z: number; angle: number } {
  const u = ((uNorm % 1) + 1) % 1;
  const straightLen = halfStraight * 2;
  const arcLen = Math.PI * radius;
  const total = 2 * straightLen + 2 * arcLen;
  const d = u * total;

  if (d < straightLen) {
    return { x: -halfStraight + d, z: -radius, angle: Math.PI / 2 };
  }
  if (d < straightLen + arcLen) {
    const theta = -Math.PI / 2 + (d - straightLen) / radius;
    return {
      x: halfStraight + radius * Math.cos(theta),
      z: radius * Math.sin(theta),
      angle: -theta,
    };
  }
  if (d < 2 * straightLen + arcLen) {
    return {
      x: halfStraight - (d - straightLen - arcLen),
      z: radius,
      angle: -Math.PI / 2,
    };
  }
  const theta = Math.PI / 2 + (d - 2 * straightLen - arcLen) / radius;
  return {
    x: -halfStraight + radius * Math.cos(theta),
    z: radius * Math.sin(theta),
    angle: -theta,
  };
}

// ============================================================================
// SCULPTED CAPSULE ATHLETE & COACH RIG (SMOOTH JOINTS)
// ============================================================================
function createStylizedAthlete(opts: {
  jerseyHex: number;
  shortsHex?: number;
  skinHex?: number;
  accentHex?: number;
  isCoach?: boolean;
  isFemale?: boolean;
  scale?: number;
}): StylizedAthleteRig {
  const {
    jerseyHex,
    shortsHex = 0x111827,
    skinHex = 0xe8be94,
    accentHex = 0x38bdf8,
    isCoach = false,
    isFemale = false,
    scale = 1.0,
  } = opts;

  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const jerseyMat = new THREE.MeshStandardMaterial({
    color: jerseyHex,
    roughness: 0.36,
    metalness: 0.08,
  });
  const shortsMat = new THREE.MeshStandardMaterial({
    color: shortsHex,
    roughness: 0.48,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: skinHex,
    roughness: 0.42,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: isCoach ? 0.35 : 0.14,
    roughness: 0.25,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.65,
  });

  const pelvis = new THREE.Group();
  pelvis.position.y = 0.78;
  root.add(pelvis);

  const hipMesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.145, 0.08, 6, 12),
    shortsMat
  );
  hipMesh.rotation.z = Math.PI / 2;
  hipMesh.castShadow = true;
  pelvis.add(hipMesh);

  const torso = new THREE.Group();
  torso.position.y = 0.06;
  pelvis.add(torso);

  const chestMesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(isFemale ? 0.145 : 0.165, 0.28, 8, 14),
    jerseyMat
  );
  chestMesh.position.y = 0.27;
  chestMesh.scale.set(1.12, 1.0, 0.74);
  chestMesh.castShadow = true;
  torso.add(chestMesh);

  const chestTrim = new THREE.Mesh(
    new THREE.TorusGeometry(isFemale ? 0.15 : 0.17, 0.018, 8, 20),
    accentMat
  );
  chestTrim.rotation.x = Math.PI / 2;
  chestTrim.scale.set(1.08, 0.72, 1.0);
  chestTrim.position.y = isCoach ? 0.42 : 0.31;
  torso.add(chestTrim);

  const head = new THREE.Group();
  head.position.y = 0.62;
  torso.add(head);

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.06, 0.1, 10),
    skinMat
  );
  neck.position.y = -0.08;
  head.add(neck);

  const headSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.145, 16, 16),
    skinMat
  );
  headSphere.scale.set(0.95, 1.04, 0.98);
  headSphere.castShadow = true;
  head.add(headSphere);

  if (isCoach) {
    const capCrown = new THREE.Mesh(
      new THREE.SphereGeometry(
        0.152,
        16,
        10,
        0,
        Math.PI * 2,
        0,
        Math.PI * 0.52
      ),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
    );
    capCrown.position.y = 0.03;
    head.add(capCrown);

    const visor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.15, 0.02, 14, 1, false, -0.9, 1.8),
      accentMat
    );
    visor.position.set(0, 0.04, 0.08);
    head.add(visor);
  } else {
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(
        0.15,
        14,
        10,
        0,
        Math.PI * 2,
        0,
        Math.PI * 0.56
      ),
      hairMat
    );
    hairCap.position.y = 0.025;
    hairCap.rotation.x = -0.18;
    head.add(hairCap);

    if (isFemale) {
      const ponytail = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.048, 0.14, 6, 10),
        hairMat
      );
      ponytail.position.set(0, -0.02, -0.16);
      ponytail.rotation.x = 0.45;
      head.add(ponytail);
    }
  }

  const buildArm = (isLeft: boolean): ArticulatedLimb => {
    const upperPivot = new THREE.Group();
    upperPivot.position.set(
      isLeft ? (isFemale ? -0.21 : -0.24) : isFemale ? 0.21 : 0.24,
      0.43,
      0
    );
    torso.add(upperPivot);

    upperPivot.add(
      new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 10), jerseyMat)
    );

    const upperArm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.052, 0.18, 6, 10),
      jerseyMat
    );
    upperArm.position.y = -0.13;
    upperArm.castShadow = true;
    upperPivot.add(upperArm);

    const lowerPivot = new THREE.Group();
    lowerPivot.position.set(0, -0.25, 0);
    upperPivot.add(lowerPivot);

    const forearm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.044, 0.18, 6, 10),
      skinMat
    );
    forearm.position.y = -0.12;
    forearm.castShadow = true;
    lowerPivot.add(forearm);

    const hand = new THREE.Mesh(
      new THREE.SphereGeometry(0.046, 8, 8),
      skinMat
    );
    hand.position.y = -0.24;
    lowerPivot.add(hand);

    if (isCoach && isLeft) {
      const tabletFrame = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.025, 0.36),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 })
      );
      tabletFrame.position.set(0.08, -0.24, 0.14);
      lowerPivot.add(tabletFrame);

      const tabletScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.24, 0.32),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      tabletScreen.rotation.x = -Math.PI / 2;
      tabletScreen.position.set(0.08, -0.224, 0.14);
      lowerPivot.add(tabletScreen);
    }

    if (isCoach && !isLeft) {
      const stopwatch = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, 0.022, 14),
        accentMat
      );
      stopwatch.position.set(-0.02, -0.25, 0.05);
      lowerPivot.add(stopwatch);
    }

    return { upperPivot, lowerPivot };
  };

  const buildLeg = (isLeft: boolean): ArticulatedLimb => {
    const upperPivot = new THREE.Group();
    upperPivot.position.set(isLeft ? -0.1 : 0.1, -0.02, 0);
    pelvis.add(upperPivot);

    const thigh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.068, 0.24, 6, 10),
      shortsMat
    );
    thigh.position.y = -0.17;
    thigh.castShadow = true;
    upperPivot.add(thigh);

    const lowerPivot = new THREE.Group();
    lowerPivot.position.set(0, -0.35, 0);
    upperPivot.add(lowerPivot);

    const calf = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.052, 0.25, 6, 10),
      isCoach ? shortsMat : skinMat
    );
    calf.position.y = -0.17;
    calf.castShadow = true;
    lowerPivot.add(calf);

    const shoe = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.055, 0.11, 6, 10),
      accentMat
    );
    shoe.rotation.x = Math.PI / 2;
    shoe.position.set(0, -0.34, 0.05);
    shoe.castShadow = true;
    lowerPivot.add(shoe);

    return { upperPivot, lowerPivot };
  };

  return {
    root,
    pelvis,
    torso,
    head,
    leftArm: buildArm(true),
    rightArm: buildArm(false),
    leftLeg: buildLeg(true),
    rightLeg: buildLeg(false),
  };
}

function animateRunningCycle(
  rig: StylizedAthleteRig,
  phase: number,
  isSprint: boolean
): void {
  const amp = isSprint ? 0.95 : 0.65;
  rig.torso.rotation.x = isSprint ? 0.28 : 0.14;
  rig.torso.rotation.y = Math.sin(phase) * 0.1;

  const armL = Math.sin(phase) * amp;
  const armR = -Math.sin(phase) * amp;
  rig.leftArm.upperPivot.rotation.x = armL;
  rig.leftArm.lowerPivot.rotation.x = -1.25 - Math.max(0, -armL) * 0.35;
  rig.rightArm.upperPivot.rotation.x = armR;
  rig.rightArm.lowerPivot.rotation.x = -1.25 - Math.max(0, -armR) * 0.35;

  const legL = -Math.sin(phase) * amp;
  const legR = Math.sin(phase) * amp;
  rig.leftLeg.upperPivot.rotation.x = legL;
  rig.leftLeg.lowerPivot.rotation.x =
    Math.max(0, -Math.cos(phase)) * (isSprint ? 1.55 : 1.15);
  rig.rightLeg.upperPivot.rotation.x = legR;
  rig.rightLeg.lowerPivot.rotation.x =
    Math.max(0, Math.cos(phase)) * (isSprint ? 1.55 : 1.15);
}

export default function HeroStadium3D({
  isDark,
  onSkipToContent,
  onProgressChange,
}: HeroStadium3DProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);

  const scrollProgressTargetRef = useRef<number>(0);
  const pointerOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const isDarkRef = useRef<boolean>(isDark);
  const onProgressChangeRef = useRef(onProgressChange);
  onProgressChangeRef.current = onProgressChange;

  const themeSyncFnRef = useRef<((dark: boolean) => void) | null>(null);

  const [isReady, setIsReady] = useState(false);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [uiProgress, setUiProgress] = useState(0);

  useEffect(() => {
    isDarkRef.current = isDark;
    if (themeSyncFnRef.current) {
      themeSyncFnRef.current(isDark);
    }
  }, [isDark]);

  // 7 Chapter Presisi: indeks aktif tepat mengikuti `Math.round(raw * 6)`
  useEffect(() => {
    let lastNotified = 0;

    const handleScroll = () => {
      const wrapper = wrapperRef.current;
      if (!wrapper) return;
      const rect = wrapper.getBoundingClientRect();
      const scrollable = Math.max(1, wrapper.offsetHeight - window.innerHeight);
      const raw = Math.min(1, Math.max(0, -rect.top / scrollable));

      scrollProgressTargetRef.current = raw;
      setUiProgress(raw);
      if (onProgressChangeRef.current) {
        onProgressChangeRef.current(raw);
      }

      const idx = Math.min(
        CHAPTERS.length - 1,
        Math.max(0, Math.round(raw * (CHAPTERS.length - 1)))
      );
      if (idx !== lastNotified) {
        lastNotified = idx;
        setActiveChapterIdx(idx);
      }
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, []);

  const jumpToChapter = (chapterIndex: number) => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    const clampedIdx = Math.min(CHAPTERS.length - 1, Math.max(0, chapterIndex));
    const scrollable = Math.max(1, wrapper.offsetHeight - window.innerHeight);
    const exactT = clampedIdx / (CHAPTERS.length - 1);
    const topOffset = wrapper.offsetTop + exactT * scrollable;
    window.scrollTo({ top: topOffset, behavior: "smooth" });
  };

  // ==========================================================================
  // THREE.JS CUTAWAY STADIUM + 7 EXACT CAMERA KEYFRAMES (NADI-STYLE)
  // ==========================================================================
  useEffect(() => {
    const host = canvasHostRef.current;
    const wrapper = wrapperRef.current;
    if (!host || !wrapper) return;

    let isDisposed = false;
    let isVisible = true;
    let rafId = 0;

    const initW = Math.max(320, host.clientWidth || window.innerWidth);
    const initH = Math.max(540, host.clientHeight || window.innerHeight);

    const scene = new THREE.Scene();
    const fog = new THREE.FogExp2(
      isDarkRef.current ? 0x070a12 : 0xedf3fa,
      isDarkRef.current ? 0.011 : 0.0085
    );
    scene.fog = fog;

    const camera = new THREE.PerspectiveCamera(34, initW / initH, 0.3, 260);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    renderer.setSize(initW, initH);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = isDarkRef.current ? 1.15 : 1.04;
    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    // ------------------------------------------------------------------------
    // 1. SKY & LIGHTING
    // ------------------------------------------------------------------------
    let currentSkyTex = createSkyGradientTexture(isDarkRef.current);
    const skyMat = new THREE.MeshBasicMaterial({
      map: currentSkyTex,
      side: THREE.BackSide,
      fog: false,
    });
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(140, 32, 24), skyMat));

    const hemiLight = new THREE.HemisphereLight(
      isDarkRef.current ? 0x3b82f6 : 0xffffff,
      isDarkRef.current ? 0x090b10 : 0xcbd5e1,
      isDarkRef.current ? 0.62 : 1.0
    );
    hemiLight.position.set(0, 42, 0);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(
      isDarkRef.current ? 0x93c5fd : 0xfffaf0,
      isDarkRef.current ? 0.94 : 1.48
    );
    sunLight.position.set(22, 34, 20);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 4;
    sunLight.shadow.camera.far = 96;
    const sc = 28;
    sunLight.shadow.camera.left = -sc;
    sunLight.shadow.camera.right = sc;
    sunLight.shadow.camera.top = sc;
    sunLight.shadow.camera.bottom = -sc;
    sunLight.shadow.bias = -0.0007;
    scene.add(sunLight);

    const arenaCoreGlow = new THREE.PointLight(
      0x3b82f6,
      isDarkRef.current ? 2.4 : 0.45,
      48,
      1.6
    );
    arenaCoreGlow.position.set(0, 12, 0);
    scene.add(arenaCoreGlow);

    // ------------------------------------------------------------------------
    // 2. STADIUM BOWL + AUTO-CUTAWAY ROOF SHELL
    // ------------------------------------------------------------------------
    const stadiumGroup = new THREE.Group();
    scene.add(stadiumGroup);

    const groundMat = new THREE.MeshStandardMaterial({
      color: isDarkRef.current ? 0x07090d : 0xdfe6ef,
      roughness: 0.92,
    });
    const outerGround = new THREE.Mesh(
      new THREE.CircleGeometry(105, 48),
      groundMat
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.25;
    outerGround.receiveShadow = true;
    stadiumGroup.add(outerGround);

    const concreteLightMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.55,
      metalness: 0.08,
    });
    const obsidianSteelMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.32,
      metalness: 0.72,
    });
    const chromeSteelMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.18,
      metalness: 0.88,
    });
    const azureAccentMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x2563eb,
      emissiveIntensity: 0.85,
      roughness: 0.25,
    });
    const emeraldAccentMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.75,
      roughness: 0.25,
    });
    const orangeAccentMat = new THREE.MeshStandardMaterial({
      color: 0xff6b00,
      emissive: 0xea580c,
      emissiveIntensity: 0.65,
      roughness: 0.28,
    });

    const baseShape = createStadiumOvalShape(13.2, 14.0);
    const baseGeo = new THREE.ExtrudeGeometry(baseShape, {
      depth: 0.4,
      bevelEnabled: false,
      curveSegments: 40,
    });
    baseGeo.rotateX(Math.PI / 2);
    const basePlinth = new THREE.Mesh(baseGeo, obsidianSteelMat);
    basePlinth.position.y = 0.16;
    basePlinth.receiveShadow = true;
    stadiumGroup.add(basePlinth);

    // 8-Lane Kinetic Blue Oval Track (Pos 05 Endurance 1.200m / 1.000m)
    const blueTartanTex = createTartanTrackTexture("#1D4ED8");
    const trackOuter = createStadiumOvalShape(11.0, 11.8);
    const trackInner = createStadiumOvalShape(11.0, 7.9);
    trackOuter.holes.push(trackInner);
    const trackGeo = new THREE.ExtrudeGeometry(trackOuter, {
      depth: 0.08,
      bevelEnabled: false,
      curveSegments: 48,
    });
    trackGeo.rotateX(Math.PI / 2);
    const ovalTrack = new THREE.Mesh(
      trackGeo,
      new THREE.MeshStandardMaterial({
        map: blueTartanTex,
        roughness: 0.62,
        metalness: 0.05,
      })
    );
    ovalTrack.position.y = 0.22;
    ovalTrack.receiveShadow = true;
    stadiumGroup.add(ovalTrack);

    const laneLineMat = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.56,
    });
    for (let l = 0; l <= 5; l++) {
      const r = 8.05 + l * 0.72;
      const pts: THREE.Vector3[] = [];
      for (let step = 0; step <= 96; step++) {
        const p = sampleOvalPoint(step / 96, 11.0, r);
        pts.push(new THREE.Vector3(p.x, 0.24, p.z));
      }
      stadiumGroup.add(
        new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), laneLineMat)
      );
    }

    // Infield PBR Grass Turf
    const { map: turfMap, bumpMap: turfBump } = createTurfTextures();
    const turfShape = createStadiumOvalShape(10.9, 7.75);
    const turfGeo = new THREE.ExtrudeGeometry(turfShape, {
      depth: 0.07,
      bevelEnabled: false,
      curveSegments: 40,
    });
    turfGeo.rotateX(Math.PI / 2);
    const infieldMesh = new THREE.Mesh(
      turfGeo,
      new THREE.MeshStandardMaterial({
        map: turfMap,
        bumpMap: turfBump,
        bumpScale: 0.05,
        roughness: 0.82,
      })
    );
    infieldMesh.position.y = 0.21;
    infieldMesh.receiveShadow = true;
    stadiumGroup.add(infieldMesh);

    // 3-Tier Seating Bowl
    for (let tier = 0; tier < 3; tier++) {
      const innerR = 12.5 + tier * 1.55;
      const outerR = innerR + 1.48;
      const tierShape = createStadiumOvalShape(11.4, outerR);
      const tierHole = createStadiumOvalShape(11.4, innerR);
      tierShape.holes.push(tierHole);
      const tierGeo = new THREE.ExtrudeGeometry(tierShape, {
        depth: 0.9 + tier * 0.8,
        bevelEnabled: false,
        curveSegments: 44,
      });
      tierGeo.rotateX(Math.PI / 2);
      const tierMesh = new THREE.Mesh(
        tierGeo,
        tier === 1
          ? new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.48 })
          : concreteLightMat
      );
      tierMesh.position.y = 0.95 + tier * 0.8;
      tierMesh.castShadow = true;
      tierMesh.receiveShadow = true;
      stadiumGroup.add(tierMesh);
    }

    // AUTO-CUTAWAY ROOF SHELL GROUP (Fades out smoothly once scroll enters Pos 01..06!)
    const cutawayRoofGroup = new THREE.Group();
    const roofCanopyMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.25,
      metalness: 0.2,
      transparent: true,
      opacity: 0.92,
    });
    const roofRibMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.34,
      metalness: 0.68,
      transparent: true,
      opacity: 1.0,
    });
    const roofGlowMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x2563eb,
      emissiveIntensity: 0.85,
      transparent: true,
      opacity: 1.0,
    });

    const roofOuter = createStadiumOvalShape(12.6, 18.6);
    const roofHole = createStadiumOvalShape(11.0, 12.2);
    roofOuter.holes.push(roofHole);
    const roofGeo = new THREE.ExtrudeGeometry(roofOuter, {
      depth: 0.24,
      bevelEnabled: false,
      curveSegments: 48,
    });
    roofGeo.rotateX(Math.PI / 2);
    const roofMesh = new THREE.Mesh(roofGeo, roofCanopyMat);
    roofMesh.position.y = 8.4;
    cutawayRoofGroup.add(roofMesh);

    const rimPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 96; i++) {
      const p = sampleOvalPoint(i / 96, 11.05, 12.35);
      rimPts.push(new THREE.Vector3(p.x, 8.12, p.z));
    }
    cutawayRoofGroup.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(rimPts, true),
          96,
          0.09,
          6,
          true
        ),
        roofGlowMat
      )
    );

    const ribCount = 26;
    for (let i = 0; i < ribCount; i++) {
      const pOuter = sampleOvalPoint(i / ribCount, 12.6, 18.2);
      const pMid = sampleOvalPoint(i / ribCount, 13.0, 19.2);
      const pTop = sampleOvalPoint(i / ribCount, 11.8, 14.6);

      const ribCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(pOuter.x, 0.2, pOuter.z),
        new THREE.Vector3(pMid.x, 4.8, pMid.z),
        new THREE.Vector3(pTop.x, 8.5, pTop.z),
      ]);
      cutawayRoofGroup.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(ribCurve, 12, 0.16, 6, false),
          roofRibMat
        )
      );
    }

    stadiumGroup.add(cutawayRoofGroup);

    // 4 Corner Floodlights
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0x60a5fa,
      transparent: true,
      opacity: isDarkRef.current ? 0.1 : 0.015,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const lampHeadMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });

    [
      { x: -17.5, z: -14.2 },
      { x: 17.5, z: -14.2 },
      { x: -17.5, z: 14.2 },
      { x: 17.5, z: 14.2 },
    ].forEach((fc) => {
      const towerGroup = new THREE.Group();
      towerGroup.position.set(fc.x, 0, fc.z);
      towerGroup.lookAt(0, 0, 0);

      const mast = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.34, 14.5, 10),
        obsidianSteelMat
      );
      mast.position.y = 7.25;
      towerGroup.add(mast);

      const lampPanel = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 1.1, 0.26),
        lampHeadMat
      );
      lampPanel.position.set(0, 14.4, 0.3);
      lampPanel.rotation.x = 0.42;
      towerGroup.add(lampPanel);

      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(6.8, 19.0, 20, 1, true),
        coneMat
      );
      cone.position.set(0, 6.2, 6.2);
      cone.rotation.x = -0.68;
      towerGroup.add(cone);

      stadiumGroup.add(towerGroup);
    });

    // ------------------------------------------------------------------------
    // 3. POS 01 — LINTASAN LURUS SPRINT 60M (TERRACOTTA ORANGE) + "MUHABBI"
    // ------------------------------------------------------------------------
    const pos1Group = new THREE.Group();
    const sprintZ = 9.85;
    const sprintStartX = -8.6;
    const sprintEndX = 8.6;

    // Dedicated Terracotta 60m Sprint Strip (Visually distinct from the Blue 1.200m Oval!)
    const sprintTartanTex = createTartanTrackTexture("#C2410C");
    const sprintStrip = new THREE.Mesh(
      new THREE.BoxGeometry(19.2, 0.05, 3.2),
      new THREE.MeshStandardMaterial({
        map: sprintTartanTex,
        roughness: 0.58,
      })
    );
    sprintStrip.position.set(0, 0.25, sprintZ);
    sprintStrip.receiveShadow = true;
    pos1Group.add(sprintStrip);

    // Crisp White Sprint Lane Dividers
    [-1.4, -0.46, 0.46, 1.4].forEach((zOff) => {
      const line = new THREE.Mesh(
        new THREE.BoxGeometry(18.6, 0.015, 0.05),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      line.position.set(0, 0.28, sprintZ + zOff);
      pos1Group.add(line);
    });

    // Start & Finish Laser Gates + Overhead 60M Arch Banner
    const sprintArchTex = createArchBannerTexture(
      "POS 01 · LINTASAN LURUS",
      "SPRINT CEPAT 60 METER",
      "#FF6B00"
    );
    [sprintStartX, sprintEndX].forEach((xGate, idx) => {
      const gateCol = idx === 1 ? orangeAccentMat : emeraldAccentMat;
      [-1.65, 1.65].forEach((zOff) => {
        const post = new THREE.Mesh(
          new THREE.BoxGeometry(0.16, 2.55, 0.16),
          obsidianSteelMat
        );
        post.position.set(xGate, 1.5, sprintZ + zOff);
        post.castShadow = true;
        pos1Group.add(post);

        const cap = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, 0.24, 0.22),
          gateCol
        );
        cap.position.set(xGate, 2.82, sprintZ + zOff);
        pos1Group.add(cap);
      });

      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 3.3, 8),
        gateCol
      );
      beam.rotation.x = Math.PI / 2;
      beam.position.set(xGate, 1.15, sprintZ);
      pos1Group.add(beam);

      if (idx === 1) {
        const archBox = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.85, 3.55),
          obsidianSteelMat
        );
        archBox.position.set(xGate, 2.95, sprintZ);
        pos1Group.add(archBox);

        const bannerFront = new THREE.Mesh(
          new THREE.PlaneGeometry(3.35, 0.72),
          new THREE.MeshBasicMaterial({ map: sprintArchTex })
        );
        bannerFront.rotation.y = -Math.PI / 2;
        bannerFront.position.set(xGate - 0.13, 2.95, sprintZ);
        pos1Group.add(bannerFront);
      }
    });

    [-0.92, 0.0, 0.92].forEach((zOff) => {
      const block = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.14, 0.24),
        chromeSteelMat
      );
      block.position.set(sprintStartX + 0.35, 0.33, sprintZ + zOff);
      pos1Group.add(block);
    });

    // Sprinter 1: MUHABBI (with crisp floating nameplate!)
    const sprinterMuhabbi = createStylizedAthlete({
      jerseyHex: 0x2563eb,
      accentHex: 0x38bdf8,
      scale: 0.98,
    });
    const muhabbiNameTex = createNameplateTexture(
      "PESERTA · LARI 60M",
      "Muhabbi",
      "#38BDF8"
    );
    const muhabbiTag = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 0.52),
      new THREE.MeshBasicMaterial({ map: muhabbiNameTex })
    );
    muhabbiTag.position.set(0, 2.28, 0);
    sprinterMuhabbi.root.add(muhabbiTag);

    const sprinterPartner = createStylizedAthlete({
      jerseyHex: 0xff6b00,
      accentHex: 0xfdba74,
      isFemale: true,
      scale: 0.92,
    });

    pos1Group.add(sprinterMuhabbi.root, sprinterPartner.root);
    stadiumGroup.add(pos1Group);

    // ------------------------------------------------------------------------
    // 4. POS 02 — PULL-UP & GANTUNG SIKU (WEST INFIELD: X = -7.2, Z = -1.4)
    // ------------------------------------------------------------------------
    const pos2Group = new THREE.Group();
    pos2Group.position.set(-7.2, 0.22, -1.4);

    const pos2Pad = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.14, 3.4),
      obsidianSteelMat
    );
    pos2Pad.position.y = 0.07;
    pos2Pad.receiveShadow = true;
    pos2Group.add(pos2Pad);

    const pos2Trim = new THREE.Mesh(
      new THREE.BoxGeometry(4.5, 0.04, 3.5),
      azureAccentMat
    );
    pos2Trim.position.y = 0.02;
    pos2Group.add(pos2Trim);

    [
      [-1.5, -0.9],
      [1.5, -0.9],
      [-1.5, 0.9],
      [1.5, 0.9],
    ].forEach(([ux, uz]) => {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.085, 3.1, 14),
        obsidianSteelMat
      );
      pole.position.set(ux, 1.65, uz);
      pole.castShadow = true;
      pos2Group.add(pole);
    });

    const highBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.042, 3.05, 16),
      chromeSteelMat
    );
    highBar.rotation.z = Math.PI / 2;
    highBar.position.set(0, 3.02, -0.9);
    pos2Group.add(highBar);

    const midBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.042, 3.05, 16),
      chromeSteelMat
    );
    midBar.rotation.z = Math.PI / 2;
    midBar.position.set(0, 2.38, 0.9);
    pos2Group.add(midBar);

    [-1.5, 1.5].forEach((ux) => {
      const brace = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 1.85, 10),
        obsidianSteelMat
      );
      brace.rotation.x = Math.PI / 2;
      brace.position.set(ux, 3.02, 0);
      pos2Group.add(brace);
    });

    const pullUpMale = createStylizedAthlete({
      jerseyHex: 0x2563eb,
      accentHex: 0x60a5fa,
      scale: 0.95,
    });
    pullUpMale.root.position.set(-0.35, 1.32, -0.9);
    pos2Group.add(pullUpMale.root);

    const hangFemale = createStylizedAthlete({
      jerseyHex: 0x0ea5e9,
      accentHex: 0x34d399,
      isFemale: true,
      scale: 0.9,
    });
    hangFemale.root.position.set(0.45, 1.08, 0.9);
    pos2Group.add(hangFemale.root);

    stadiumGroup.add(pos2Group);

    // ------------------------------------------------------------------------
    // 5. POS 03 — SIT-UP 60 DETIK + PYLON TIMER (CENTER INFIELD: X = 0, Z = -1.4)
    // ------------------------------------------------------------------------
    const pos3Group = new THREE.Group();
    pos3Group.position.set(0.0, 0.22, -1.4);

    const pos3Base = new THREE.Mesh(
      new THREE.BoxGeometry(5.0, 0.12, 3.6),
      obsidianSteelMat
    );
    pos3Base.position.y = 0.06;
    pos3Base.receiveShadow = true;
    pos3Group.add(pos3Base);

    [-1.4, 0, 1.4].forEach((mx) => {
      const matMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.08, 2.1),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65 })
      );
      matMesh.position.set(mx, 0.16, 0.2);
      matMesh.castShadow = true;
      pos3Group.add(matMesh);

      const matEdge = new THREE.Mesh(
        new THREE.BoxGeometry(0.99, 0.03, 2.14),
        emeraldAccentMat
      );
      matEdge.position.set(mx, 0.13, 0.2);
      pos3Group.add(matEdge);

      const anchorBar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.03, 0.72, 10),
        chromeSteelMat
      );
      anchorBar.rotation.z = Math.PI / 2;
      anchorBar.position.set(mx, 0.28, 1.0);
      pos3Group.add(anchorBar);
    });

    const sitUpAthletes: StylizedAthleteRig[] = [];
    [
      { x: -1.4, jersey: 0x10b981, female: false },
      { x: 1.4, jersey: 0x3b82f6, female: true },
    ].forEach((cfg) => {
      const rig = createStylizedAthlete({
        jerseyHex: cfg.jersey,
        accentHex: 0x34d399,
        isFemale: cfg.female,
        scale: cfg.female ? 0.9 : 0.94,
      });
      rig.root.position.set(cfg.x, 0.22, 0.22);
      rig.pelvis.position.y = 0.11;
      rig.leftLeg.upperPivot.rotation.x = -1.35;
      rig.leftLeg.lowerPivot.rotation.x = 2.15;
      rig.rightLeg.upperPivot.rotation.x = -1.35;
      rig.rightLeg.lowerPivot.rotation.x = 2.15;
      pos3Group.add(rig.root);
      sitUpAthletes.push(rig);
    });

    const pylonBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.95, 0.22),
      obsidianSteelMat
    );
    pylonBody.position.set(0, 1.25, -1.35);
    pylonBody.castShadow = true;
    pos3Group.add(pylonBody);

    let lastTimerSec = 60;
    let sitUpTimerTex = createSitUpTimerTexture(60);
    const sitUpScreenMat = new THREE.MeshBasicMaterial({ map: sitUpTimerTex });
    const sitUpScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.52, 0.76),
      sitUpScreenMat
    );
    sitUpScreen.position.set(0, 1.25, -1.23);
    pos3Group.add(sitUpScreen);

    stadiumGroup.add(pos3Group);

    // ------------------------------------------------------------------------
    // 6. POS 04 — LONCAT TEGAK VERTEC (EAST INFIELD: X = +7.2, Z = -1.4)
    // ------------------------------------------------------------------------
    const pos4Group = new THREE.Group();
    pos4Group.position.set(7.2, 0.22, -1.4);

    const pos4Pad = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.14, 3.4),
      obsidianSteelMat
    );
    pos4Pad.position.y = 0.07;
    pos4Pad.receiveShadow = true;
    pos4Group.add(pos4Pad);

    const forcePlate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.0, 0.06, 28),
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.3,
        metalness: 0.4,
      })
    );
    forcePlate.position.set(-0.35, 0.17, 0.15);
    pos4Group.add(forcePlate);

    const jumpMast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.11, 4.1, 16),
      chromeSteelMat
    );
    jumpMast.position.set(0.85, 2.15, -0.15);
    jumpMast.castShadow = true;
    pos4Group.add(jumpMast);

    const jumpVanes: THREE.Mesh[] = [];
    for (let v = 0; v < 14; v++) {
      const vaneMat = new THREE.MeshStandardMaterial({
        color: v >= 10 ? 0x38bdf8 : 0x64748b,
        emissive: 0x2563eb,
        emissiveIntensity: 0.15,
        roughness: 0.2,
      });
      const vane = new THREE.Mesh(
        new THREE.BoxGeometry(0.82, 0.045, 0.07),
        vaneMat
      );
      vane.position.set(0.42, 1.65 + v * 0.17, -0.15);
      pos4Group.add(vane);
      jumpVanes.push(vane);
    }

    const jumpAthlete = createStylizedAthlete({
      jerseyHex: 0x6366f1,
      accentHex: 0x38bdf8,
      scale: 0.96,
    });
    jumpAthlete.root.position.set(-0.22, 0.2, -0.1);
    jumpAthlete.root.rotation.y = Math.PI / 2;
    pos4Group.add(jumpAthlete.root);

    stadiumGroup.add(pos4Group);

    // ------------------------------------------------------------------------
    // 7. POS 05 — GERBANG SIRKUIT OVAL 1.200M / 1.000M (EAST CURVE) + 3 PELARI
    // ------------------------------------------------------------------------
    const pos5ArchGroup = new THREE.Group();
    pos5ArchGroup.position.set(20.6, 0.22, 0.0);

    const enduranceArchTex = createArchBannerTexture(
      "POS 05 · DAYA TAHAN",
      "LARI 1.200M / 1.000M",
      "#38BDF8"
    );
    [-1.95, 1.95].forEach((xOff) => {
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 3.2, 0.2),
        obsidianSteelMat
      );
      post.position.set(xOff, 1.6, 0);
      post.castShadow = true;
      pos5ArchGroup.add(post);
    });
    const pos5TopBar = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.9, 0.26),
      obsidianSteelMat
    );
    pos5TopBar.position.set(0, 3.35, 0);
    pos5ArchGroup.add(pos5TopBar);

    const pos5Banner = new THREE.Mesh(
      new THREE.PlaneGeometry(3.95, 0.78),
      new THREE.MeshBasicMaterial({ map: enduranceArchTex })
    );
    pos5Banner.position.set(0, 3.35, 0.14);
    pos5ArchGroup.add(pos5Banner);

    const pos5BannerBack = new THREE.Mesh(
      new THREE.PlaneGeometry(3.95, 0.78),
      new THREE.MeshBasicMaterial({ map: enduranceArchTex })
    );
    pos5BannerBack.rotation.y = Math.PI;
    pos5BannerBack.position.set(0, 3.35, -0.14);
    pos5ArchGroup.add(pos5BannerBack);

    stadiumGroup.add(pos5ArchGroup);

    const ovalRunners = [
      {
        rig: createStylizedAthlete({
          jerseyHex: 0x10b981,
          accentHex: 0x34d399,
          scale: 0.95,
        }),
        u: 0.29,
        speed: 0.036,
        radius: 8.65,
      },
      {
        rig: createStylizedAthlete({
          jerseyHex: 0x38bdf8,
          accentHex: 0xffffff,
          isFemale: true,
          scale: 0.91,
        }),
        u: 0.38,
        speed: 0.033,
        radius: 9.85,
      },
      {
        rig: createStylizedAthlete({
          jerseyHex: 0x8b5cf6,
          accentHex: 0xc4b5fd,
          isFemale: true,
          scale: 0.91,
        }),
        u: 0.74,
        speed: 0.035,
        radius: 11.0,
      },
    ];
    ovalRunners.forEach((r) => stadiumGroup.add(r.rig.root));

    // ------------------------------------------------------------------------
    // 8. PODIUM KOMANDO "PAK PURWANTO" + PAPAN SKOR KOMANDO UTARA
    // ------------------------------------------------------------------------
    const coachGroup = new THREE.Group();
    coachGroup.position.set(0.0, 0.22, 4.9);

    const coachPodium = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.34, 0.26, 32),
      obsidianSteelMat
    );
    coachPodium.position.y = 0.13;
    coachPodium.receiveShadow = true;
    coachPodium.castShadow = true;
    coachGroup.add(coachPodium);

    const coachRing = new THREE.Mesh(
      new THREE.RingGeometry(1.38, 1.54, 36),
      new THREE.MeshBasicMaterial({
        color: 0x3b82f6,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      })
    );
    coachRing.rotation.x = -Math.PI / 2;
    coachRing.position.y = 0.04;
    coachGroup.add(coachRing);

    const pakPurwanto = createStylizedAthlete({
      jerseyHex: 0x0f172a,
      shortsHex: 0x1e293b,
      accentHex: 0x38bdf8,
      isCoach: true,
      scale: 1.08,
    });
    pakPurwanto.root.position.set(0, 0.26, 0);
    pakPurwanto.root.rotation.y = 0.35;
    pakPurwanto.leftArm.upperPivot.rotation.x = -0.68;
    pakPurwanto.leftArm.lowerPivot.rotation.x = -1.25;
    coachGroup.add(pakPurwanto.root);

    const coachSignTex = createNameplateTexture(
      "PELATIH & GURU PJOK",
      "Pak Purwanto",
      "#38BDF8"
    );
    const coachSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.35, 0.72),
      new THREE.MeshBasicMaterial({ map: coachSignTex })
    );
    coachSign.position.set(0, 2.75, 0);
    coachGroup.add(coachSign);

    stadiumGroup.add(coachGroup);

    // North Scoreboard
    const scoreboardGroup = new THREE.Group();
    scoreboardGroup.position.set(0, 5.2, -11.8);

    const sbHousing = new THREE.Mesh(
      new THREE.BoxGeometry(11.6, 4.4, 0.5),
      obsidianSteelMat
    );
    sbHousing.castShadow = true;
    scoreboardGroup.add(sbHousing);

    const scoreboardTex = createScoreboardTexture();
    const sbScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(11.1, 4.05),
      new THREE.MeshBasicMaterial({ map: scoreboardTex })
    );
    sbScreen.position.z = 0.27;
    scoreboardGroup.add(sbScreen);

    [-4.2, 4.2].forEach((px) => {
      const support = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.22, 3.8, 10),
        obsidianSteelMat
      );
      support.position.set(px, -3.6, 0);
      scoreboardGroup.add(support);
    });
    stadiumGroup.add(scoreboardGroup);

    // Atmospheric Dust Motes
    const moteCount = 140;
    const motePositions = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePositions[i * 3] = (Math.random() - 0.5) * 46;
      motePositions[i * 3 + 1] = 1.2 + Math.random() * 14;
      motePositions[i * 3 + 2] = (Math.random() - 0.5) * 36;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(motePositions, 3)
    );
    const moteMat = new THREE.PointsMaterial({
      color: isDarkRef.current ? 0x60a5fa : 0xffffff,
      size: 0.15,
      transparent: true,
      opacity: isDarkRef.current ? 0.5 : 0.3,
      depthWrite: false,
    });
    const motes = new THREE.Points(moteGeo, moteMat);
    scene.add(motes);

    // ------------------------------------------------------------------------
    // 9. EXACT 7-CHAPTER CAMERA KEYFRAMES (100% LOCKED PER STATION — NO DRIFT)
    // Setiap lookAt digeser sedikit ke sisi kiri agar objek 3D tampil utuh di kanan
    // dan tidak pernah tertindih kartu narasi kiri (gaya Nadi).
    // ------------------------------------------------------------------------
    const KEYFRAMES: CameraKeyframe[] = [
      // 0: 01 Stadion (Opening: Stadion bersih di sisi kanan, teks di kiri!)
      {
        pos: new THREE.Vector3(-8.0, 21.5, 36.5),
        look: new THREE.Vector3(-7.2, 2.2, 0.5),
      },
      // 1: 02 Pos 01 Sprint 60m (Close-up lintasan terracotta lurus + Muhabbi)
      {
        pos: new THREE.Vector3(-0.6, 3.6, 17.8),
        look: new THREE.Vector3(-2.6, 1.35, 9.85),
      },
      // 2: 03 Pos 02 Pull-Up & Gantung Siku (Close-up ketat HANYA rig Pos 02)
      {
        pos: new THREE.Vector3(-7.8, 2.65, 4.4),
        look: new THREE.Vector3(-8.4, 1.85, -1.4),
      },
      // 3: 04 Pos 03 Sit-Up 60 Detik (Close-up ketat HANYA matras & timer Pos 03)
      {
        pos: new THREE.Vector3(-0.6, 2.55, 3.85),
        look: new THREE.Vector3(-1.15, 0.95, -1.4),
      },
      // 4: 05 Pos 04 Loncat Tegak (Close-up ketat HANYA tower Vertec Pos 04)
      {
        pos: new THREE.Vector3(6.4, 2.75, 4.55),
        look: new THREE.Vector3(5.8, 1.95, -1.4),
      },
      // 5: 06 Pos 05 Lari 1.200m / 1.000m (Close-up tikungan oval biru & gerbang Pos 05)
      {
        pos: new THREE.Vector3(16.8, 5.2, 13.8),
        look: new THREE.Vector3(17.2, 1.45, -1.5),
      },
      // 6: 07 Pak Purwanto (Close-up podium komando + scoreboard EduFit di belakang)
      {
        pos: new THREE.Vector3(2.2, 2.55, 10.6),
        look: new THREE.Vector3(-1.35, 1.72, 4.7),
      },
    ];

    let smoothProgress = scrollProgressTargetRef.current;
    const tempCamPos = new THREE.Vector3();
    const tempLookAt = new THREE.Vector3();

    themeSyncFnRef.current = (dark: boolean) => {
      const nextSky = createSkyGradientTexture(dark);
      skyMat.map = nextSky;
      skyMat.needsUpdate = true;
      currentSkyTex.dispose();
      currentSkyTex = nextSky;

      fog.color.setHex(dark ? 0x070a12 : 0xedf3fa);
      fog.density = dark ? 0.011 : 0.0085;
      groundMat.color.setHex(dark ? 0x07090d : 0xdfe6ef);
      hemiLight.color.setHex(dark ? 0x3b82f6 : 0xffffff);
      hemiLight.groundColor.setHex(dark ? 0x090b10 : 0xcbd5e1);
      hemiLight.intensity = dark ? 0.62 : 1.0;
      sunLight.color.setHex(dark ? 0x93c5fd : 0xfffaf0);
      sunLight.intensity = dark ? 0.94 : 1.48;
      arenaCoreGlow.intensity = dark ? 2.4 : 0.45;
      coneMat.opacity = dark ? 0.1 : 0.015;
      moteMat.color.setHex(dark ? 0x60a5fa : 0xffffff);
      moteMat.opacity = dark ? 0.5 : 0.3;
      renderer.toneMappingExposure = dark ? 1.15 : 1.04;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      pointerOffsetRef.current.x =
        (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      pointerOffsetRef.current.y =
        (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const handleResize = () => {
      if (isDisposed || !host) return;
      const w = Math.max(320, host.clientWidth);
      const h = Math.max(540, host.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(host);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          isVisible = entry.isIntersecting;
        });
      },
      { threshold: 0.02 }
    );
    intersectionObserver.observe(wrapper);

    setIsReady(true);

    // ------------------------------------------------------------------------
    // 10. 60 FPS ANIMATION LOOP (PIECEWISE KEYFRAME INTERPOLATION + CUTAWAY)
    // ------------------------------------------------------------------------
    const clock = new THREE.Clock();
    const maxSeg = KEYFRAMES.length - 1;

    const animate = () => {
      if (isDisposed) return;
      rafId = requestAnimationFrame(animate);
      if (!isVisible) return;

      const dt = Math.min(0.05, Math.max(0.001, clock.getDelta()));
      const elapsed = clock.getElapsedTime();

      // Smooth damped interpolation
      const damp = 1 - Math.exp(-8.5 * dt);
      smoothProgress += (scrollProgressTargetRef.current - smoothProgress) * damp;
      const clampedT = Math.min(1, Math.max(0, smoothProgress));

      // Exact piecewise keyframe blending (100% locked per station!)
      const scaled = clampedT * maxSeg;
      const segIdx = Math.min(maxSeg - 1, Math.floor(scaled));
      const localT = scaled - segIdx;
      const smoothStep = localT * localT * (3 - 2 * localT);

      const kfA = KEYFRAMES[segIdx];
      const kfB = KEYFRAMES[segIdx + 1];
      tempCamPos.lerpVectors(kfA.pos, kfB.pos, smoothStep);
      tempLookAt.lerpVectors(kfA.look, kfB.look, smoothStep);

      const swayScale = clampedT < 0.12 ? 0.85 : 0.32;
      const swayX =
        pointerOffsetRef.current.x * swayScale + Math.sin(elapsed * 0.35) * 0.12;
      const swayY =
        -pointerOffsetRef.current.y * (swayScale * 0.45) +
        Math.cos(elapsed * 0.4) * 0.08;

      camera.position.set(
        tempCamPos.x + swayX,
        Math.max(1.6, tempCamPos.y + swayY),
        tempCamPos.z
      );
      camera.lookAt(tempLookAt);

      // Auto-Cutaway Roof: Utuh saat di langit (t=0), melesap bersih saat masuk Pos 01..06
      const roofFactor = 1 - Math.min(1, Math.max(0, (clampedT - 0.03) / 0.09));
      cutawayRoofGroup.visible = roofFactor > 0.02;
      if (cutawayRoofGroup.visible) {
        roofCanopyMat.opacity = 0.92 * roofFactor;
        roofRibMat.opacity = roofFactor;
        roofGlowMat.opacity = roofFactor;
        cutawayRoofGroup.position.y = (1 - roofFactor) * 4.5;
      }

      // Pos 01: Muhabbi & Rekan sprint di lintasan 60m
      [
        {
          rig: sprinterMuhabbi,
          offset: 0.18,
          speed: 0.22,
          laneZ: sprintZ - 0.92,
        },
        {
          rig: sprinterPartner,
          offset: 0.62,
          speed: 0.2,
          laneZ: sprintZ + 0.92,
        },
      ].forEach((s, idx) => {
        const cycle = (elapsed * s.speed + s.offset) % 1.0;
        s.rig.root.rotation.y = Math.PI / 2;

        if (cycle < 0.12) {
          s.rig.root.position.set(sprintStartX + 0.35, 0.28, s.laneZ);
          s.rig.pelvis.position.y = 0.56;
          s.rig.torso.rotation.x = 0.72;
          s.rig.leftLeg.upperPivot.rotation.x = -0.95;
          s.rig.leftLeg.lowerPivot.rotation.x = 1.45;
          s.rig.rightLeg.upperPivot.rotation.x = 0.35;
          s.rig.rightLeg.lowerPivot.rotation.x = 0.95;
        } else {
          const runT = (cycle - 0.12) / 0.88;
          const xPos =
            sprintStartX +
            0.35 +
            Math.pow(runT, 0.86) * (sprintEndX - sprintStartX + 0.3);
          const stridePhase = elapsed * 16.0 + idx * 2.1;
          s.rig.root.position.set(xPos, 0.28, s.laneZ);
          s.rig.pelvis.position.y =
            0.78 + Math.abs(Math.sin(stridePhase)) * 0.08;
          animateRunningCycle(s.rig, stridePhase, true);
        }
      });
      muhabbiTag.lookAt(camera.position);

      // Pos 02: Pull-Up Putra & Gantung Siku Putri
      const pullWave = (Math.sin(elapsed * 2.4) + 1) * 0.5;
      pullUpMale.root.position.y = 1.32 + pullWave * 0.42;
      const pShoulder = -Math.PI + pullWave * 1.02;
      const pElbow = -pullWave * 1.88;
      pullUpMale.leftArm.upperPivot.rotation.x = pShoulder;
      pullUpMale.rightArm.upperPivot.rotation.x = pShoulder;
      pullUpMale.leftArm.lowerPivot.rotation.x = pElbow;
      pullUpMale.rightArm.lowerPivot.rotation.x = pElbow;
      pullUpMale.leftLeg.lowerPivot.rotation.x = 0.82;
      pullUpMale.rightLeg.lowerPivot.rotation.x = 0.82;

      hangFemale.root.position.y = 1.08 + Math.sin(elapsed * 2.8) * 0.02;
      hangFemale.leftArm.upperPivot.rotation.x = -2.18;
      hangFemale.rightArm.upperPivot.rotation.x = -2.18;
      hangFemale.leftArm.lowerPivot.rotation.x = -1.92;
      hangFemale.rightArm.lowerPivot.rotation.x = -1.92;
      hangFemale.leftLeg.lowerPivot.rotation.x = 0.72;
      hangFemale.rightLeg.lowerPivot.rotation.x = 0.72;

      // Pos 03: Sit-Up + Timer 60 Detik
      sitUpAthletes.forEach((rig, idx) => {
        const sitWave = (Math.sin(elapsed * 2.7 + idx * 1.1) + 1) * 0.5;
        rig.torso.rotation.x = -1.42 + sitWave * 1.16;
        rig.leftArm.upperPivot.rotation.x = -1.1 - sitWave * 0.35;
        rig.rightArm.upperPivot.rotation.x = -1.1 - sitWave * 0.35;
        rig.leftArm.lowerPivot.rotation.x = -1.75;
        rig.rightArm.lowerPivot.rotation.x = -1.75;
      });

      const secNow = 60 - (Math.floor(elapsed) % 60);
      if (secNow !== lastTimerSec) {
        lastTimerSec = secNow;
        const nextTex = createSitUpTimerTexture(secNow);
        sitUpScreenMat.map = nextTex;
        sitUpScreenMat.needsUpdate = true;
        sitUpTimerTex.dispose();
        sitUpTimerTex = nextTex;
      }

      // Pos 04: Vertical Jump + Bilah Vertec
      const jCycle = (elapsed * 0.75) % 1.0;
      let reachHeightY = 0;
      if (jCycle < 0.32) {
        const sq = Math.sin((jCycle / 0.32) * Math.PI);
        jumpAthlete.root.position.y = 0.2;
        jumpAthlete.pelvis.position.y = 0.78 - sq * 0.22;
        jumpAthlete.torso.rotation.x = sq * 0.42;
        jumpAthlete.leftLeg.upperPivot.rotation.x = -sq * 0.78;
        jumpAthlete.leftLeg.lowerPivot.rotation.x = sq * 1.38;
        jumpAthlete.rightLeg.upperPivot.rotation.x = -sq * 0.78;
        jumpAthlete.rightLeg.lowerPivot.rotation.x = sq * 1.38;
        jumpAthlete.leftArm.upperPivot.rotation.x = sq * 0.65;
        jumpAthlete.rightArm.upperPivot.rotation.x = sq * 0.65;
      } else if (jCycle < 0.76) {
        const airT = (jCycle - 0.32) / 0.44;
        const arc = Math.sin(airT * Math.PI);
        jumpAthlete.root.position.y = 0.2 + arc * 0.96;
        jumpAthlete.pelvis.position.y = 0.78;
        jumpAthlete.torso.rotation.x = 0.0;
        jumpAthlete.leftLeg.upperPivot.rotation.x = 0.06;
        jumpAthlete.leftLeg.lowerPivot.rotation.x = 0.14;
        jumpAthlete.rightLeg.upperPivot.rotation.x = 0.06;
        jumpAthlete.rightLeg.lowerPivot.rotation.x = 0.14;
        jumpAthlete.rightArm.upperPivot.rotation.x = -3.02;
        jumpAthlete.rightArm.lowerPivot.rotation.x = -0.06;
        jumpAthlete.leftArm.upperPivot.rotation.x = -0.35;
        reachHeightY = 1.9 + arc * 1.75;
      } else {
        const landT = (jCycle - 0.76) / 0.24;
        const absorb = Math.sin(landT * Math.PI) * 0.55;
        jumpAthlete.root.position.y = 0.2;
        jumpAthlete.pelvis.position.y = 0.78 - absorb * 0.16;
        jumpAthlete.leftLeg.upperPivot.rotation.x = -absorb * 0.55;
        jumpAthlete.leftLeg.lowerPivot.rotation.x = absorb * 1.05;
        jumpAthlete.rightLeg.upperPivot.rotation.x = -absorb * 0.55;
        jumpAthlete.rightLeg.lowerPivot.rotation.x = absorb * 1.05;
        jumpAthlete.rightArm.upperPivot.rotation.x = 0.0;
      }

      for (let v = 0; v < jumpVanes.length; v++) {
        const vane = jumpVanes[v];
        const mat = vane.material as THREE.MeshStandardMaterial;
        const touched =
          reachHeightY > 2.2 && Math.abs(vane.position.y - reachHeightY) < 0.34;
        if (touched) {
          mat.emissiveIntensity = 1.5;
          vane.rotation.y = 0.38;
        } else {
          mat.emissiveIntensity = v >= 10 ? 0.32 : 0.1;
          vane.rotation.y *= 0.9;
        }
      }

      // Pos 05: 3 Pelari Daya Tahan Oval 1.200m / 1.000m
      ovalRunners.forEach((runner, idx) => {
        runner.u = (runner.u + runner.speed * dt) % 1;
        const pt = sampleOvalPoint(runner.u, 11.0, runner.radius);
        const phase = elapsed * 10.2 + idx * 1.9;
        runner.rig.root.position.set(pt.x, 0.24, pt.z);
        runner.rig.root.rotation.y = pt.angle;
        runner.rig.pelvis.position.y = 0.78 + Math.abs(Math.sin(phase)) * 0.05;
        animateRunningCycle(runner.rig, phase, false);
      });

      // Pelatih Pak Purwanto di Podium Komando
      pakPurwanto.head.rotation.y = Math.sin(elapsed * 1.1) * 0.42;
      const coachGesture = (Math.sin(elapsed * 1.9) + 1) * 0.5;
      pakPurwanto.rightArm.upperPivot.rotation.x = -0.52 - coachGesture * 0.72;
      pakPurwanto.rightArm.lowerPivot.rotation.x = -0.85;
      coachSign.lookAt(camera.position);

      const pulseRing = 1.0 + Math.sin(elapsed * 3.0) * 0.06;
      coachRing.scale.set(pulseRing, pulseRing, 1);

      motes.rotation.y = elapsed * 0.014;
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      isDisposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      themeSyncFnRef.current = null;

      currentSkyTex.dispose();
      turfMap.dispose();
      turfBump.dispose();
      blueTartanTex.dispose();
      sprintTartanTex.dispose();
      sprintArchTex.dispose();
      muhabbiNameTex.dispose();
      enduranceArchTex.dispose();
      scoreboardTex.dispose();
      coachSignTex.dispose();
      sitUpTimerTex.dispose();

      scene.traverse((obj) => {
        if (
          obj instanceof THREE.Mesh ||
          obj instanceof THREE.Line ||
          obj instanceof THREE.Points
        ) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });

      renderer.dispose();
    };
  }, []);

  const currentChapter = CHAPTERS[activeChapterIdx] || CHAPTERS[0];
  const isOpening = activeChapterIdx === 0;

  return (
    <section
      id="beranda"
      ref={wrapperRef}
      className="relative w-full h-[640vh]"
    >
      <div className="sticky top-0 w-full h-screen overflow-hidden bg-[#F5F6F8] dark:bg-[#09090B]">
        {/* WebGL Canvas */}
        <div
          ref={canvasHostRef}
          className="absolute inset-0 w-full h-full z-0"
        />

        {/* Soft Left Editorial Scrim (Nadi Style: Left Text 100% Crisp, Right 60% Pure 3D) */}
        <div
          className={`pointer-events-none absolute inset-y-0 left-0 w-full lg:w-[54%] z-10 ${
            isDark
              ? "bg-gradient-to-r from-[#09090B]/95 via-[#09090B]/74 to-transparent"
              : "bg-gradient-to-r from-[#F5F6F8]/96 via-[#F5F6F8]/78 to-transparent"
          }`}
        />

        {/* Loading Veil */}
        {!isReady && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#F5F6F8] dark:bg-[#09090B]">
            <div className="flex items-center gap-3 text-xs font-medium tracking-wide text-[#52525B] dark:text-white/70">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#2563EB] border-t-transparent" />
              <span>Memuat Stadion 3D EduFit...</span>
            </div>
          </div>
        )}

        {/* Minimal Top Corner Brand Only (No Busy Navbar During Stadium Scroll!) */}
        <div className="absolute inset-x-0 top-0 z-20 px-5 sm:px-10 lg:px-14 pt-6 flex items-center justify-between pointer-events-none">
          <img
            src={isDark ? "/images/logo-putih.png" : "/images/logo-hitam.png"}
            alt="EduFit"
            className="h-10 sm:h-12 w-auto object-contain pointer-events-auto"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = "none";
            }}
          />
          <Link
            href="/login"
            className="pointer-events-auto px-4 py-2 rounded-full bg-white/85 dark:bg-[#141418]/85 backdrop-blur-md text-xs font-semibold text-[#111114] dark:text-white hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition-colors shadow-sm"
          >
            Masuk Portal →
          </Link>
        </div>

        {/* ================================================================ */}
        {/* LEFT EDITORIAL STORY PANEL (NADI LAYOUT — ZERO OVERLAP WITH 3D)  */}
        {/* ================================================================ */}
        <div className="absolute inset-0 z-20 flex items-center px-5 sm:px-10 lg:px-14 pb-20 pt-20 pointer-events-none">
          <div className="w-full max-w-[1320px] mx-auto">
            <div
              key={currentChapter.id}
              className="max-w-[440px] pointer-events-auto"
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#2563EB] dark:text-[#60A5FA] mb-2.5">
                {currentChapter.code}
              </p>

              <h1
                className={`font-bold tracking-[-0.035em] leading-[1.06] text-[#111114] dark:text-white mb-3.5 ${
                  isOpening
                    ? "text-[34px] sm:text-[48px] lg:text-[56px]"
                    : "text-[28px] sm:text-[38px] lg:text-[44px]"
                }`}
              >
                {currentChapter.title}{" "}
                <span className="text-[#2563EB] dark:text-[#3B82F6] italic">
                  {currentChapter.accentWord}
                </span>
              </h1>

              <p className="text-[13.5px] sm:text-[14.5px] font-normal text-[#3F3F46] dark:text-white/75 leading-relaxed mb-6">
                {currentChapter.description}
              </p>

              {/* Compact Architectural Telemetry Box (Gaya Kartu Data Nadi) */}
              <div className="rounded-[22px] bg-white/90 dark:bg-[#141418]/90 backdrop-blur-xl border border-black/[0.06] dark:border-white/[0.09] p-4 sm:p-5 shadow-xl shadow-black/5 dark:shadow-black/40 mb-5">
                <div className="grid grid-cols-2 gap-4 divide-x divide-black/[0.07] dark:divide-white/[0.08]">
                  <div>
                    <span className="text-[10.5px] font-medium uppercase tracking-wider text-[#71717A] dark:text-white/50 block">
                      {currentChapter.metricLabel}
                    </span>
                    <span className="text-sm sm:text-base font-semibold tabular-nums text-[#111114] dark:text-white mt-0.5 block">
                      {currentChapter.metricValue}
                    </span>
                  </div>
                  <div className="pl-4">
                    <span className="text-[10.5px] font-medium uppercase tracking-wider text-[#71717A] dark:text-white/50 block">
                      {currentChapter.subMetricLabel}
                    </span>
                    <span className="text-sm sm:text-base font-semibold tabular-nums text-[#2563EB] dark:text-[#60A5FA] mt-0.5 block">
                      {currentChapter.subMetricValue}
                    </span>
                  </div>
                </div>
              </div>

              {/* Primary CTA Buttons on Opening / Next Step CTA on Stations */}
              {isOpening ? (
                <div className="flex flex-wrap items-center gap-2.5">
                  <a
                    href="/app-release.apk"
                    download="EduFit-Mobile.apk"
                    className="px-5 py-3 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs sm:text-[13px] font-semibold transition-all shadow-lg shadow-[#2563EB]/25"
                  >
                    Unduh APK Siswa
                  </a>
                  <button
                    type="button"
                    onClick={() => jumpToChapter(1)}
                    className="px-5 py-3 rounded-full bg-white/90 dark:bg-white/[0.10] hover:bg-white dark:hover:bg-white/[0.16] text-[#111114] dark:text-white text-xs sm:text-[13px] font-semibold transition-all cursor-pointer shadow-sm"
                  >
                    Mulai Tur 5 Pos →
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  {activeChapterIdx < CHAPTERS.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => jumpToChapter(activeChapterIdx + 1)}
                      className="px-5 py-2.5 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Lanjut ke {CHAPTERS[activeChapterIdx + 1].label} →
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onSkipToContent}
                      className="px-5 py-2.5 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Jelajahi Aplikasi &amp; Simulasi ↓
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ================================================================ */}
        {/* BOTTOM FULL-WIDTH TIMELINE STEPPER BAR (NADI STYLE 01..07)       */}
        {/* ================================================================ */}
        <div className="absolute inset-x-0 bottom-0 z-30 bg-white/88 dark:bg-[#0D0D11]/90 backdrop-blur-xl border-t border-black/[0.07] dark:border-white/[0.09]">
          {/* Active Progress Hairline */}
          <div className="w-full h-[2.5px] bg-black/[0.05] dark:bg-white/[0.06]">
            <div
              className="h-full bg-[#2563EB] dark:bg-[#3B82F6] transition-[width] duration-75"
              style={{ width: `${Math.round(uiProgress * 100)}%` }}
            />
          </div>

          <div className="max-w-[1320px] mx-auto px-4 sm:px-10 lg:px-14 py-2.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar">
              {CHAPTERS.map((ch, idx) => {
                const active = activeChapterIdx === idx;
                const passed = idx < activeChapterIdx;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => jumpToChapter(idx)}
                    className={`shrink-0 px-2.5 sm:px-3.5 py-1.5 rounded-xl text-left transition-all cursor-pointer ${
                      active
                        ? "bg-[#2563EB]/12 dark:bg-[#2563EB]/20"
                        : "hover:bg-black/[0.04] dark:hover:bg-white/[0.05]"
                    }`}
                  >
                    <span
                      className={`block text-[9.5px] font-semibold tabular-nums leading-none ${
                        active
                          ? "text-[#2563EB] dark:text-[#60A5FA]"
                          : passed
                            ? "text-[#111114]/65 dark:text-white/55"
                            : "text-[#8E8E98] dark:text-white/35"
                      }`}
                    >
                      {ch.num}
                    </span>
                    <span
                      className={`block text-[11px] sm:text-xs mt-1 whitespace-nowrap ${
                        active
                          ? "font-semibold text-[#111114] dark:text-white"
                          : "font-medium text-[#52525B] dark:text-white/55"
                      }`}
                    >
                      {ch.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onSkipToContent}
              className="shrink-0 text-xs font-medium text-[#52525B] dark:text-white/65 hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition-colors cursor-pointer pl-2"
            >
              Lewati ↓
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}