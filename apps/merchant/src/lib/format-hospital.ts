// "42, Senapati Bapat Road, Pune, Maharashtra 411004"; missing parts are skipped.
export function formatAddress(hospital: {
  address_line: string | null;
  city: string;
  state: string | null;
  pin: string | null;
}): string {
  const region = [hospital.state, hospital.pin].filter(Boolean).join(" ");
  return [hospital.address_line, hospital.city, region].filter(Boolean).join(", ");
}

// Indian mobile numbers are stored as 10 digits: "+91 98220 12345".
export function formatPhone(phone: string): string {
  return phone.length === 10 ? `+91 ${phone.slice(0, 5)} ${phone.slice(5)}` : phone;
}
