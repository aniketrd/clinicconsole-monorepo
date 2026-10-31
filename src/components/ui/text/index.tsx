import React from 'react';

import type { VariantProps } from '@gluestack-ui/utils/nativewind-utils';
import { Text as RNText } from 'react-native';
import { maxFontScale, typeClass, type TypeVariant } from '@/lib/script';
import { textStyle } from './styles';

type ITextProps = React.ComponentProps<typeof RNText> &
  VariantProps<typeof textStyle> & {
  variant?: TypeVariant;
};

const Text = React.forwardRef<React.ComponentRef<typeof RNText>, ITextProps>(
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
    },
    ref
  ) {
    return (
      <RNText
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
        maxFontSizeMultiplier={maxFontScale(variant)}
        {...props}
        ref={ref}
      >
        {children}
      </RNText>
    );
  }
);

Text.displayName = 'Text';

export { Text };
