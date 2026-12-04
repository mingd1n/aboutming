'use client';

import { useState } from 'react';
import Script from 'next/script';

export default function SiteWallpaper() {
  const [shaderReady, setShaderReady] = useState(false);

  return (
    <div className="site-wallpaper" aria-hidden>
      <canvas id="site-skyline" />
      <Script src="/media/wallpaper/skyline.js" onReady={() => setShaderReady(true)} />
      {shaderReady && <Script src="/media/wallpaper/site-background.js" />}
    </div>
  );
}
