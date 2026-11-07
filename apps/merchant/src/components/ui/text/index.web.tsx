import React from 'react';
import type { VariantProps } from '@gluestack-ui/utils/nativewind-utils';
import { typeClass, type TypeVariant } from '@/lib/script';
import { textStyle } from './styles';

type ITextProps = React.ComponentProps<'span'> & VariantProps<typeof textStyle> & {
  variant?: TypeVariant;
  // React Native props shared with the native Text, mapped to the DOM below.
  numberOfLines?: number;
  accessibilityRole?: string;
  maxFontSizeMultiplier?: number;
};

// Line clamping that works with the base whitespace-pre-wrap: one line
// truncates with an ellipsis, more lines use the line-clamp box.
function clampStyle(lines?: number): React.CSSProperties | undefined {
  if (!lines) return undefined;
  if (lines === 1) {
    return { display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' };
  }
  return {
    display: '-webkit-box',
    overflow: 'hidden',
    WebkitBoxOrient: 'vertical',
    WebkitLineClamp: lines,
  };
}

const Text = React.forwardRef<React.ComponentRef<'span'>, ITextProps>(
  function Text(
    {
      className,
      isTruncated,
      bold,
      underline,
      strikeThrough,
      size,
      variant = 'body',
      children,
      sub,
      italic,
      highlight,
      numberOfLines,
      accessibilityRole,
      maxFontSizeMultiplier: _maxFontSizeMultiplier,
      style,
      ...props
    }: { className?: string } & ITextProps,
    ref
  ) {
    return (
      <span
        role={accessibilityRole === 'header' ? 'heading' : accessibilityRole}
        style={{ ...clampStyle(numberOfLines), ...style }}
        className={textStyle({
          isTruncated: isTruncated as boolean,
          bold: bold as boolean,
          underline: underline as boolean,
          strikeThrough: strikeThrough as boolean,
          size,
          sub: sub as boolean,
          italic: italic as boolean,
          highlight: highlight as boolean,
          class: size ? className : `${typeClass(variant, children)} ${className ?? ''}`,
        })}
        {...props}
        ref={ref}
      >
        {children}
      </span>
    );
  }
);

Text.displayName = 'Text';

export { Text };
