export type Service = {
  id: string;
  nameEn: string;
  nameGu: string | null;
  categoryEn: string;
  categoryGu: string | null;
  priceInr: number;
  durationMin: number;
  photoUrl: string | null;
  active: boolean;
};

export type StaffMember = {
  id: string;
  nameEn: string;
  nameGu: string | null;
  photoUrl: string | null;
  active: boolean;
  weeklyOff: number[];
  serviceIds: string[];
  leaves: { startDate: string; endDate: string }[];
};

export type DayHours = { weekday: number; opensAt: string; closesAt: string; closed: boolean };
export type Holiday = { date: string; reason: string | null };
export type Timings = { hours: DayHours[]; holidays: Holiday[] };
export type Offer = {
  id: string;
  titleEn: string;
  titleGu: string | null;
  descriptionEn: string;
  descriptionGu: string | null;
  imageUrl: string | null;
  startsOn: string;
  endsOn: string;
  active: boolean;
};

export type GalleryImage = { imageUrl: string; captionEn: string | null; captionGu: string | null };

export type SiteContent = Record<
  | "salonNameEn" | "salonNameGu" | "logoUrl"
  | "bannerTitleEn" | "bannerTitleGu" | "bannerTextEn" | "bannerTextGu" | "bannerImageUrl"
  | "aboutEn" | "aboutGu" | "addressEn" | "addressGu"
  | "phone" | "instagramUrl" | "facebookUrl" | "youtubeUrl",
  string | null
>;

export type Site = Timings & {
  offers: Omit<Offer, "startsOn" | "active">[];
  gallery: GalleryImage[];
  content: SiteContent;
  services: Omit<Service, "active">[];
  staff: Pick<StaffMember, "id" | "nameEn" | "nameGu" | "photoUrl" | "serviceIds">[];
};

export type SlotResult = { slots: string[]; nextDate: string | null };
export type BookingStatus = "confirmed" | "cancelled" | "completed" | "no_show";

export type PublicBooking = {
  customerName: string;
  startsAt: string;
  endsAt: string;
  status: BookingStatus;
  staffName: string;
  staffNameGu: string | null;
  services: { nameEn: string; nameGu: string | null; priceInr: number; durationMin: number }[];
  totalInr: number;
  canCancel: boolean;
};

export type AdminBooking = Omit<PublicBooking, "canCancel"> & {
  id: string;
  staffId: string;
  phone: string;
  source: "online" | "admin";
  history: { cancelled: number; noShow: number };
  blocked: boolean;
};

export type Dashboard = {
  today: AdminBooking[];
  upcoming: AdminBooking[];
  perStaff: { id: string; name: string; today: number; upcoming: number }[];
  failedMessages: number;
  failed: {
    id: string;
    kind: "confirmation" | "reminder_2h" | "reminder_30m" | "cancellation" | "owner_new" | "owner_cancel";
    error: string | null;
    customerName: string;
    phone: string;
    startsAt: string;
  }[];
};

export type BlockedNumber = {
  phone: string;
  reason: string | null;
  createdAt: string;
  cancelled: number;
  noShow: number;
  upcoming: AdminBooking[];
};
