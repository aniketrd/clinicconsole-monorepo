import {
  ArrowRight,
  Calendar,
  CircleAlert,
  CircleCheck,
  Clock,
  FileText,
  HeartPulse,
  Mail,
  Phone,
  Search,
  Stethoscope,
  User,
  Users,
  Pill,
  Bell,
} from "lucide-react-native";
import { Redirect, Stack } from "expo-router";
import { useState, type ReactNode } from "react";
import { ScrollView, View } from "react-native";

import { Alert, AlertClose, AlertIcon, AlertText } from "@/components/ui/alert";
import { Badge, BadgeIcon, BadgeText } from "@/components/ui/badge";
import { Button, ButtonIcon, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { Heading } from "@/components/ui/heading";
import { Icon } from "@/components/ui/icon";
import { IconTile, iconTileForeground } from "@/components/ui/icon-tile";
import { Input, InputField, InputIcon, InputSlot } from "@/components/ui/input";
import { Progress, ProgressFilledTrack } from "@/components/ui/progress";
import { Segmented } from "@/components/ui/segmented";
import { Skeleton } from "@/components/ui/skeleton";
import { Stepper } from "@/components/ui/stepper";
import { Switch } from "@/components/ui/switch";
import { Text } from "@/components/ui/text";
import { formatToken } from "@/lib/format-token";

const SWATCHES = [
  ["bg-primary", "Pastel orange"],
  ["bg-strong", "Strong orange"],
  ["bg-foreground", "Text"],
  ["bg-muted-foreground", "Text secondary"],
  ["bg-card", "Card"],
  ["bg-border", "Border"],
  ["bg-peach", "Peach"],
  ["bg-mint", "Mint"],
  ["bg-sky", "Sky"],
  ["bg-lilac", "Lilac"],
  ["bg-butter", "Butter"],
  ["bg-rose", "Rose"],
] as const;

const TILES = [
  [Stethoscope, "peach"],
  [HeartPulse, "rose"],
  [Calendar, "sky"],
  [User, "lilac"],
  [Pill, "mint"],
  [FileText, "butter"],
] as const;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-3">
      <Heading size="md" variant="section">
        {title}
      </Heading>
      {children}
    </View>
  );
}

