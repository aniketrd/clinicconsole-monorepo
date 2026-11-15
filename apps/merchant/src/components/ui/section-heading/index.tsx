import { View } from 'react-native';

import type { LucideIcon } from '@/components/icons';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

import { SECTION_ICONS, SHEET_ICONS, type SectionKey, type SheetKey } from './section-icons';

type SectionHeadingProps = {
  title: string;
  // The section's key picks its icon from SECTION_ICONS (one icon per title).
  section?: SectionKey;
  icon?: LucideIcon;
  // A note on the same line, on the right ("In order of call", "3 of 12", "Chosen").
  right?: React.ReactNode;
};

// A section title (DESIGN.md "Section heading", plans 26 and 27): a 16px `strong` icon,
// then the title in `section-eyebrow` (uppercase in Latin script; Hindi and Marathi keep
// their own form). Every section title on a screen or inside a sheet uses it.
function SectionHeading({ title, section, icon, right }: SectionHeadingProps) {
  const as = icon ?? (section ? SECTION_ICONS[section] : undefined);
  return (
    <View className="min-h-6 flex-row items-center gap-2" accessibilityRole="header">
      {as ? <Icon as={as} size="sm" className="text-strong" /> : null}
      <Text variant="section-eyebrow" className="flex-1 text-strong">
        {title}
      </Text>
      {right}
    </View>
  );
}

// A sheet's own title (plan 27): the eyebrow a step up, centred, with an 18px icon.
function SheetTitle({ title, sheet, icon }: { title: string; sheet?: SheetKey; icon?: LucideIcon }) {
  const as = icon ?? (sheet ? SHEET_ICONS[sheet] : undefined);
  return (
    <View className="flex-row items-center justify-center gap-2 px-2" accessibilityRole="header">
      {as ? <Icon as={as} size="md" className="text-strong" /> : null}
      <Text variant="sheet-title" className="flex-shrink text-center text-strong">
        {title}
      </Text>
    </View>
  );
}

export { SectionHeading, SheetTitle, SECTION_ICONS, SHEET_ICONS, type SectionKey, type SheetKey };
