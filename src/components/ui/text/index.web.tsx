import React from 'react';
import type { VariantProps } from '@gluestack-ui/utils/nativewind-utils';
import { typeClass, type TypeVariant } from '@/lib/script';
import { textStyle } from './styles';

type ITextProps = React.ComponentProps<'span'> & VariantProps<typeof textStyle> & {
  variant?: TypeVariant;
};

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
      ...props
    }: { className?: string } & ITextProps,
    ref
  ) {
    return (
      <span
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