export default function DesignSystemGallery() {
  const [segment, setSegment] = useState<"list" | "board">("list");
  const [count, setCount] = useState(1);
  const [reminders, setReminders] = useState(true);

  if (!__DEV__) return <Redirect href="/" />;

  return (
    <>
      <Stack.Screen options={{ title: "Design system" }} />
      <ScrollView
        className="flex-1 bg-background"
        contentContainerClassName="gap-6 p-5 pb-12"
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
      >
        <Section title="Color">
          <View className="flex-row flex-wrap gap-2">
            {SWATCHES.map(([color, name]) => (
              <View key={name} className="w-[23%] gap-1">
                <View className={`h-12 rounded-md border border-border ${color}`} />
                <Text variant="badge" className="text-muted-foreground">
                  {name}
                </Text>
              </View>
            ))}
          </View>
        </Section>

        <Section title="Typography">
          <Heading size="2xl" variant="display">
            {"Today's queue"}
          </Heading>
          <Heading size="xl">Ravi Kumar checked in</Heading>
          <Text>
            Tokens are called in order. Please arrive 15 minutes early and check
            in at reception.
          </Text>
          <Text variant="caption" className="text-muted-foreground">
            OPD 3, First floor
          </Text>
        </Section>

        <Section title="Hindi">
          <Heading size="2xl" variant="display">
            आज की कतार
          </Heading>
          <Heading size="xl">रवि कुमार अभी तक नहीं आए</Heading>
          <Heading size="2xl" variant="token-lg">
            {`टोकन ${formatToken(29, "hi")}`}
          </Heading>
          <Text>कृपया १५ मिनट पहले पहुँचें और रिसेप्शन पर चेक इन करें।</Text>
          <Text variant="caption" className="text-muted-foreground">
            ओपीडी ३, पहली मंज़िल
          </Text>
          <Button>
            <ButtonText>यह टोकन बुक करें</ButtonText>
          </Button>
        </Section>

        <Section title="Marathi">
          <Heading size="2xl" variant="display">
            आजची रांग
          </Heading>
          <Heading size="xl">रवि कुमार अजून आलेले नाहीत</Heading>
          <Text>कृपया १५ मिनिटे आधी या आणि रिसेप्शनवर चेक इन करा.</Text>
          <Text variant="section">वेळ · शाळा · दुसऱ्या</Text>
          <Button>
            <ButtonText>
              दुसऱ्या सत्रासाठी डॉक्टरांची वेळ निवडा आणि हे टोकन बुक करा
            </ButtonText>
          </Button>
        </Section>

        <Section title="Buttons">
          <Button>
            <ButtonText>Book this token</ButtonText>
            <ButtonIcon as={ArrowRight} />
          </Button>
          <Button variant="secondary">
            <ButtonIcon as={Mail} />
            <ButtonText>Email me a sign-in link</ButtonText>
          </Button>
          <View className="flex-row flex-wrap items-center gap-2">
            <Button variant="inverse" size="md">
              <ButtonText>Check in now</ButtonText>
            </Button>
            <Button variant="destructive" size="md">
              <ButtonText>Cancel</ButtonText>
            </Button>
            <Button variant="ghost" size="sm">
              <ButtonText>Change</ButtonText>
            </Button>
          </View>
          <Button size="md" isDisabled>
            <ButtonText>Disabled</ButtonText>
          </Button>
        </Section>

        <Section title="Input fields">
          <Input>
            <InputSlot>
              <InputIcon as={Search} />
            </InputSlot>
            <InputField placeholder="Patients in queue" />
          </Input>
          <Input>
            <InputSlot>
              <InputIcon as={User} />
            </InputSlot>
            <InputField placeholder="मरीज़ का नाम लिखें" />
          </Input>
          <Input isInvalid>
            <InputSlot>
              <InputIcon as={Phone} />
            </InputSlot>
            <InputField defaultValue="98765 432" keyboardType="phone-pad" />
          </Input>
        </Section>

        <Section title="Filter chips">
          <View className="flex-row flex-wrap gap-2">
            <Chip label="All" selected />
            <Chip label="Waiting" />
            <Chip label="Checked in" />
            <Chip icon={Users} label="All patients" selected />
            <Chip icon={Stethoscope} label="Doctors" />
            <Chip icon={Clock} label="Today" />
          </View>
        </Section>

        <Section title="Card and icon tiles">
          <Card>
            <View className="flex-row items-center gap-3">
              <IconTile tone="mint">
                <Icon
                  as={Stethoscope}
                  size="lg"
                  className={iconTileForeground.mint}
                />
              </IconTile>
              <View className="flex-1">
                <Text variant="label">Dr. Meera Iyer</Text>
                <Text variant="caption" className="text-muted-foreground">
                  28 of 40 booked
                </Text>
              </View>
              <Badge variant="mint">
                <BadgeText>Open</BadgeText>
              </Badge>
            </View>
            <Progress value={70}>
              <ProgressFilledTrack />
            </Progress>
          </Card>
          <View className="flex-row justify-between">
            {TILES.map(([tile, tone]) => (
              <IconTile key={tone} tone={tone}>
                <Icon as={tile} size="lg" className={iconTileForeground[tone]} />
              </IconTile>
            ))}
          </View>
        </Section>

        <Section title="Segmented, toggle and stepper">
          <Segmented
            value={segment}
            onChange={setSegment}
            options={[
              { value: "list", label: "List" },
              { value: "board", label: "Board" },
            ]}
          />
          <View className="flex-row items-center gap-3">
            <Switch value={reminders} onValueChange={setReminders} />
            <Stepper
              className="flex-1"
              value={count}
              min={1}
              onChange={setCount}
              decrementLabel="Remove one"
              incrementLabel="Add one"
            />
          </View>
        </Section>

        <Section title="Alerts">
          <Alert variant="mint">
            <AlertIcon as={CircleCheck} />
            <AlertText>Patient checked in successfully</AlertText>
            <AlertClose accessibilityLabel="Dismiss" />
          </Alert>
          <Alert variant="butter">
            <AlertIcon as={Bell} />
            <AlertText>Offline. Showing the last saved queue.</AlertText>
          </Alert>
          <Alert variant="rose">
            <AlertIcon as={CircleAlert} />
            <AlertText>Something went wrong. Please try again.</AlertText>
          </Alert>
        </Section>

        <Section title="Tags and badges">
          <View className="flex-row flex-wrap gap-2">
            <Badge variant="butter">
              <BadgeIcon as={Clock} />
              <BadgeText>Waiting</BadgeText>
            </Badge>
            <Badge variant="mint">
              <BadgeText>आ गए</BadgeText>
            </Badge>
            <Badge variant="lilac">
              <BadgeText>Follow-up</BadgeText>
            </Badge>
            <Badge variant="sky">
              <BadgeText>Paediatrics</BadgeText>
            </Badge>
            <Badge variant="rose">
              <BadgeIcon as={CircleAlert} />
              <BadgeText>Priority</BadgeText>
            </Badge>
            <Badge variant="neutral">
              <BadgeText>Not arrived</BadgeText>
            </Badge>
          </View>
        </Section>

        <Section title="Loading">
          <Skeleton className="h-16 rounded-2xl" />
        </Section>
      </ScrollView>
    </>
  );
}
