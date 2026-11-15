'use client';
import { PrimitiveIcon, UIIcon } from '@gluestack-ui/core/icon/creator';
import type { VariantProps } from '@gluestack-ui/utils/nativewind-utils';
import { tva, useStyleContext, withStyleContext } from '@gluestack-ui/utils/nativewind-utils';
import { withUniwind } from 'uniwind';
import { maxFontScale, typeClass } from '@/lib/script';
import React from 'react';
import { Text, View } from 'react-native';
import { Svg } from 'react-native-svg';

import { Crown, IdCard, Monitor, ShieldCheck, Stethoscope, type LucideIcon } from '@/components/icons';

const SCOPE = 'BADGE';

// Status colours mean one thing each: mint done/live, butter waiting,
// neutral upcoming, rose cancelled/priority. Peach (tint + strong) is Now and
// Owner; sky and lilac mark roles only.
const badgeStyle = tva({
  base: 'min-h-[26px] flex-row items-center justify-center gap-[5px] self-start rounded-full px-2.5 py-[3px]',
  variants: {
    variant: {
      peach: 'bg-tint',
      mint: 'bg-mint',
      butter: 'bg-butter',
      neutral: 'bg-neutral',
      rose: 'bg-rose',
      sky: 'bg-sky',
      lilac: 'bg-lilac',
    },
  },
});

const badgeTextStyle = tva({
  base: '',
  parentVariants: {
    variant: {
      peach: 'text-strong',
      mint: 'text-mint-foreground',
      butter: 'text-butter-foreground',
      neutral: 'text-neutral-foreground',
      rose: 'text-rose-foreground',
      sky: 'text-sky-foreground',
      lilac: 'text-lilac-foreground',
    },
  },
});

const badgeIconStyle = tva({
  base: 'fill-none h-3.5 w-3.5 pointer-events-none',
  parentVariants: {
    variant: {
      peach: 'text-strong',
      mint: 'text-mint-foreground',
      butter: 'text-butter-foreground',
      neutral: 'text-neutral-foreground',
      rose: 'text-rose-foreground',
      sky: 'text-sky-foreground',
      lilac: 'text-lilac-foreground',
    },
  },
});

// Leading dot for live states (Live, Waiting, Paused).
const badgeDotStyle = tva({
  base: 'h-[7px] w-[7px] rounded-full',
  parentVariants: {
    variant: {
      peach: 'bg-strong',
      mint: 'bg-mint-foreground',
      butter: 'bg-butter-foreground',
      neutral: 'bg-neutral-foreground',
      rose: 'bg-rose-foreground',
      sky: 'bg-sky-foreground',
      lilac: 'bg-lilac-foreground',
    },
  },
});

const ContextView = withStyleContext(View, SCOPE);

type IBadgeProps = React.ComponentPropsWithoutRef<typeof ContextView> &
  VariantProps<typeof badgeStyle>;
function Badge({
  children,
  variant = 'peach',
  dot = false,
  className,
  ...props
}: { className?: string; dot?: boolean } & IBadgeProps) {
  return (
    <ContextView
      className={badgeStyle({ variant, class: className })}
      {...props}
      context={{ variant }}
    >
      {dot ? <View className={badgeDotStyle({ parentVariants: { variant } })} /> : null}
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
      maxFontSizeMultiplier={maxFontScale('badge')}
      numberOfLines={1}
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

// Role badges (DESIGN.md "Role badges", plan 26): every role in its colour with its
// icon, the same pairs as the role tiles. Labels come from the caller (translated).
type Role = 'owner' | 'admin' | 'doctor' | 'staff' | 'display';
const ROLE_BADGE: Record<Role, { variant: 'peach' | 'lilac' | 'sky' | 'mint' | 'neutral'; icon: LucideIcon }> = {
  owner: { variant: 'peach', icon: Crown },
  admin: { variant: 'lilac', icon: ShieldCheck },
  doctor: { variant: 'sky', icon: Stethoscope },
  staff: { variant: 'mint', icon: IdCard },
  display: { variant: 'neutral', icon: Monitor },
};

function RoleBadge({ role, label }: { role: Role; label: string }) {
  const { variant, icon } = ROLE_BADGE[role];
  return (
    <Badge variant={variant}>
      <BadgeIcon as={icon} />
      <BadgeText>{label}</BadgeText>
    </Badge>
  );
}

Badge.displayName = 'Badge';
BadgeText.displayName = 'BadgeText';
BadgeIcon.displayName = 'BadgeIcon';

export { Badge, BadgeIcon, BadgeText, RoleBadge, type Role };
