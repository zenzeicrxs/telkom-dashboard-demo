import React from 'react';

/** Official secondary lockup, reproduced without distortion or recoloring. */
export const TelkomBrand = () => (
  <img src="/brand/telkom-horizontal.png" alt="Telkom Indonesia" className="telkom-logo" />
);

export const SimtaraBrand = ({ className = '' }: { className?: string }) => (
  <img src="/brand/simtara.svg" alt="SIMTARA — Simulate. Optimize. Allocate." className={`simtara-logo ${className}`} />
);
