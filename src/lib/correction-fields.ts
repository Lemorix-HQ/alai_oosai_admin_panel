import type { RegisterType } from '@/types/office';

/**
 * The fields a register entry's correction may name, per register type, and how each is typed.
 * Mirrors CORRECTABLE in the backend's `correction-rules.ts`; the server refuses anything else.
 */
export type CorrectionKind = 'text' | 'longtext' | 'int' | 'day' | 'tamil' | 'sex';

/** The values a `sex` field takes, exactly as the entry form stores them. */
export const SEX_OPTIONS: { value: string; ta: string; en: string }[] = [
  { value: 'Male', ta: 'ஆண்', en: 'Male' },
  { value: 'Female', ta: 'பெண்', en: 'Female' },
];

const TAMIL = /[\u0B80-\u0BFF]/;

/** Why a proposed new value would be refused, or null; the same rules as the backend's checkValue. Empty is not an error here. */
export function correctionValueError(field: string, kind: CorrectionKind | undefined, value: string): string | null {
  const v = value.trim();
  if (!kind || v === '') return null;
  if (kind === 'int') {
    const max = field === 'age_at_death' ? 130 : 120;
    return /^\d{1,3}$/.test(v) && Number(v) <= max ? null : `0–${max} மட்டும் / 0–${max} only`;
  }
  if (kind === 'sex') return SEX_OPTIONS.some((o) => o.value === v) ? null : 'ஆண் அல்லது பெண் / Male or Female';
  if (kind === 'tamil' && !TAMIL.test(v)) return 'தமிழில் எழுதவும் / Write in Tamil';
  if (kind === 'longtext') return v.length > 500 ? 'அதிகபட்சம் 500 எழுத்துகள் / Max 500 characters' : null;
  if (kind !== 'day' && v.length > 200) return 'அதிகபட்சம் 200 எழுத்துகள் / Max 200 characters';
  return null;
}

export const CORRECTION_LABELS: Record<string, { ta: string; en: string }> = {
  person_name: { ta: 'பெயர்', en: 'Name' },
  person_name_ta: { ta: 'பெயர் (தமிழ்)', en: 'Name (Tamil)' },
  event_date: { ta: 'நிகழ்வு தேதி', en: 'Date of event' },
  place: { ta: 'இடம்', en: 'Place' },
  minister_name: { ta: 'அருள்பணியாளர்', en: 'Minister' },
  baptismal_name: { ta: 'திருமுழுக்குப் பெயர்', en: 'Baptismal name' },
  date_of_birth: { ta: 'பிறந்த தேதி', en: 'Date of birth' },
  birth_place: { ta: 'பிறந்த இடம்', en: 'Place of birth' },
  father_name: { ta: 'தந்தை பெயர்', en: "Father's name" },
  mother_name: { ta: 'தாய் பெயர்', en: "Mother's name" },
  sex: { ta: 'பாலினம்', en: 'Sex' },
  address: { ta: 'முகவரி', en: 'Address' },
  caste: { ta: 'சாதி', en: 'Caste' },
  remarks: { ta: 'குறிப்புகள்', en: 'Remarks' },
  confirmation_name: { ta: 'உறுதிப்பூசுதல் பெயர்', en: 'Confirmation name' },
  age: { ta: 'வயது', en: 'Age' },
  bishop_name: { ta: 'ஆயர்', en: 'Bishop' },
  parish_name: { ta: 'பங்கு', en: 'Parish' },
  parent_residence: { ta: 'பெற்றோர் வசிப்பிடம்', en: "Parents' residence" },
  groom_name: { ta: 'மணமகன் பெயர்', en: "Groom's name" },
  bride_name: { ta: 'மணமகள் பெயர்', en: "Bride's name" },
  groom_age: { ta: 'மணமகன் வயது', en: "Groom's age" },
  bride_age: { ta: 'மணமகள் வயது', en: "Bride's age" },
  groom_condition: { ta: 'மணமகன் நிலை', en: "Groom's condition" },
  bride_condition: { ta: 'மணமகள் நிலை', en: "Bride's condition" },
  groom_profession: { ta: 'மணமகன் தொழில்', en: "Groom's profession" },
  bride_profession: { ta: 'மணமகள் தொழில்', en: "Bride's profession" },
  groom_address: { ta: 'மணமகன் முகவரி', en: "Groom's address" },
  bride_address: { ta: 'மணமகள் முகவரி', en: "Bride's address" },
  groom_father_name: { ta: 'மணமகன் தந்தை பெயர்', en: "Groom's father's name" },
  bride_father_name: { ta: 'மணமகள் தந்தை பெயர்', en: "Bride's father's name" },
  groom_caste: { ta: 'மணமகன் சாதி', en: "Groom's caste" },
  bride_caste: { ta: 'மணமகள் சாதி', en: "Bride's caste" },
  banns_note: { ta: 'திருமண அறிவிப்புக் குறிப்பு', en: 'Banns note' },
  impediment: { ta: 'தடை', en: 'Impediment' },
  age_at_death: { ta: 'இறந்த வயது', en: 'Age at death' },
  profession: { ta: 'தொழில்', en: 'Profession' },
  residence: { ta: 'வசிப்பிடம்', en: 'Residence' },
  death_place: { ta: 'இறந்த இடம்', en: 'Place of death' },
  date_of_death: { ta: 'இறந்த தேதி', en: 'Date of death' },
  burial_date: { ta: 'அடக்க தேதி', en: 'Date of burial' },
  burial_place: { ta: 'அடக்க இடம்', en: 'Place of burial' },
  cause_note: { ta: 'காரணக் குறிப்பு', en: 'Cause note' },
};

