'use client';

import Link from 'next/link';
import type { CSSProperties, MouseEvent, ReactNode } from 'react';

type BaseProps = {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
  delayMs?: number;
  style?: CSSProperties;
};

type LinkProps = BaseProps & {
  href: string;
  external?: boolean;
};

type DivProps = BaseProps & {
  href?: undefined;
  external?: undefined;
  onClick?: () => void;
};

/**
 * 实物拟真硬件面板卡片：带鼠标表面聚光跟随 + 物理按压下沉回弹 + 弹簧入场。
 */
export default function HardwareCard(props: LinkProps | DivProps) {
  const { children, className = '', interactive = true, delayMs, style } = props;

  const handleMouseMove = (e: MouseEvent<HTMLElement>) => {
    if (!interactive) return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`);
    el.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`);
  };

  const mergedStyle: CSSProperties = {
    ...style,
    ...(delayMs !== undefined ? ({ '--enter-delay': `${delayMs}ms` } as CSSProperties) : {}),
  };

  const cls = `hw-card ${delayMs !== undefined ? 'hw-enter' : ''} ${className}`.trim();

  if (props.href !== undefined) {
    if (props.external) {
      return (
        <a
          href={props.href}
          target="_blank"
          rel="noreferrer"
          data-interactive={interactive ? 'true' : 'false'}
          onMouseMove={handleMouseMove}
          style={mergedStyle}
          className={cls}
        >
          {children}
        </a>
      );
    }
    return (
      <Link
        href={props.href}
        data-interactive={interactive ? 'true' : 'false'}
        onMouseMove={handleMouseMove}
        style={mergedStyle}
        className={cls}
      >
        {children}
      </Link>
    );
  }

  return (
    <div
      data-interactive={interactive ? 'true' : 'false'}
      onMouseMove={handleMouseMove}
      onClick={props.onClick}
      style={mergedStyle}
      className={cls}
    >
      {children}
    </div>
  );
}
