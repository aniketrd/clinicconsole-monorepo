'use client';
import { createAlert } from '@gluestack-ui/core/alert/creator';
import { UIIcon } from '@gluestack-ui/core/icon/creator';
import type { VariantProps } from '@gluestack-ui/utils/nativewind-utils';
import { tva, useStyleContext, withStyleContext } from '@gluestack-ui/utils/nativewind-utils';
import { withUniwind } from 'uniwind';
import { typeClass } from '@/lib/script';
import React from 'react';
import { X } from '@/components/icons';
import { Pressable, Text, View } from 'react-native';

const SCOPE = 'NOTICE';

// One notice per screen, at the top of the content. The title states the
// consequence ("Token 19 will be released"); one line of detail follows.
// warning butter, success mint, info tonal. error (rose) is for failures,
// which always keep an icon and a word, never colour alone.
const noticeStyle = tva({
  base: 'flex-row items-start gap-3 rounded-md p-3.5',
  variants: {
    variant: {
      warning: 'bg-butter',
      success: 'bg-mint',
      info: 'bg-tonal',
      error: 'bg-rose',
    },
  },
});

const noticeTitleStyle = tva({
  base: '',
  parentVariants: {
    variant: {
      warning: 'text-butter-foreground',
      success: 'text-mint-foreground',
      info: 'text-foreground',
      error: 'text-rose-foreground',
    },
  },
});

const noticeTextStyle = tva({
  base: '',
  parentVariants: {
    variant: {
      warning: 'text-butter-foreground',
      success: 'text-mint-foreground',
      info: 'text-muted-foreground',
      error: 'text-rose-foreground',
    },
  },
});

const noticeIconStyle = tva({
  base: 'mt-px fill-none h-5 w-5',
  parentVariants: {
    variant: {
      warning: 'text-butter-foreground',
      success: 'text-mint-foreground',
      info: 'text-strong',
      error: 'text-rose-foreground',
    },
  },
});

const StyledUIIcon = withUniwind(UIIcon);

export const UINotice = createAlert({
  Root: withStyleContext(View, SCOPE),
  Text: Text,
  Icon: StyledUIIcon,
});

type INoticeProps = Omit<
  React.ComponentPropsWithoutRef<typeof UINotice>,
  'context'
> &
  VariantProps<typeof noticeStyle>;

const Notice = React.forwardRef<React.ComponentRef<typeof UINotice>, INoticeProps>(
  function Notice({ className, variant = 'info', ...props }, ref) {
    return (
      <UINotice
        className={noticeStyle({ variant, class: className })}
        context={{ variant }}
        ref={ref}
        {...props}
      />
    );
  }
);

// Holds the title and detail lines beside the icon.
function NoticeBody({ className, ...props }: React.ComponentProps<typeof View>) {
  return <View className={`flex-1 gap-0.5 ${className ?? ''}`} {...props} />;
}

type INoticeTextProps = React.ComponentPropsWithoutRef<typeof UINotice.Text> &
  VariantProps<typeof noticeTextStyle>;

const NoticeTitle = React.forwardRef<
  React.ComponentRef<typeof UINotice.Text>,
  INoticeTextProps
>(function NoticeTitle({ className, ...props }, ref) {
  const { variant: parentVariant } = useStyleContext(SCOPE);
  return (
    <UINotice.Text
      className={noticeTitleStyle({
        class: `${typeClass('label', props.children)} ${className ?? ''}`,
        parentVariants: { variant: parentVariant },
      })}
      {...props}
      ref={ref}
    />
  );
});

const NoticeText = React.forwardRef<
  React.ComponentRef<typeof UINotice.Text>,
  INoticeTextProps
>(function NoticeText({ className, ...props }, ref) {
  const { variant: parentVariant } = useStyleContext(SCOPE);
  return (
    <UINotice.Text
      className={noticeTextStyle({
        class: `${typeClass('caption', props.children)} ${className ?? ''}`,
        parentVariants: { variant: parentVariant },
      })}
      {...props}
      ref={ref}
    />
  );
});

type INoticeIconProps = React.ComponentPropsWithoutRef<typeof UINotice.Icon> &
  VariantProps<typeof noticeIconStyle> & {
    height?: number;
    width?: number;
  };

const NoticeIcon = React.forwardRef<
  React.ComponentRef<typeof UINotice.Icon>,
  INoticeIconProps
>(function NoticeIcon({ className, ...props }, ref) {
  const { variant: parentVariant } = useStyleContext(SCOPE);
  return (
    <UINotice.Icon
      className={noticeIconStyle({
        parentVariants: { variant: parentVariant },
        class: className,
      })}
      {...props}
      ref={ref}
    />
  );
});

type INoticeCloseProps = React.ComponentPropsWithoutRef<typeof Pressable> & {
  accessibilityLabel: string;
};

function NoticeClose({ className, ...props }: INoticeCloseProps) {
  const { variant: parentVariant } = useStyleContext(SCOPE);
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={12}
      className={`active:opacity-60 ${className ?? ''}`}
      {...props}
    >
      <UINotice.Icon
        as={X}
        className={noticeIconStyle({ parentVariants: { variant: parentVariant } })}
      />
    </Pressable>
  );
}

Notice.displayName = 'Notice';
NoticeTitle.displayName = 'NoticeTitle';
NoticeText.displayName = 'NoticeText';
NoticeIcon.displayName = 'NoticeIcon';

export { Notice, NoticeBody, NoticeClose, NoticeIcon, NoticeText, NoticeTitle };
