import { router, useLocalSearchParams, type Href } from "expo-router";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { RefreshControl, ScrollView, View } from "react-native";

import { Search, UserPlus } from "@/components/icons";
import { isDoctor } from "@/components/staff/staff-look";
import { StaffRow } from "@/components/staff/staff-row";
import { Badge, BadgeText } from "@/components/ui/badge";
import { Fab } from "@/components/ui/bottom-dock";
import { Button, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AppHeader } from "@/components/ui/app-header";
import { Chip, ChipRow } from "@/components/ui/chip";
import { Input, InputField, InputIcon } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { useCurrentMember } from "@/hooks/use-current-member";
import { usePendingInvites, useStaffMembers, type PendingInvite, type StaffMember } from "@/hooks/use-staff";
import { useTokenColors } from "@/hooks/use-token-colors";
import { errorMessage } from "@/lib/error-message";

type Tab = "active" | "pending";
type Filter = "all" | "doctors" | "staff" | "admins" | "display";

const FILTERS: Filter[] = ["all", "doctors", "staff", "admins", "display"];
const FILTER_LABELS: Record<Filter, string> = {
  all: "staff.filterAll",
  doctors: "staff.filterDoctors",
  staff: "staff.filterStaff",
  admins: "staff.filterAdmins",
  display: "staff.filterDisplay",
};

type Person = { role: string; doctor_active?: boolean | null };

function matchesFilter(person: Person, filter: Filter) {
  switch (filter) {
    case "all":
      return true;
    case "doctors":
      return isDoctor(person);
    case "staff":
      return person.role === "staff";
    case "admins":
      return person.role === "admin" || person.role === "owner";
    case "display":
      return person.role === "display";
  }
}

// Desk order, as designed: doctors, staff, admins and owners, then display screens.
function rank(person: Person) {
  if (isDoctor(person)) return 0;
  return { staff: 1, admin: 2, owner: 2, display: 3 }[person.role] ?? 4;
}

export default function StaffScreen() {
  const { t } = useTranslation();
  const { member } = useCurrentMember();
  const hospitalId = member?.hospital_id;
  const staff = useStaffMembers(hospitalId);
  const invites = usePendingInvites(hospitalId);
  // ?tab=pending opens Pending, e.g. after revoking an invite.
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<Tab>(params.tab === "pending" ? "pending" : "active");
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [strong] = useTokenColors(["--color-strong"]);

  const roleWords = (person: Person) =>
    [t(`enums.member_role.${person.role}`), isDoctor(person) ? t("enums.member_role.doctor") : ""].join(" ");

  const query = search.trim().toLowerCase();
  const matches = (person: Person & { full_name: string; email: string | null }) =>
    matchesFilter(person, filter) &&
    (!query || `${person.full_name} ${person.email ?? ""} ${roleWords(person)}`.toLowerCase().includes(query));

  const active = useMemo(
    () => [...(staff.data ?? [])].sort((a, b) => rank(a) - rank(b) || a.full_name.localeCompare(b.full_name)),
    [staff.data],
  );
  const pending = invites.data ?? [];
  const shownActive = active.filter(matches);
  const shownPending = pending.filter(matches);

  const current = tab === "active" ? staff : invites;
  const loading = current.isPending;
  const failed = current.isError && !current.data;
  const count = active.length;

  const caption = (person: StaffMember) =>
    isDoctor(person) && person.specialty_code ? t(`specialties.${person.specialty_code}`) : person.email ?? "";

  const refresh = () => {
    void Promise.all([staff.refetch(), invites.refetch()]);
  };

  return (
    <View className="flex-1 bg-background">
      <AppHeader
        variant="tab"
        hospitalName={member?.hospital_name}
        title={t("staff.title")}
        aside={staff.data ? (count === 1 ? t("staff.onePerson") : t("staff.people", { n: count })) : undefined}
        userName={member?.hospital_name}
      />
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-4 px-4 pb-28 pt-2"
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={staff.isRefetching || invites.isRefetching} onRefresh={refresh} tintColor={strong} />
        }
      >
        <Input>
          <InputIcon as={Search} />
          <InputField
            value={search}
            onChangeText={setSearch}
            placeholder={t("staff.search")}
            accessibilityLabel={t("staff.search")}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
        </Input>
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: "active", label: t("staff.active", { n: active.length }) },
            { value: "pending", label: t("staff.pending", { n: pending.length }) },
          ]}
        />
        <ChipRow>
          {FILTERS.map((value) => (
            <Chip key={value} label={t(FILTER_LABELS[value])} selected={filter === value} onPress={() => setFilter(value)} />
          ))}
        </ChipRow>

        {loading ? (
          <View className="gap-2">
            {[0, 1, 2, 3].map((key) => (
              <Skeleton key={key} className="h-[88px] rounded-2xl" />
            ))}
          </View>
        ) : failed ? (
          <Card className="items-start">
            <Text variant="body">{errorMessage(current.error, t)}</Text>
            <Button variant="tonal" size="sm" onPress={() => current.refetch()}>
              <ButtonText>{t("common.retry")}</ButtonText>
            </Button>
          </Card>
        ) : tab === "active" ? (
          <List
            empty={t("staff.noMatch")}
            items={shownActive.map((person) => (
              <StaffRow
                key={person.member_id}
                person={person}
                name={person.full_name}
                caption={caption(person)}
                onPress={() => router.push(`/staff/${person.member_id}` as Href)}
              />
            ))}
          />
        ) : (
          <List
            empty={pending.length === 0 ? t("staff.noPending") : t("staff.noMatch")}
            items={shownPending.map((invite: PendingInvite) => (
              <StaffRow
                key={invite.id}
                person={invite}
                name={invite.full_name}
                caption={invite.email}
                onPress={() => router.push(`/staff/invite/${invite.id}` as Href)}
                extraBadges={
                  <Badge variant="butter" dot>
                    <BadgeText>{t("staff.invited")}</BadgeText>
                  </Badge>
                }
              />
            ))}
          />
        )}
      </ScrollView>
      <Fab icon={UserPlus} accessibilityLabel={t("staff.addStaff")} onPress={() => router.push("/staff/add" as Href)} />
    </View>
  );
}

function List({ items, empty }: { items: React.ReactNode[]; empty: string }) {
  if (items.length === 0) {
    return (
      <Text variant="body" className="py-6 text-center text-muted-foreground">
        {empty}
      </Text>
    );
  }
  return <View className="gap-2">{items}</View>;
}