const PERSON: [string, CorrectionKind][] = [['person_name', 'text'], ['person_name_ta', 'tamil']];
const BASE: [string, CorrectionKind][] = [['event_date', 'day'], ['place', 'text'], ['minister_name', 'text']];

export const CORRECTABLE_FIELDS: Record<RegisterType, [string, CorrectionKind][]> = {
  baptism: [
    ...PERSON, ...BASE,
    ['baptismal_name', 'text'], ['date_of_birth', 'day'], ['birth_place', 'text'], ['father_name', 'text'],
    ['mother_name', 'text'], ['sex', 'sex'], ['address', 'text'], ['caste', 'text'], ['remarks', 'longtext'],
  ],
  confirmation: [
    ...PERSON, ...BASE,
    ['confirmation_name', 'text'], ['age', 'int'], ['sex', 'sex'], ['father_name', 'text'], ['mother_name', 'text'],
    ['bishop_name', 'text'], ['parish_name', 'text'],
  ],
  communion: [
    ...PERSON, ...BASE,
    ['sex', 'sex'], ['father_name', 'text'], ['mother_name', 'text'], ['date_of_birth', 'day'],
    ['parent_residence', 'text'], ['remarks', 'longtext'],
  ],
  marriage: [
    ...BASE,
    ['groom_name', 'text'], ['bride_name', 'text'], ['groom_age', 'int'], ['bride_age', 'int'],
    ['groom_condition', 'text'], ['bride_condition', 'text'], ['groom_profession', 'text'], ['bride_profession', 'text'],
    ['groom_address', 'text'], ['bride_address', 'text'], ['groom_father_name', 'text'], ['bride_father_name', 'text'],
    ['groom_caste', 'text'], ['bride_caste', 'text'], ['banns_note', 'text'], ['impediment', 'text'],
  ],
  death: [
    ...PERSON, ...BASE,
    ['father_name', 'text'], ['mother_name', 'text'], ['age_at_death', 'int'], ['profession', 'text'],
    ['residence', 'text'], ['death_place', 'text'], ['date_of_death', 'day'], ['burial_date', 'day'],
    ['burial_place', 'text'], ['cause_note', 'longtext'],
  ],
};

export function correctionLabel(field: string): { ta: string; en: string } {
  return CORRECTION_LABELS[field] ?? { ta: field, en: field };
}

export const REGISTER_TYPE_LABELS: Record<RegisterType, { ta: string; en: string }> = {
  baptism: { ta: 'திருமுழுக்கு', en: 'Baptism' },
  communion: { ta: 'முதல் நற்கருணை', en: 'First Communion' },
  confirmation: { ta: 'உறுதிப்பூசுதல்', en: 'Confirmation' },
  marriage: { ta: 'திருமணம்', en: 'Marriage' },
  death: { ta: 'இறப்பு', en: 'Death' },
};
