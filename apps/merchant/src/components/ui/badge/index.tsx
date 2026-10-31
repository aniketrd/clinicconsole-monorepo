'use client';
import { PrimitiveIcon, UIIcon } from '@gluestack-ui/core/icon/creator';
import type { VariantProps } from '@gluestack-ui/utils/nativewind-utils';
import { tva, useStyleContext, withStyleContext } from '@gluestack-ui/utils/nativewind-utils';
import { withUniwind } from 'uniwind';
import { typeClass } from '@/lib/script';
import React from 'react';
import { Text, View } from 'react-native';
import { Svg } from 'react-native-svg';

const SCOPE = 'BADGE';

const badgeStyle = tva({
  base: 'min-h-[26px] flex-row items-center justify-center gap-1 self-start rounded-full px-2.5',
  variants: {
    variant: {
      peach: 'bg-peach',
      mint: 'bg-mint',
      sky: 'bg-sky',
      lilac: 'bg-lilac',
      butter: 'bg-butter',
      rose: 'bg-rose',
      neutral: 'bg-neutral',
    },
  },
});

const badgeTextStyle = tva({
  base: '',
  parentVariants: {
    variant: {
      peach: 'text-peach-foreground',
      mint: 'text-mint-foreground',
      sky: 'text-sky-foreground',
      lilac: 'text-lilac-foreground',
      butter: 'text-butter-foreground',
      rose: 'text-rose-foreground',
      neutral: 'text-neutral-foreground',
    },
  },
});

const badgeIconStyle = tva({
  base: 'fill-none h-[13px] w-[13px] pointer-events-none',
  parentVariants: {
    variant: {
      peach: 'text-peach-foreground',
      mint: 'text-mint-foreground',
      sky: 'text-sky-foreground',
      lilac: 'text-lilac-foreground',
      butter: 'text-butter-foreground',
      rose: 'text-rose-foreground',
      neutral: 'text-neutral-foreground',
    },
  },
});

const ContextView = withStyleContext(View, SCOPE);

type IBadgeProps = React.ComponentPropsWithoutRef<typeof ContextView> &
  VariantProps<typeof badgeStyle>;
function Badge({
  children,
  variant = 'peach',
  className,
  ...props
}: { className?: string } & IBadgeProps) {
  return (
    <ContextView
      className={badgeStyle({ variant, class: className })}
      {...props}
      context={{ variant }}
    >
      {children}
    </ContextView>
  );
}

type IBadgeTextProps = React.ComponentPropsWithoutRef<typeof Text> &
  VariantProps<typeof badgeTextStyle>;

const BadgeText = React.forwardRef<
  React.ComponentRef<typeof Text>,
  IBadgeTextProps
>(function BadgeText({ children, className, ...props }, ref) {
  const { variant: parentVariant } = useStyleContext(SCOPE);
  return (
    <Text
      ref={ref}
      className={badgeTextStyle({
        parentVariants: {
          variant: parentVariant,
        },
        class: `${typeClass('badge', children)} ${className ?? ''}`,
      })}
      {...props}
    >
      {children}
    </Text>
  );
});

type IBadgeIconProps = React.ComponentPropsWithoutRef<typeof PrimitiveIcon> &
  VariantProps<typeof badgeIconStyle> & {
    size?: number;
};
  
const StyledUIIcon = withUniwind(UIIcon);


const BadgeIcon = React.forwardRef<
  React.ComponentRef<typeof Svg>,
  IBadgeIconProps
>(function BadgeIcon({ className, size, ...props }, ref) {
  const { variant: parentVariant } = useStyleContext(SCOPE);

  if (typeof size === 'number') {
    return (
      <StyledUIIcon
        ref={ref}
        {...props}
        className={badgeIconStyle({ class: className })}
        size={size}
      />
    );
  } else if (
    (props?.height !== undefined || props?.width !== undefined) &&
    size === undefined
  ) {
    return (
      <StyledUIIcon
        ref={ref}
        {...props}
        className={badgeIconStyle({ class: className })}
      />
    );
  }
  return (
    <StyledUIIcon
      className={badgeIconStyle({
        parentVariants: {
          variant: parentVariant,
        },
        class: className,
      })}
      {...props}
      ref={ref}
    />
  );
});

Badge.displayName = 'Badge';
BadgeText.displayName = 'BadgeText';
BadgeIcon.displayName = 'BadgeIcon';

export { Badge, BadgeIcon, BadgeText };
