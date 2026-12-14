import { TRACK_LIST } from '@/workstation/data/scenarios'
import {
  TIER_LABELS,
  TRACK_GUIDES,
  formatMinutes,
  getFamilyGuide,
  type TrackGuide,
} from '@/workstation/data/trackGuide'
import type { DesignerTrack, TrackCategory } from '@/workstation/types/simulation'

export interface JobFamilyItem {
  id: TrackCategory
  indexLabel: string
  shortTitle: string
  fullEnglish: string
  koreanTitle: string
  summary: string
  editorialLead: string
  imageUrl: string
  imageCredit: string
  imageAlt: string
  accentHexLight: string
  accentHexDark: string
}

export const SITE_FAMILIES: JobFamilyItem[] = [
  {
    id: 'design',
    indexLabel: '01',
    shortTitle: 'DESIGN',
    fullEnglish: 'Design',
    koreanTitle: '디자인',
    summary: '화면, 브랜드, 커머스 배너를 만드는 일',
    editorialLead:
      '누락된 브리프 조건을 역질문으로 확정하고, 시안의 설득 근거와 실무 핸드오프까지 한 번의 출근으로 경험해요.',
    imageUrl:
      'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1600&q=85',
    imageCredit: 'Photo via Unsplash (Free Commercial License)',
    imageAlt: '자연광이 스미는 미니멀한 건축 스튜디오 인테리어',
    accentHexLight: '#a8461f',
    accentHexDark: '#e08a62',
  },
  {
    id: 'sales',
    indexLabel: '02',
    shortTitle: 'SALES',
    fullEnglish: 'Sales',
    koreanTitle: '영업관리',
    summary: '고객사와 거래처를 맡아 숫자로 설득하는 일',
    editorialLead:
      '오류가 섞인 거래처 데이터를 거르고, 마진율과 행사 수익률을 지켜내며 돌발 협상까지 직접 풀어내요.',
    imageUrl:
      'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1600&q=85',
    imageCredit: 'Photo via Unsplash (Free Commercial License)',
    imageAlt: '유리 파사드가 돋보이는 모던 비즈니스 건축물',
    accentHexLight: '#24705f',
    accentHexDark: '#6cc3ad',
  },
  {
    id: 'admin',
    indexLabel: '03',
    shortTitle: 'MGMT',
    fullEnglish: 'Management & Operations',
    koreanTitle: '경영 · 사무',
    summary: '회사의 돈, 사람, 문서를 규정대로 챙기는 일',
    editorialLead:
      '증빙 대사와 급여·노무 기한, 사내 품의 규정과 손익 분석까지 회사를 지탱하는 정확한 판단 기준을 다뤄요.',
    imageUrl:
      'https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=1600&q=85',
    imageCredit: 'Photo via Unsplash (Free Commercial License)',
    imageAlt: '유리 파티션과 구조적인 빛이 담긴 오피스 공간',
    accentHexLight: '#36518f',
    accentHexDark: '#93a9e0',
  },
  {
    id: 'marketing',
    indexLabel: '04',
    shortTitle: 'MKT',
    fullEnglish: 'Marketing & Advertising',
    koreanTitle: '마케팅 · 광고',
    summary: '광고 성과를 확인하고 법 안에서 알리는 일',
    editorialLead:
      'UTM·ROAS 데이터 검증부터 표시광고법·수신동의 기준, 미디어 플랜과 실집행 정산까지 하루 업무를 밟아요.',
    imageUrl:
      'https://images.unsplash.com/photo-1487958449943-2429e8be8625?auto=format&fit=crop&w=1600&q=85',
    imageCredit: 'Photo via Unsplash (Free Commercial License)',
    imageAlt: '선명한 그림자와 기하학적 면이 어우러진 화이트 건축 파사드',
    accentHexLight: '#8a3a6c',
    accentHexDark: '#d48ab8',
  },
]

export interface FamilySubRole {
  track: DesignerTrack
  guide: TrackGuide
  durationText: string
}

export interface FamilyDetails {
  family: JobFamilyItem
  subRoles: FamilySubRole[]
  durationRange: string
  tierRange: string
}

export function getFamilyDetails(familyId: TrackCategory): FamilyDetails {
  const family = SITE_FAMILIES.find((f) => f.id === familyId) ?? SITE_FAMILIES[0]
  const matching = TRACK_LIST.filter((t) => (t.category ?? 'design') === family.id)
    .map((track, idx) => ({ track, idx, guide: TRACK_GUIDES[track.id] }))
    .sort((a, b) => a.guide.tier - b.guide.tier || a.guide.minMinutes - b.guide.minMinutes || a.idx - b.idx)

  const tracks = matching.map((m) => m.track)
  const familyGuide = getFamilyGuide(tracks)
  const minTier = Math.min(...matching.map((m) => m.guide.tier)) as 1 | 2 | 3
  const maxTier = Math.max(...matching.map((m) => m.guide.tier)) as 1 | 2 | 3

  const tierRange =
    minTier === maxTier ? TIER_LABELS[minTier] : `${TIER_LABELS[minTier]}–${TIER_LABELS[maxTier]}`

  return {
    family,
    subRoles: matching.map(({ track, guide }) => ({
      track,
      guide,
      durationText: formatMinutes(guide),
    })),
    durationRange: `${familyGuide.minMinutes}–${familyGuide.maxMinutes}분`,
    tierRange,
  }
}
