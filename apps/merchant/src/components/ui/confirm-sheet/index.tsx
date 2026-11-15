import React, { useEffect, useRef } from 'react';
import { View } from 'react-native';

import { CircleAlert, TriangleAlert, type LucideIcon } from '@/components/icons';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet';
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { Notice, NoticeBody, NoticeIcon, NoticeTitle } from '@/components/ui/notice';
import { SheetTitle, type SheetKey } from '@/components/ui/section-heading';
import { Text } from '@/components/ui/text';

type ConfirmRow = {
  // A token stub or a status badge.
  leading: React.ReactNode;
  title: string;
  caption?: string;
  // The resulting status badge ("Done", "Next", "Cancelled").
  trailing?: React.ReactNode;
};

type ConfirmSheetProps = {
  isOpen: boolean;
  onClose: () => void;
  // A question that names the result: "Finish 14 and call 17?"
  title: string;
  // The kind of sheet, for the title's icon (DESIGN.md "Section heading", plan 27).
  sheet?: SheetKey;
  // Only when something deserves a second look: "No note for Ramesh".
  warning?: { title: string; body: string };
  rows: ConfirmRow[];
  // A line under the first row, such as "Note added · …".
  extra?: React.ReactNode;
  action: {
    label: string;
    icon: LucideIcon;
    // destructive when it ends, cancels or can't be undone.
    variant?: 'primary' | 'destructive';
    onPress: () => void;
    busy?: boolean;
    // Greyed until the sheet's field is filled in right (plan 26: the hospital's name).
    disabled?: boolean;
  };
  cancel: { label: string; icon?: LucideIcon; onPress: () => void };
  // A failed action keeps the sheet open with the error.
  error?: string | null;
  // An input the action needs, under the summary (plan 26: type the hospital's name).
  field?: React.ReactNode;
};

// How long the action ignores taps after opening, so a double tap on the trigger
// can't confirm (the action sits near the trigger's spot).
const GUARD_MS = 250;

// The standard double confirmation (DESIGN.md §5, components/ConfirmSheet): what will
// happen, an optional warning, then the action and a way out.
function ConfirmSheet({ isOpen, onClose, title, sheet, warning, rows, extra, action, cancel, error, field }: ConfirmSheetProps) {
  // When the sheet last opened; taps on the action before GUARD_MS are ignored.
  const openedAt = useRef(0);
  useEffect(() => {
    if (isOpen) openedAt.current = Date.now();
  }, [isOpen]);
  const onAction = () => {
    if (Date.now() - openedAt.current < GUARD_MS) return;
    action.onPress();
  };

  return (
    <Actionsheet isOpen={isOpen} onClose={onClose}>
      <ActionsheetBackdrop />
      <ActionsheetContent>
        <ActionsheetDragIndicatorWrapper>
          <ActionsheetDragIndicator />
        </ActionsheetDragIndicatorWrapper>
        <View className="w-full gap-3 pb-4">
          <SheetTitle title={title} sheet={sheet} />
          {warning ? (
            <Notice variant="warning">
              <NoticeIcon as={TriangleAlert} />
              <NoticeBody>
                <NoticeTitle>{warning.title}</NoticeTitle>
                <Text variant="body" className="text-butter-foreground">
                  {warning.body}
                </Text>
              </NoticeBody>
            </Notice>
          ) : null}
          <View className="rounded-xl bg-tint-2 px-3.5 py-1.5">
            {rows.map((row, index) => (
              <React.Fragment key={`${row.title}-${index}`}>
                <View
                  className={`min-h-16 flex-row items-center gap-3 py-2 ${
                    index < rows.length - 1 || (index === 0 && extra) ? 'border-b border-border' : ''
                  }`}
                >
                  {row.leading}
                  <View className="flex-1 gap-0.5">
                    <Text variant="label" numberOfLines={1}>
                      {row.title}
                    </Text>
                    {row.caption ? (
                      <Text variant="caption" className="text-muted-foreground">
                        {row.caption}
                      </Text>
                    ) : null}
                  </View>
                  {row.trailing ? <View className="self-center">{row.trailing}</View> : null}
                </View>
                {index === 0 && extra ? (
                  <View className={`py-2.5 ${rows.length > 1 ? 'border-b border-border' : ''}`}>{extra}</View>
                ) : null}
              </React.Fragment>
            ))}
          </View>
          {field}
          {error ? (
            <Notice variant="error">
              <NoticeIcon as={CircleAlert} />
              <NoticeBody>
                <NoticeTitle>{error}</NoticeTitle>
              </NoticeBody>
            </Notice>
          ) : null}
          <View className="mt-1 gap-2">
            <Button
              variant={action.variant ?? 'primary'}
              size="dock"
              onPress={onAction}
              isDisabled={action.busy || action.disabled}
            >
              {action.busy ? <ButtonSpinner /> : <ButtonIcon as={action.icon} />}
              <ButtonText>{action.label}</ButtonText>
            </Button>
            <Button variant="tonal" size="dock" onPress={cancel.onPress}>
              {cancel.icon ? <ButtonIcon as={cancel.icon} /> : null}
              <ButtonText>{cancel.label}</ButtonText>
            </Button>
          </View>
        </View>
      </ActionsheetContent>
    </Actionsheet>
  );
}

export { ConfirmSheet, type ConfirmRow };
