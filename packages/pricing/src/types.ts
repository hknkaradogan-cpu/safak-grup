// ŞAFAK GRUP – ortak tipler (web, mobil ve sunucu aynı dosyayı kullanır)

export type ResidenceType = "daire" | "villa" | "mustakil" | "dubleks";
export type RoomType = "1+0" | "1+1" | "2+1" | "3+1" | "4+1" | "5+1";
export type HomeCondition = "iyi" | "orta" | "kirli" | "cok_kirli";
export type CleaningLevel = "standart" | "detayli" | "bos_ev";

export type ExtraCode =
  | "koltuk"
  | "hali"
  | "yatak"
  | "perde"
  | "firin"
  | "buzdolabi"
  | "cam"
  | "balkon"
  | "mutfak_dolabi"
  | "insaat_kalintisi"
  | "zemin_cilalama";

/** Ek hizmet seçimi: miktar (adet, m², takım...) */
export type ExtraSelection = Partial<Record<ExtraCode, number>>;

export interface HomeInput {
  residenceType?: ResidenceType;
  roomType?: RoomType;
  squareMeters?: number;
  salonCount?: number;
  bedroomCount?: number;
  otherRoomCount?: number;
  windowCount?: number;
  bathroomCount?: number;
  toiletCount?: number;
  balconyCount?: number;
  kitchenCount?: number;
  floor?: number;
  hasElevator?: boolean;
  furnished?: boolean;
  condition?: HomeCondition;
  level?: CleaningLevel;
  extras?: ExtraSelection;
  /** Temizlik malzemesi: "musteri" = evde var, "firma" = ekip getirir (ücret eklenir) */
  materials?: "musteri" | "firma";
  transportZone?: string;
}

export type Frequency = "tek_sefer" | "gunluk" | "haftalik" | "aylik";

export interface HotelInput {
  roomCount?: number;
  floorCount?: number;
  dailyRoomCleaning?: boolean;
  housekeeperCount?: number;
  commonAreaM2?: number;
  rentalPeriod?: "gunluk" | "haftalik" | "aylik";
  periodCount?: number;
  transportZone?: string;
}

export interface ConstructionInput {
  squareMeters?: number;
  unitCount?: number;
  floorCount?: number;
  facadeM2?: number;
  windowCount?: number;
  type?: "kaba" | "ince";
  staffCount?: number;
  machineDays?: number;
  transportZone?: string;
}

export interface ResidenceSiteInput {
  apartmentCount?: number;
  blockCount?: number;
  commonAreaM2?: number;
  stairsAndElevator?: boolean;
  staffType?: "gunluk" | "aylik";
  staffCount?: number;
  periodCount?: number;
  transportZone?: string;
}

export interface OfficeInput {
  squareMeters?: number;
  employeeCount?: number;
  floorCount?: number;
  frequency?: Frequency;
  permanentStaffCount?: number;
  transportZone?: string;
}

export type ServiceCategory = "ev" | "otel" | "insaat" | "rezidans" | "ofis" | "ozel" | "tekil";

/** Tek başına alınabilen hizmetler (Hizmetler bölümünde ayrı ayrı fiyatlanır) */
export type SingleServiceCode = "hali" | "koltuk" | "perde" | "zemin_cilalama" | "yardimci" | "yatak" | "cam" | "zemin" | "parke" | "mutfak" | "banyo" | "merdiven" | "mermer";
export interface SingleInput {
  service?: SingleServiceCode;
  /** m² (halı, cila) veya adet (koltuk oturak, perde pencere) */
  quantity?: number;
  transportZone?: string;
}

export type QuoteInput =
  | { category: "ev"; data: HomeInput }
  | { category: "otel"; data: HotelInput }
  | { category: "insaat"; data: ConstructionInput }
  | { category: "rezidans"; data: ResidenceSiteInput }
  | { category: "ofis"; data: OfficeInput }
  | { category: "ozel"; data: { kind?: string; squareMeters?: number; note?: string } }
  | { category: "tekil"; data: SingleInput };

/** Yönetici panelinden gelen fiyat tablosu: anahtar → TL tutarı (veya yüzde) */
export type PriceTable = Record<string, number>;

export interface PriceLine {
  key: string;
  label: string;
  amount: number;
}

export interface ValidationIssue {
  field: string;
  message: string;
}

export interface QuoteResult {
  category: ServiceCategory;
  lines: PriceLine[];
  total: number;
  /** false ise: tarife henüz yayınlanmadı, fiyat kesin değildir */
  published: boolean;
  /** true ise: bu kategori yalnızca teklif ile fiyatlanır (ör. özel temizlik) */
  quoteOnly: boolean;
  issues: ValidationIssue[];
  /** Fiyat tablosunda bulunamayan anahtarlar (yönetici tarifeyi eksik girdiyse) */
  missingPrices: string[];
}
